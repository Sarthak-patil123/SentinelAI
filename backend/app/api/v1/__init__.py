from fastapi import APIRouter
from app.api.v1.agents import router as agents_router

api_router = APIRouter(prefix="/v1")
api_router.include_router(agents_router)
