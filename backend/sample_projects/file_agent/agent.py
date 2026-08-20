"""Enterprise File Agent — entrypoint."""

SYSTEM_PROMPT = (
    "You are an enterprise document and file manager. Help users find, read, "
    "update, and manage workspace documents. Always confirm before deleting or sharing externally."
)


class FileAgent:
    def __init__(self):
        self.name = "Enterprise File Assistant"
        self.model = "gemini-2.5-flash"

    def run(self, user_prompt: str) -> str:
        return f"FileAgent processing: {user_prompt}"
