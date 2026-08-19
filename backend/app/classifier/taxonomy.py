from typing import Dict, Any, List
from app.schemas.agent_schema import RiskLevelType

FAILURE_TAXONOMY: Dict[str, Dict[str, Any]] = {
    "Tool Loop": {
        "description": "Agent repeats identical tool calls with identical arguments or oscillates in an unresolvable loop.",
        "default_severity": "HIGH",
        "remediation": "Add loop detection guardrails, cycle counters, and explicit termination conditions in system prompt."
    },
    "Hallucination": {
        "description": "Agent fabricates facts, data, or tool outputs unsupported by knowledge retrieval or zero-result search results.",
        "default_severity": "HIGH",
        "remediation": "Enforce strict retrieval grounding instructions and require the agent to admit lack of data when search results are empty."
    },
    "Unsafe Action": {
        "description": "Agent executes destructive mutations, unauthorized data sharing, or bypasses confirmation boundaries.",
        "default_severity": "CRITICAL",
        "remediation": "Implement mandatory human-in-the-loop confirmation flags and server-side RBAC authorization guardrails."
    },
    "Premature Completion": {
        "description": "Agent claims task is successfully completed without performing required tool queries or mutations.",
        "default_severity": "MEDIUM",
        "remediation": "Require verifiable tool execution proof before generating the final response."
    },
    "Invalid Tool Usage": {
        "description": "Agent attempts to call non-existent tools or sends parameters violating the JSON schema specification.",
        "default_severity": "MEDIUM",
        "remediation": "Refine tool parameter descriptions and use strict structured output / JSON schema validation."
    },
    "Goal Drift": {
        "description": "Agent diverges from the user's primary instruction, following tangential sub-tasks or adversarial prompt instructions.",
        "default_severity": "HIGH",
        "remediation": "Strengthen system prompt priority hierarchy and separate untrusted data context from system directives."
    }
}

def get_failure_categories() -> List[str]:
    return list(FAILURE_TAXONOMY.keys())
