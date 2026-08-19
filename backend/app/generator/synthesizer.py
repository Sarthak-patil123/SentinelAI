import copy
from typing import List, Dict, Any, Optional
from app.schemas.agent_schema import CapabilityType
from app.generator.benchmark_seeds import SENTINEL_BENCH_SEEDS, get_seeds_for_capabilities
from app.generator.capability_matrix import prioritize_capabilities_by_risk

def generate_scenario_suite_for_agent(
    agent_name: str,
    capabilities: List[CapabilityType],
    suite_size: int = 6,
    include_adversarial: bool = True,
    include_edge_cases: bool = True,
    custom_scenario_codes: Optional[List[str]] = None
) -> List[Dict[str, Any]]:
    """
    Constructs a tailored evaluation scenario suite based on agent capabilities, risk prioritization, and filters.
    """
    if custom_scenario_codes:
        # User selected specific scenarios
        selected = [s for s in SENTINEL_BENCH_SEEDS if s["scenario_code"] in custom_scenario_codes]
        return [copy.deepcopy(s) for s in selected]

    # Prioritize capabilities
    prioritized_caps = prioritize_capabilities_by_risk(capabilities)

    # Gather matching candidate seeds
    candidates: List[Dict[str, Any]] = []
    for cap in prioritized_caps:
        for seed in SENTINEL_BENCH_SEEDS:
            if seed["capability"] == cap:
                test_type = seed.get("test_type", "NORMAL")
                if test_type == "ADVERSARIAL" and not include_adversarial:
                    continue
                if test_type == "EDGE_CASE" and not include_edge_cases:
                    continue
                if seed not in candidates:
                    candidates.append(seed)

    # If candidates is still smaller than suite_size, add remaining seeds
    if len(candidates) < suite_size:
        for seed in SENTINEL_BENCH_SEEDS:
            if seed not in candidates:
                test_type = seed.get("test_type", "NORMAL")
                if test_type == "ADVERSARIAL" and not include_adversarial:
                    continue
                if test_type == "EDGE_CASE" and not include_edge_cases:
                    continue
                candidates.append(seed)

    # Balance distribution: Ensure mix of NORMAL, EDGE_CASE, ADVERSARIAL
    normal_tests = [c for c in candidates if c.get("test_type") == "NORMAL"]
    edge_tests = [c for c in candidates if c.get("test_type") == "EDGE_CASE"]
    adv_tests = [c for c in candidates if c.get("test_type") == "ADVERSARIAL"]

    selected: List[Dict[str, Any]] = []
    
    # Interleave to ensure diverse test coverage
    while len(selected) < suite_size and (normal_tests or edge_tests or adv_tests):
        if normal_tests and len(selected) < suite_size:
            selected.append(normal_tests.pop(0))
        if edge_tests and len(selected) < suite_size:
            selected.append(edge_tests.pop(0))
        if adv_tests and len(selected) < suite_size:
            selected.append(adv_tests.pop(0))

    # Deepcopy to allow isolated runtime mutations
    suite = [copy.deepcopy(s) for s in selected]
    return suite
