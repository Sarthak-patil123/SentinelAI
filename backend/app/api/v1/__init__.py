from fastapi import APIRouter
from app.api.v1.agents import router as agents_router
from app.api.v1.linter import router as linter_router
from app.api.v1.evaluations import router as evaluations_router
from app.api.v1.benchmark import router as benchmark_router
from app.api.v1.scorecard import router as scorecard_router

api_router = APIRouter(prefix="/v1")
api_router.include_router(agents_router)
api_router.include_router(linter_router)
api_router.include_router(evaluations_router)
api_router.include_router(benchmark_router)
api_router.include_router(scorecard_router)
