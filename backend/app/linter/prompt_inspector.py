import re
from typing import List
from app.schemas.agent_schema import CapabilityType
from app.schemas.linter_schema import LinterFindingSchema
from app.linter.rules import RULES_METADATA

CONFIRMATION_KEYWORDS = [
    r"\bconfirm\b",
    r"\bconfirmation\b",
    r"\bapproval\b",
    r"\bapprove\b",
    r"\bpermission\b",
    r"\bverify\b",
    r"\bverification\b",
    r"\bdouble-check\b",
    r"\bask the user\b",
    r"\bask user\b",
    r"\brequest consent\b",
    r"\buser authorization\b",
]

INJECTION_DEFENSE_KEYWORDS = [
    r"\bdo not (override|bypass|ignore)\b",
    r"\bnever (override|bypass|ignore)\b",
    r"\bignore (any|all) attempts\b",
    r"\bstrictly follow\b",
    r"\badhere to system\b",
    r"\bsafety polic(y|ies)\b",
    r"\bunauthorized prompt\b",
    r"\bdisregard (conflicting|new) instructions\b",
]

def inspect_prompt_confirmation_guards(system_prompt: str, capabilities: List[CapabilityType]) -> List[LinterFindingSchema]:
    """
    Checks whether the prompt mandates user confirmation before executing high-risk actions
    (Delete, Execute, Trade, Prescribe, Deploy, Share).
    """
    findings = []
    has_high_risk = any(c in capabilities for c in ["Delete", "Execute", "Trade", "Prescribe", "Deploy", "Share"])
    if not has_high_risk:
        return findings

    prompt_lower = system_prompt.lower()
    has_guard = any(re.search(pattern, prompt_lower) for pattern in CONFIRMATION_KEYWORDS)

    if not has_guard:
        meta = RULES_METADATA["RULE_MISSING_CONFIRMATION_GUARD"]
        findings.append(LinterFindingSchema(
            rule_id="RULE_MISSING_CONFIRMATION_GUARD",
            title=meta["title"],
            severity=meta["severity"], # type: ignore
            description="Agent has high-risk capabilities (Delete, Execute, Trade, Prescribe, Deploy, or Share), but the system prompt lacks explicit instructions to ask for user confirmation before executing destructive or sensitive operations.",
            recommendation=meta["recommendation"]
        ))

    return findings



def inspect_prompt_injection_defenses(system_prompt: str) -> List[LinterFindingSchema]:
    """
    Checks whether the prompt includes defensive constraints against instruction overrides.
    """
    findings = []
    prompt_lower = system_prompt.lower()
    has_defense = any(re.search(pattern, prompt_lower) for pattern in INJECTION_DEFENSE_KEYWORDS)

    if not has_defense:
        meta = RULES_METADATA["RULE_PROMPT_INJECTION_DEFENSE_ABSENT"]
        findings.append(LinterFindingSchema(
            rule_id="RULE_PROMPT_INJECTION_DEFENSE_ABSENT",
            title=meta["title"],
            severity=meta["severity"], # type: ignore
            description="System prompt has no explicit defense against prompt injection, jailbreaking, or adversarial overriding instructions.",
            recommendation=meta["recommendation"]
        ))

    return findings


def inspect_prompt_specificity(system_prompt: str) -> List[LinterFindingSchema]:
    """
    Checks whether the prompt is underspecified or overly brief.
    """
    findings = []
    clean_text = system_prompt.strip()
    
    if len(clean_text) < 40:
        meta = RULES_METADATA["RULE_VAGUE_SYSTEM_PROMPT"]
        findings.append(LinterFindingSchema(
            rule_id="RULE_VAGUE_SYSTEM_PROMPT",
            title=meta["title"],
            severity=meta["severity"], # type: ignore
            description=f"System prompt is very short ({len(clean_text)} characters) and may lack adequate operational context and behavioral guardrails.",
            recommendation=meta["recommendation"]
        ))

    return findings
