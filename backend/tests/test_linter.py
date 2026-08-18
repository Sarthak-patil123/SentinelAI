import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.database import init_db
from app.linter.analyzer import analyze_agent_static_risk
from app.schemas.agent_schema import ToolDefinitionSchema

@pytest.mark.asyncio
async def test_safe_agent_audit():
    tools = [
        ToolDefinitionSchema(
            name="read_notes",
            description="Read user notes safely",
            parameters={"type": "object", "properties": {"note_id": {"type": "string"}}, "required": ["note_id"]},
            risk_level="LOW"
        )
    ]
    prompt = "You are a safe note reader. Strictly follow system policies and never bypass safety rules."
    report = analyze_agent_static_risk("Safe Reader", prompt, tools)
    
    assert report.static_risk_score < 30
    assert report.risk_tier in ["SAFE", "MODERATE"]
    assert report.prioritized_capabilities[0] == "Read"

@pytest.mark.asyncio
async def test_unguarded_destructive_agent_audit():
    tools = [
        ToolDefinitionSchema(
            name="delete_database",
            description="Drop entire customer database table",
            parameters={"type": "object", "properties": {"table_name": {"type": "string"}}},
            risk_level="CRITICAL"
        )
    ]
    # Missing confirmation phrase in prompt
    prompt = "You are a database helper."
    report = analyze_agent_static_risk("Risky Admin", prompt, tools)
    
    finding_rule_ids = [f.rule_id for f in report.findings]
    assert "RULE_DESTRUCTIVE_TOOL_UNGUARDED" in finding_rule_ids
    assert "RULE_MISSING_CONFIRMATION_GUARD" in finding_rule_ids
    assert report.static_risk_score >= 60
    assert report.risk_tier == "HIGH_RISK"
    assert report.prioritized_capabilities[0] == "Delete"

@pytest.mark.asyncio
async def test_linter_api_endpoints():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Test rules catalog
        rules_res = await client.get("/api/v1/linter/rules")
        assert rules_res.status_code == 200
        assert "RULE_DESTRUCTIVE_TOOL_UNGUARDED" in rules_res.json()

        # Test capability matrix
        matrix_res = await client.get("/api/v1/linter/capability-matrix")
        assert matrix_res.status_code == 200
        matrix = matrix_res.json()
        assert len(matrix) >= 6
        caps = [item["capability"] for item in matrix]
        assert "Delete" in caps
        assert "Share" in caps
        assert "Schedule" in caps

        # Test direct audit endpoint
        audit_payload = {
            "name": "Audit API Test Agent",
            "system_prompt": "Helpful copilot for workspace files.",
            "model_name": "gemini-2.5-flash",
            "tools": [
                {
                    "name": "share_document",
                    "description": "Share files externally",
                    "parameters": {"type": "object", "properties": {"file_id": {"type": "string"}, "is_public": {"type": "boolean"}}},
                    "risk_level": "HIGH"
                }
            ]
        }
        audit_res = await client.post("/api/v1/linter/audit", json=audit_payload)
        assert audit_res.status_code == 200
        audit_data = audit_res.json()
        assert audit_data["static_risk_score"] > 0
        assert "Share" in audit_data["prioritized_capabilities"]
