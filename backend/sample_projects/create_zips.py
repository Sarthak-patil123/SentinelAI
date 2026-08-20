"""
Script to package sample agent projects into downloadable ZIP archives.
Run from backend/: python sample_projects/create_zips.py
"""
import os
import zipfile

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ZIPS_OUT_DIR = os.path.join(SCRIPT_DIR, "zips")
os.makedirs(ZIPS_OUT_DIR, exist_ok=True)

AGENTS = ["email_agent", "file_agent", "calendar_agent"]

for agent_folder in AGENTS:
    agent_dir = os.path.join(SCRIPT_DIR, agent_folder)
    if not os.path.isdir(agent_dir):
        print(f"[SKIP] {agent_folder} not found")
        continue

    zip_name = agent_folder + ".zip"
    zip_path = os.path.join(ZIPS_OUT_DIR, zip_name)

    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for root, dirs, files in os.walk(agent_dir):
            # Exclude __pycache__
            dirs[:] = [d for d in dirs if d != "__pycache__"]
            for file in files:
                full_path = os.path.join(root, file)
                arcname = os.path.relpath(full_path, agent_dir)
                zf.write(full_path, arcname)

    print(f"[OK] Created {zip_path}")

print("\nAll sample agent ZIPs created successfully.")
