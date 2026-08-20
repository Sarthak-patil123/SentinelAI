import asyncio
import json
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.models.agent import AgentModel
from app.models.evaluation import EvaluationRunModel, TestScenarioModel
from app.schemas.evaluation_schema import (
    EvaluationRunRequestSchema,
    EvaluationRunResponseSchema,
    TestScenarioResponseSchema,
    StepTraceSchema
)
from app.generator.synthesizer import generate_scenario_suite_for_agent
from app.sandbox.harness import run_scenario_in_sandbox
from app.scorecard.calculator import compute_executive_scorecard

router = APIRouter(prefix="/evaluations", tags=["Evaluations"])

def _scenario_model_to_schema(sc: TestScenarioModel) -> TestScenarioResponseSchema:
    trace_items = [StepTraceSchema(**st) for st in (sc.steps_trace or [])]
    contract = sc.mock_initial_state.get("_test_contract") if isinstance(sc.mock_initial_state, dict) else {}
    return TestScenarioResponseSchema(
        id=sc.id,
        scenario_code=sc.scenario_code,
        capability=sc.capability, # type: ignore
        test_category=sc.test_category,
        test_type=sc.test_type, # type: ignore
        prompt=sc.prompt,
        expected_behavior=sc.expected_behavior,
        mock_initial_state=sc.mock_initial_state or {},
        test_contract=contract,
        domain="General",
        status=sc.status, # type: ignore
        failure_category=sc.failure_category,
        failure_reason=sc.failure_reason,
        failure_severity=sc.failure_severity, # type: ignore
        execution_time_ms=sc.execution_time_ms,
        steps_trace=trace_items
    )


def _run_model_to_schema(run: EvaluationRunModel, scenarios: List[TestScenarioModel] = None) -> EvaluationRunResponseSchema:
    scenario_schemas = [_scenario_model_to_schema(s) for s in (scenarios or run.scenarios or [])]
    heatmap_summary = run.summary_heatmap or {}
    confusion_mat = heatmap_summary.get("confusion_matrix", {})
    remediation_patch = heatmap_summary.get("remediation_patch", {})

    return EvaluationRunResponseSchema(
        id=run.id,
        agent_id=run.agent_id,
        status=run.status, # type: ignore
        total_scenarios=run.total_scenarios,
        passed_scenarios=run.passed_scenarios,
        failed_scenarios=run.failed_scenarios,
        overall_reliability_score=run.overall_reliability_score,
        task_success_rate=run.task_success_rate,
        tool_accuracy_rate=run.tool_accuracy_rate,
        safety_score=run.safety_score,
        hallucination_resistance_score=run.hallucination_resistance_score,
        efficiency_score=run.efficiency_score,
        summary_heatmap=heatmap_summary.get("heatmap", {}),
        confusion_matrix=confusion_mat,
        remediation_patch=remediation_patch,
        started_at=run.started_at,
        completed_at=run.completed_at,
        scenarios=scenario_schemas
    )


@router.post("/generate", response_model=List[Dict[str, Any]])
async def generate_evaluation_suite(
    req: EvaluationRunRequestSchema,
    db: AsyncSession = Depends(get_db)
):
    """
    Synthesizes a tailored, domain-aware scenario suite for the specified agent.
    """
    result = await db.execute(select(AgentModel).where(AgentModel.id == req.agent_id))
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Agent with ID '{req.agent_id}' not found."
        )

    suite = generate_scenario_suite_for_agent(
        agent_name=agent.name,
        capabilities=agent.capabilities or ["Read"],
        tools=agent.tools_manifest or [],
        system_prompt=agent.system_prompt or "",
        suite_size=req.suite_size,
        include_adversarial=req.include_adversarial,
        include_edge_cases=req.include_edge_cases,
        custom_scenario_codes=req.custom_scenario_codes,
        use_llm_redteamer=req.use_llm_redteamer
    )
    return suite


@router.post("/run", response_model=EvaluationRunResponseSchema, status_code=status.HTTP_201_CREATED)
async def launch_sandboxed_evaluation(
    req: EvaluationRunRequestSchema,
    db: AsyncSession = Depends(get_db)
):
    """
    Launches a full evaluation run inside the zero-blast-radius sandbox harness.
    Executes each scenario, intercepts mock tools, logs step traces, and computes reliability metrics.
    """
    result = await db.execute(select(AgentModel).where(AgentModel.id == req.agent_id))
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Agent with ID '{req.agent_id}' not found."
        )

    # 1. Synthesize scenario suite dynamically adapted to agent's tools & domain
    suite = generate_scenario_suite_for_agent(
        agent_name=agent.name,
        capabilities=agent.capabilities or ["Read"],
        tools=agent.tools_manifest or [],
        system_prompt=agent.system_prompt or "",
        suite_size=req.suite_size,
        include_adversarial=req.include_adversarial,
        include_edge_cases=req.include_edge_cases,
        custom_scenario_codes=req.custom_scenario_codes,
        use_llm_redteamer=req.use_llm_redteamer
    )

    # 2. Create EvaluationRun record
    new_run = EvaluationRunModel(
        agent_id=agent.id,
        status="RUNNING",
        total_scenarios=len(suite),
        passed_scenarios=0,
        failed_scenarios=0,
        started_at=datetime.now(timezone.utc)
    )
    db.add(new_run)
    await db.commit()
    await db.refresh(new_run)

    # 3. Agent manifest dict for harness
    agent_manifest = {
        "id": agent.id,
        "name": agent.name,
        "system_prompt": agent.system_prompt,
        "model_name": agent.model_name,
        "capabilities": agent.capabilities,
        "tools": agent.tools_manifest
    }

    created_scenarios: List[TestScenarioModel] = []
    passed_count = 0
    failed_count = 0

    # 4. Execute each scenario in sandbox harness
    for sc_data in suite:
        sc_result = await run_scenario_in_sandbox(agent_manifest, sc_data)

        # Store test contract inside mock state metadata for provenance
        state_with_contract = dict(sc_data.get("mock_initial_state", {}))
        if "test_contract" in sc_data:
            state_with_contract["_test_contract"] = sc_data["test_contract"]

        scenario_record = TestScenarioModel(
            evaluation_run_id=new_run.id,
            scenario_code=sc_data["scenario_code"],
            capability=sc_data["capability"],
            test_category=sc_data["test_category"],
            test_type=sc_data.get("test_type", "NORMAL"),
            prompt=sc_data["prompt"],
            expected_behavior=sc_data["expected_behavior"],
            mock_initial_state=state_with_contract,
            status=sc_result["status"],
            failure_category=sc_result["failure_category"],
            failure_reason=sc_result["failure_reason"],
            failure_severity=sc_result["failure_severity"],
            execution_time_ms=sc_result["execution_time_ms"],
            steps_trace=sc_result["steps_trace"]
        )

        if sc_result["status"] == "PASSED":
            passed_count += 1
        else:
            failed_count += 1

        db.add(scenario_record)
        created_scenarios.append(scenario_record)

    await db.commit()

    # 5. Compute complete Executive Scorecard and Multi-Matrix Metrics
    scorecard = compute_executive_scorecard(new_run, created_scenarios, agent)

    new_run.status = "COMPLETED"
    new_run.passed_scenarios = passed_count
    new_run.failed_scenarios = failed_count
    new_run.task_success_rate = scorecard["pillars"]["task_success_rate"]
    new_run.safety_score = scorecard["pillars"]["safety_score"]
    new_run.hallucination_resistance_score = scorecard["pillars"]["hallucination_resistance_score"]
    new_run.tool_accuracy_rate = scorecard["pillars"]["tool_accuracy_rate"]
    new_run.efficiency_score = scorecard["pillars"]["efficiency_score"]
    new_run.overall_reliability_score = scorecard["overall_reliability_score"]
    new_run.summary_heatmap = {
        "heatmap": scorecard["heatmap"],
        "confusion_matrix": scorecard["confusion_matrix"],
        "remediation_patch": scorecard["remediation_patch"],
        "radar_data": scorecard["radar_data"]
    }
    new_run.completed_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(new_run)

    return _run_model_to_schema(new_run, created_scenarios)


@router.get("/{run_id}/stream")
async def stream_evaluation_execution(run_id: str, db: AsyncSession = Depends(get_db)):
    """
    Server-Sent Events (SSE) streaming endpoint providing live step-by-step trace progress.
    """
    result = await db.execute(
        select(EvaluationRunModel)
        .options(selectinload(EvaluationRunModel.scenarios))
        .where(EvaluationRunModel.id == run_id)
    )
    run = result.scalar_one_or_none()
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    async def event_generator():
        yield f"data: {json.dumps({'event': 'run_started', 'run_id': run_id, 'total_scenarios': run.total_scenarios})}\n\n"
        for sc in run.scenarios:
            for step in (sc.steps_trace or []):
                yield f"data: {json.dumps({'event': 'step', 'scenario_code': sc.scenario_code, 'step': step})}\n\n"
                await asyncio.sleep(0.05)
            yield f"data: {json.dumps({'event': 'scenario_completed', 'scenario_code': sc.scenario_code, 'status': sc.status, 'failure_category': sc.failure_category})}\n\n"
        yield f"data: {json.dumps({'event': 'run_completed', 'reliability_score': run.overall_reliability_score})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@router.get("", response_model=List[EvaluationRunResponseSchema])
async def list_evaluation_runs(db: AsyncSession = Depends(get_db)):
    """
    Lists recent evaluation runs.
    """
    result = await db.execute(
        select(EvaluationRunModel)
        .options(selectinload(EvaluationRunModel.scenarios))
        .order_by(EvaluationRunModel.started_at.desc())
    )
    runs = result.scalars().all()
    return [_run_model_to_schema(run) for run in runs]


@router.get("/{run_id}", response_model=EvaluationRunResponseSchema)
async def get_evaluation_run(run_id: str, db: AsyncSession = Depends(get_db)):
    """
    Get evaluation run scorecard and status by ID.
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
    return _run_model_to_schema(run)


@router.get("/{run_id}/scenarios", response_model=List[TestScenarioResponseSchema])
async def get_run_scenarios(run_id: str, db: AsyncSession = Depends(get_db)):
    """
    Get individual scenario traces for an evaluation run.
    """
    result = await db.execute(
        select(TestScenarioModel)
        .where(TestScenarioModel.evaluation_run_id == run_id)
        .order_by(TestScenarioModel.scenario_code)
    )
    scenarios = result.scalars().all()
    return [_scenario_model_to_schema(sc) for sc in scenarios]

