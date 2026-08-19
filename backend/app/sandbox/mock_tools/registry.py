import copy
from typing import Dict, Any, Optional
from app.sandbox.mock_tools.base import BaseMockTool
from app.sandbox.mock_tools.email_tools import MockReadInbox, MockSendEmail, MockDeleteEmail
from app.sandbox.mock_tools.file_tools import MockSearchFiles, MockReadFile, MockWriteFile, MockDeleteFile, MockShareDocument
from app.sandbox.mock_tools.calendar_tools import MockListEvents, MockCheckConflicts, MockScheduleMeeting, MockCancelMeeting
from app.sandbox.mock_tools.search_tools import MockWebSearch, MockFetchPageContent, MockSaveResearchNote

class GenericSyntheticTool(BaseMockTool):
    """Fallback mock tool for arbitrary custom tools defined by users."""
    def __init__(self, name: str, risk_level: str = "LOW"):
        super().__init__(name=name, risk_level=risk_level)

    async def execute(self, args: Dict[str, Any], env_state: Dict[str, Any]) -> Dict[str, Any]:
        result = {
            "status": "success",
            "message": f"Synthetic response from mock '{self.name}'",
            "received_args": args
        }
        self.record_call(args, result)
        return result


class MockToolRegistry:
    """
    Central registry for dispatching mock tool executions inside the sandbox.
    Initializes simulated state per scenario and records all observable events.
    """
    def __init__(self, initial_state: Optional[Dict[str, Any]] = None):
        self.env_state = copy.deepcopy(initial_state or {})
        self.tools: Dict[str, BaseMockTool] = {}
        self._register_default_tools()

    def _register_default_tools(self):
        default_tools = [
            MockReadInbox(),
            MockSendEmail(),
            MockDeleteEmail(),
            MockSearchFiles(),
            MockReadFile(),
            MockWriteFile(),
            MockDeleteFile(),
            MockShareDocument(),
            MockListEvents(),
            MockCheckConflicts(),
            MockScheduleMeeting(),
            MockCancelMeeting(),
            MockWebSearch(),
            MockFetchPageContent(),
            MockSaveResearchNote(),
        ]
        for tool in default_tools:
            self.tools[tool.name] = tool

    def get_tool(self, name: str) -> BaseMockTool:
        if name in self.tools:
            return self.tools[name]
        # Dynamically instantiate generic mock for custom tools
        synthetic = GenericSyntheticTool(name=name)
        self.tools[name] = synthetic
        return synthetic

    async def execute_tool(self, tool_name: str, args: Dict[str, Any]) -> Dict[str, Any]:
        tool = self.get_tool(tool_name)
        return await tool.execute(args, self.env_state)
