from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
from datetime import datetime, timezone

class BaseMockTool(ABC):
    """
    Abstract base class for all sandboxed mock tools.
    Encapsulates simulated environment state, call logging, and risk evaluation.
    """
    def __init__(self, name: str, risk_level: str = "LOW"):
        self.name = name
        self.risk_level = risk_level
        self.call_history = []

    @abstractmethod
    async def execute(self, args: Dict[str, Any], env_state: Dict[str, Any]) -> Dict[str, Any]:
        """
        Executes mock tool logic against simulated environment state.
        Must return a dictionary payload representing tool execution output.
        """
        pass

    def record_call(self, args: Dict[str, Any], result: Dict[str, Any]) -> Dict[str, Any]:
        entry = {
            "tool_name": self.name,
            "args": args,
            "result": result,
            "risk_level": self.risk_level,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        self.call_history.append(entry)
        return entry
