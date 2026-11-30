from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database import get_db
from dependencies import get_current_user
from models import Task, User
from schemas import DashboardStats

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

STATUSES = ("todo", "in_progress", "completed")
PRIORITIES = ("low", "medium", "high")


def _count_by(db: Session, column, user_id: int, keys) -> dict[str, int]:
    rows = db.execute(
        select(column, func.count()).where(Task.user_id == user_id).group_by(column)
    ).all()
    counts = {key: 0 for key in keys}
    for key, count in rows:
        counts[key] = count
    return counts


@router.get("/stats", response_model=DashboardStats)
def get_stats(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    by_status = _count_by(db, Task.status, user.id, STATUSES)
    by_priority = _count_by(db, Task.priority, user.id, PRIORITIES)

    total = sum(by_status.values())
    completed = by_status["completed"]
    overdue = db.scalar(
        select(func.count()).select_from(Task).where(
            Task.user_id == user.id,
            Task.status != "completed",
            Task.due_date.is_not(None),
            Task.due_date < date.today(),
        )
    ) or 0
    recent = db.scalars(
        select(Task)
        .where(Task.user_id == user.id)
        .order_by(Task.created_at.desc(), Task.id.desc())
        .limit(5)
    ).all()

    return DashboardStats(
        total=total,
        completed=completed,
        pending=total - completed,
        overdue=overdue,
        completion_percentage=round(completed / total * 100, 1) if total else 0.0,
        status_breakdown=by_status,
        priority_breakdown=by_priority,
        recent_tasks=recent,
    )
