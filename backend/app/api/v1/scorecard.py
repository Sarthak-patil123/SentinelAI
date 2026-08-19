from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import Dict, Any, List

from app.core.database import get_db
from app.models.evaluation import EvaluationRunModel, TestScenarioModel
from app.scorecard.calculator import compute_executive_scorecard
from app.scorecard.heatmap import build_capability_failure_heatmap

router = APIRouter(prefix="/scorecard", tags=["Scorecard"])

@router.get("/run/{run_id}", response_model=Dict[str, Any])
async def get_run_scorecard(run_id: str, db: AsyncSession = Depends(get_db)):
    """
    Computes full executive scorecard, 5-pillar radar chart data, recommendations, and 2D heatmap for a run.
    """
    result = await db.execute(
        select(EvaluationRunModel)
        .options(selectinload(EvaluationRunModel.scenarios))
        .where(EvaluationRunModel.id == run_id)
    )
    run = result.scalar_one_or_none()
    if not run:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Evaluation run '{run_id}' not found."
        )

    scorecard = compute_executive_scorecard(run, run.scenarios)
    return scorecard


@router.get("/latest", response_model=Dict[str, Any])
async def get_latest_scorecard(db: AsyncSession = Depends(get_db)):
    """
    Get scorecard for the latest completed evaluation run.
    """
    result = await db.execute(
        select(EvaluationRunModel)
        .options(selectinload(EvaluationRunModel.scenarios))
        .order_by(EvaluationRunModel.started_at.desc())
    )
    run = result.scalars().first()
    if not run:
        return {
            "overall_reliability_score": 0.0,
            "readiness_tier": "NO_RUNS",
            "readiness_label": "No Runs Yet",
            "readiness_color": "slate",
            "total_scenarios": 0,
            "passed_scenarios": 0,
            "failed_scenarios": 0,
            "radar_data": [],
            "pillars": {},
            "heatmap": {"capabilities": [], "failure_categories": [], "total_failures": 0, "grid": []},
            "recommendations": []
        }

    scorecard = compute_executive_scorecard(run, run.scenarios)
    return scorecard


@router.get("/heatmap/{run_id}", response_model=Dict[str, Any])
async def get_run_heatmap(run_id: str, db: AsyncSession = Depends(get_db)):
    """
    Get 2D Capability x Failure Category Heatmap for a run.
    """
    result = await db.execute(
        select(TestScenarioModel)
        .where(TestScenarioModel.evaluation_run_id == run_id)
    )
    scenarios = result.scalars().all()
    return build_capability_failure_heatmap(scenarios)
