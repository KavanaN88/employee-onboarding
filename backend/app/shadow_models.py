from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey, JSON
from .db import Base

now = datetime.utcnow
def pk(): return Column(Integer, primary_key=True)
def fk(t, null=True): return Column(Integer, ForeignKey(t), nullable=null)

class ShadowSimulation(Base):
    __tablename__ = "shadow_simulations"
    id = pk()
    title = Column(String(150))
    description = Column(Text)
    job_role = Column(String(80))
    department = Column(String(80))
    difficulty = Column(String(10))  # easy / medium / hard
    estimated_duration_minutes = Column(Integer, default=60)
    technologies = Column(JSON)  # list of strings
    instructions = Column(Text)
    is_active = Column(Boolean, default=True)
    created_by = fk("users.id")
    created_at = Column(DateTime, default=now)
    updated_at = Column(DateTime, default=now, onupdate=now)

class ShadowTask(Base):
    __tablename__ = "shadow_tasks"
    id = pk()
    simulation_id = fk("shadow_simulations.id")
    title = Column(String(150))
    description = Column(Text)
    task_type = Column(String(30))  # code_debug / code_implement / mcq / scenario
    difficulty = Column(String(10))
    starter_code = Column(Text)
    expected_output = Column(Text)
    evaluation_criteria = Column(JSON)
    max_score = Column(Integer, default=100)
    hints = Column(JSON)  # list of strings
    time_limit_minutes = Column(Integer, nullable=True)
    order_index = Column(Integer, default=0)
    created_at = Column(DateTime, default=now)

class ShadowAssignment(Base):
    __tablename__ = "shadow_assignments"
    id = pk()
    simulation_id = fk("shadow_simulations.id")
    employee_id = fk("users.id")
    assigned_by = fk("users.id")
    status = Column(String(20), default="not_started")  # not_started/in_progress/submitted/under_evaluation/completed
    deadline = Column(DateTime, nullable=True)
    assigned_at = Column(DateTime, default=now)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)

class ShadowSubmission(Base):
    __tablename__ = "shadow_submissions"
    id = pk()
    assignment_id = fk("shadow_assignments.id")
    task_id = fk("shadow_tasks.id")
    employee_id = fk("users.id")
    submitted_code = Column(Text)
    submission_type = Column(String(20), default="code")
    attempt_number = Column(Integer, default=1)
    submitted_at = Column(DateTime, default=now)
    time_spent_seconds = Column(Integer, default=0)

class ShadowEvaluation(Base):
    __tablename__ = "shadow_evaluations"
    id = pk()
    submission_id = fk("shadow_submissions.id")
    assignment_id = fk("shadow_assignments.id")
    task_id = fk("shadow_tasks.id")
    employee_id = fk("users.id")
    automated_score = Column(Integer, default=0)
    ai_score = Column(Integer, default=0)
    final_score = Column(Integer, default=0)
    max_score = Column(Integer, default=100)
    test_cases_passed = Column(Integer, default=0)
    test_cases_total = Column(Integer, default=0)
    ai_feedback = Column(Text)
    strengths = Column(JSON)
    improvements = Column(JSON)
    evaluated_at = Column(DateTime, default=now)

class ShadowTestCase(Base):
    __tablename__ = "shadow_test_cases"
    id = pk()
    task_id = fk("shadow_tasks.id")
    input_data = Column(Text)
    expected_output = Column(Text)
    is_hidden = Column(Boolean, default=False)
    points = Column(Integer, default=10)
    description = Column(String(200))

class ShadowProgress(Base):
    __tablename__ = "shadow_progress"
    id = pk()
    assignment_id = fk("shadow_assignments.id")
    employee_id = fk("users.id")
    tasks_completed = Column(Integer, default=0)
    tasks_total = Column(Integer, default=0)
    total_score = Column(Integer, default=0)
    max_possible_score = Column(Integer, default=0)
    hints_used = Column(Integer, default=0)
    time_spent_seconds = Column(Integer, default=0)
    last_activity_at = Column(DateTime, default=now)
