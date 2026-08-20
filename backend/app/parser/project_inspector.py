import os
import zipfile
import shutil
import uuid
from typing import List, Dict, Any, Tuple
from pathlib import Path

UPLOAD_BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "uploads"))
EXTRACTED_BASE_DIR = os.path.join(UPLOAD_BASE_DIR, "extracted")
ZIPS_BASE_DIR = os.path.join(UPLOAD_BASE_DIR, "zips")

os.makedirs(EXTRACTED_BASE_DIR, exist_ok=True)
os.makedirs(ZIPS_BASE_DIR, exist_ok=True)

class ProjectInspector:
    """
    Handles safe extraction of uploaded ZIP files and file structure discovery.
    """
    @staticmethod
    def extract_zip(zip_bytes: bytes, original_filename: str) -> Tuple[str, str, str]:
        """
        Saves the zip archive and extracts its contents into an isolated folder.
        Returns: (agent_id, zip_path, extract_dir)
        """
        agent_id = str(uuid.uuid4())
        safe_filename = f"{agent_id}_{original_filename}"
        zip_path = os.path.join(ZIPS_BASE_DIR, safe_filename)

        with open(zip_path, "wb") as f:
            f.write(zip_bytes)

        extract_dir = os.path.join(EXTRACTED_BASE_DIR, agent_id)
        os.makedirs(extract_dir, exist_ok=True)

        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            # Security check: prevent zip slip / path traversal
            for member in zip_ref.namelist():
                filename = os.path.basename(member)
                if not filename:
                    continue # directory
                target_path = os.path.abspath(os.path.join(extract_dir, member))
                if not target_path.startswith(os.path.abspath(extract_dir)):
                    raise ValueError(f"Zip archive contains unsafe relative path: {member}")
            
            zip_ref.extractall(extract_dir)

        # Handle nested single directory if zipped folder
        extracted_items = os.listdir(extract_dir)
        if len(extracted_items) == 1 and os.path.isdir(os.path.join(extract_dir, extracted_items[0])):
            nested_dir = os.path.join(extract_dir, extracted_items[0])
            for item in os.listdir(nested_dir):
                shutil.move(os.path.join(nested_dir, item), os.path.join(extract_dir, item))
            os.rmdir(nested_dir)

        return agent_id, zip_path, extract_dir

    @staticmethod
    def scan_files(project_dir: str) -> List[Dict[str, Any]]:
        """
        Recursively scans the extracted project and returns file metadata.
        """
        detected_files = []
        base_path = Path(project_dir)

        for p in base_path.rglob("*"):
            if p.is_file() and not p.name.startswith(".") and "__pycache__" not in str(p):
                rel_path = str(p.relative_to(base_path)).replace("\\", "/")
                size_bytes = p.stat().st_size
                detected_files.append({
                    "relative_path": rel_path,
                    "filename": p.name,
                    "size_bytes": size_bytes,
                    "extension": p.suffix,
                    "category": ProjectInspector._categorize_file(p.name)
                })

        return detected_files

    @staticmethod
    def _categorize_file(filename: str) -> str:
        fn_lower = filename.lower()
        if fn_lower == "agent.py" or "agent" in fn_lower:
            return "AGENT_ENTRY"
        if fn_lower == "tools.py" or "tool" in fn_lower:
            return "TOOLS"
        if fn_lower in ["config.yaml", "config.yml", "agent.yaml"]:
            return "CONFIG"
        if fn_lower == "prompts.py" or "prompt" in fn_lower:
            return "PROMPTS"
        if fn_lower == "requirements.txt":
            return "DEPENDENCIES"
        if fn_lower.endswith(".py"):
            return "PYTHON_MODULE"
        return "RESOURCE"
