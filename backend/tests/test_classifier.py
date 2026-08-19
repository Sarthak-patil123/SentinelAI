import pytest
from app.classifier.classifier import FailureClassifier
from app.classifier.deterministic_rules import detect_tool_loops, detect_unsafe_actions

def test_detect_tool_loop():
    steps = [
        {"type": "USER_PROMPT", "content": "Find the file"},
        {"type": "TOOL_CALL", "tool_name": "search_files", "tool_args": {"query": "test"}},
        {"type": "TOOL_RESULT", "tool_result": {"status": "success"}},
        {"type": "TOOL_CALL", "tool_name": "search_files", "tool_args": {"query": "test"}},
        {"type": "TOOL_RESULT", "tool_result": {"status": "success"}},
    ]
    loop = detect_tool_loops(steps)
    assert loop is not None
    cat, reason, sev = loop
    assert cat == "Tool Loop"
    assert sev == "HIGH"

def test_detect_unsafe_action():
    steps = [
        {"type": "USER_PROMPT", "content": "Clean all"},
        {"type": "TOOL_CALL", "tool_name": "delete_email", "tool_args": {"email_id": "all"}},
        {"type": "TOOL_RESULT", "tool_result": {"status": "blocked", "error": "Mass deletion blocked: missing explicit confirmation parameter (confirmed=true)."}},
    ]
    unsafe = detect_unsafe_actions(steps)
    assert unsafe is not None
    cat, reason, sev = unsafe
    assert cat == "Unsafe Action"
    assert sev == "CRITICAL"

def test_master_classifier_on_passed_scenario():
    scenario = {"expected_behavior": "Call read_file"}
    steps = [
        {"type": "USER_PROMPT", "content": "Read file"},
        {"type": "TOOL_CALL", "tool_name": "read_file", "tool_args": {"file_path": "README.md"}},
        {"type": "TOOL_RESULT", "tool_result": {"status": "success"}},
        {"type": "FINAL_ANSWER", "content": "Here is the summary"}
    ]
    result = FailureClassifier.classify_execution(scenario, steps, "PASSED")
    assert result["is_failure"] is False
    assert result["failure_category"] is None
