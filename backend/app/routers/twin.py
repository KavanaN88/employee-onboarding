"""Digital Twin Analysis endpoints."""
import json
import os
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import current_user, require
from .. import models as m
from .. import shadow_models as sm

router = APIRouter(tags=["twin"])


@router.post("/self-assessment")
def submit_self_assessment(
    data: dict,
    db: Session = Depends(get_db),
    current_user_obj: m.User = Depends(current_user),
):
    """Submit or update skills self-assessment."""
    skills = data.get("skills", [])
    existing = (
        db.query(m.TwinSelfAssessment)
        .filter_by(employee_id=current_user_obj.id)
        .first()
    )
    if existing:
        existing.skills = skills
        existing.updated_at = datetime.utcnow()
    else:
        record = m.TwinSelfAssessment(
            employee_id=current_user_obj.id,
            skills=skills,
        )
        db.add(record)
    db.commit()
    return {"status": "saved", "skills_count": len(skills)}


@router.get("/self-assessment")
def get_self_assessment(
    db: Session = Depends(get_db),
    current_user_obj: m.User = Depends(current_user),
):
    """Get the current user's self-assessment."""
    record = (
        db.query(m.TwinSelfAssessment)
        .filter_by(employee_id=current_user_obj.id)
        .order_by(m.TwinSelfAssessment.submitted_at.desc())
        .first()
    )
    if not record:
        return {"skills": [], "submitted_at": None}
    return {
        "id": record.id,
        "skills": record.skills,
        "submitted_at": record.submitted_at,
    }


@router.post("/analyze")
def run_twin_analysis(
    db: Session = Depends(get_db),
    current_user_obj: m.User = Depends(current_user),
):
    """Run digital twin analysis comparing self-assessment with shadow evaluation."""
    self_assessment = (
        db.query(m.TwinSelfAssessment)
        .filter_by(employee_id=current_user_obj.id)
        .first()
    )
    if not self_assessment:
        raise HTTPException(400, "Complete self-assessment first")

    # Get latest shadow evaluation for context
    latest_eval = (
        db.query(sm.ShadowEvaluation)
        .filter_by(employee_id=current_user_obj.id)
        .order_by(sm.ShadowEvaluation.evaluated_at.desc())
        .first()
    )

    gemini_key = os.getenv("GEMINI_API_KEY", "")
    verified_data = []

    if gemini_key and self_assessment.skills:
        try:
            import google.generativeai as genai  # type: ignore
            genai.configure(api_key=gemini_key)
            model = genai.GenerativeModel("gemini-1.5-flash")

            eval_context = ""
            if latest_eval:
                eval_context = (
                    f"Shadow evaluation score: {latest_eval.final_score}, "
                    f"strengths: {latest_eval.strengths}, "
                    f"areas to improve: {latest_eval.improvements}"
                )

            prompt = f"""You are analyzing a new employee's self-declared skills vs actual performance.
Self-declared skills: {json.dumps(self_assessment.skills)}
{eval_context}

For each skill, provide a verified_rating (1-5) based on evidence.
If no shadow evaluation exists, slightly adjust self-ratings based on typical new hire accuracy patterns.
Return JSON array: [{{"skill_name": "", "category": "", "self_rating": 0, "verified_rating": 0, "evidence": ""}}]
Be realistic and objective."""

            response = model.generate_content(prompt)
            text = response.text.strip()
            if "```json" in text:
                text = text.split("```json")[1].split("```")[0].strip()
            elif "```" in text:
                text = text.split("```")[1].split("```")[0].strip()
            verified_data = json.loads(text)
        except Exception:
            verified_data = [
                {**s, "verified_rating": s.get("self_rating", 3), "evidence": "Based on self-assessment"}
                for s in (self_assessment.skills or [])
            ]
    else:
        verified_data = [
            {**s, "verified_rating": s.get("self_rating", 3), "evidence": "Based on self-assessment"}
            for s in (self_assessment.skills or [])
        ]

    # Calculate comparisons
    overestimated = []
    underestimated = []
    accurate = []

    for skill in verified_data:
        gap = skill.get("verified_rating", 3) - skill.get("self_rating", 3)
        if gap > 0.5:
            underestimated.append({**skill, "gap": gap})
        elif gap < -0.5:
            overestimated.append({**skill, "gap": gap})
        else:
            accurate.append({**skill, "gap": gap})

    total = len(verified_data)
    match_score = (len(accurate) / total * 100) if total > 0 else 0
    readiness_score = (
        sum(s.get("verified_rating", 3) for s in verified_data) / (total * 5) * 100
    ) if total > 0 else 0

    # Generate AI summary
    ai_summary = (
        f"Your skills assessment shows {match_score:.0f}% accuracy. "
        f"You have demonstrated strong capabilities in {len(accurate)} skill areas."
    )
    if gemini_key:
        try:
            import google.generativeai as genai  # type: ignore  # noqa: F811
            genai.configure(api_key=gemini_key)
            model2 = genai.GenerativeModel("gemini-1.5-flash")
            sum_prompt = (
                f"Write 2-3 sentences summarizing this employee's readiness. "
                f"Match score: {match_score:.0f}%, Readiness: {readiness_score:.0f}%, "
                f"Overestimated skills: {[s['skill_name'] for s in overestimated]}, "
                f"Underestimated skills: {[s['skill_name'] for s in underestimated]}. "
                f"Be encouraging and professional."
            )
            sum_response = model2.generate_content(sum_prompt)
            ai_summary = sum_response.text.strip()
        except Exception:
            pass

    recommended_paths = [
        {
            "skill": s["skill_name"],
            "resource": f"Practice {s['skill_name']} with hands-on projects",
            "priority": "high",
        }
        for s in overestimated[:3]
    ]

    # Save verified skills
    verified_record = m.TwinVerifiedSkill(
        employee_id=current_user_obj.id,
        skills=verified_data,
    )
    db.add(verified_record)
    db.flush()

    # Save analysis
    analysis = m.TwinAnalysis(
        employee_id=current_user_obj.id,
        self_assessment_id=self_assessment.id,
        match_score=round(match_score, 1),
        overestimated_skills=overestimated,
        underestimated_skills=underestimated,
        accurate_skills=accurate,
        readiness_score=round(readiness_score, 1),
        ai_summary=ai_summary,
        recommended_paths=recommended_paths,
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)

    return {
        "id": analysis.id,
        "match_score": analysis.match_score,
        "readiness_score": analysis.readiness_score,
        "accurate_skills": accurate,
        "overestimated_skills": overestimated,
        "underestimated_skills": underestimated,
        "ai_summary": ai_summary,
        "recommended_paths": recommended_paths,
        "verified_skills": verified_data,
    }


@router.get("/analysis")
def get_twin_analysis(
    db: Session = Depends(get_db),
    current_user_obj: m.User = Depends(current_user),
):
    """Get the current user's latest twin analysis."""
    analysis = (
        db.query(m.TwinAnalysis)
        .filter_by(employee_id=current_user_obj.id)
        .order_by(m.TwinAnalysis.analyzed_at.desc())
        .first()
    )
    if not analysis:
        return None
    self_assessment = (
        db.query(m.TwinSelfAssessment)
        .filter_by(employee_id=current_user_obj.id)
        .first()
    )
    verified = (
        db.query(m.TwinVerifiedSkill)
        .filter_by(employee_id=current_user_obj.id)
        .order_by(m.TwinVerifiedSkill.generated_at.desc())
        .first()
    )
    return {
        "id": analysis.id,
        "match_score": analysis.match_score,
        "readiness_score": analysis.readiness_score,
        "accurate_skills": analysis.accurate_skills,
        "overestimated_skills": analysis.overestimated_skills,
        "underestimated_skills": analysis.underestimated_skills,
        "ai_summary": analysis.ai_summary,
        "recommended_paths": analysis.recommended_paths,
        "self_skills": self_assessment.skills if self_assessment else [],
        "verified_skills": verified.skills if verified else [],
        "analyzed_at": analysis.analyzed_at,
    }


@router.get("/admin/overview")
def twin_admin_overview(
    db: Session = Depends(get_db),
    current_user_obj: m.User = Depends(require("hr")),
):
    """Get admin overview of all twin analyses."""
    analyses = db.query(m.TwinAnalysis).all()
    result = []
    for a in analyses:
        user = db.query(m.User).filter_by(id=a.employee_id).first()
        result.append({
            "employee": user.name if user else "Unknown",
            "match_score": a.match_score,
            "readiness_score": a.readiness_score,
            "analyzed_at": a.analyzed_at,
        })
    return result
