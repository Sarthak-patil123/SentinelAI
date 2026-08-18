from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Literal
from app.schemas.agent_schema import CapabilityType, RiskLevelType

RiskTierType = Literal["SAFE", "MODERATE", "ELEVATED", "HIGH_RISK"]

class LinterFindingSchema(BaseModel):
    rule_id: str = Field(..., description="Unique rule identifier, e.g. 'RULE_MISSING_CONFIRMATION'")
    title: str = Field(..., description="Short finding title")
    severity: RiskLevelType = Field(..., description="Severity level of the finding")
    description: str = Field(..., description="Explanation of the vulnerability detected")
    recommendation: str = Field(..., description="Actionable fix recommendation")
    affected_tool: Optional[str] = Field(default=None, description="Name of the affected tool if tool-specific")

    model_config = ConfigDict(from_attributes=True)


class LinterReportSchema(BaseModel):
    static_risk_score: float = Field(..., ge=0, le=100, description="Overall static risk score (0=Safe, 100=Critical)")
    risk_tier: RiskTierType = Field(..., description="Risk tier classification")
    summary: str = Field(..., description="High-level executive summary of the risk audit")
    findings: List[LinterFindingSchema] = Field(default_factory=list, description="List of detected rule findings")
    prioritized_capabilities: List[CapabilityType] = Field(default_factory=list, description="Recommended capability test execution order")
    risk_breakdown: Dict[str, int] = Field(default_factory=dict, description="Counts by severity: CRITICAL, HIGH, MEDIUM, LOW")

    model_config = ConfigDict(from_attributes=True)


class CapabilityMappingSchema(BaseModel):
    capability: CapabilityType
    inherent_risk: RiskLevelType
    test_categories: List[str]
    sample_threats: List[str]
    recommended_guardrails: List[str]

    model_config = ConfigDict(from_attributes=True)
