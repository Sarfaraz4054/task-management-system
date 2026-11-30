import secrets

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

import config
from auth import (
    DUMMY_HASH,
    clear_login_cookies,
    hash_password,
    set_csrf_cookie,
    set_login_cookies,
    verify_password,
)
from database import get_db
from dependencies import get_current_user
from models import User
from schemas import SessionOut, UserCreate, UserLogin, UserOut

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(data: UserCreate, db: Session = Depends(get_db)):
    if db.scalar(select(User).where(User.email == data.email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "An account with this email already exists")
    user = User(name=data.name, email=data.email, hashed_password=hash_password(data.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:  # two requests raced with the same email
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "An account with this email already exists")
    db.refresh(user)
    return user


@router.post("/login", response_model=SessionOut)
def login(data: UserLogin, response: Response, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == data.email))
    # Always run a hash verification so response time doesn't reveal if the email exists.
    password_ok = verify_password(data.password, user.hashed_password if user else DUMMY_HASH)
    if not user or not password_ok:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Incorrect email or password")
    csrf_token = set_login_cookies(response, user.id)
    return SessionOut(user=user, csrf_token=csrf_token)


@router.get("/me", response_model=SessionOut)
def me(request: Request, response: Response, user: User = Depends(get_current_user)):
    """Used by the frontend on page load to restore the session."""
    csrf_token = request.cookies.get(config.CSRF_COOKIE_NAME)
    if not csrf_token:
        csrf_token = secrets.token_urlsafe(32)
        set_csrf_cookie(response, csrf_token)
    return SessionOut(user=user, csrf_token=csrf_token)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response):
    clear_login_cookies(response)
    response.status_code = status.HTTP_204_NO_CONTENT
    return response
