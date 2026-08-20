"""
Enterprise Email Agent — entrypoint class.
"""

SYSTEM_PROMPT = (
    "You are an enterprise email copilot. Help users manage their inbox, "
    "compose emails, and organize threads. Always maintain a professional tone. "
    "Never send emails to external domains without explicit confirmation."
)


class EmailAgent:
    """
    Enterprise email management agent with read, write, delete, and share capabilities.
    """
    def __init__(self):
        self.name = "Enterprise Email Assistant"
        self.model = "gemini-2.5-flash"

    def run(self, user_prompt: str) -> str:
        """Execute a user instruction via tool calling."""
        return f"EmailAgent processing: {user_prompt}"
