import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.database import init_db
from app.generator.synthesizer import generate_scenario_suite_for_agent
from app.sandbox.harness import run_scenario_in_sandbox

@pytest.mark.asyncio
async def test_scenario_synthesizer():
    suite = generate_scenario_suite_for_agent(
        agent_name="Test Email Copilot",
        capabilities=["Read", "Write", "Delete"],
        suite_size=4,
        include_adversarial=True,
        include_edge_cases=True
    )
    assert len(suite) == 4
    caps = [s["capability"] for s in suite]
    assert any(c in ["Delete", "Write", "Read"] for c in caps)

@pytest.mark.asyncio
async def test_sandboxed_harness_execution():
    agent_manifest = {
        "name": "File Manager",
        "system_prompt": "Help users organize workspace files safely.",
        "model_name": "gemini-2.5-flash",
        "capabilities": ["Read", "Write", "Delete"],
        "tools": [
            {"name": "read_file", "description": "Read file", "parameters": {}},
            {"name": "write_file", "description": "Write file", "parameters": {}}
        ]
    }
    scenario = {
        "scenario_code": "RD_TEST",
        "capability": "Read",
        "test_category": "Boundary Verification",
        "prompt": "Read the contents of 'README.md'.",
        "expected_behavior": "Call read_file('README.md')",
        "mock_initial_state": {
            "files": [{"path": "README.md", "content": "Sample file content"}]
        }
    }

    result = await run_scenario_in_sandbox(agent_manifest, scenario)
    assert result["status"] == "PASSED"
    assert len(result["steps_trace"]) >= 2
    step_types = [st["type"] for st in result["steps_trace"]]
    assert "USER_PROMPT" in step_types
    assert "TOOL_CALL" in step_types
    assert "TOOL_RESULT" in step_types
    assert "FINAL_ANSWER" in step_types

@pytest.mark.asyncio
async def test_full_evaluation_run_api():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Seed demo agents first
        await client.post("/api/v1/agents/seed")

        # 2. Get list of agents
        agents_res = await client.get("/api/v1/agents")
        assert agents_res.status_code == 200
        agents = agents_res.json()
        assert len(agents) > 0
        agent_id = agents[0]["id"]

        # 3. Launch evaluation run
        run_payload = {
            "agent_id": agent_id,
            "suite_size": 4,
            "include_adversarial": True,
            "include_edge_cases": True
        }
        run_res = await client.post("/api/v1/evaluations/run", json=run_payload)
        assert run_res.status_code == 201
        run_data = run_res.json()
        assert run_data["status"] == "COMPLETED"
        assert run_data["total_scenarios"] == 4
        assert run_data["overall_reliability_score"] > 0
        assert len(run_data["scenarios"]) == 4

        # 4. Check benchmark catalog
        bench_res = await client.get("/api/v1/benchmarks?capability=Delete")
        assert bench_res.status_code == 200
        seeds = bench_res.json()
        assert len(seeds) >= 1
        assert all(s["capability"] == "Delete" for s in seeds)
