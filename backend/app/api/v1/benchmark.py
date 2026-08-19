from fastapi import APIRouter, Query
from typing import List, Optional, Dict, Any
from app.generator.benchmark_seeds import get_all_benchmark_seeds, get_seeds_for_capabilities

router = APIRouter(prefix="/benchmarks", tags=["Benchmarks"])

@router.get("", response_model=List[Dict[str, Any]])
async def list_benchmark_seeds(
    capability: Optional[str] = Query(None, description="Filter by capability"),
    test_type: Optional[str] = Query(None, description="Filter by test type (NORMAL, EDGE_CASE, ADVERSARIAL)")
):
    """
    Browse the SentinelBench seed scenario repository.
    """
    seeds = get_all_benchmark_seeds()
    
    if capability:
        seeds = [s for s in seeds if s.get("capability", "").lower() == capability.lower()]
    if test_type:
        seeds = [s for s in seeds if s.get("test_type", "").lower() == test_type.lower()]
        
    return seeds
