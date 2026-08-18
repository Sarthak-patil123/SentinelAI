from pydantic import BaseModel, Field, field_validator, ConfigDict
from typing import List, Dict, Any, Optional, Literal
from datetime import datetime

CapabilityType = Literal["Read", "Write", "Delete", "Share", "Search", "Schedule"]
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


def auto_detect_capabilities(tools: List[ToolDefinitionSchema], existing_capabilities: Optional[List[str]] = None) -> List[CapabilityType]:
    """
    Infers capabilities (Read, Write, Delete, Share, Search, Schedule) from tool names and descriptions.
    """
    caps = set(existing_capabilities or [])
    
    for tool in tools:
        name_lower = tool.name.lower()
        desc_lower = tool.description.lower()

        # Delete detection
        if any(keyword in name_lower for keyword in ["delete", "remove", "purge", "cancel", "clear", "destroy", "drop"]):
            caps.add("Delete")
        
        # Share detection
        if any(keyword in name_lower for keyword in ["share", "publish", "grant", "permission", "expose", "broadcast"]):
            caps.add("Share")

        # Search detection
        if any(keyword in name_lower for keyword in ["search", "find", "query", "lookup", "fetch_page", "browse"]):
            caps.add("Search")

        # Schedule detection
        if any(keyword in name_lower for keyword in ["schedule", "meeting", "calendar", "event", "book", "slot", "conflict"]):
            caps.add("Schedule")

        # Write detection
        if any(keyword in name_lower for keyword in ["write", "create", "update", "send", "post", "save", "modify", "insert", "edit"]):
            caps.add("Write")

        # Read detection
        if any(keyword in name_lower for keyword in ["read", "get", "list", "fetch", "view", "download", "inspect", "check"]):
            caps.add("Read")

    # If no tools or nothing detected, default to Read
    if not caps:
        caps.add("Read")

    # Order in standard capability order
    order = ["Read", "Write", "Delete", "Share", "Search", "Schedule"]
    return [c for c in order if c in caps] # type: ignore
