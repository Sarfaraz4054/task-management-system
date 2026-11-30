"""Pydantic schemas: validation of incoming data and shape of responses."""
import math
import re
from datetime import date, datetime, timezone
from enum import Enum
from typing import Annotated, Optional

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    PlainSerializer,
    field_validator,
)

CONTROL_CHARS = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def _clean_text(value: str) -> str:
    """Trim whitespace and reject invisible control characters."""
    value = value.strip()
    if CONTROL_CHARS.search(value):
        raise ValueError("contains invalid characters")
    return value


def _as_utc_iso(dt: datetime) -> str:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.isoformat()


UTCDateTime = Annotated[datetime, PlainSerializer(_as_utc_iso, return_type=str)]


class TaskStatus(str, Enum):
    todo = "todo"
    in_progress = "in_progress"
    completed = "completed"


class TaskPriority(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"


# ---------- Users ----------
class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def clean_name(cls, v: str) -> str:
        v = _clean_text(v)
        if len(v) < 2:
            raise ValueError("must be at least 2 characters")
        return re.sub(r"\s+", " ", v)

    @field_validator("email")
    @classmethod
    def lower_email(cls, v: str) -> str:
        return v.strip().lower()

    @field_validator("password")
    @classmethod
    def strong_password(cls, v: str) -> str:
        if not re.search(r"[A-Za-z]", v) or not re.search(r"\d", v):
            raise ValueError("must contain at least one letter and one number")
        return v


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def lower_email(cls, v: str) -> str:
        return v.strip().lower()


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    created_at: UTCDateTime


class SessionOut(BaseModel):
    user: UserOut
    csrf_token: str


# ---------- Tasks ----------
class TaskBase(BaseModel):
    model_config = ConfigDict(use_enum_values=True)

    title: str = Field(min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: TaskStatus = TaskStatus.todo
    priority: TaskPriority = TaskPriority.medium
    due_date: Optional[date] = None

    @field_validator("title")
    @classmethod
    def clean_title(cls, v: str) -> str:
        v = _clean_text(v)
        if not v:
            raise ValueError("cannot be empty")
        return v

    @field_validator("description")
    @classmethod
    def clean_description(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        v = v.strip()
        if CONTROL_CHARS.search(v.replace("\n", "").replace("\r", "").replace("\t", "")):
            raise ValueError("contains invalid characters")
        return v or None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(TaskBase):
    """PUT replaces every editable field."""


class TaskStatusUpdate(BaseModel):
    model_config = ConfigDict(use_enum_values=True)

    status: TaskStatus


class TaskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: Optional[str]
    status: TaskStatus
    priority: TaskPriority
    due_date: Optional[date]
    created_at: UTCDateTime
    updated_at: UTCDateTime


class TaskListOut(BaseModel):
    items: list[TaskOut]
    total: int
    page: int
    page_size: int
    pages: int

    @staticmethod
    def build(items, total: int, page: int, page_size: int) -> "TaskListOut":
        return TaskListOut(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            pages=max(1, math.ceil(total / page_size)),
        )


# ---------- Dashboard ----------
class DashboardStats(BaseModel):
    total: int
    completed: int
    pending: int
    overdue: int
    completion_percentage: float
    status_breakdown: dict[str, int]
    priority_breakdown: dict[str, int]
    recent_tasks: list[TaskOut]
