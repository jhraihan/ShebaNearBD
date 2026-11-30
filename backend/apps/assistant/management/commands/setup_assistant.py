import anthropic
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from apps.assistant.prompts import SYSTEM_PROMPT
from apps.assistant.tools import TOOL_DEFINITIONS

AGENT_NAME = "ShebaNearBD Assistant"


class Command(BaseCommand):
    help = "Create the assistant agent and environment once, or update the agent's prompt."

    def handle(self, *args, **options):
        if not settings.ANTHROPIC_API_KEY:
            raise CommandError("Set ANTHROPIC_API_KEY first.")
        client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
        model = {"id": settings.ASSISTANT_MODEL, "effort": settings.ASSISTANT_EFFORT}
        if settings.ASSISTANT_AGENT_ID:
            agent = client.beta.agents.update(
                settings.ASSISTANT_AGENT_ID,
                model=model,
                system=SYSTEM_PROMPT,
                tools=TOOL_DEFINITIONS,
            )
            self.stdout.write(f"Updated {agent.id} to version {agent.version}.")
            return
        environment_id = settings.ASSISTANT_ENVIRONMENT_ID
        if not environment_id:
            environment = client.beta.environments.create(
                name="skillpass-assistant",
                config={"type": "cloud", "networking": {"type": "limited"}},
            )
            environment_id = environment.id
        agent = client.beta.agents.create(
            name=AGENT_NAME,
            model=model,
            system=SYSTEM_PROMPT,
            tools=TOOL_DEFINITIONS,
        )
        self.stdout.write("Add these to the API service environment:")
        self.stdout.write(f"ASSISTANT_ENVIRONMENT_ID={environment_id}")
        self.stdout.write(f"ASSISTANT_AGENT_ID={agent.id}")
