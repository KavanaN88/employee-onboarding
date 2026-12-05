"""AI Dependency Intelligence & Resolution endpoints."""
from __future__ import annotations

import json
import os
from datetime import datetime, timedelta
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import current_user, require
from ..models import (
    Dependency,
    DependencyEscalation,
    DependencyOwner,
    DependencyRelationship,
    DependencyUpdate,
    DepartmentResponsibility,
    User,
)

router = APIRouter()


# ─── Pydantic schemas ────────────────────────────────────────────────────────

class DependencyCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str
    description: Optional[str] = None
    task_context: Optional[str] = None
    dependency_type: Optional[str] = None
    priority: str = "medium"
    due_date: Optional[str] = None  # ISO string


class DependencyOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    employee_id: int
    title: str
    description: Optional[str] = None
    task_context: Optional[str] = None
    dependency_type: Optional[str] = None
    status: str
    priority: str
    due_date: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    ai_analysis: Optional[str] = None
    ai_next_action: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class OwnerCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    owner_name: str
    owner_designation: str
    owner_department: str
    contact_info: Optional[str] = None


class AssignOwnerCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    owner_id: Optional[int] = None
    owner_name: str
    owner_designation: str
    owner_department: str


class ResolveBody(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    resolution_note: str


class EscalateBody(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    reason: str
    escalated_to_id: Optional[int] = None


class AIAnalyzeBody(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_description: str
    context: str = ""


# ─── AI helpers ──────────────────────────────────────────────────────────────

def _deterministic_dependency_analysis(task_description: str, context: str) -> dict:
    task_lower = task_description.lower()
    deps = []
    if any(w in task_lower for w in ["deploy", "server", "infrastructure", "cloud"]):
        deps.append({
            "title": "Development Server Access",
            "description": "Server/infrastructure access required",
            "type": "access",
            "responsible_department": "IT/DevOps",
            "responsible_role": "IT Administrator",
            "priority": "high",
            "next_action": "Request server access from IT Administrator",
            "can_be_parallel": False,
        })
        deps.append({
            "title": "Environment Configuration",
            "description": "Deployment environment setup needed",
            "type": "technical",
            "responsible_department": "DevOps",
            "responsible_role": "DevOps Engineer",
            "priority": "high",
            "next_action": "Get environment config from DevOps team",
            "can_be_parallel": False,
        })
    if any(w in task_lower for w in ["api", "architecture", "design", "system"]):
        deps.append({
            "title": "Architecture Guidance",
            "description": "Technical architecture review required",
            "type": "knowledge",
            "responsible_department": "Engineering",
            "responsible_role": "Tech Lead / Project Owner",
            "priority": "medium",
            "next_action": "Schedule architecture review meeting",
            "can_be_parallel": True,
        })
    if any(w in task_lower for w in ["approve", "approval", "sign off", "review"]):
        deps.append({
            "title": "Manager Approval",
            "description": "Manager sign-off required before proceeding",
            "type": "approval",
            "responsible_department": "Management",
            "responsible_role": "Direct Manager",
            "priority": "high",
            "next_action": "Submit approval request to manager",
            "can_be_parallel": False,
        })
    if not deps:
        deps.append({
            "title": "Resource Access",
            "description": "Required resources or permissions may be needed",
            "type": "access",
            "responsible_department": "IT",
            "responsible_role": "IT Administrator",
            "priority": "medium",
            "next_action": "Identify and request required resources",
            "can_be_parallel": False,
        })
    return {"dependencies": deps}


async def ai_analyze_dependencies(task_description: str, context: str, user: User, db: Session) -> dict:
    gemini_key = os.getenv("GEMINI_API_KEY", "")
    dept_responsibilities = db.query(DepartmentResponsibility).all()
    dept_context = "\n".join([
        f"{d.department_name}: {d.responsibility_area} - Contact: {d.contact_name} ({d.contact_designation})"
        for d in dept_responsibilities
    ])
    if not gemini_key:
        return _deterministic_dependency_analysis(task_description, context)
    try:
        import google.generativeai as genai
        genai.configure(api_key=gemini_key)
        model = genai.GenerativeModel("gemini-1.5-flash")
        prompt = f"""You are an AI dependency analyzer for a company's employee onboarding platform.

Employee: {user.name} ({user.role})
Task: {task_description}
Context: {context}

Company department responsibilities:
{dept_context if dept_context else "No department records available"}

Analyze this task and identify ALL dependencies (things that could block completion).
For each dependency identify:
1. What is blocking (title)
2. Why it's needed (description)
3. Type: access/knowledge/approval/resource/technical/documentation
4. Which department/person is responsible
5. Priority: low/medium/high/critical
6. Suggested next action

Return JSON: {{"dependencies": [{{"title": "", "description": "", "type": "", "responsible_department": "", "responsible_role": "", "priority": "", "next_action": "", "can_be_parallel": false}}]}}

Be specific and realistic. Do NOT invent people - only reference actual departments/roles."""
        response = model.generate_content(prompt)
        text = response.text.strip()
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()
        return json.loads(text)
    except Exception:
        return _deterministic_dependency_analysis(task_description, context)


# ─── Helper: verify access ───────────────────────────────────────────────────

def _get_dep_or_403(dep_id: int, user: User, db: Session) -> Dependency:
    dep = db.get(Dependency, dep_id)
    if not dep:
        raise HTTPException(404, "Dependency not found")
    if dep.employee_id != user.id and user.role not in ("manager", "hr"):
        raise HTTPException(403, "Access denied")
    return dep


def _dep_with_related(dep: Dependency, db: Session) -> dict:
    owners = db.query(DependencyOwner).filter_by(dependency_id=dep.id).all()
    relationships = db.query(DependencyRelationship).filter_by(dependency_id=dep.id).all()
    updates = (
        db.query(DependencyUpdate)
        .filter_by(dependency_id=dep.id)
        .order_by(DependencyUpdate.created_at.desc())
        .limit(5)
        .all()
    )
    return {
        "id": dep.id,
        "employee_id": dep.employee_id,
        "title": dep.title,
        "description": dep.description,
        "task_context": dep.task_context,
        "dependency_type": dep.dependency_type,
        "status": dep.status,
        "priority": dep.priority,
        "due_date": dep.due_date.isoformat() if dep.due_date else None,
        "resolved_at": dep.resolved_at.isoformat() if dep.resolved_at else None,
        "ai_analysis": dep.ai_analysis,
        "ai_next_action": dep.ai_next_action,
        "created_at": dep.created_at.isoformat(),
        "updated_at": dep.updated_at.isoformat(),
        "owners": [
            {
                "id": o.id,
                "owner_name": o.owner_name,
                "owner_designation": o.owner_designation,
                "owner_department": o.owner_department,
                "contact_info": o.contact_info,
                "request_status": o.request_status,
                "requested_at": o.requested_at.isoformat() if o.requested_at else None,
                "reminder_count": o.reminder_count,
                "last_reminder_at": o.last_reminder_at.isoformat() if o.last_reminder_at else None,
            }
            for o in owners
        ],
        "relationships": [
            {
                "id": r.id,
                "depends_on_id": r.depends_on_id,
                "relationship_type": r.relationship_type,
            }
            for r in relationships
        ],
        "updates": [
            {
                "id": u.id,
                "update_type": u.update_type,
                "old_status": u.old_status,
                "new_status": u.new_status,
                "note": u.note,
                "created_at": u.created_at.isoformat(),
            }
            for u in updates
        ],
    }


# ─── Employee endpoints ───────────────────────────────────────────────────────

@router.post("")
async def create_dependency(
    body: DependencyCreate,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    due = None
    if body.due_date:
        try:
            due = datetime.fromisoformat(body.due_date)
        except ValueError:
            pass

    dep = Dependency(
        employee_id=user.id,
        title=body.title,
        description=body.description,
        task_context=body.task_context,
        dependency_type=body.dependency_type,
        priority=body.priority,
        due_date=due,
    )

    # Optionally enrich with AI
    gemini_key = os.getenv("GEMINI_API_KEY", "")
    if gemini_key and body.task_context:
        try:
            result = await ai_analyze_dependencies(body.title, body.task_context or "", user, db)
            if result.get("dependencies"):
                first = result["dependencies"][0]
                dep.ai_next_action = first.get("next_action")
        except Exception:
            pass

    db.add(dep)
    db.commit()
    db.refresh(dep)
    return _dep_with_related(dep, db)


@router.get("/my")
def get_my_dependencies(
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    deps = db.query(Dependency).filter_by(employee_id=user.id).order_by(Dependency.created_at.desc()).all()
    return [_dep_with_related(d, db) for d in deps]


@router.post("/ai-analyze")
async def ai_analyze_endpoint(
    body: AIAnalyzeBody,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    return await ai_analyze_dependencies(body.task_description, body.context, user, db)


@router.get("/team")
def get_team_dependencies(
    user: User = Depends(require("manager", "hr")),
    db: Session = Depends(get_db),
):
    if user.role == "hr":
        deps = db.query(Dependency).order_by(Dependency.created_at.desc()).all()
    else:
        team_ids = [u.id for u in db.query(User).filter_by(manager_id=user.id).all()]
        deps = (
            db.query(Dependency)
            .filter(Dependency.employee_id.in_(team_ids))
            .order_by(Dependency.created_at.desc())
            .all()
        )
    return [_dep_with_related(d, db) for d in deps]


@router.get("/analytics")
def get_analytics(
    user: User = Depends(require("manager", "hr")),
    db: Session = Depends(get_db),
):
    if user.role == "hr":
        base = db.query(Dependency)
    else:
        team_ids = [u.id for u in db.query(User).filter_by(manager_id=user.id).all()]
        base = db.query(Dependency).filter(Dependency.employee_id.in_(team_ids))

    active_statuses = ("pending", "in_progress", "escalated")
    week_ago = datetime.utcnow() - timedelta(days=7)

    total_blocked = (
        base.filter(Dependency.status != "resolved")
        .with_entities(Dependency.employee_id)
        .distinct()
        .count()
    )
    active_count = base.filter(Dependency.status.in_(active_statuses)).count()
    resolved_week = base.filter(
        Dependency.status == "resolved",
        Dependency.resolved_at >= week_ago,
    ).count()
    overdue_count = base.filter(Dependency.status == "overdue").count()

    # by_type
    from sqlalchemy import func
    by_type_rows = (
        base.with_entities(Dependency.dependency_type, func.count(Dependency.id))
        .group_by(Dependency.dependency_type)
        .all()
    )
    by_type = [{"type": t or "unknown", "count": c} for t, c in by_type_rows]

    # avg resolution hours
    resolved_deps = base.filter(
        Dependency.status == "resolved",
        Dependency.resolved_at.isnot(None),
    ).all()
    if resolved_deps:
        total_hours = sum(
            (d.resolved_at - d.created_at).total_seconds() / 3600
            for d in resolved_deps
            if d.resolved_at and d.created_at
        )
        avg_hours = round(total_hours / len(resolved_deps), 1)
    else:
        avg_hours = 0

    return {
        "total_blocked_employees": total_blocked,
        "active_dependencies": active_count,
        "resolved_this_week": resolved_week,
        "overdue_count": overdue_count,
        "by_type": by_type,
        "avg_resolution_hours": avg_hours,
    }


@router.get("/admin/all")
def get_all_dependencies_admin(
    status: Optional[str] = None,
    priority: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    user: User = Depends(require("hr")),
    db: Session = Depends(get_db),
):
    q = db.query(Dependency)
    if status:
        q = q.filter(Dependency.status == status)
    if priority:
        q = q.filter(Dependency.priority == priority)
    deps = q.order_by(Dependency.created_at.desc()).offset(skip).limit(limit).all()
    return [_dep_with_related(d, db) for d in deps]


@router.get("/{dep_id}")
def get_dependency(
    dep_id: int,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    dep = _get_dep_or_403(dep_id, user, db)
    owners = db.query(DependencyOwner).filter_by(dependency_id=dep.id).all()
    relationships = db.query(DependencyRelationship).filter_by(dependency_id=dep.id).all()
    updates = (
        db.query(DependencyUpdate)
        .filter_by(dependency_id=dep.id)
        .order_by(DependencyUpdate.created_at.desc())
        .all()
    )
    escalations = (
        db.query(DependencyEscalation)
        .filter_by(dependency_id=dep.id)
        .order_by(DependencyEscalation.escalated_at.desc())
        .all()
    )
    result = _dep_with_related(dep, db)
    result["updates"] = [
        {
            "id": u.id,
            "update_type": u.update_type,
            "old_status": u.old_status,
            "new_status": u.new_status,
            "note": u.note,
            "created_at": u.created_at.isoformat(),
        }
        for u in updates
    ]
    result["escalations"] = [
        {
            "id": e.id,
            "escalated_by": e.escalated_by,
            "escalated_to": e.escalated_to,
            "reason": e.reason,
            "escalated_at": e.escalated_at.isoformat(),
            "resolved_at": e.resolved_at.isoformat() if e.resolved_at else None,
        }
        for e in escalations
    ]
    return result


@router.post("/{dep_id}/request-owner")
def request_owner(
    dep_id: int,
    body: OwnerCreate,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    dep = _get_dep_or_403(dep_id, user, db)
    owner = DependencyOwner(
        dependency_id=dep.id,
        owner_name=body.owner_name,
        owner_designation=body.owner_designation,
        owner_department=body.owner_department,
        contact_info=body.contact_info,
        request_status="sent",
        requested_at=datetime.utcnow(),
    )
    db.add(owner)
    db.commit()
    db.refresh(owner)
    return {
        "id": owner.id,
        "owner_name": owner.owner_name,
        "owner_designation": owner.owner_designation,
        "owner_department": owner.owner_department,
        "request_status": owner.request_status,
        "requested_at": owner.requested_at.isoformat() if owner.requested_at else None,
        "reminder_count": owner.reminder_count,
    }


@router.post("/{dep_id}/send-reminder")
def send_reminder(
    dep_id: int,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    dep = _get_dep_or_403(dep_id, user, db)
    owner = (
        db.query(DependencyOwner)
        .filter_by(dependency_id=dep.id)
        .order_by(DependencyOwner.id.desc())
        .first()
    )
    if not owner:
        raise HTTPException(404, "No owner found for this dependency")
    owner.reminder_count = (owner.reminder_count or 0) + 1
    owner.last_reminder_at = datetime.utcnow()
    db.commit()
    db.refresh(owner)
    return {
        "id": owner.id,
        "owner_name": owner.owner_name,
        "reminder_count": owner.reminder_count,
        "last_reminder_at": owner.last_reminder_at.isoformat() if owner.last_reminder_at else None,
    }


@router.post("/{dep_id}/resolve")
def resolve_dependency(
    dep_id: int,
    body: ResolveBody,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    dep = _get_dep_or_403(dep_id, user, db)
    prev_status = dep.status
    dep.status = "resolved"
    dep.resolved_at = datetime.utcnow()
    dep.updated_at = datetime.utcnow()
    db.add(DependencyUpdate(
        dependency_id=dep.id,
        updated_by=user.id,
        update_type="resolution",
        old_status=prev_status,
        new_status="resolved",
        note=body.resolution_note,
    ))
    db.commit()
    db.refresh(dep)
    return _dep_with_related(dep, db)


@router.post("/{dep_id}/escalate")
def escalate_dependency(
    dep_id: int,
    body: EscalateBody,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    dep = _get_dep_or_403(dep_id, user, db)
    prev_status = dep.status
    dep.status = "escalated"
    dep.updated_at = datetime.utcnow()
    db.add(DependencyEscalation(
        dependency_id=dep.id,
        escalated_by=user.id,
        escalated_to=body.escalated_to_id,
        reason=body.reason,
    ))
    db.add(DependencyUpdate(
        dependency_id=dep.id,
        updated_by=user.id,
        update_type="escalation",
        old_status=prev_status,
        new_status="escalated",
        note=body.reason,
    ))
    db.commit()
    db.refresh(dep)
    return _dep_with_related(dep, db)


@router.get("/{dep_id}/chain")
def get_dependency_chain(
    dep_id: int,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    dep = _get_dep_or_403(dep_id, user, db)
    nodes: list[dict] = []
    edges: list[dict] = []
    visited: set[int] = set()

    def traverse(d_id: int):
        if d_id in visited:
            return
        visited.add(d_id)
        d = db.get(Dependency, d_id)
        if not d:
            return
        nodes.append({
            "id": d.id,
            "title": d.title,
            "status": d.status,
            "type": d.dependency_type,
        })
        rels = db.query(DependencyRelationship).filter_by(dependency_id=d_id).all()
        for rel in rels:
            edges.append({
                "from": d_id,
                "to": rel.depends_on_id,
                "type": rel.relationship_type,
            })
            traverse(rel.depends_on_id)

    traverse(dep_id)
    return {"nodes": nodes, "edges": edges}


@router.post("/{dep_id}/assign-owner")
def assign_owner(
    dep_id: int,
    body: AssignOwnerCreate,
    user: User = Depends(require("manager", "hr")),
    db: Session = Depends(get_db),
):
    dep = db.get(Dependency, dep_id)
    if not dep:
        raise HTTPException(404, "Dependency not found")
    owner = DependencyOwner(
        dependency_id=dep.id,
        owner_id=body.owner_id,
        owner_name=body.owner_name,
        owner_designation=body.owner_designation,
        owner_department=body.owner_department,
        request_status="not_sent",
    )
    db.add(owner)
    db.commit()
    db.refresh(owner)
    return {
        "id": owner.id,
        "owner_name": owner.owner_name,
        "owner_designation": owner.owner_designation,
        "owner_department": owner.owner_department,
        "request_status": owner.request_status,
    }
