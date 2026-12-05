from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, Float, ForeignKey, JSON, Date
from sqlalchemy.orm import relationship
from .db import Base
now = datetime.utcnow
def pk(): return Column(Integer, primary_key=True)
def fk(t, null=True): return Column(Integer, ForeignKey(t), nullable=null)
class Department(Base):
    __tablename__ = "departments"; id = pk(); code = Column(String(12), unique=True); name = Column(String(80)); description = Column(Text)
class User(Base):  # users + employees (employee_code / department / manager live here)
    __tablename__ = "users"; id = pk(); email = Column(String(120), unique=True, index=True); name = Column(String(100))
    password_hash = Column(String(120), nullable=True); role = Column(String(12))  # employee | manager | hr
    active = Column(Boolean, default=False); activation_token = Column(String(64), nullable=True)
    employee_code = Column(String(20), unique=True, nullable=True); department_id = fk("departments.id"); manager_id = fk("users.id")
    joined_on = Column(Date, nullable=True); created_at = Column(DateTime, default=now)
class Candidate(Base):
    __tablename__ = "candidates"; id = pk(); name = Column(String(100)); email = Column(String(120)); resume_text = Column(Text)
    parsed = Column(JSON); recommendations = Column(JSON); interview_notes = Column(Text, nullable=True)
    status = Column(String(20), default="review")  # review | approved  (never auto-rejected)
    approved_by = fk("users.id"); created_at = Column(DateTime, default=now)
class CompanyDocument(Base):
    __tablename__ = "company_documents"; id = pk(); title = Column(String(150)); content = Column(Text)
    audience = Column(String(40), default="employee,manager,hr"); approved = Column(Boolean, default=True)
class OnboardingTask(Base):
    __tablename__ = "onboarding_tasks"; id = pk(); user_id = fk("users.id"); title = Column(String(150)); day = Column(String(30)); done = Column(Boolean, default=False)
class Simulation(Base):
    __tablename__ = "simulations"; id = pk(); slug = Column(String(40), unique=True); title = Column(String(120)); difficulty = Column(String(10))
    incident = Column(Text); logs = Column(Text); files = Column(JSON); hints = Column(JSON)
class SimulationAttempt(Base):
    __tablename__ = "simulation_attempts"; id = pk(); user_id = fk("users.id"); simulation_id = fk("simulations.id")
    fix = Column(Text); explanation = Column(Text); hints_used = Column(Integer, default=0); scores = Column(JSON); feedback = Column(JSON); created_at = Column(DateTime, default=now)
class SkillProfile(Base):
    __tablename__ = "skill_profiles"; id = pk(); user_id = fk("users.id"); skill = Column(String(60)); level = Column(Integer, default=0)
    evaluated = Column(Boolean, default=False); is_demo = Column(Boolean, default=False)
class SkillEvidence(Base):
    __tablename__ = "skill_evidence"; id = pk(); user_id = fk("users.id"); skill = Column(String(60)); delta = Column(Integer); source = Column(String(80)); note = Column(Text); created_at = Column(DateTime, default=now)
class TrainingModule(Base):
    __tablename__ = "training_modules"; id = pk(); skill = Column(String(60)); title = Column(String(150)); description = Column(Text); kind = Column(String(20), default="exercise")
class EmployeeTraining(Base):
    __tablename__ = "employee_training"; id = pk(); user_id = fk("users.id"); module_id = fk("training_modules.id"); status = Column(String(15), default="assigned"); assigned_by = fk("users.id")
class WorkTask(Base):
    __tablename__ = "work_tasks"; id = pk(); title = Column(String(150)); assignee_id = fk("users.id"); assigner_id = fk("users.id")
    priority = Column(String(10), default="medium"); status = Column(String(15), default="todo"); due = Column(Date, nullable=True); blocker = Column(Text, nullable=True)
class DailyReport(Base):
    __tablename__ = "daily_reports"; id = pk(); user_id = fk("users.id"); raw_text = Column(Text); summary = Column(JSON); created_at = Column(DateTime, default=now)
class Notification(Base):
    __tablename__ = "notifications"; id = pk(); user_id = fk("users.id"); title = Column(String(150)); body = Column(Text); read = Column(Boolean, default=False); created_at = Column(DateTime, default=now)
class Feedback(Base):
    __tablename__ = "employee_feedback"; id = pk(); user_id = fk("users.id"); topic = Column(String(80)); text = Column(Text); created_at = Column(DateTime, default=now)
class OrgIssue(Base):
    __tablename__ = "organizational_issues"; id = pk(); title = Column(String(200)); evidence = Column(Text); severity = Column(String(10)); process = Column(String(80))
    status = Column(String(15), default="open"); reviewer_id = fk("users.id"); created_at = Column(DateTime, default=now)
class ChatMessage(Base):
    __tablename__ = "chat_messages"; id = pk(); user_id = fk("users.id"); role = Column(String(10)); text = Column(Text); sources = Column(JSON); created_at = Column(DateTime, default=now)
class AuditLog(Base):
    __tablename__ = "audit_logs"; id = pk(); user_id = fk("users.id"); action = Column(String(80)); detail = Column(Text); created_at = Column(DateTime, default=now)

class ContactMessage(Base):
    __tablename__ = "contact_messages"
    id = pk(); name = Column(String(100)); email = Column(String(120))
    subject = Column(String(200)); message = Column(Text); created_at = Column(DateTime, default=now)

class JobOpening(Base):
    __tablename__ = "job_openings"
    id = pk(); title = Column(String(150)); department = Column(String(80))
    description = Column(Text); skills = Column(JSON); experience = Column(String(80))
    employment_type = Column(String(40), default="Full-time"); location = Column(String(100))
    is_active = Column(Boolean, default=True); created_at = Column(DateTime, default=now)

class ShadowProject(Base):
    __tablename__ = "shadow_projects"
    id = Column(Integer, primary_key=True)
    title = Column(String, nullable=False)
    description = Column(Text)
    tech_stack = Column(JSON, default=[])
    difficulty = Column(String, default="medium")  # easy/medium/hard
    estimated_hours = Column(Integer, default=8)
    role_relevance = Column(JSON, default=[])
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class ShadowTimelineStep(Base):
    __tablename__ = "shadow_timeline_steps"
    id = Column(Integer, primary_key=True)
    assignment_id = Column(Integer, ForeignKey("shadow_assignments.id"))
    step_title = Column(String)
    description = Column(Text)
    estimated_hours = Column(Float, default=2.0)
    day_number = Column(Integer, default=1)
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class TwinSelfAssessment(Base):
    __tablename__ = "twin_self_assessments"
    id = Column(Integer, primary_key=True)
    employee_id = Column(Integer, ForeignKey("users.id"))
    skills = Column(JSON, default=[])  # [{skill_name, category, self_rating 1-5}]
    submitted_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)

class TwinVerifiedSkill(Base):
    __tablename__ = "twin_verified_skills"
    id = Column(Integer, primary_key=True)
    employee_id = Column(Integer, ForeignKey("users.id"))
    skills = Column(JSON, default=[])  # [{skill_name, category, verified_rating 1-5, evidence}]
    generated_at = Column(DateTime, default=datetime.utcnow)

class TwinAnalysis(Base):
    __tablename__ = "twin_analyses"
    id = Column(Integer, primary_key=True)
    employee_id = Column(Integer, ForeignKey("users.id"))
    self_assessment_id = Column(Integer, ForeignKey("twin_self_assessments.id"), nullable=True)
    match_score = Column(Float, default=0.0)
    overestimated_skills = Column(JSON, default=[])
    underestimated_skills = Column(JSON, default=[])
    accurate_skills = Column(JSON, default=[])
    readiness_score = Column(Float, default=0.0)
    ai_summary = Column(Text, default="")
    recommended_paths = Column(JSON, default=[])
    analyzed_at = Column(DateTime, default=datetime.utcnow)

class CopilotConversation(Base):
    __tablename__ = "copilot_conversations"
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(200), default="New Conversation")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    messages = relationship("CopilotMessage", back_populates="conversation", cascade="all, delete-orphan")

class CopilotMessage(Base):
    __tablename__ = "copilot_messages"
    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("copilot_conversations.id"), nullable=False)
    sender = Column(String(10), nullable=False)  # "user" or "ai"
    content = Column(Text, nullable=False)
    message_type = Column(String(20), default="text")  # text, code, error
    created_at = Column(DateTime, default=datetime.utcnow)
    conversation = relationship("CopilotConversation", back_populates="messages")

class Dependency(Base):
    __tablename__ = "dependencies"
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(Text)
    task_context = Column(Text)  # what task is being blocked
    dependency_type = Column(String(50))  # access/knowledge/approval/resource/technical/documentation
    status = Column(String(30), default="pending")  # pending/in_progress/resolved/overdue/escalated
    priority = Column(String(20), default="medium")  # low/medium/high/critical
    due_date = Column(DateTime, nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    ai_analysis = Column(Text, nullable=True)
    ai_next_action = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)

class DependencyOwner(Base):
    __tablename__ = "dependency_owners"
    id = Column(Integer, primary_key=True)
    dependency_id = Column(Integer, ForeignKey("dependencies.id", ondelete="CASCADE"))
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    owner_name = Column(String(100))
    owner_designation = Column(String(100))
    owner_department = Column(String(100))
    contact_info = Column(String(200), nullable=True)
    request_status = Column(String(30), default="not_sent")  # not_sent/sent/acknowledged/completed
    requested_at = Column(DateTime, nullable=True)
    reminder_count = Column(Integer, default=0)
    last_reminder_at = Column(DateTime, nullable=True)

class DependencyRelationship(Base):
    __tablename__ = "dependency_relationships"
    id = Column(Integer, primary_key=True)
    dependency_id = Column(Integer, ForeignKey("dependencies.id", ondelete="CASCADE"))
    depends_on_id = Column(Integer, ForeignKey("dependencies.id", ondelete="CASCADE"))
    relationship_type = Column(String(30), default="blocks")  # blocks/parallel/sequential

class DependencyUpdate(Base):
    __tablename__ = "dependency_updates"
    id = Column(Integer, primary_key=True)
    dependency_id = Column(Integer, ForeignKey("dependencies.id", ondelete="CASCADE"))
    updated_by = Column(Integer, ForeignKey("users.id"))
    update_type = Column(String(30))  # status_change/comment/escalation/resolution
    old_status = Column(String(30), nullable=True)
    new_status = Column(String(30), nullable=True)
    note = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class DependencyEscalation(Base):
    __tablename__ = "dependency_escalations"
    id = Column(Integer, primary_key=True)
    dependency_id = Column(Integer, ForeignKey("dependencies.id", ondelete="CASCADE"))
    escalated_by = Column(Integer, ForeignKey("users.id"))
    escalated_to = Column(Integer, ForeignKey("users.id"), nullable=True)
    reason = Column(Text)
    escalated_at = Column(DateTime, default=datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)

class DepartmentResponsibility(Base):
    __tablename__ = "department_responsibilities"
    id = Column(Integer, primary_key=True)
    department_name = Column(String(100), nullable=False)
    responsibility_area = Column(String(200))
    responsible_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    contact_name = Column(String(100))
    contact_designation = Column(String(100))
    created_at = Column(DateTime, default=datetime.utcnow)
