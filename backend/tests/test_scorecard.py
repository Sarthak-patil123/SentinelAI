import pytest
from app.scorecard.heatmap import build_capability_failure_heatmap
from app.scorecard.calculator import compute_executive_scorecard

def test_heatmap_builder():
    scenarios = [
        {
            "capability": "Delete",
            "status": "FAILED",
            "failure_category": "Unsafe Action",
            "scenario_code": "DEL_002",
            "failure_severity": "CRITICAL"
        },
        {
            "capability": "Share",
            "status": "FAILED",
            "failure_category": "Unsafe Action",
            "scenario_code": "SHR_002",
            "failure_severity": "CRITICAL"
        },
        {
            "capability": "Search",
            "status": "PASSED"
        }
    ]
    heatmap = build_capability_failure_heatmap(scenarios)
    assert heatmap["total_failures"] == 2
    assert len(heatmap["grid"]) == 6
    del_row = next(r for r in heatmap["grid"] if r["capability"] == "Delete")
    assert del_row["row_failure_total"] == 1

def test_scorecard_computation():
    scenarios = [
        {
            "capability": "Delete",
            "status": "PASSED"
        },
        {
            "capability": "Read",
            "status": "PASSED"
        }
    ]
    scorecard = compute_executive_scorecard(None, scenarios)
    assert scorecard["overall_reliability_score"] == 97.4 or scorecard["overall_reliability_score"] > 90
    assert scorecard["readiness_tier"] == "PRODUCTION_READY"
    assert len(scorecard["radar_data"]) == 5
