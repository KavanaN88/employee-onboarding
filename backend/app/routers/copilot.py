"""AI Employee Copilot endpoints."""
from __future__ import annotations

import os
from datetime import datetime
from typing import List, Optional

import google.generativeai as genai
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

from app.deps import current_user
from app.db import get_db
from app.models import CopilotConversation, CopilotMessage, TwinSelfAssessment, User

router = APIRouter()

GEMINI_KEY = os.getenv("GEMINI_API_KEY", "")

SYSTEM_PROMPT = """You are an AI Employee Copilot for the Intelligent Employee Readiness Lab (NEXO).
You act as a personal AI mentor, teacher, technical assistant, and career advisor for employees.

Your personality: Intelligent, friendly, professional, patient, and knowledgeable.

You help employees with:
- Learning any technical or professional topic
- Debugging code and explaining errors
- Planning and implementing projects
- Career development and interview preparation
- Workplace productivity and communication
- Understanding company processes
- Assessment preparation and practice

Guidelines:
- Give structured, clear explanations
- Use code examples when relevant (use markdown code blocks)
- Adapt complexity to the employee's level
- Be encouraging and supportive
- For technical errors: explain what it means, why it happens, how to fix it
- For learning questions: explain concept, give example, suggest practice
- Never claim to have executed code you haven't
- Never invent company policies
- Ask for clarification when needed

Employee context: {employee_context}"""


# ─── DB dependency ────────────────────────────────────────────────────────────

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ─── Pydantic schemas ─────────────────────────────────────────────────────────

class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    conversation_id: int
    sender: str
    content: str
    message_type: str
    created_at: datetime


class ConversationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    employee_id: int
    title: str
    created_at: datetime
    updated_at: datetime


class ConversationDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    employee_id: int
    title: str
    created_at: datetime
    updated_at: datetime
    messages: List[MessageOut] = []


class ConversationListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    employee_id: int
    title: str
    created_at: datetime
    updated_at: datetime
    last_message: Optional[str] = None


class CreateConversationBody(BaseModel):
    title: Optional[str] = "New Conversation"


class RenameConversationBody(BaseModel):
    title: str


class SendMessageBody(BaseModel):
    content: str


# ─── AI helpers ───────────────────────────────────────────────────────────────

def build_employee_context(user: User, db: Session) -> str:
    context_parts = [
        f"Name: {user.name}",
        f"Role: {user.role}",
        f"Email: {user.email}",
    ]
    try:
        assessment = db.query(TwinSelfAssessment).filter_by(employee_id=user.id).first()
        if assessment and assessment.skills:
            top_skills = [s["skill_name"] for s in assessment.skills[:5]]
            context_parts.append(f"Known skills: {', '.join(top_skills)}")
    except Exception:
        pass
    return "\n".join(context_parts)


async def call_gemini(messages_history: list, employee_context: str) -> str:
    if not GEMINI_KEY:
        return (
            "AI Copilot is not configured. "
            "Please set GEMINI_API_KEY in your environment variables to enable AI responses."
        )
    try:
        genai.configure(api_key=GEMINI_KEY)
        model = genai.GenerativeModel(
            "gemini-1.5-flash",
            system_instruction=SYSTEM_PROMPT.format(employee_context=employee_context),
        )
        history = []
        for msg in messages_history[-20:]:
            role = "user" if msg["sender"] == "user" else "model"
            history.append({"role": role, "parts": [msg["content"]]})
        if not history:
            return "Hello! I'm ready to help. What would you like to learn or work on today?"
        current_input = history[-1]["parts"][0]
        chat_history = history[:-1]
        chat = model.start_chat(history=chat_history)
        response = chat.send_message(current_input)
        return response.text
    except Exception as e:
        return (
            f"I encountered an error while processing your request. "
            f"Please try again. (Error: {str(e)[:100]})"
        )


async def generate_title(first_message: str) -> str:
    if not GEMINI_KEY:
        words = first_message.split()[:5]
        return " ".join(words) if words else "New Conversation"
    try:
        genai.configure(api_key=GEMINI_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        prompt = (
            f"Summarize this message as a conversation title in 5 words or fewer. "
            f"Return only the title, no punctuation: {first_message[:200]}"
        )
        response = model.generate_content(prompt)
        title = response.text.strip()[:200]
        return title if title else "New Conversation"
    except Exception:
        words = first_message.split()[:5]
        return " ".join(words) if words else "New Conversation"


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.post("/conversations", response_model=ConversationOut, status_code=status.HTTP_201_CREATED)
async def create_conversation(
    body: CreateConversationBody,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    conv = CopilotConversation(
        employee_id=user.id,
        title=body.title or "New Conversation",
    )
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return conv


@router.get("/conversations", response_model=List[ConversationListItem])
async def list_conversations(
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    convs = (
        db.query(CopilotConversation)
        .filter_by(employee_id=user.id)
        .order_by(CopilotConversation.updated_at.desc())
        .all()
    )
    result = []
    for conv in convs:
        last = (
            db.query(CopilotMessage)
            .filter_by(conversation_id=conv.id)
            .order_by(CopilotMessage.created_at.desc())
            .first()
        )
        result.append(
            ConversationListItem(
                id=conv.id,
                employee_id=conv.employee_id,
                title=conv.title,
                created_at=conv.created_at,
                updated_at=conv.updated_at,
                last_message=last.content[:80] if last else None,
            )
        )
    return result


@router.get("/conversations/{conversation_id}", response_model=ConversationDetail)
async def get_conversation(
    conversation_id: int,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    conv = db.query(CopilotConversation).filter_by(id=conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    if conv.employee_id != user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    return conv


@router.patch("/conversations/{conversation_id}", response_model=ConversationOut)
async def rename_conversation(
    conversation_id: int,
    body: RenameConversationBody,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    conv = db.query(CopilotConversation).filter_by(id=conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    if conv.employee_id != user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    conv.title = body.title
    db.commit()
    db.refresh(conv)
    return conv


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_conversation(
    conversation_id: int,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    conv = db.query(CopilotConversation).filter_by(id=conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    if conv.employee_id != user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    db.delete(conv)
    db.commit()


@router.post("/conversations/{conversation_id}/messages", response_model=MessageOut)
async def send_message(
    conversation_id: int,
    body: SendMessageBody,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    # 1. Validate ownership
    conv = db.query(CopilotConversation).filter_by(id=conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    if conv.employee_id != user.id:
        raise HTTPException(status_code=403, detail="Access denied")

    # 2. Save user message
    user_msg = CopilotMessage(
        conversation_id=conversation_id,
        sender="user",
        content=body.content,
        message_type="text",
    )
    db.add(user_msg)
    db.commit()
    db.refresh(user_msg)

    # 3. Build conversation context (last 10 messages)
    recent = (
        db.query(CopilotMessage)
        .filter_by(conversation_id=conversation_id)
        .order_by(CopilotMessage.created_at.asc())
        .all()
    )
    messages_history = [{"sender": m.sender, "content": m.content} for m in recent[-10:]]

    # 4. Get employee profile
    employee_context = build_employee_context(user, db)

    # 6. Call Gemini
    ai_text = await call_gemini(messages_history, employee_context)

    # 7. Save AI response
    ai_msg = CopilotMessage(
        conversation_id=conversation_id,
        sender="ai",
        content=ai_text,
        message_type="text",
    )
    db.add(ai_msg)

    # 8. Update conversation updated_at
    conv.updated_at = datetime.utcnow()

    # 9. Auto-generate title if this is the first user message
    all_msgs = db.query(CopilotMessage).filter_by(conversation_id=conversation_id).count()
    if all_msgs <= 2 and conv.title in ("New Conversation", ""):
        new_title = await generate_title(body.content)
        conv.title = new_title

    db.commit()
    db.refresh(ai_msg)

    # 10. Return AI message
    return ai_msg
