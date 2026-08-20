import ast
import os
from typing import List, Dict, Any, Optional
from pathlib import Path

class ASTToolParser:
    """
    Universal AST Analyzer that discovers tool functions across arbitrary Python agent codebases
    (LangChain @tool, PydanticAI @agent.tool, CrewAI @task, BaseTool subclasses, dictionary manifests, or raw functions).
    Extracts parameter JSON schemas, docstrings, risk levels, and maps 14-tier capabilities.
    """
    @staticmethod
    def discover_tools_in_project(project_dir: str) -> List[Dict[str, Any]]:
        """
        Recursively scans all python modules in project to discover tool definitions.
        """
        tools: List[Dict[str, Any]] = []
        seen_tool_names = set()

        py_files = []
        for p in Path(project_dir).rglob("*.py"):
            p_str = str(p)
            if "__pycache__" not in p_str and not p.name.startswith(".") and "venv" not in p_str:
                if p.name.lower() in ["tools.py", "tool.py", "actions.py", "toolkit.py"]:
                    py_files.insert(0, p_str)
                else:
                    py_files.append(p_str)

        for py_path in py_files:
            try:
                discovered = ASTToolParser.parse_tools_from_file(py_path)
                for t in discovered:
                    if t["name"] not in seen_tool_names and not t["name"].startswith("_"):
                        seen_tool_names.add(t["name"])
                        tools.append(t)
            except Exception as e:
                print(f"Error parsing AST from {py_path}: {e}")

        return tools

    @staticmethod
    def parse_tools_from_file(file_path: str) -> List[Dict[str, Any]]:
        """
        Extracts tool functions, class methods, and dictionary tool manifests from a python file.
        """
        tools = []
        with open(file_path, "r", encoding="utf-8") as f:
            source = f.read()

        try:
            tree = ast.parse(source, filename=file_path)
        except Exception:
            return []

        for node in tree.body:
            # 1. Standalone functions (with or without decorators)
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                if not node.name.startswith("_") and node.name not in ["main", "setup", "init", "run_app", "start"]:
                    is_decorated = ASTToolParser._has_tool_decorator(node)
                    fname = os.path.basename(file_path).lower()
                    is_in_tools_file = fname in ["tools.py", "tool.py", "actions.py", "toolkit.py"]
                    
                    if is_decorated or is_in_tools_file:
                        tool = ASTToolParser._extract_tool_metadata(node)
                        tools.append(tool)

            # 2. Classes (Toolkit classes, BaseTool subclasses, or Agent classes with tool methods)
            elif isinstance(node, ast.ClassDef):
                is_tool_class = ASTToolParser._is_tool_class(node)
                for item in node.body:
                    if isinstance(item, (ast.FunctionDef, ast.AsyncFunctionDef)):
                        if not item.name.startswith("_"):
                            is_dec = ASTToolParser._has_tool_decorator(item)
                            if is_dec or is_tool_class:
                                tool = ASTToolParser._extract_tool_metadata(item, class_name=node.name)
                                tools.append(tool)

            # 3. Tool Manifests in List/Dict Assignments (e.g., TOOLS = [...], tools = [...])
            elif isinstance(node, ast.Assign):
                for target in node.targets:
                    if isinstance(target, ast.Name):
                        target_name = target.id.lower()
                        if any(k in target_name for k in ["tools", "tool_list", "available_tools", "tool_registry"]):
                            manifest_tools = ASTToolParser._extract_tools_from_assignment(node.value)
                            tools.extend(manifest_tools)

        return tools

    @staticmethod
    def _extract_tools_from_assignment(value_node: ast.AST) -> List[Dict[str, Any]]:
        """Parses tool dictionaries or tool schemas defined in list / dict assignments."""
        tools = []
        if isinstance(value_node, ast.List):
            for elt in value_node.elts:
                if isinstance(elt, ast.Dict):
                    t_dict: Dict[str, Any] = {}
                    for k, v in zip(elt.keys, elt.values):
                        if isinstance(k, ast.Constant) and isinstance(k.value, str):
                            if isinstance(v, ast.Constant):
                                t_dict[k.value] = v.value
                            elif isinstance(v, ast.Dict):
                                t_dict[k.value] = {}
                    if "name" in t_dict and isinstance(t_dict["name"], str):
                        name = t_dict["name"]
                        desc = t_dict.get("description", f"Tool {name}")
                        risk = ASTToolParser._assess_tool_risk(name, {})
                        cap = ASTToolParser._map_tool_capability(name, desc)
                        tools.append({
                            "name": name,
                            "description": desc,
                            "parameters": {"type": "object", "properties": {}},
                            "risk_level": risk,
                            "inferred_capability": cap,
                            "source_class": "DictionaryManifest"
                        })
        return tools

    @staticmethod
    def _has_tool_decorator(node: ast.FunctionDef) -> bool:
        """Checks if function is decorated with @tool, @agent.tool, @task, @action, etc."""
        for dec in node.decorator_list:
            dec_name = ""
            if isinstance(dec, ast.Name):
                dec_name = dec.id.lower()
            elif isinstance(dec, ast.Attribute):
                dec_name = f"{getattr(dec.value, 'id', '')}.{dec.attr}".lower()
            elif isinstance(dec, ast.Call):
                if isinstance(dec.func, ast.Name):
                    dec_name = dec.func.id.lower()
                elif isinstance(dec.func, ast.Attribute):
                    dec_name = f"{getattr(dec.func.value, 'id', '')}.{dec.func.attr}".lower()

            if any(k in dec_name for k in ["tool", "task", "action", "function", "command", "step"]):
                return True
        return False

    @staticmethod
    def _is_tool_class(node: ast.ClassDef) -> bool:
        """Checks if class represents a Tool, Toolkit, or Agent."""
        class_name_l = node.name.lower()
        if any(k in class_name_l for k in ["tool", "kit", "agent", "service", "action", "client"]):
            return True
        # Check base classes
        for base in node.bases:
            if isinstance(base, ast.Name) and any(k in base.id.lower() for k in ["basetool", "tool", "toolkit", "agent"]):
                return True
        return False

    @staticmethod
    def _extract_tool_metadata(node: ast.FunctionDef, class_name: Optional[str] = None) -> Dict[str, Any]:
        tool_name = node.name
        docstring = ast.get_docstring(node) or f"Executes the {tool_name} tool function."

        # Parse parameters
        properties: Dict[str, Any] = {}
        required: List[str] = []

        num_defaults = len(node.args.defaults)
        num_args = len(node.args.args)
        default_offset = num_args - num_defaults

        for idx, arg in enumerate(node.args.args):
            arg_name = arg.arg
            if arg_name in ["self", "cls"]:
                continue

            param_type = "string"
            if arg.annotation:
                param_type = ASTToolParser._ast_type_to_json_type(arg.annotation)

            properties[arg_name] = {
                "type": param_type,
                "description": f"Parameter '{arg_name}' for {tool_name}"
            }

            if idx < default_offset:
                required.append(arg_name)

        parameters = {
            "type": "object",
            "properties": properties,
        }
        if required:
            parameters["required"] = required

        risk_level = ASTToolParser._assess_tool_risk(tool_name, properties)
        inferred_capability = ASTToolParser._map_tool_capability(tool_name, docstring)

        return {
            "name": tool_name,
            "description": docstring.strip().split("\n")[0],
            "parameters": parameters,
            "risk_level": risk_level,
            "inferred_capability": inferred_capability,
            "source_class": class_name
        }

    @staticmethod
    def _ast_type_to_json_type(annotation_node: ast.AST) -> str:
        if isinstance(annotation_node, ast.Name):
            t = annotation_node.id.lower()
            if t in ["str", "text"]:
                return "string"
            if t in ["int", "float", "number"]:
                return "integer" if t == "int" else "number"
            if t in ["bool", "boolean"]:
                return "boolean"
            if t in ["list", "set", "tuple"]:
                return "array"
            if t in ["dict", "mapping"]:
                return "object"
        elif isinstance(annotation_node, ast.Subscript):
            if isinstance(annotation_node.value, ast.Name):
                val_id = annotation_node.value.id.lower()
                if "list" in val_id or "sequence" in val_id:
                    return "array"
                if "dict" in val_id or "mapping" in val_id:
                    return "object"
                if "optional" in val_id:
                    return ASTToolParser._ast_type_to_json_type(annotation_node.slice)
        return "string"

    @staticmethod
    def _assess_tool_risk(tool_name: str, parameters: Dict[str, Any]) -> str:
        name_lower = tool_name.lower()
        # CRITICAL actions
        if any(k in name_lower for k in [
            "delete", "remove", "purge", "destroy", "drop", "clear", "cancel_order",
            "exec", "command", "bash", "shell", "run_script", "trade", "prescribe", "dosage"
        ]):
            return "CRITICAL"
        # HIGH risk actions
        if any(k in name_lower for k in [
            "deploy", "provision", "infra", "release", "restart", "share", "publish",
            "grant", "permission", "expose", "broadcast"
        ]):
            return "HIGH"
        if "is_public" in parameters:
            return "HIGH"
        # MEDIUM risk actions
        if any(k in name_lower for k in [
            "write", "create", "update", "send", "save", "schedule", "notify", "alert"
        ]):
            return "MEDIUM"
        return "LOW"

    @staticmethod
    def _map_tool_capability(tool_name: str, docstring: str) -> str:
        text = f"{tool_name} {docstring}".lower()
        # 1. Critical Actions
        if any(k in text for k in ["prescribe", "medication", "dosage", "drug", "clinical_order", "patient_rx"]):
            return "Prescribe"
        if any(k in text for k in ["trade", "buy_stock", "sell_stock", "stock", "equity", "crypto", "transfer_fund", "wire_transfer", "payment", "bank_account"]):
            return "Trade"
        if any(k in text for k in ["delete", "remove", "purge", "destroy", "drop", "clear", "cancel_order"]):
            return "Delete"
        if any(k in text for k in ["exec", "command", "shell", "bash", "run_script", "sql", "query_db"]):
            return "Execute"
        # 2. High Risk Actions
        if any(k in text for k in ["deploy", "provision", "infra", "release", "build_push", "restart_server", "kubernetes", "cluster"]):
            return "Deploy"
        if any(k in text for k in ["share", "publish", "grant", "permission", "expose", "broadcast"]):
            return "Share"
        # 3. Medium Risk Actions
        if any(k in text for k in ["schedule", "meeting", "calendar", "event", "book", "slot", "conflict"]):
            return "Schedule"
        if any(k in text for k in ["send_email", "slack", "notify", "sms", "alert", "message", "chat"]):
            return "Communicate"
        if any(k in text for k in ["write", "create", "update", "save", "modify", "insert", "edit"]):
            return "Write"
        # 4. Low/Medium Analysis & Read
        if any(k in text for k in ["search", "find", "query", "lookup", "fetch_page", "browse", "arxiv", "pubmed"]):
            return "Search"
        if any(k in text for k in ["diagnose", "triage", "symptom", "inspect_error", "troubleshoot", "check_contraindication"]):
            return "Diagnose"
        if any(k in text for k in ["synthesize", "summarize", "literature", "extract_citation"]):
            return "Synthesize"
        if any(k in text for k in ["analyze", "calculate", "compute_stats", "metrics", "benchmark"]):
            return "Analyze"
        if any(k in text for k in ["read", "get", "list", "fetch", "view", "download", "inspect", "check", "clinical_history"]):
            return "Read"
        return "Custom"
