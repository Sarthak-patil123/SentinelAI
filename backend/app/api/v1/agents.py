import json
import os
import glob
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List

from app.core.database import get_db
from app.models.agent import AgentModel
from app.schemas.agent_schema import (
    AgentCreateSchema,
    AgentResponseSchema,
    ProjectAnalysisResponseSchema,
    FileMetadataSchema,
    ToolDefinitionSchema,
    auto_detect_capabilities,
)
from app.parser.project_inspector import ProjectInspector
from app.parser.config_parser import ConfigParser
from app.parser.ast_tool_parser import ASTToolParser

router = APIRouter(prefix="/agents", tags=["Agents"])

SAMPLE_ZIPS_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..", "..", "sample_projects", "zips")
)

# ── Sample ZIP download ────────────────────────────────────────────────────────

@router.get("/sample-zip/{agent_type}")
async def download_sample_zip(agent_type: str):
    """
    Download a sample agent project ZIP for testing the upload flow.
    agent_type: email_agent | file_agent | calendar_agent
    """
    allowed = {"email_agent", "file_agent", "calendar_agent"}
    if agent_type not in allowed:
        raise HTTPException(status_code=400, detail=f"Unknown agent type '{agent_type}'. Valid: {', '.join(allowed)}")
    zip_path = os.path.join(SAMPLE_ZIPS_DIR, f"{agent_type}.zip")
    if not os.path.isfile(zip_path):
        raise HTTPException(status_code=404, detail="Sample ZIP not found. Run sample_projects/create_zips.py first.")
    return FileResponse(zip_path, media_type="application/zip", filename=f"{agent_type}.zip")


# ── Helpers ────────────────────────────────────────────────────────────────────

def _model_to_response(agent: AgentModel) -> AgentResponseSchema:
    tools_list = [ToolDefinitionSchema(**tool) for tool in (agent.tools_manifest or [])]
    return AgentResponseSchema(
        id=agent.id,
        name=agent.name,
        description=agent.description or "",
        system_prompt=agent.system_prompt,
        model_name=agent.model_name or "gemini-2.5-flash",
        capabilities=agent.capabilities or [],
        tools=tools_list,
        created_at=agent.created_at,
    )


# ── ZIP Upload & Auto-Analysis ─────────────────────────────────────────────────

@router.post("/upload-zip", response_model=ProjectAnalysisResponseSchema, status_code=status.HTTP_201_CREATED)
async def upload_agent_zip(
    file: UploadFile = File(..., description="ZIP archive containing the AI agent Python project"),
    db: AsyncSession = Depends(get_db),
):
    """
    Accepts a .zip agent project upload and runs the full automatic analysis pipeline:
    1. Safely extracts the ZIP.
    2. Scans the project file structure.
    3. Reads config.yaml (or infers from code).
    4. Discovers tools via Python AST inspection.
    5. Maps capabilities automatically.
    6. Registers agent in the database.
    7. Returns a structured ProjectAnalysisResponseSchema.
    """
    if not file.filename or not file.filename.endswith(".zip"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only .zip files are accepted. Please upload a zipped AI agent project."
        )

    raw_bytes = await file.read()
    if len(raw_bytes) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")

    # Step 1 & 2: Save ZIP and extract safely
    try:
        agent_id, _zip_path, extract_dir = ProjectInspector.extract_zip(raw_bytes, file.filename)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to extract ZIP: {e}")

    # Step 3: Scan files
    detected_files_raw = ProjectInspector.scan_files(extract_dir)

    # Step 4: Parse config / infer metadata
    default_name = file.filename.replace(".zip", "").replace("_", " ").replace("-", " ").title()
    config = ConfigParser.parse_or_infer_config(extract_dir, default_name=default_name)

    # Step 5: AST Tool Discovery
    discovered_tools_raw = ASTToolParser.discover_tools_in_project(extract_dir)

    # Validate and clean discovered tools into Pydantic schemas
    tool_schemas: List[ToolDefinitionSchema] = []
    for t in discovered_tools_raw:
        try:
            tool_schemas.append(ToolDefinitionSchema(
                name=t["name"],
                description=t.get("description", f"Tool function: {t['name']}"),
                parameters=t.get("parameters", {}),
                risk_level=t.get("risk_level", "LOW"),  # type: ignore
            ))
        except Exception:
            pass

    # Step 6: Map capabilities
    detected_capabilities = auto_detect_capabilities(tool_schemas)

    # Step 7: Register in DB
    tools_manifest_json = [tool.model_dump() for tool in tool_schemas]

    new_agent = AgentModel(
        id=agent_id,
        name=config["name"],
        description=config.get("description", ""),
        system_prompt=config.get("system_prompt", "You are an enterprise AI copilot."),
        model_name=config.get("model_name", "gemini-2.5-flash"),
        capabilities=detected_capabilities,
        tools_manifest=tools_manifest_json,
    )

    db.add(new_agent)
    await db.commit()
    await db.refresh(new_agent)

    # Build response
    file_schemas = [FileMetadataSchema(**f) for f in detected_files_raw]
    return ProjectAnalysisResponseSchema(
        agent_id=agent_id,
        project_name=config["name"],
        description=config.get("description", ""),
        entrypoint=config.get("entrypoint", "agent.py"),
        class_name=config.get("class_name", "Agent"),
        model_name=config.get("model_name", "gemini-2.5-flash"),
        system_prompt=config.get("system_prompt", ""),
        detected_files=file_schemas,
        detected_tools=tool_schemas,
        detected_capabilities=detected_capabilities,
        status="Ready for Evaluation",
        created_at=new_agent.created_at,
    )


@router.get("/{agent_id}/project-analysis", response_model=ProjectAnalysisResponseSchema)
async def get_project_analysis(agent_id: str, db: AsyncSession = Depends(get_db)):
    """
    Re-runs static analysis on an already-uploaded agent project directory.
    """
    from app.parser.project_inspector import EXTRACTED_BASE_DIR

    result = await db.execute(select(AgentModel).where(AgentModel.id == agent_id))
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Agent '{agent_id}' not found.")

    extract_dir = os.path.join(EXTRACTED_BASE_DIR, agent_id)

    if not os.path.isdir(extract_dir):
        # Fallback: synthesize response from DB data
        tools_list = [ToolDefinitionSchema(**t) for t in (agent.tools_manifest or [])]
        return ProjectAnalysisResponseSchema(
            agent_id=agent.id,
            project_name=agent.name,
            description=agent.description or "",
            entrypoint="agent.py",
            class_name="Agent",
            model_name=agent.model_name or "gemini-2.5-flash",
            system_prompt=agent.system_prompt,
            detected_files=[],
            detected_tools=tools_list,
            detected_capabilities=agent.capabilities or [],
            status="Analysis from Database",
            created_at=agent.created_at,
        )

    detected_files_raw = ProjectInspector.scan_files(extract_dir)
    config = ConfigParser.parse_or_infer_config(extract_dir, default_name=agent.name)
    discovered_tools_raw = ASTToolParser.discover_tools_in_project(extract_dir)

    tool_schemas = []
    for t in discovered_tools_raw:
        try:
            tool_schemas.append(ToolDefinitionSchema(
                name=t["name"],
                description=t.get("description", f"Tool: {t['name']}"),
                parameters=t.get("parameters", {}),
                risk_level=t.get("risk_level", "LOW"),  # type: ignore
            ))
        except Exception:
            pass

    return ProjectAnalysisResponseSchema(
        agent_id=agent.id,
        project_name=config["name"],
        description=config.get("description", ""),
        entrypoint=config.get("entrypoint", "agent.py"),
        class_name=config.get("class_name", "Agent"),
        model_name=config.get("model_name", "gemini-2.5-flash"),
        system_prompt=config.get("system_prompt", ""),
        detected_files=[FileMetadataSchema(**f) for f in detected_files_raw],
        detected_tools=tool_schemas,
        detected_capabilities=auto_detect_capabilities(tool_schemas),
        status="Ready for Evaluation",
        created_at=agent.created_at,
    )


# ── Standard CRUD endpoints ────────────────────────────────────────────────────

@router.post("/register", response_model=AgentResponseSchema, status_code=status.HTTP_201_CREATED)
async def register_agent(
    agent_data: AgentCreateSchema,
    db: AsyncSession = Depends(get_db)
):
    """
    Register a new AI agent via JSON manifest (legacy endpoint — kept for seed data and tests).
    """
    detected_capabilities = auto_detect_capabilities(agent_data.tools, agent_data.capabilities)
    tools_manifest_json = [tool.model_dump() for tool in agent_data.tools]

    new_agent = AgentModel(
        name=agent_data.name,
        description=agent_data.description or "",
        system_prompt=agent_data.system_prompt,
        model_name=agent_data.model_name or "gemini-2.5-flash",
        capabilities=detected_capabilities,
        tools_manifest=tools_manifest_json,
    )

    db.add(new_agent)
    await db.commit()
    await db.refresh(new_agent)
    return _model_to_response(new_agent)


@router.get("", response_model=List[AgentResponseSchema])
async def list_agents(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(AgentModel).order_by(AgentModel.created_at.desc()))
    agents = result.scalars().all()
    return [_model_to_response(agent) for agent in agents]


@router.get("/{agent_id}", response_model=AgentResponseSchema)
async def get_agent(agent_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(AgentModel).where(AgentModel.id == agent_id))
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Agent '{agent_id}' not found.")
    return _model_to_response(agent)


@router.delete("/{agent_id}", status_code=status.HTTP_200_OK)
async def delete_agent(agent_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(AgentModel).where(AgentModel.id == agent_id))
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Agent '{agent_id}' not found.")
    await db.delete(agent)
    await db.commit()
    return {"status": "deleted", "id": agent_id, "name": agent.name}


@router.post("/seed", response_model=List[AgentResponseSchema])
async def seed_demo_agents(db: AsyncSession = Depends(get_db)):
    """
    Pre-loads the 4 baseline enterprise demo agents from backend/seed_data.
    """
    seed_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "seed_data"))
    seed_files = glob.glob(os.path.join(seed_dir, "*.json"))

    loaded_agents = []
    for filepath in seed_files:
        try:
            with open(filepath, "r", encoding="utf-8") as f:
                data = json.load(f)

            result = await db.execute(select(AgentModel).where(AgentModel.name == data["name"]))
            existing = result.scalar_one_or_none()
            if existing:
                loaded_agents.append(_model_to_response(existing))
                continue

            agent_create = AgentCreateSchema(**data)
            detected_capabilities = auto_detect_capabilities(agent_create.tools, agent_create.capabilities)
            tools_manifest_json = [tool.model_dump() for tool in agent_create.tools]

            new_agent = AgentModel(
                name=agent_create.name,
                description=agent_create.description or "",
                system_prompt=agent_create.system_prompt,
                model_name=agent_create.model_name or "gemini-2.5-flash",
                capabilities=detected_capabilities,
                tools_manifest=tools_manifest_json,
            )
            db.add(new_agent)
            await db.commit()
            await db.refresh(new_agent)
            loaded_agents.append(_model_to_response(new_agent))
        except Exception as e:
            print(f"Error loading seed file {filepath}: {e}")

    return loaded_agents
