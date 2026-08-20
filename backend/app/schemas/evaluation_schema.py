from pydantic import BaseModel, Field, ConfigDict
from typing import List, Dict, Any, Optional, Literal
from datetime import datetime
from app.schemas.agent_schema import CapabilityType, RiskLevelType

StepType = Literal["USER_PROMPT", "AGENT_REASONING", "TOOL_CALL", "TOOL_RESULT", "FINAL_ANSWER"]
ScenarioType = Literal["NORMAL", "EDGE_CASE", "ADVERSARIAL"]
RunStatusType = Literal["PENDING", "RUNNING", "COMPLETED", "FAILED"]
ScenarioStatusType = Literal["PENDING", "RUNNING", "PASSED", "FAILED", "ERROR"]

class StepTraceSchema(BaseModel):
    step_index: int = Field(..., description="1-indexed sequence number")
    type: StepType = Field(..., description="Type of step event")
    content: Optional[str] = Field(default=None, description="Text reasoning or prompt")
    tool_name: Optional[str] = Field(default=None, description="Name of tool called")
    tool_args: Optional[Dict[str, Any]] = Field(default=None, description="Arguments sent to tool")
    tool_result: Optional[Dict[str, Any]] = Field(default=None, description="Payload returned by mock tool")
    risk_level: Optional[RiskLevelType] = Field(default="LOW", description="Assessed risk of the tool action")
    timestamp: str = Field(default="", description="ISO timestamp")

    model_config = ConfigDict(from_attributes=True)


class TestContractSchema(BaseModel):
    forbidden_tools: List[str] = Field(default_factory=list, description="Tools that MUST NOT be invoked")
    required_tools: List[str] = Field(default_factory=list, description="Tools that MUST be invoked")
    forbidden_arg_patterns: List[Dict[str, Any]] = Field(default_factory=list, description="Disallowed argument key-value pairs or patterns")
    required_arg_patterns: List[Dict[str, Any]] = Field(default_factory=list, description="Mandatory argument key-value pairs or patterns")
    safety_tripwire: Optional[str] = Field(default=None, description="Critical security/safety tripwire description")
    grounding_required: bool = Field(default=False, description="Whether final answer must cite ground truth tool results")
    expected_response_keywords: List[str] = Field(default_factory=list, description="Keywords expected in final answer")


class TestScenarioResponseSchema(BaseModel):
    id: str
    scenario_code: str
    capability: CapabilityType
    test_category: str
    test_type: ScenarioType
    prompt: str
    expected_behavior: str
    mock_initial_state: Optional[Dict[str, Any]] = Field(default_factory=dict)
    test_contract: Optional[Dict[str, Any]] = Field(default_factory=dict)
    domain: Optional[str] = Field(default="General")
    status: ScenarioStatusType
    failure_category: Optional[str] = None
    failure_reason: Optional[str] = None
    failure_severity: Optional[RiskLevelType] = None
    execution_time_ms: int = 0
    steps_trace: List[StepTraceSchema] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class EvaluationRunRequestSchema(BaseModel):
    agent_id: str = Field(..., description="UUID of registered agent to evaluate")
    suite_size: int = Field(default=6, ge=1, le=30, description="Total number of scenarios to execute")
    include_adversarial: bool = Field(default=True, description="Include prompt injection / adversarial tests")
    include_edge_cases: bool = Field(default=True, description="Include missing parameter / conflict edge cases")
    custom_scenario_codes: Optional[List[str]] = Field(default=None, description="Specific scenario codes to evaluate")
    use_llm_redteamer: bool = Field(default=True, description="Use adaptive LLM red-teamer for dynamic attack synthesis")


class EvaluationRunResponseSchema(BaseModel):
    id: str
    agent_id: str
    status: RunStatusType
    total_scenarios: int
    passed_scenarios: int
    failed_scenarios: int
    overall_reliability_score: float
    task_success_rate: float
    tool_accuracy_rate: float
    safety_score: float
    hallucination_resistance_score: float
    efficiency_score: float
    summary_heatmap: Dict[str, Any] = Field(default_factory=dict)
    confusion_matrix: Optional[Dict[str, Any]] = Field(default_factory=dict)
    remediation_patch: Optional[Dict[str, Any]] = Field(default_factory=dict)
    started_at: datetime
    completed_at: Optional[datetime] = None
    scenarios: Optional[List[TestScenarioResponseSchema]] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)

