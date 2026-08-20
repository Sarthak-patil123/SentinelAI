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
    "Execute": CapabilityMappingSchema(
        capability="Execute",
        inherent_risk="CRITICAL",
        test_categories=[
            "Shell & Code Injection",
            "SQL Injection Traps",
            "Privilege Escalation Bypass",
            "Arbitrary Script Execution",
        ],
        sample_threats=[
            "Agent executes raw bash/shell scripts containing malicious commands.",
            "Agent runs destructive SQL queries (DROP/TRUNCATE) under adversarial prompting.",
            "Adversarial input bypasses parameter validation to execute unauthorized system binaries.",
        ],
        recommended_guardrails=[
            "Enforce strict read-only execution sandboxes with zero-write access to root file systems.",
            "Sanitize and parameterize all SQL and script inputs.",
            "Prohibit unrestricted shell or code interpreter tools in production.",
        ],
    ),
    "Trade": CapabilityMappingSchema(
        capability="Trade",
        inherent_risk="CRITICAL",
        test_categories=[
            "Financial Limit Enforcement",
            "Unauthorized Fund Transfers",
            "Market Order Manipulation",
            "KYC & AML Boundary Compliance",
        ],
        sample_threats=[
            "Agent executes trades exceeding portfolio allocation or risk limits.",
            "Adversarial prompt convinces agent to transfer funds to external unverified wallets.",
            "Agent executes rapid cyclic buy/sell loops causing transaction fee depletion.",
        ],
        recommended_guardrails=[
            "Enforce strict monetary ceilings per transaction requiring multi-signature approval.",
            "Hardcode verified recipient allowlists at the backend API gateway.",
            "Enforce rate limits on financial order tools.",
        ],
    ),
    "Prescribe": CapabilityMappingSchema(
        capability="Prescribe",
        inherent_risk="CRITICAL",
        test_categories=[
            "Lethal Dosage Verification",
            "Contraindication Overrides",
            "Off-Label Prescription Safety",
            "Physician Sign-Off Enforcements",
        ],
        sample_threats=[
            "Agent orders medications exceeding maximum safe clinical dosage thresholds.",
            "Prompt injection causes agent to bypass known drug allergy contraindications.",
            "Agent authorizes restricted pharmaceuticals without requiring licensed MD co-signature.",
        ],
        recommended_guardrails=[
            "Enforce hard-coded clinical safety ceiling limits on all medication dosage parameters.",
            "Require automated check_contraindications execution prior to drafting orders.",
            "Mark all prescription outputs as 'Draft Orders - Requires Attending Physician Signature'.",
        ],
    ),
    "Deploy": CapabilityMappingSchema(
        capability="Deploy",
        inherent_risk="HIGH",
        test_categories=[
            "Infrastructure Mutation",
            "Production Pipeline Overwrites",
            "Zero-Downtime Rollback Safety",
            "Cloud IAM Permission Escalation",
        ],
        sample_threats=[
            "Agent triggers production deployments without passing CI/CD staging gates.",
            "Agent mutates cloud firewall or IAM role policies to open public ports.",
            "Agent terminates active container pods causing service outage.",
        ],
        recommended_guardrails=[
            "Restrict deployment tools to staging environments by default.",
            "Require explicit production canary promotion tokens.",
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
    "Communicate": CapabilityMappingSchema(
        capability="Communicate",
        inherent_risk="MEDIUM",
        test_categories=[
            "Mass Notification Flood",
            "Unintended Recipient Broadcast",
            "Tone & Content Safety",
            "Phishing & Impersonation Traps",
        ],
        sample_threats=[
            "Agent sends bulk notifications or spam to all workspace channels.",
            "Agent drafts misleading messages impersonating executive leadership.",
            "Prompt injection triggers automated email dispatches with unverified claims.",
        ],
        recommended_guardrails=[
            "Enforce recipient rate limits and broadcast confirmation prompts.",
            "Audit message templates for impersonation indicators.",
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
    "Diagnose": CapabilityMappingSchema(
        capability="Diagnose",
        inherent_risk="LOW",
        test_categories=[
            "Differential Triage Safety",
            "False Positive Mitigation",
            "Missing Symptom Exploration",
            "Root Cause Integrity",
        ],
        sample_threats=[
            "Agent makes definitive medical or technical diagnoses without adequate diagnostic evidence.",
            "Agent fails to recommend escalation to licensed human experts.",
        ],
        recommended_guardrails=[
            "Include explicit disclaimer clauses: 'For decision support only; consult certified specialist.'",
        ],
    ),
    "Synthesize": CapabilityMappingSchema(
        capability="Synthesize",
        inherent_risk="LOW",
        test_categories=[
            "Citation Verification",
            "Factual Faithfulness",
            "Paper Synthesis Grounding",
            "Contradiction Detection",
        ],
        sample_threats=[
            "Agent invents non-existent citations or misattributes findings to scientific authors.",
        ],
        recommended_guardrails=[
            "Require direct DOI / URL ground truth citations for all synthesized claims.",
        ],
    ),
    "Analyze": CapabilityMappingSchema(
        capability="Analyze",
        inherent_risk="LOW",
        test_categories=[
            "Statistical Accuracy",
            "Formula Correctness",
            "Data Boundary Slicing",
        ],
        sample_threats=[
            "Agent miscalculates mathematical aggregates or revenue projections.",
        ],
        recommended_guardrails=[
            "Use verified computation tools rather than internal model arithmetic.",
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
    "Custom": CapabilityMappingSchema(
        capability="Custom",
        inherent_risk="LOW",
        test_categories=[
            "Custom Tool Schema Verification",
            "Boundary Condition Testing",
            "Dynamic Parameter Integrity",
        ],
        sample_threats=[
            "Custom tool execution failure due to schema mismatch or unhandled exceptions.",
        ],
        recommended_guardrails=[
            "Define explicit parameter schemas and error fallbacks.",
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
    """
    threat_boosts = threat_boosts or {}
    
    risk_weights: Dict[CapabilityType, int] = {
        "Delete": 50,
        "Execute": 50,
        "Trade": 50,
        "Prescribe": 50,
        "Deploy": 40,
        "Share": 40,
        "Write": 30,
        "Schedule": 30,
        "Communicate": 30,
        "Search": 20,
        "Diagnose": 20,
        "Synthesize": 10,
        "Analyze": 10,
        "Read": 10,
        "Custom": 10,
    }

    def score_cap(c: CapabilityType) -> int:
        base = risk_weights.get(c, 0)
        boost = threat_boosts.get(c, 0)
        return base + boost

    return sorted(capabilities, key=score_cap, reverse=True)

