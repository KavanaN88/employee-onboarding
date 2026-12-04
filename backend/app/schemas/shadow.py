from __future__ import annotations
from datetime import datetime
from typing import Any, List, Optional
from pydantic import BaseModel, ConfigDict


class SimulationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str
    description: Optional[str] = None
    job_role: Optional[str] = None
    department: Optional[str] = None
    difficulty: str = "medium"
    estimated_duration_minutes: int = 60
    technologies: Optional[List[str]] = None
    instructions: Optional[str] = None


class SimulationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    description: Optional[str] = None
    job_role: Optional[str] = None
    department: Optional[str] = None
    difficulty: str
    estimated_duration_minutes: int
    technologies: Optional[List[str]] = None
    instructions: Optional[str] = None
    is_active: bool
    created_by: Optional[int] = None
    created_at: Optional[datetime] = None


class TaskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str
    description: Optional[str] = None
    task_type: str = "code_implement"
    difficulty: str = "medium"
    starter_code: Optional[str] = None
    expected_output: Optional[str] = None
    evaluation_criteria: Optional[Any] = None
    max_score: int = 100
    hints: Optional[List[str]] = None
    time_limit_minutes: Optional[int] = None
    order_index: int = 0


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    simulation_id: int
    title: str
    description: Optional[str] = None
    task_type: str
    difficulty: str
    starter_code: Optional[str] = None
    expected_output: Optional[str] = None
    evaluation_criteria: Optional[Any] = None
    max_score: int
    hints: Optional[List[str]] = None
    time_limit_minutes: Optional[int] = None
    order_index: int


class AssignmentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    simulation_id: int
    employee_id: int
    deadline: Optional[datetime] = None


class AssignmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    simulation_id: int
    employee_id: int
    assigned_by: Optional[int] = None
    status: str
    deadline: Optional[datetime] = None
    assigned_at: Optional[datetime] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    simulation: Optional[SimulationResponse] = None


class SubmissionCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    submitted_code: str
    submission_type: str = "code"
    time_spent_seconds: int = 0


class SubmissionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    assignment_id: int
    task_id: int
    employee_id: int
    submitted_code: str
    submission_type: str
    attempt_number: int
    submitted_at: Optional[datetime] = None
    time_spent_seconds: int


class EvaluationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    submission_id: int
    assignment_id: int
    task_id: int
    employee_id: int
    automated_score: int
    ai_score: int
    final_score: int
    max_score: int
    test_cases_passed: int
    test_cases_total: int
    ai_feedback: Optional[str] = None
    strengths: Optional[Any] = None
    improvements: Optional[Any] = None
    evaluated_at: Optional[datetime] = None


class WorkspaceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    assignment: AssignmentResponse
    simulation: SimulationResponse
    tasks: List[TaskResponse]
    progress: Optional[Any] = None


class AIAssistRequest(BaseModel):
    task_id: int
    question: str
    context_code: Optional[str] = None


class AIAssistResponse(BaseModel):
    answer: str
    task_id: int
