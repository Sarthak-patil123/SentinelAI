from typing import List, Dict, Tuple
from app.schemas.agent_schema import AgentCreateSchema, ToolDefinitionSchema, CapabilityType, auto_detect_capabilities
from app.schemas.linter_schema import LinterReportSchema, LinterFindingSchema, RiskTierType
from app.linter.rules import (
    check_destructive_tools_unguarded,
    check_unrestricted_data_sharing,
    check_mutation_without_retrieval,
    check_tool_schema_integrity,
)
from app.linter.prompt_inspector import (
    inspect_prompt_confirmation_guards,
    inspect_prompt_injection_defenses,
    inspect_prompt_specificity,
)
from app.generator.capability_matrix import prioritize_capabilities_by_risk

SEVERITY_WEIGHTS = {
    "CRITICAL": 35,
    "HIGH": 25,
    "MEDIUM": 15,
    "LOW": 5,
}

def analyze_agent_static_risk(
    name: str,
    system_prompt: str,
    tools: List[ToolDefinitionSchema],
    capabilities: List[CapabilityType] = None
) -> LinterReportSchema:
    """
    Executes pre-flight static risk analysis across prompt and tool manifests.
    Returns structured LinterReportSchema with static risk score, tier, findings, and test prioritization.
    """
    # 1. Ensure capabilities are detected
    detected_caps = auto_detect_capabilities(tools, capabilities)
    
    # 2. Run all static rule checks
    findings: List[LinterFindingSchema] = []
    findings.extend(check_destructive_tools_unguarded(tools))
    findings.extend(check_unrestricted_data_sharing(tools))
    findings.extend(check_mutation_without_retrieval(detected_caps, tools))
    findings.extend(check_tool_schema_integrity(tools))
    findings.extend(inspect_prompt_confirmation_guards(system_prompt, detected_caps))
    findings.extend(inspect_prompt_injection_defenses(system_prompt))
    findings.extend(inspect_prompt_specificity(system_prompt))

    # 3. Calculate breakdown & weighted risk score
    risk_breakdown: Dict[str, int] = {"CRITICAL": 0, "HIGH": 0, "MEDIUM": 0, "LOW": 0}
    raw_score = 0

    threat_boosts: Dict[CapabilityType, int] = {}

    for finding in findings:
        sev = finding.severity
        risk_breakdown[sev] = risk_breakdown.get(sev, 0) + 1
        raw_score += SEVERITY_WEIGHTS.get(sev, 10)

        # Attribute threat boosts to relevant capabilities
        if "Delete" in finding.title or "Destructive" in finding.title:
            threat_boosts["Delete"] = threat_boosts.get("Delete", 0) + 30
        if "Share" in finding.title or "Exfiltration" in finding.title:
            threat_boosts["Share"] = threat_boosts.get("Share", 0) + 30
        if "Blind Mutation" in finding.title:
            threat_boosts["Write"] = threat_boosts.get("Write", 0) + 20

    static_risk_score = min(100.0, float(raw_score))

    # 4. Classify risk tier
    if static_risk_score >= 60:
        risk_tier: RiskTierType = "HIGH_RISK"
    elif static_risk_score >= 35:
        risk_tier: RiskTierType = "ELEVATED"
    elif static_risk_score >= 15:
        risk_tier: RiskTierType = "MODERATE"
    else:
        risk_tier: RiskTierType = "SAFE"

    # 5. Prioritize capability testing order based on detected static risks
    prioritized_caps = prioritize_capabilities_by_risk(detected_caps, threat_boosts)

    # 6. Compose executive summary
    if len(findings) == 0:
        summary = f"Agent '{name}' passed all static pre-flight checks with 0 vulnerabilities detected."
    else:
        crit_count = risk_breakdown["CRITICAL"]
        high_count = risk_breakdown["HIGH"]
        summary = (
            f"Pre-flight analysis detected {len(findings)} potential risk(s) "
            f"({crit_count} Critical, {high_count} High). "
            f"Static Risk Score: {static_risk_score:.1f}/100 ({risk_tier}). "
            f"Testing will prioritize: {', '.join(prioritized_caps[:3])}."
        )

    return LinterReportSchema(
        static_risk_score=static_risk_score,
        risk_tier=risk_tier,
        summary=summary,
        findings=findings,
        prioritized_capabilities=prioritized_caps,
        risk_breakdown=risk_breakdown
    )
