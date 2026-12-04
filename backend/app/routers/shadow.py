"""Project Shadow Mode — all endpoints."""
import os
import subprocess
import sys
import tempfile
from datetime import datetime
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import current_user, require
from .. import models as m
from .. import shadow_models as sm
from ..schemas.shadow import (
    AIAssistRequest,
    AIAssistResponse,
    AssignmentCreate,
    AssignmentResponse,
    EvaluationResponse,
    SimulationCreate,
    SimulationResponse,
    SubmissionCreate,
    TaskCreate,
    TaskResponse,
    WorkspaceResponse,
)

router = APIRouter(tags=["shadow"])


# ─── helpers ────────────────────────────────────────────────────────────────

def run_code_safely(code: str, input_data: str, timeout: int = 5) -> dict:
    with tempfile.NamedTemporaryFile(mode="w", suffix=".py", delete=False) as f:
        f.write(code)
        fname = f.name
    try:
        result = subprocess.run(
            [sys.executable, fname],
            input=input_data,
            capture_output=True,
            text=True,
            timeout=timeout,
        )
        return {"stdout": result.stdout, "stderr": result.stderr, "exit_code": result.returncode}
    except subprocess.TimeoutExpired:
        return {"stdout": "", "stderr": "Execution timed out (5s limit)", "exit_code": -1}
    finally:
        os.unlink(fname)


def _sim_response(s: sm.ShadowSimulation) -> SimulationResponse:
    return SimulationResponse.model_validate(s)


def _task_response(t: sm.ShadowTask) -> TaskResponse:
    return TaskResponse.model_validate(t)


def _assignment_response(a: sm.ShadowAssignment, db: Session) -> AssignmentResponse:
    sim = db.get(sm.ShadowSimulation, a.simulation_id)
    data = AssignmentResponse.model_validate(a)
    if sim:
        data.simulation = SimulationResponse.model_validate(sim)
    return data


def _get_or_404(db: Session, model, pk: int, name: str = "Resource"):
    obj = db.get(model, pk)
    if not obj:
        raise HTTPException(404, f"{name} not found")
    return obj


# ─── Admin / HR endpoints ─────────────────────────────────────────────────

@router.get("/simulations", response_model=List[SimulationResponse])
def list_simulations(
    db: Session = Depends(get_db),
    _: m.User = Depends(require("hr")),
):
    sims = db.query(sm.ShadowSimulation).filter_by(is_active=True).all()
    return [SimulationResponse.model_validate(s) for s in sims]


@router.post("/simulations", response_model=SimulationResponse)
def create_simulation(
    body: SimulationCreate,
    db: Session = Depends(get_db),
    user: m.User = Depends(require("hr")),
):
    sim = sm.ShadowSimulation(**body.model_dump(), created_by=user.id)
    db.add(sim)
    db.commit()
    db.refresh(sim)
    return SimulationResponse.model_validate(sim)


@router.put("/simulations/{sim_id}", response_model=SimulationResponse)
def update_simulation(
    sim_id: int,
    body: SimulationCreate,
    db: Session = Depends(get_db),
    _: m.User = Depends(require("hr")),
):
    sim = _get_or_404(db, sm.ShadowSimulation, sim_id, "Simulation")
    for k, v in body.model_dump(exclude_unset=True).items():
        setattr(sim, k, v)
    sim.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(sim)
    return SimulationResponse.model_validate(sim)


@router.delete("/simulations/{sim_id}")
def delete_simulation(
    sim_id: int,
    db: Session = Depends(get_db),
    _: m.User = Depends(require("hr")),
):
    sim = _get_or_404(db, sm.ShadowSimulation, sim_id, "Simulation")
    sim.is_active = False
    db.commit()
    return {"ok": True}


@router.post("/simulations/{sim_id}/tasks", response_model=TaskResponse)
def create_task(
    sim_id: int,
    body: TaskCreate,
    db: Session = Depends(get_db),
    _: m.User = Depends(require("hr")),
):
    _get_or_404(db, sm.ShadowSimulation, sim_id, "Simulation")
    task = sm.ShadowTask(**body.model_dump(), simulation_id=sim_id)
    db.add(task)
    db.commit()
    db.refresh(task)
    return TaskResponse.model_validate(task)


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    body: TaskCreate,
    db: Session = Depends(get_db),
    _: m.User = Depends(require("hr")),
):
    task = _get_or_404(db, sm.ShadowTask, task_id, "Task")
    for k, v in body.model_dump(exclude_unset=True).items():
        setattr(task, k, v)
    db.commit()
    db.refresh(task)
    return TaskResponse.model_validate(task)


@router.post("/assignments", response_model=AssignmentResponse)
def create_assignment(
    body: AssignmentCreate,
    db: Session = Depends(get_db),
    user: m.User = Depends(require("hr")),
):
    assignment = sm.ShadowAssignment(
        simulation_id=body.simulation_id,
        employee_id=body.employee_id,
        assigned_by=user.id,
        deadline=body.deadline,
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    return _assignment_response(assignment, db)


@router.get("/assignments", response_model=List[AssignmentResponse])
def list_assignments(
    db: Session = Depends(get_db),
    _: m.User = Depends(require("hr")),
):
    assignments = db.query(sm.ShadowAssignment).all()
    return [_assignment_response(a, db) for a in assignments]


@router.get("/analytics")
def get_analytics(
    db: Session = Depends(get_db),
    _: m.User = Depends(require("hr")),
):
    total_sims = db.query(sm.ShadowSimulation).filter_by(is_active=True).count()
    total_assignments = db.query(sm.ShadowAssignment).count()
    completed = db.query(sm.ShadowAssignment).filter_by(status="completed").count()

    evals = db.query(sm.ShadowEvaluation).all()
    avg_score = 0
    if evals:
        scores = [e.final_score for e in evals]
        avg_score = round(sum(scores) / len(scores), 1)

    # top performers: group by employee, avg final_score
    from sqlalchemy import func
    rows = (
        db.query(sm.ShadowEvaluation.employee_id, func.avg(sm.ShadowEvaluation.final_score).label("avg"))
        .group_by(sm.ShadowEvaluation.employee_id)
        .order_by(func.avg(sm.ShadowEvaluation.final_score).desc())
        .limit(5)
        .all()
    )
    top_performers = []
    for row in rows:
        u = db.get(m.User, row.employee_id)
        top_performers.append({
            "employee_id": row.employee_id,
            "name": u.name if u else "Unknown",
            "avg_score": round(float(row.avg), 1),
        })

    return {
        "total_simulations": total_sims,
        "total_assignments": total_assignments,
        "completed_assignments": completed,
        "avg_score": avg_score,
        "top_performers": top_performers,
    }


# ─── Employee endpoints ───────────────────────────────────────────────────

@router.get("/my-assignments", response_model=List[AssignmentResponse])
def my_assignments(
    db: Session = Depends(get_db),
    user: m.User = Depends(current_user),
):
    assignments = db.query(sm.ShadowAssignment).filter_by(employee_id=user.id).all()
    return [_assignment_response(a, db) for a in assignments]


@router.get("/assignments/{assignment_id}", response_model=AssignmentResponse)
def get_assignment(
    assignment_id: int,
    db: Session = Depends(get_db),
    user: m.User = Depends(current_user),
):
    assignment = _get_or_404(db, sm.ShadowAssignment, assignment_id, "Assignment")
    if assignment.employee_id != user.id and user.role != "hr":
        raise HTTPException(403, "Access denied")
    return _assignment_response(assignment, db)


@router.post("/assignments/{assignment_id}/start")
def start_assignment(
    assignment_id: int,
    db: Session = Depends(get_db),
    user: m.User = Depends(current_user),
):
    assignment = _get_or_404(db, sm.ShadowAssignment, assignment_id, "Assignment")
    if assignment.employee_id != user.id:
        raise HTTPException(403, "Access denied")
    if assignment.status == "not_started":
        assignment.status = "in_progress"
        assignment.started_at = datetime.utcnow()
        db.commit()

        # count tasks for this simulation
        task_count = db.query(sm.ShadowTask).filter_by(simulation_id=assignment.simulation_id).count()

        # create progress row if not exists
        existing = db.query(sm.ShadowProgress).filter_by(assignment_id=assignment_id).first()
        if not existing:
            progress = sm.ShadowProgress(
                assignment_id=assignment_id,
                employee_id=user.id,
                tasks_total=task_count,
                max_possible_score=task_count * 100,
            )
            db.add(progress)
            db.commit()

    return {"ok": True, "status": assignment.status}


@router.get("/workspace/{assignment_id}", response_model=WorkspaceResponse)
def get_workspace(
    assignment_id: int,
    db: Session = Depends(get_db),
    user: m.User = Depends(current_user),
):
    assignment = _get_or_404(db, sm.ShadowAssignment, assignment_id, "Assignment")
    if assignment.employee_id != user.id and user.role != "hr":
        raise HTTPException(403, "Access denied")

    sim = _get_or_404(db, sm.ShadowSimulation, assignment.simulation_id, "Simulation")
    tasks = (
        db.query(sm.ShadowTask)
        .filter_by(simulation_id=sim.id)
        .order_by(sm.ShadowTask.order_index)
        .all()
    )
    progress = db.query(sm.ShadowProgress).filter_by(assignment_id=assignment_id).first()

    progress_data = None
    if progress:
        progress_data = {
            "tasks_completed": progress.tasks_completed,
            "tasks_total": progress.tasks_total,
            "total_score": progress.total_score,
            "max_possible_score": progress.max_possible_score,
            "hints_used": progress.hints_used,
            "time_spent_seconds": progress.time_spent_seconds,
        }

    return WorkspaceResponse(
        assignment=_assignment_response(assignment, db),
        simulation=SimulationResponse.model_validate(sim),
        tasks=[TaskResponse.model_validate(t) for t in tasks],
        progress=progress_data,
    )


@router.get("/workspace/{assignment_id}/task/{task_id}")
def get_workspace_task(
    assignment_id: int,
    task_id: int,
    db: Session = Depends(get_db),
    user: m.User = Depends(current_user),
):
    assignment = _get_or_404(db, sm.ShadowAssignment, assignment_id, "Assignment")
    if assignment.employee_id != user.id and user.role != "hr":
        raise HTTPException(403, "Access denied")

    task = _get_or_404(db, sm.ShadowTask, task_id, "Task")
    visible_tests = (
        db.query(sm.ShadowTestCase)
        .filter_by(task_id=task_id, is_hidden=False)
        .all()
    )
    test_cases = [
        {
            "id": tc.id,
            "description": tc.description,
            "input_data": tc.input_data,
            "expected_output": tc.expected_output,
            "points": tc.points,
        }
        for tc in visible_tests
    ]
    return {**TaskResponse.model_validate(task).model_dump(), "test_cases": test_cases}


@router.post("/workspace/{assignment_id}/task/{task_id}/submit", response_model=EvaluationResponse)
def submit_task(
    assignment_id: int,
    task_id: int,
    body: SubmissionCreate,
    db: Session = Depends(get_db),
    user: m.User = Depends(current_user),
):
    assignment = _get_or_404(db, sm.ShadowAssignment, assignment_id, "Assignment")
    if assignment.employee_id != user.id:
        raise HTTPException(403, "Access denied")

    task = _get_or_404(db, sm.ShadowTask, task_id, "Task")

    # count attempt number
    prev_attempts = (
        db.query(sm.ShadowSubmission)
        .filter_by(assignment_id=assignment_id, task_id=task_id, employee_id=user.id)
        .count()
    )

    submission = sm.ShadowSubmission(
        assignment_id=assignment_id,
        task_id=task_id,
        employee_id=user.id,
        submitted_code=body.submitted_code,
        submission_type=body.submission_type,
        attempt_number=prev_attempts + 1,
        time_spent_seconds=body.time_spent_seconds,
    )
    db.add(submission)
    db.commit()
    db.refresh(submission)

    # run all test cases
    test_cases = db.query(sm.ShadowTestCase).filter_by(task_id=task_id).all()
    passed = 0
    total = len(test_cases)

    for tc in test_cases:
        result = run_code_safely(body.submitted_code, tc.input_data or "")
        actual = result["stdout"].strip()
        expected = (tc.expected_output or "").strip()
        if actual == expected:
            passed += 1

    automated_score = int((passed / total) * task.max_score) if total > 0 else task.max_score

    # generate AI feedback
    ai_feedback, strengths, improvements = _generate_ai_feedback(
        task=task,
        code=body.submitted_code,
        passed=passed,
        total=total,
        score=automated_score,
    )

    evaluation = sm.ShadowEvaluation(
        submission_id=submission.id,
        assignment_id=assignment_id,
        task_id=task_id,
        employee_id=user.id,
        automated_score=automated_score,
        ai_score=automated_score,
        final_score=automated_score,
        max_score=task.max_score,
        test_cases_passed=passed,
        test_cases_total=total,
        ai_feedback=ai_feedback,
        strengths=strengths,
        improvements=improvements,
    )
    db.add(evaluation)
    db.commit()
    db.refresh(evaluation)

    # update progress
    progress = db.query(sm.ShadowProgress).filter_by(assignment_id=assignment_id).first()
    if progress:
        progress.total_score += automated_score
        progress.time_spent_seconds += body.time_spent_seconds
        progress.last_activity_at = datetime.utcnow()
        # count unique completed tasks
        unique_tasks = (
            db.query(sm.ShadowSubmission.task_id)
            .filter_by(assignment_id=assignment_id, employee_id=user.id)
            .distinct()
            .count()
        )
        progress.tasks_completed = unique_tasks
        db.commit()

    # check if all tasks done
    task_count = db.query(sm.ShadowTask).filter_by(simulation_id=assignment.simulation_id).count()
    submitted_count = (
        db.query(sm.ShadowSubmission.task_id)
        .filter_by(assignment_id=assignment_id, employee_id=user.id)
        .distinct()
        .count()
    )
    if submitted_count >= task_count:
        assignment.status = "completed"
        assignment.completed_at = datetime.utcnow()
        db.commit()

    return EvaluationResponse.model_validate(evaluation)


@router.post("/workspace/{assignment_id}/task/{task_id}/run-tests")
def run_tests(
    assignment_id: int,
    task_id: int,
    body: Dict[str, Any],
    db: Session = Depends(get_db),
    user: m.User = Depends(current_user),
):
    assignment = _get_or_404(db, sm.ShadowAssignment, assignment_id, "Assignment")
    if assignment.employee_id != user.id and user.role != "hr":
        raise HTTPException(403, "Access denied")

    code = body.get("code", "")
    visible_tests = (
        db.query(sm.ShadowTestCase)
        .filter_by(task_id=task_id, is_hidden=False)
        .all()
    )

    test_results = []
    overall_stdout = ""
    overall_stderr = ""

    if not visible_tests:
        # just run the code with no input
        result = run_code_safely(code, "")
        overall_stdout = result["stdout"]
        overall_stderr = result["stderr"]
    else:
        for tc in visible_tests:
            result = run_code_safely(code, tc.input_data or "")
            actual = result["stdout"].strip()
            expected = (tc.expected_output or "").strip()
            test_results.append({
                "description": tc.description or f"Test case {tc.id}",
                "passed": actual == expected,
                "actual_output": result["stdout"],
                "expected_output": tc.expected_output or "",
            })
            overall_stdout += result["stdout"]
            overall_stderr += result["stderr"]

    return {
        "test_results": test_results,
        "stdout": overall_stdout,
        "stderr": overall_stderr,
    }


@router.get("/assignments/{assignment_id}/progress")
def get_progress(
    assignment_id: int,
    db: Session = Depends(get_db),
    user: m.User = Depends(current_user),
):
    assignment = _get_or_404(db, sm.ShadowAssignment, assignment_id, "Assignment")
    if assignment.employee_id != user.id and user.role != "hr":
        raise HTTPException(403, "Access denied")

    progress = db.query(sm.ShadowProgress).filter_by(assignment_id=assignment_id).first()
    if not progress:
        raise HTTPException(404, "Progress not found")
    return {
        "tasks_completed": progress.tasks_completed,
        "tasks_total": progress.tasks_total,
        "total_score": progress.total_score,
        "max_possible_score": progress.max_possible_score,
        "hints_used": progress.hints_used,
        "time_spent_seconds": progress.time_spent_seconds,
        "last_activity_at": progress.last_activity_at,
    }


@router.get("/assignments/{assignment_id}/report")
def get_report(
    assignment_id: int,
    db: Session = Depends(get_db),
    user: m.User = Depends(current_user),
):
    assignment = _get_or_404(db, sm.ShadowAssignment, assignment_id, "Assignment")
    if assignment.employee_id != user.id and user.role != "hr":
        raise HTTPException(403, "Access denied")

    sim = db.get(sm.ShadowSimulation, assignment.simulation_id)
    employee = db.get(m.User, assignment.employee_id)
    evaluations = db.query(sm.ShadowEvaluation).filter_by(assignment_id=assignment_id).all()

    evals_data = []
    for ev in evaluations:
        task = db.get(sm.ShadowTask, ev.task_id)
        evals_data.append({
            "task_title": task.title if task else f"Task {ev.task_id}",
            "task_type": task.task_type if task else "",
            "final_score": ev.final_score,
            "max_score": ev.max_score,
            "test_cases_passed": ev.test_cases_passed,
            "test_cases_total": ev.test_cases_total,
            "ai_feedback": ev.ai_feedback,
            "strengths": ev.strengths,
            "improvements": ev.improvements,
            "evaluated_at": ev.evaluated_at,
        })

    total_score = sum(e["final_score"] for e in evals_data)
    max_possible = sum(e["max_score"] for e in evals_data) or 1
    overall_pct = round((total_score / max_possible) * 100, 1)

    return {
        "assignment": {
            "id": assignment.id,
            "status": assignment.status,
            "started_at": assignment.started_at,
            "completed_at": assignment.completed_at,
        },
        "simulation": {
            "id": sim.id if sim else None,
            "title": sim.title if sim else "",
            "job_role": sim.job_role if sim else "",
            "difficulty": sim.difficulty if sim else "",
            "technologies": sim.technologies if sim else [],
        },
        "employee": {
            "id": employee.id if employee else None,
            "name": employee.name if employee else "Unknown",
            "email": employee.email if employee else "",
        },
        "evaluations": evals_data,
        "total_score": total_score,
        "max_possible_score": max_possible,
        "overall_percentage": overall_pct,
    }


# ─── AI endpoint ─────────────────────────────────────────────────────────

@router.post("/ai/assist", response_model=AIAssistResponse)
def ai_assist(
    body: AIAssistRequest,
    db: Session = Depends(get_db),
    user: m.User = Depends(current_user),
):
    task = db.get(sm.ShadowTask, body.task_id)
    task_type = task.task_type if task else "code_implement"

    api_key = os.environ.get("GEMINI_API_KEY", "")
    answer = ""

    if api_key:
        try:
            import google.generativeai as genai  # type: ignore
            genai.configure(api_key=api_key)
            model = genai.GenerativeModel("gemini-pro")
            system = (
                "You are a coding mentor helping a new employee learn. "
                "Give helpful hints and explain concepts but do NOT give complete solutions "
                "or write the full code for them. Be encouraging and educational."
            )
            prompt = f"{system}\n\nQuestion: {body.question}"
            if body.context_code:
                prompt += f"\n\nContext code:\n{body.context_code}"
            response = model.generate_content(prompt)
            answer = response.text[:1500]  # roughly 300 words
        except Exception:
            answer = ""

    if not answer:
        answer = _fallback_hint(task_type, body.question)

    return AIAssistResponse(answer=answer, task_id=body.task_id)


# ─── private helpers ─────────────────────────────────────────────────────

def _fallback_hint(task_type: str, question: str) -> str:
    hints: Dict[str, str] = {
        "code_debug": (
            "Great question! When debugging, try these steps:\n"
            "1. Read the error message carefully — it usually points to the exact line.\n"
            "2. Add print statements to trace variable values at each step.\n"
            "3. Check boundary conditions (index 0, empty input, None values).\n"
            "4. Compare your logic step-by-step against the expected output.\n"
            "You're making great progress — keep going!"
        ),
        "code_implement": (
            "Good thinking! For implementation tasks:\n"
            "1. Break the problem into small sub-problems first.\n"
            "2. Write pseudocode before actual code.\n"
            "3. Start with the simplest case that works, then generalise.\n"
            "4. Test with the provided examples before submitting.\n"
            "Think about the edge cases your algorithm should handle."
        ),
        "mcq": (
            "For this question, consider what you know about each option:\n"
            "1. Eliminate obviously wrong answers first.\n"
            "2. Think about the concept being tested.\n"
            "3. If unsure, recall examples from your experience.\n"
            "Trust your knowledge — you've got this!"
        ),
        "scenario": (
            "For scenario-based problems:\n"
            "1. Identify the key stakeholders and constraints.\n"
            "2. What is the core problem being described?\n"
            "3. What industry best practices apply here?\n"
            "4. Consider trade-offs — there may be multiple valid approaches.\n"
            "Think about what a senior colleague would advise."
        ),
    }
    return hints.get(task_type, hints["code_implement"])


# ─── New onboarding endpoints ──────────────────────────────────────────────

@router.post("/identify")
def identify_employee(
    body: Dict[str, Any],
    db: Session = Depends(get_db),
    user: m.User = Depends(current_user),
):
    """Identify employee by employee_id (treated as email or employee_code)."""
    identifier = body.get("employee_id", "")
    target = db.query(m.User).filter(m.User.email == identifier).first()
    if not target:
        target = db.query(m.User).filter(m.User.employee_code == identifier).first()
    if not target:
        target = user

    skills = db.query(m.SkillProfile).filter_by(user_id=target.id).all()
    skills_summary = [{"skill": s.skill, "level": s.level} for s in skills]

    return {
        "id": target.id,
        "name": target.name,
        "email": target.email,
        "role": target.role,
        "employee_code": target.employee_code,
        "skills_summary": skills_summary,
    }


@router.post("/ai-assign-project")
def ai_assign_project(
    db: Session = Depends(get_db),
    user: m.User = Depends(current_user),
):
    """AI assigns a shadow project and generates a timeline for the current user."""
    import json as _json

    project = db.query(m.ShadowProject).filter_by(is_active=True).first()
    if not project:
        project = m.ShadowProject(
            title="Full-Stack Feature Development",
            description="Build a user authentication feature with login, registration, and JWT token management. This project covers both backend API development and frontend integration.",
            tech_stack=["Python", "FastAPI", "React", "TypeScript", "PostgreSQL"],
            difficulty="medium",
            estimated_hours=16,
            role_relevance=["employee", "manager"],
            is_active=True,
        )
        db.add(project)
        db.flush()

    sim = db.query(sm.ShadowSimulation).filter_by(is_active=True).first()
    if not sim:
        raise HTTPException(400, "No active simulations found. Please contact HR.")

    assignment = sm.ShadowAssignment(
        simulation_id=sim.id,
        employee_id=user.id,
        assigned_by=user.id,
        status="not_started",
    )
    db.add(assignment)
    db.flush()

    default_steps = [
        {"step_title": "Environment Setup & Project Briefing", "description": "Set up your local development environment, read the project specification, and understand the requirements.", "estimated_hours": 2.0, "day_number": 1},
        {"step_title": "Core Implementation", "description": "Implement the main feature logic including backend API endpoints and data models.", "estimated_hours": 6.0, "day_number": 2},
        {"step_title": "Frontend Integration & Testing", "description": "Connect frontend components to the backend API, write unit tests, and perform integration testing.", "estimated_hours": 5.0, "day_number": 3},
        {"step_title": "Code Review & Documentation", "description": "Review your code for quality, write documentation, and prepare a summary of your implementation decisions.", "estimated_hours": 3.0, "day_number": 4},
    ]

    gemini_key = os.getenv("GEMINI_API_KEY", "")
    if gemini_key:
        try:
            import google.generativeai as genai
            genai.configure(api_key=gemini_key)
            model_g = genai.GenerativeModel("gemini-1.5-flash")
            prompt = f"""Generate a 4-day learning timeline for a new employee working on this project:
Project: {project.title}
Description: {project.description}
Tech Stack: {project.tech_stack}
Difficulty: {project.difficulty}
Total Hours: {project.estimated_hours}

Return JSON array with exactly 4 items:
[{{"step_title": "", "description": "", "estimated_hours": 0.0, "day_number": 1}}]
Make each step practical and actionable."""
            response = model_g.generate_content(prompt)
            text = response.text.strip()
            if "```json" in text:
                text = text.split("```json")[1].split("```")[0].strip()
            elif "```" in text:
                text = text.split("```")[1].split("```")[0].strip()
            parsed = _json.loads(text)
            if isinstance(parsed, list) and len(parsed) >= 2:
                default_steps = parsed[:4]
        except Exception:
            pass

    timeline_steps = []
    for step_data in default_steps:
        step = m.ShadowTimelineStep(
            assignment_id=assignment.id,
            step_title=step_data.get("step_title", "Step"),
            description=step_data.get("description", ""),
            estimated_hours=float(step_data.get("estimated_hours", 2.0)),
            day_number=int(step_data.get("day_number", 1)),
        )
        db.add(step)
        timeline_steps.append(step)

    db.commit()
    for step in timeline_steps:
        db.refresh(step)
    db.refresh(assignment)

    return {
        "assignment": {
            "id": assignment.id,
            "status": assignment.status,
            "assigned_at": assignment.assigned_at,
        },
        "project": {
            "id": project.id,
            "title": project.title,
            "description": project.description,
            "tech_stack": project.tech_stack,
            "difficulty": project.difficulty,
            "estimated_hours": project.estimated_hours,
        },
        "timeline_steps": [
            {
                "id": s.id,
                "step_title": s.step_title,
                "description": s.description,
                "estimated_hours": s.estimated_hours,
                "day_number": s.day_number,
                "completed_at": s.completed_at,
            }
            for s in timeline_steps
        ],
    }


@router.get("/my-timeline")
def get_my_timeline(
    db: Session = Depends(get_db),
    user: m.User = Depends(current_user),
):
    """Get the current user's latest assignment with all timeline steps."""
    assignment = (
        db.query(sm.ShadowAssignment)
        .filter_by(employee_id=user.id)
        .order_by(sm.ShadowAssignment.assigned_at.desc())
        .first()
    )
    if not assignment:
        return {"assignment": None, "timeline_steps": [], "project": None}

    steps = (
        db.query(m.ShadowTimelineStep)
        .filter_by(assignment_id=assignment.id)
        .order_by(m.ShadowTimelineStep.day_number)
        .all()
    )

    sim = db.get(sm.ShadowSimulation, assignment.simulation_id)

    return {
        "assignment": {
            "id": assignment.id,
            "status": assignment.status,
            "assigned_at": assignment.assigned_at,
            "started_at": assignment.started_at,
            "completed_at": assignment.completed_at,
        },
        "project": {
            "title": sim.title if sim else "Project",
            "description": sim.description if sim else "",
            "technologies": sim.technologies if sim else [],
        },
        "timeline_steps": [
            {
                "id": s.id,
                "step_title": s.step_title,
                "description": s.description,
                "estimated_hours": s.estimated_hours,
                "day_number": s.day_number,
                "completed_at": s.completed_at,
            }
            for s in steps
        ],
    }


@router.post("/timeline/{assignment_id}/complete-step/{step_id}")
def complete_timeline_step(
    assignment_id: int,
    step_id: int,
    db: Session = Depends(get_db),
    user: m.User = Depends(current_user),
):
    """Mark a timeline step as completed."""
    assignment = db.get(sm.ShadowAssignment, assignment_id)
    if not assignment:
        raise HTTPException(404, "Assignment not found")
    if assignment.employee_id != user.id:
        raise HTTPException(403, "Access denied")

    step = db.get(m.ShadowTimelineStep, step_id)
    if not step or step.assignment_id != assignment_id:
        raise HTTPException(404, "Timeline step not found")

    step.completed_at = datetime.utcnow()
    db.commit()
    db.refresh(step)

    return {
        "id": step.id,
        "step_title": step.step_title,
        "description": step.description,
        "estimated_hours": step.estimated_hours,
        "day_number": step.day_number,
        "completed_at": step.completed_at,
    }


def _generate_ai_feedback(
    task: sm.ShadowTask,
    code: str,
    passed: int,
    total: int,
    score: int,
) -> tuple:
    """Return (ai_feedback, strengths, improvements) based on score."""
    if score >= 80:
        feedback = (
            f"Excellent work on the '{task.title}' task! "
            f"You passed {passed}/{total} test cases with a score of {score}. "
            "Your solution demonstrates solid understanding of the problem. "
            "The code is clean and handles the main cases correctly."
        )
        strengths = ["Correct logic", "Good problem understanding", "Test cases passing"]
        improvements = ["Consider edge cases", "Add code comments for clarity"]
    elif score >= 50:
        feedback = (
            f"Good attempt on '{task.title}'! "
            f"You passed {passed}/{total} test cases with a score of {score}. "
            "You're on the right track — review the failing tests to identify where the logic diverges."
        )
        strengths = ["Partial solution implemented", "Correct approach direction"]
        improvements = ["Fix failing test cases", "Review boundary conditions", "Check data types"]
    else:
        feedback = (
            f"Keep working on '{task.title}'! "
            f"You passed {passed}/{total} test cases with a score of {score}. "
            "Review the problem description and hints carefully. "
            "Try tracing through the expected output step by step."
        )
        strengths = ["Attempted the problem", "Some code structure present"]
        improvements = [
            "Re-read the problem statement",
            "Use the hints provided",
            "Start with a simpler version of the solution",
            "Check the expected output format",
        ]

    # try Gemini if available
    api_key = os.environ.get("GEMINI_API_KEY", "")
    if api_key:
        try:
            import google.generativeai as genai  # type: ignore
            genai.configure(api_key=api_key)
            model = genai.GenerativeModel("gemini-pro")
            prompt = (
                f"You are evaluating a coding submission.\n"
                f"Task: {task.title}\nTask type: {task.task_type}\n"
                f"Score: {score}/{task.max_score}\nTest cases: {passed}/{total} passed\n"
                f"Code submitted:\n{code[:1000]}\n\n"
                "Provide brief feedback (max 100 words), two strengths, and two improvement areas. "
                "Format: FEEDBACK: <text>\\nSTRENGTHS: <comma-separated>\\nIMPROVEMENTS: <comma-separated>"
            )
            response = model.generate_content(prompt)
            text = response.text
            if "FEEDBACK:" in text and "STRENGTHS:" in text:
                parts = text.split("STRENGTHS:")
                feedback = parts[0].replace("FEEDBACK:", "").strip()
                rest = parts[1].split("IMPROVEMENTS:")
                strengths = [s.strip() for s in rest[0].split(",") if s.strip()]
                if len(rest) > 1:
                    improvements = [s.strip() for s in rest[1].split(",") if s.strip()]
        except Exception:
            pass  # keep rule-based feedback

    return feedback, strengths, improvements
