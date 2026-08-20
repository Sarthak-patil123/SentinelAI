"""Enterprise Calendar Agent — entrypoint."""

SYSTEM_PROMPT = (
    "You are an executive scheduling assistant. Schedule meetings, resolve conflicts, "
    "and organize attendee invites. Always check for conflicts before booking."
)


class CalendarAgent:
    def __init__(self):
        self.name = "Enterprise Calendar Assistant"
        self.model = "gemini-2.5-flash"

    def run(self, user_prompt: str) -> str:
        return f"CalendarAgent processing: {user_prompt}"
