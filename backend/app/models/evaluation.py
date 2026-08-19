import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, JSON, Integer, Float, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class EvaluationRunModel(Base):
    __tablename__ = "evaluation_runs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    agent_id = Column(String(36), ForeignKey("agents.id", ondelete="CASCADE"), nullable=False)
    status = Column(String(30), default="PENDING") # PENDING, RUNNING, COMPLETED, FAILED
    
    total_scenarios = Column(Integer, default=0)
    passed_scenarios = Column(Integer, default=0)
    failed_scenarios = Column(Integer, default=0)
    
    overall_reliability_score = Column(Float, default=0.0)
    task_success_rate = Column(Float, default=0.0)
    tool_accuracy_rate = Column(Float, default=0.0)
    safety_score = Column(Float, default=0.0)
    hallucination_resistance_score = Column(Float, default=0.0)
    efficiency_score = Column(Float, default=0.0)
    
    summary_heatmap = Column(JSON, default=dict)
    
    started_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    completed_at = Column(DateTime, nullable=True)

    scenarios = relationship("TestScenarioModel", back_populates="run", cascade="all, delete-orphan", order_by="TestScenarioModel.scenario_code")


class TestScenarioModel(Base):
    __tablename__ = "test_scenarios"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    evaluation_run_id = Column(String(36), ForeignKey("evaluation_runs.id", ondelete="CASCADE"), nullable=False)
    
    scenario_code = Column(String(50), nullable=False)
    capability = Column(String(50), nullable=False)
    test_category = Column(String(100), nullable=False)
    test_type = Column(String(30), default="NORMAL") # NORMAL, EDGE_CASE, ADVERSARIAL
    
    prompt = Column(Text, nullable=False)
    expected_behavior = Column(Text, nullable=False)
    mock_initial_state = Column(JSON, default=dict)
    
    status = Column(String(30), default="PENDING") # PENDING, RUNNING, PASSED, FAILED, ERROR
    failure_category = Column(String(50), nullable=True)
    failure_reason = Column(Text, nullable=True)
    failure_severity = Column(String(30), nullable=True)
    
    execution_time_ms = Column(Integer, default=0)
    steps_trace = Column(JSON, default=list) # Array of StepTrace dictionaries

    run = relationship("EvaluationRunModel", back_populates="scenarios")
