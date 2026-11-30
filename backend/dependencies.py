"""Reusable FastAPI dependencies."""
import secrets

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

import config
from auth import decode_access_token
from database import get_db
from models import User

SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    """Authenticate via the HTTP-only cookie and enforce CSRF on state-changing requests."""
    token = request.cookies.get(config.ACCESS_COOKIE_NAME)
    user_id = decode_access_token(token) if token else None
    if user_id is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")

    if request.method not in SAFE_METHODS:
        # Double-submit cookie check: header must match the csrf cookie.
        cookie_token = request.cookies.get(config.CSRF_COOKIE_NAME, "")
        header_token = request.headers.get("X-CSRF-Token", "")
        if not cookie_token or not secrets.compare_digest(cookie_token, header_token):
            raise HTTPException(status.HTTP_403_FORBIDDEN, "CSRF token missing or invalid")

    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    return user
