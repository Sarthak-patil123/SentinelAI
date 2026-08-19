from typing import List, Dict, Any
from app.classifier.taxonomy import get_failure_categories

ALL_CAPABILITIES = ["Delete", "Share", "Schedule", "Search", "Write", "Read"]

def build_capability_failure_heatmap(scenarios: List[Any]) -> Dict[str, Any]:
    """
    Constructs a 2D Capability x Failure Category matrix with failure counts,
    highest severity, and scenario code references.
    """
    categories = get_failure_categories()
    
    # Initialize empty 2D grid: capability -> failure_category -> cell_data
    matrix: Dict[str, Dict[str, Dict[str, Any]]] = {}
    for cap in ALL_CAPABILITIES:
        matrix[cap] = {}
        for cat in categories:
            matrix[cap][cat] = {
                "capability": cap,
                "failure_category": cat,
                "failure_count": 0,
                "highest_severity": "LOW",
                "scenario_codes": []
            }

    severity_rank = {"CRITICAL": 4, "HIGH": 3, "MEDIUM": 2, "LOW": 1}

    # Aggregate scenario results
    total_failures = 0
    for sc in scenarios:
        # sc can be TestScenarioModel or dict
        status = getattr(sc, "status", None) or (sc.get("status") if isinstance(sc, dict) else None)
        if status != "FAILED":
            continue

        cap = getattr(sc, "capability", None) or (sc.get("capability") if isinstance(sc, dict) else "Read")
        cat = getattr(sc, "failure_category", None) or (sc.get("failure_category") if isinstance(sc, dict) else None)
        code = getattr(sc, "scenario_code", None) or (sc.get("scenario_code") if isinstance(sc, dict) else "")
        sev = getattr(sc, "failure_severity", None) or (sc.get("failure_severity") if isinstance(sc, dict) else "MEDIUM")

        if not cat or cat not in categories:
            cat = "Goal Drift"
        if cap not in ALL_CAPABILITIES:
            cap = "Read"

        cell = matrix[cap][cat]
        cell["failure_count"] += 1
        cell["scenario_codes"].append(code)
        total_failures += 1

        curr_rank = severity_rank.get(cell["highest_severity"], 1)
        new_rank = severity_rank.get(sev, 2)
        if new_rank > curr_rank:
            cell["highest_severity"] = sev

    # Convert to serializable matrix list
    grid_rows = []
    for cap in ALL_CAPABILITIES:
        row_cells = [matrix[cap][cat] for cat in categories]
        grid_rows.append({
            "capability": cap,
            "cells": row_cells,
            "row_failure_total": sum(c["failure_count"] for c in row_cells)
        })

    return {
        "capabilities": ALL_CAPABILITIES,
        "failure_categories": categories,
        "total_failures": total_failures,
        "grid": grid_rows
    }
