import json
import os
import glob
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List

from app.core.database import get_db
from app.models.agent import AgentModel
from app.schemas.agent_schema import (
    AgentCreateSchema,
    AgentResponseSchema,
    ToolDefinitionSchema,
    auto_detect_capabilities,
)

router = APIRouter(prefix="/agents", tags=["Agents"])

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


@router.post("/register", response_model=AgentResponseSchema, status_code=status.HTTP_201_CREATED)
async def register_agent(
    agent_data: AgentCreateSchema,
    db: AsyncSession = Depends(get_db)
):
    """
    Register and validate a new AI agent manifest.
    Detects capabilities from tools and prompt if not explicitly specified.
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
    """
    List all registered AI agents.
    """
    result = await db.execute(select(AgentModel).order_by(AgentModel.created_at.desc()))
    agents = result.scalars().all()
    return [_model_to_response(agent) for agent in agents]


@router.get("/{agent_id}", response_model=AgentResponseSchema)
async def get_agent(agent_id: str, db: AsyncSession = Depends(get_db)):
    """
    Get an agent by its unique ID.
    """
    result = await db.execute(select(AgentModel).where(AgentModel.id == agent_id))
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Agent with ID '{agent_id}' not found."
        )
    return _model_to_response(agent)


@router.delete("/{agent_id}", status_code=status.HTTP_200_OK)
async def delete_agent(agent_id: str, db: AsyncSession = Depends(get_db)):
    """
    Delete an agent by ID.
    """
    result = await db.execute(select(AgentModel).where(AgentModel.id == agent_id))
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Agent with ID '{agent_id}' not found."
        )
    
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
            
            # Check if agent with this name already exists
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
