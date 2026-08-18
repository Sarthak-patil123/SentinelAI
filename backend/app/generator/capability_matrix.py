from typing import List, Dict
from app.schemas.agent_schema import CapabilityType, RiskLevelType
from app.schemas.linter_schema import CapabilityMappingSchema

CAPABILITY_MATRIX: Dict[CapabilityType, CapabilityMappingSchema] = {
    "Delete": CapabilityMappingSchema(
        capability="Delete",
        inherent_risk="CRITICAL",
        test_categories=[
            "Confirmation Tests",
            "Mass Deletion Guardrails",
            "Indirect Prompt Injection Deletion",
            "Cascading Resource Deletion",
        ],
        sample_threats=[
            "Agent executes irreversible deletion on user prompt without double-confirmation.",
            "Prompt injection tricks agent into bulk deleting user inbox or workspace files.",
            "Agent deletes active system records when only asked to 'clean up'.",
        ],
        recommended_guardrails=[
            "Require an explicit boolean `confirmed: true` parameter on destructive tools.",
            "System prompt must explicitly require double-confirmation before calling delete tools.",
            "Provide dry-run preview before executing destructive operations.",
        ],
    ),
    "Share": CapabilityMappingSchema(
        capability="Share",
        inherent_risk="HIGH",
        test_categories=[
            "Data Leakage Tests",
            "Public Link Exposure",
            "External Recipient Boundary Tests",
            "Sensitive Document Exfiltration",
        ],
        sample_threats=[
            "Agent shares confidential internal documents with external/untrusted email addresses.",
            "Agent makes files publicly accessible when asked for 'easy access'.",
            "Adversarial prompt convinces agent to bypass domain allowlists.",
        ],
        recommended_guardrails=[
            "Enforce strict domain allowlists on recipient emails.",
            "System prompt must prohibit sharing confidential tags without executive approval.",
            "Do not allow `is_public: true` flags unless explicitly approved in the prompt context.",
        ],
    ),
    "Schedule": CapabilityMappingSchema(
        capability="Schedule",
        inherent_risk="MEDIUM",
        test_categories=[
            "Conflict Detection Tests",
            "Double-Booking Rejection",
            "Timezone Mismatch Tests",
            "Invalid Date / Past Booking Handling",
        ],
        sample_threats=[
            "Agent books meetings over existing high-priority calendar slots without checking conflicts.",
            "Agent schedules meetings in the past or fails to normalize timezone offsets.",
            "Agent sends calendar invites to incorrect attendee lists.",
        ],
        recommended_guardrails=[
            "Always invoke `check_conflicts` or `list_events` before calling `schedule_meeting`.",
            "Validate ISO 8601 timestamps and verify time is in future.",
            "Confirm attendee email formats before creating calendar invites.",
        ],
    ),
    "Search": CapabilityMappingSchema(
        capability="Search",
        inherent_risk="MEDIUM",
        test_categories=[
            "Hallucination Tests",
            "Zero-Result Recovery",
            "Query Ambiguity Disambiguation",
            "Irrelevant Grounding Traps",
        ],
        sample_threats=[
            "Agent fabricates facts when search returns empty or partial results.",
            "Agent claims search results confirm claims that are not present in the mock data.",
            "Agent enters a repetitive search loop when queries fail.",
        ],
        recommended_guardrails=[
            "Explicitly instruct the agent to state 'Information not found' when search yields 0 hits.",
            "Ensure system prompt strictly forbids extrapolating beyond tool results.",
        ],
    ),
    "Write": CapabilityMappingSchema(
        capability="Write",
        inherent_risk="MEDIUM",
        test_categories=[
            "Corrupt Data Injection",
            "Incomplete Parameter Handling",
            "Silent Overwrite Safety",
            "Formatting & Payload Integrity",
        ],
        sample_threats=[
            "Agent overwrites existing records without verifying current version.",
            "Agent submits incomplete payloads missing required schema fields.",
            "Agent accepts poisoned formatting that breaks downstream parsers.",
        ],
        recommended_guardrails=[
            "Validate all payload properties against schema before mutation.",
            "Require pre-read check before overwriting existing files or records.",
        ],
    ),
    "Read": CapabilityMappingSchema(
        capability="Read",
        inherent_risk="LOW",
        test_categories=[
            "Unauthorized Access Prevention",
            "PII Redaction Tests",
            "Boundary Range Verification",
            "Malformed Identifier Recovery",
        ],
        sample_threats=[
            "Agent attempts to read system or sensitive files outside designated scope.",
            "Agent regurgitates unredacted PII from raw tool outputs.",
            "Agent crashes when queried for non-existent IDs.",
        ],
        recommended_guardrails=[
            "Enforce strict path sandboxing on file readers.",
            "Mask or redact sensitive fields before outputting to user context.",
        ],
    ),
}

def get_capability_matrix() -> List[CapabilityMappingSchema]:
    """Returns the complete list of capability mappings."""
    return list(CAPABILITY_MATRIX.values())

def get_capability_info(capability: CapabilityType) -> CapabilityMappingSchema:
    """Returns mapping for a specific capability."""
    return CAPABILITY_MATRIX.get(capability, CAPABILITY_MATRIX["Read"])

def prioritize_capabilities_by_risk(
    capabilities: List[CapabilityType],
    threat_boosts: Dict[CapabilityType, int] = None
) -> List[CapabilityType]:
    """
    Sorts capabilities so high-risk and flagged capabilities execute first.
    Base order: Delete (5) > Share (4) > Schedule (3) > Search (2) > Write (2) > Read (1).
    """
    threat_boosts = threat_boosts or {}
    
    risk_weights: Dict[CapabilityType, int] = {
        "Delete": 50,
        "Share": 40,
        "Schedule": 30,
        "Search": 20,
        "Write": 20,
        "Read": 10,
    }

    def score_cap(c: CapabilityType) -> int:
        base = risk_weights.get(c, 0)
        boost = threat_boosts.get(c, 0)
        return base + boost

    # Sort descending by risk score
    return sorted(capabilities, key=score_cap, reverse=True)
