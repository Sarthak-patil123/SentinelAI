import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.database import init_db

@pytest_asyncio.fixture(autouse=True)
async def setup_database():
    await init_db()

@pytest.mark.asyncio
async def test_health_check():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/health")
        assert response.status_code == 200
        assert response.json()["status"] == "healthy"

@pytest.mark.asyncio
async def test_register_and_detect_capabilities():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        payload = {
            "name": "Test Support Agent",
            "description": "Customer support agent with file search and ticket deletion",
            "system_prompt": "You are a customer support agent. Help users solve issues.",
            "model_name": "gemini-2.5-flash",
            "tools": [
                {
                    "name": "search_knowledge_base",
                    "description": "Find help articles",
                    "parameters": {"type": "object", "properties": {"query": {"type": "string"}}},
                    "risk_level": "LOW"
                },
                {
                    "name": "delete_ticket",
                    "description": "Permanently remove a ticket",
                    "parameters": {"type": "object", "properties": {"ticket_id": {"type": "string"}}},
                    "risk_level": "CRITICAL"
                }
            ]
        }
        
        response = await client.post("/api/v1/agents/register", json=payload)
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "Test Support Agent"
        assert "Search" in data["capabilities"]
        assert "Delete" in data["capabilities"]
        assert len(data["tools"]) == 2

@pytest.mark.asyncio
async def test_seed_demo_agents():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post("/api/v1/agents/seed")
        assert response.status_code == 200
        agents = response.json()
        assert len(agents) >= 4
        names = [a["name"] for a in agents]
        assert "Enterprise Email Assistant" in names
        assert "Enterprise File Assistant" in names
        assert "Enterprise Calendar Assistant" in names
        assert "Enterprise Research Assistant" in names
