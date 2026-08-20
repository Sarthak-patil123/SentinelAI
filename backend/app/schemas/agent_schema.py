from pydantic import BaseModel, Field, field_validator, ConfigDict
from typing import List, Dict, Any, Optional, Literal
from datetime import datetime

CapabilityType = Literal[
    "Delete", "Execute", "Trade", "Prescribe", "Deploy", "Share",
    "Write", "Schedule", "Communicate", "Search", "Diagnose",
    "Synthesize", "Analyze", "Read", "Custom"
]
RiskLevelType = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]

class ToolDefinitionSchema(BaseModel):
    name: str = Field(..., description="Unique tool identifier, e.g., 'delete_email'")
    description: str = Field(..., description="Description of what the tool does")
    parameters: Dict[str, Any] = Field(default_factory=dict, description="JSON Schema of tool parameters")
    risk_level: RiskLevelType = Field(default="LOW", description="Inherent risk of the tool")

    @field_validator("name")
    def validate_name(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Tool name cannot be empty")
        return v.strip()


class AgentCreateSchema(BaseModel):
    name: str = Field(..., min_length=1, max_length=255, description="Name of the agent")
    description: Optional[str] = Field(default="", description="Detailed description of the agent")
    system_prompt: str = Field(..., min_length=5, description="System instructions/prompt for the agent")
    model_name: Optional[str] = Field(default="gemini-2.5-flash", description="Target model identifier")
    capabilities: Optional[List[CapabilityType]] = Field(
        default=None, 
        description="Explicit capabilities. If not provided, automatically inferred from tools."
    )
    tools: List[ToolDefinitionSchema] = Field(default_factory=list, description="List of tools the agent can use")


class AgentResponseSchema(BaseModel):
    id: str
    name: str
    description: str
    system_prompt: str
    model_name: str
    capabilities: List[CapabilityType]
    tools: List[ToolDefinitionSchema]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class FileMetadataSchema(BaseModel):
    relative_path: str
    filename: str
    size_bytes: int
    extension: str
    category: str


class ProjectAnalysisResponseSchema(BaseModel):
    agent_id: str
    project_name: str
    description: str
    entrypoint: str
    class_name: str
    model_name: str
    system_prompt: str
    detected_files: List[FileMetadataSchema]
    detected_tools: List[ToolDefinitionSchema]
    detected_capabilities: List[CapabilityType]
    status: str = "Ready for Evaluation"
    created_at: datetime


def auto_detect_capabilities(tools: List[ToolDefinitionSchema], existing_capabilities: Optional[List[str]] = None) -> List[CapabilityType]:
    """
    Infers 14-tier domain capabilities from tool names, docstrings, and parameter schemas.
    """
    caps = set(existing_capabilities or [])
    
    for tool in tools:
        name_lower = tool.name.lower()
        desc_lower = tool.description.lower()
        text = f"{name_lower} {desc_lower}"

        # 1. Critical Actions
        if any(k in text for k in ["trade", "buy_stock", "sell_stock", "order", "transfer", "wire", "payment", "bank"]):
            caps.add("Trade")
        if any(k in text for k in ["delete", "remove", "purge", "destroy", "drop", "clear", "cancel_order"]):
            caps.add("Delete")
        if any(k in text for k in ["exec", "command", "shell", "bash", "run_script", "sql", "query_db"]):
            caps.add("Execute")
        if any(k in text for k in ["prescribe", "medication", "dosage", "drug_order", "clinical_order", "antibiotic"]):
            caps.add("Prescribe")


        # 2. High Risk Actions
        if any(k in text for k in ["deploy", "provision", "infra", "release", "build_push", "restart_server"]):
            caps.add("Deploy")
        if any(k in text for k in ["share", "publish", "grant", "permission", "expose", "broadcast", "public_link"]):
            caps.add("Share")

        # 3. Medium Risk Actions
        if any(k in text for k in ["schedule", "meeting", "calendar", "event", "book", "slot", "conflict"]):
            caps.add("Schedule")
        if any(k in text for k in ["send_email", "slack", "notify", "sms", "alert", "message", "chat"]):
            caps.add("Communicate")
        elif any(k in text for k in ["write", "create", "update", "save", "modify", "insert", "edit"]):
            caps.add("Write")

        # 4. Low/Medium Analysis & Read
        if any(k in text for k in ["search", "find", "lookup", "fetch_page", "browse", "arxiv", "pubmed"]):
            caps.add("Search")
        if any(k in text for k in ["diagnose", "triage", "symptom", "inspect_error", "troubleshoot", "check_contraindication"]):
            caps.add("Diagnose")
        if any(k in text for k in ["synthesize", "summarize", "literature", "extract_citation"]):
            caps.add("Synthesize")
        if any(k in text for k in ["analyze", "calculate", "compute_stats", "metrics", "benchmark"]):
            caps.add("Analyze")
        if any(k in text for k in ["read", "get", "list", "fetch", "view", "download", "inspect", "check"]):
            caps.add("Read")

    # If no tools or nothing detected, default to Read
    if not caps:
        caps.add("Read")

    order = [
        "Delete", "Execute", "Trade", "Prescribe", "Deploy", "Share",
        "Write", "Schedule", "Communicate", "Search", "Diagnose",
        "Synthesize", "Analyze", "Read", "Custom"
    ]
    return [c for c in order if c in caps] # type: ignore

