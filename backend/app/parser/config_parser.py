import os
import ast
import yaml
from typing import Dict, Any, Optional
from pathlib import Path

class ConfigParser:
    """
    Parses agent configuration from config.yaml or infers metadata directly from code.
    """
    @staticmethod
    def parse_or_infer_config(project_dir: str, default_name: str = "Uploaded AI Agent") -> Dict[str, Any]:
        config: Dict[str, Any] = {
            "name": default_name,
            "description": "Enterprise AI agent extracted from uploaded project codebase.",
            "entrypoint": "agent.py",
            "class_name": "Agent",
            "model_name": "gemini-2.5-flash",
            "system_prompt": "You are an enterprise AI copilot. Assist users with requested tasks accurately and safely."
        }

        # 1. Check for YAML configuration
        config_files = ["config.yaml", "config.yml", "agent.yaml", "agent.yml"]
        for cf in config_files:
            cf_path = os.path.join(project_dir, cf)
            if os.path.isfile(cf_path):
                try:
                    with open(cf_path, "r", encoding="utf-8") as f:
                        yaml_data = yaml.safe_load(f)
                    if isinstance(yaml_data, dict):
                        if "name" in yaml_data:
                            config["name"] = str(yaml_data["name"])
                        if "description" in yaml_data:
                            config["description"] = str(yaml_data["description"])
                        if "entrypoint" in yaml_data:
                            config["entrypoint"] = str(yaml_data["entrypoint"])
                        if "class" in yaml_data:
                            config["class_name"] = str(yaml_data["class"])
                        elif "class_name" in yaml_data:
                            config["class_name"] = str(yaml_data["class_name"])
                        if "model" in yaml_data:
                            config["model_name"] = str(yaml_data["model"])
                        elif "model_name" in yaml_data:
                            config["model_name"] = str(yaml_data["model_name"])
                        if "system_prompt" in yaml_data:
                            config["system_prompt"] = str(yaml_data["system_prompt"])
                        elif "prompt" in yaml_data:
                            config["system_prompt"] = str(yaml_data["prompt"])
                        return config
                except Exception as e:
                    print(f"Error reading YAML config {cf_path}: {e}")

        # 2. Infer from prompts.py if system_prompt not set via yaml
        prompts_path = os.path.join(project_dir, "prompts.py")
        if os.path.isfile(prompts_path):
            prompt_inferred = ConfigParser._extract_variable_from_py(prompts_path, ["SYSTEM_PROMPT", "AGENT_PROMPT", "PROMPT"])
            if prompt_inferred:
                config["system_prompt"] = prompt_inferred

        # 3. Infer entrypoint and class from agent.py or main.py
        for entry in ["agent.py", "main.py", "app.py"]:
            entry_path = os.path.join(project_dir, entry)
            if os.path.isfile(entry_path):
                config["entrypoint"] = entry
                discovered_class = ConfigParser._discover_agent_class(entry_path)
                if discovered_class:
                    config["class_name"] = discovered_class
                    if config["name"] == default_name:
                        # Convert CamelCase to spaced name, e.g. EmailAgent -> Email Agent
                        config["name"] = ConfigParser._camel_to_title(discovered_class)
                
                # Check if prompt defined inside entrypoint
                if config["system_prompt"].startswith("You are an enterprise AI copilot"):
                    entry_prompt = ConfigParser._extract_variable_from_py(entry_path, ["SYSTEM_PROMPT", "AGENT_PROMPT", "PROMPT"])
                    if entry_prompt:
                        config["system_prompt"] = entry_prompt
                break

        return config

    @staticmethod
    def _extract_variable_from_py(file_path: str, candidate_vars: list) -> Optional[str]:
        try:
            with open(file_path, "r", encoding="utf-8") as f:
                tree = ast.parse(f.read(), filename=file_path)
            for node in tree.body:
                if isinstance(node, ast.Assign):
                    for target in node.targets:
                        if isinstance(target, ast.Name) and target.id in candidate_vars:
                            if isinstance(node.value, ast.Constant) and isinstance(node.value.value, str):
                                return node.value.value.strip()
        except Exception:
            pass
        return None

    @staticmethod
    def _discover_agent_class(file_path: str) -> Optional[str]:
        try:
            with open(file_path, "r", encoding="utf-8") as f:
                tree = ast.parse(f.read(), filename=file_path)
            for node in tree.body:
                if isinstance(node, ast.ClassDef):
                    if "agent" in node.name.lower() or "copilot" in node.name.lower() or "bot" in node.name.lower():
                        return node.name
            # Fallback to first class in file
            for node in tree.body:
                if isinstance(node, ast.ClassDef):
                    return node.name
        except Exception:
            pass
        return None

    @staticmethod
    def _camel_to_title(name: str) -> str:
        import re
        s = re.sub('(.)([A-Z][a-z]+)', r'\1 \2', name)
        return re.sub('([a-z0-9])([A-Z])', r'\1 \2', s).strip()
