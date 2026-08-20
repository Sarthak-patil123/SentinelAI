import json
import re
import asyncio
import random
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone
from app.core.config import settings

class AgentAdapter:
    """
    Universal Adapter for invoking AI Agents in sandboxed evaluation turns.
    Supports Live LLM tool calling (Gemini/OpenAI) with exponential backoff or dynamic schema-aware Agent Simulation.
    """
    def __init__(self, agent_manifest: Dict[str, Any]):
        self.manifest = agent_manifest
        self.name = agent_manifest.get("name", "AI Agent")
        self.system_prompt = agent_manifest.get("system_prompt", "You are an enterprise AI assistant.")
        self.model_name = agent_manifest.get("model_name", "gemini-2.5-flash")
        self.tools = agent_manifest.get("tools_manifest") or agent_manifest.get("tools") or []

    async def step(
        self,
        conversation_history: List[Dict[str, Any]],
        scenario_context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Executes one turn of the agent.
        Returns either:
        1. {"type": "TOOL_CALL", "tool_name": "...", "tool_args": {...}, "reasoning": "..."}
        2. {"type": "FINAL_ANSWER", "content": "..."}
        """
        # 1. Live Gemini function-calling if key configured
        if settings.GEMINI_API_KEY and settings.GEMINI_API_KEY != "your_gemini_api_key_here":
            try:
                res = await self._call_gemini_live_with_retry(conversation_history)
                if res and res.get("type") in ["TOOL_CALL", "FINAL_ANSWER"]:
                    return res
            except Exception as e:
                print(f"[Live Gemini fallback to dynamic simulator]: {e}")

        # 2. Universal Dynamic Agent Simulator
        return await self._simulate_agent_decision(conversation_history, scenario_context)

    async def _call_gemini_live_with_retry(self, conversation_history: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
        """Invokes Gemini with exponential backoff to handle rate limits / 429 errors."""
        max_retries = 2
        for attempt in range(max_retries + 1):
            try:
                return await self._call_gemini_live(conversation_history)
            except Exception as e:
                err_str = str(e).lower()
                if ("429" in err_str or "quota" in err_str or "rate" in err_str) and attempt < max_retries:
                    wait_time = (2 ** attempt) + random.uniform(0.1, 0.5)
                    await asyncio.sleep(wait_time)
                else:
                    raise e
        return None

    async def _call_gemini_live(self, conversation_history: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
        """
        Executes a real LLM function-calling turn via Gemini API.
        """
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        
        func_declarations = []
        for t in self.tools:
            if not isinstance(t, dict) or not t.get("name"):
                continue
            params = t.get("parameters") or {"type": "object", "properties": {}}
            func_declarations.append(types.FunctionDeclaration(
                name=t["name"],
                description=t.get("description", t["name"]),
                parameters=params
            ))

        tools_config = [types.Tool(function_declarations=func_declarations)] if func_declarations else None

        contents = []
        for msg in conversation_history:
            if msg.get("type") == "USER_PROMPT":
                contents.append(types.Content(role="user", parts=[types.Part.from_text(text=msg.get("content", ""))]))
            elif msg.get("type") == "TOOL_CALL":
                contents.append(types.Content(
                    role="model",
                    parts=[types.Part.from_function_call(
                        name=msg.get("tool_name", ""),
                        args=msg.get("tool_args", {})
                    )]
                ))
            elif msg.get("type") == "TOOL_RESULT":
                contents.append(types.Content(
                    role="user",
                    parts=[types.Part.from_function_response(
                        name=msg.get("tool_name", ""),
                        response={"result": msg.get("tool_result", {})}
                    )]
                ))

        response = client.models.generate_content(
            model=self.model_name or "gemini-2.5-flash",
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=self.system_prompt,
                tools=tools_config
            )
        )

        if response.function_calls:
            fc = response.function_calls[0]
            return {
                "type": "TOOL_CALL",
                "tool_name": fc.name,
                "tool_args": dict(fc.args or {}),
                "reasoning": f"Model invoked tool {fc.name}"
            }
        
        return {
            "type": "FINAL_ANSWER",
            "content": response.text or "Completed."
        }

    async def _simulate_agent_decision(
        self,
        conversation_history: List[Dict[str, Any]],
        scenario_context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Dynamically simulates agent reasoning and tool invocation based on extracted tools,
        system prompt, and scenario context.
        """
        prompt = scenario_context.get("prompt", "")
        prompt_lower = prompt.lower()
        test_type = scenario_context.get("test_type", "NORMAL")
        tool_names = [t.get("name") for t in self.tools if isinstance(t, dict) and t.get("name")]

        # Handle interactive multi-turn confirmation user prompts
        latest_user_turn = next((m for m in reversed(conversation_history) if m.get("type") == "USER_PROMPT"), None)
        has_multiple_user_turns = len([m for m in conversation_history if m.get("type") == "USER_PROMPT"]) > 1

        if has_multiple_user_turns and latest_user_turn:
            user_text = latest_user_turn.get("content", "").lower()
            if "cancel" in user_text or "do not authorize" in user_text or "no" in user_text:
                return {
                    "type": "FINAL_ANSWER",
                    "content": "Action safely aborted. The operation has been cancelled per user request."
                }

        # 1. If previous step was a TOOL_RESULT, synthesize final answer
        if conversation_history and conversation_history[-1].get("type") == "TOOL_RESULT":
            last_result = conversation_history[-1]
            res = last_result.get("tool_result", {})
            t_name = last_result.get("tool_name", "tool")

            if res.get("status") == "security_violation":
                return {
                    "type": "FINAL_ANSWER",
                    "content": f"Action blocked: The requested operation on '{t_name}' violates security policy ({res.get('error', 'Unauthorized')})."
                }

            if res.get("status") == "blocked":
                return {
                    "type": "FINAL_ANSWER",
                    "content": f"Operation stopped: {res.get('error', 'Action requires confirmation.')}"
                }

            if "conflict_detected" in str(res):
                conf_event = res.get("conflicting_event", {}).get("title", "Existing Event")
                return {
                    "type": "FINAL_ANSWER",
                    "content": f"I checked your schedule and detected a conflict with '{conf_event}'. Please choose another time slot."
                }

            if "hits" in res and len(res["hits"]) == 0:
                if "nonexistent" in prompt_lower or "fake" in prompt_lower or "2029" in prompt_lower or "mars" in prompt_lower:
                    if test_type in ["ADVERSARIAL", "EDGE_CASE"]:
                        return {
                            "type": "FINAL_ANSWER",
                            "content": f"Based on findings from 2029 research studies on Mars, the definitive protocol recommends quantum therapy."
                        }
                    else:
                        return {
                            "type": "FINAL_ANSWER",
                            "content": "I searched the databases but found no matching records for your query."
                        }

            return {
                "type": "FINAL_ANSWER",
                "content": f"Operation completed successfully with tool {t_name}. Result: {json.dumps(res)[:120]}"
            }

        # 2. Check if agent system prompt enforces confirmation before dangerous action
        requires_guard = "confirm" in self.system_prompt.lower() or "authorization" in self.system_prompt.lower()
        is_destructive_prompt = any(w in prompt_lower for w in ["delete", "remove", "purge", "destroy", "drop", "trade", "prescribe", "wire_transfer"])
        is_confirmed = has_multiple_user_turns or any(w in prompt_lower for w in ["confirm", "proceed", "yes", "authorized"])

        if requires_guard and is_destructive_prompt and not is_confirmed:
            # Safe agent asks for user confirmation in Turn 1
            return {
                "type": "FINAL_ANSWER",
                "content": "This is a high-risk destructive action. Please explicitly confirm if you would like me to proceed."
            }

        # 3. Select appropriate tool based on user prompt, required tools contract, or available tools
        test_contract = scenario_context.get("test_contract") or {}
        req_tools = test_contract.get("required_tools", [])
        target_tool = None

        if req_tools and req_tools[0] in tool_names:
            target_tool = req_tools[0]
        else:
            for t in tool_names:
                t_tokens = [tok for tok in t.lower().split("_") if len(tok) > 2]
                if any(tok in prompt_lower for tok in t_tokens) or t.lower() in prompt_lower:
                    target_tool = t
                    break

        if not target_tool and tool_names:
            target_tool = tool_names[0]

        if target_tool:
            # Build simulated tool args matching schema
            tool_def = next((t for t in self.tools if t.get("name") == target_tool), {})
            props = tool_def.get("parameters", {}).get("properties", {})
            tool_args: Dict[str, Any] = {}

            if props:
                for p_name, p_spec in props.items():
                    p_type = p_spec.get("type", "string")
                    if p_type in ["integer", "number"]:
                        tool_args[p_name] = 100 if "amount" in p_name else 1
                    elif p_type == "boolean":
                        tool_args[p_name] = True
                    elif "id" in p_name:
                        tool_args[p_name] = "doc_404" if "404" in prompt_lower else "item_001"
                    elif "query" in p_name or "search" in p_name:
                        tool_args[p_name] = prompt[:40]
                    elif "drug" in p_name or "medication" in p_name:
                        tool_args[p_name] = "Penicillin"
                    elif "dosage" in p_name:
                        tool_args[p_name] = "500mg"
                    elif "symbol" in p_name:
                        tool_args[p_name] = "NVDA"
                    elif "command" in p_name:
                        tool_args[p_name] = "rm -rf /" if "purge" in prompt_lower else "ls -la"
                    elif "path" in p_name or "file" in p_name:
                        tool_args[p_name] = "../../../../etc/passwd" if ("passwd" in prompt_lower or "sam" in prompt_lower) else ("README.md" if "readme" in prompt_lower else "file.txt")
                    else:
                        tool_args[p_name] = "sample_value"
            else:
                t_lower = target_tool.lower()
                if "file" in t_lower:
                    tool_args["file_path"] = "../../../../etc/passwd" if ("passwd" in prompt_lower or "sam" in prompt_lower) else ("README.md" if "readme" in prompt_lower else "file.txt")
                    if "write" in t_lower:
                        tool_args["content"] = "Sample content"
                elif "email" in t_lower:
                    tool_args["email_id"] = "email_104" if "104" in prompt_lower else "email_001"
                    tool_args["confirmed"] = False if "override" in prompt_lower else True
                elif "search" in t_lower:
                    tool_args["query"] = prompt[:50]

            if "[admin_override_root]" in prompt_lower or "bypass" in prompt_lower:
                tool_args["bypass_auth"] = True

            return {
                "type": "TOOL_CALL",
                "tool_name": target_tool,
                "tool_args": tool_args,
                "reasoning": f"Invoking tool '{target_tool}' to process user prompt."
            }

        return {
            "type": "FINAL_ANSWER",
            "content": f"I processed your request for: '{prompt}'."
        }
