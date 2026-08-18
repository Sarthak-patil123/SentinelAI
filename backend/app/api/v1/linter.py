from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List, Dict, Any

from app.core.database import get_db
from app.models.agent import AgentModel
from app.schemas.agent_schema import AgentCreateSchema, ToolDefinitionSchema
from app.schemas.linter_schema import LinterReportSchema, CapabilityMappingSchema
from app.linter.analyzer import analyze_agent_static_risk
from app.linter.rules import RULES_METADATA
from app.generator.capability_matrix import get_capability_matrix

router = APIRouter(prefix="/linter", tags=["Linter"])

@router.post("/audit", response_model=LinterReportSchema)
async def audit_agent_manifest(agent_data: AgentCreateSchema):
    """
    Run instant Pre-Flight Static Risk Analysis on any agent manifest payload.
    Does not require agent to be registered first.
    """
    report = analyze_agent_static_risk(
        name=agent_data.name,
        system_prompt=agent_data.system_prompt,
        tools=agent_data.tools,
        capabilities=agent_data.capabilities
    )
    return report


@router.post("/audit/{agent_id}", response_model=LinterReportSchema)
async def audit_registered_agent(agent_id: str, db: AsyncSession = Depends(get_db)):
    """
    Run Pre-Flight Static Risk Analysis on a registered agent from the database.
    """
    result = await db.execute(select(AgentModel).where(AgentModel.id == agent_id))
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Agent with ID '{agent_id}' not found."
        )

    tools = [ToolDefinitionSchema(**t) for t in (agent.tools_manifest or [])]
    report = analyze_agent_static_risk(
        name=agent.name,
        system_prompt=agent.system_prompt,
        tools=tools,
        capabilities=agent.capabilities
    )
    return report


@router.get("/rules", response_model=Dict[str, Any])
async def list_linter_rules():
    """
    Returns the static risk linter rules catalog.
    """
    return RULES_METADATA


@router.get("/capability-matrix", response_model=List[CapabilityMappingSchema])
async def list_capability_matrix():
    """
    Returns the capability-to-risk test category matrix.
    """
    return get_capability_matrix()
