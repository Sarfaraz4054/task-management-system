"""Password hashing, JWT creation/validation and cookie helpers."""
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import Response

import config

_hasher = PasswordHasher()  # Argon2id with safe defaults
# Used to spend the same time when an email does not exist (prevents user enumeration by timing).
DUMMY_HASH = _hasher.hash("not-a-real-password-0")


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password: str, hashed: str) -> bool:
    try:
        return _hasher.verify(hashed, password)
    except (VerificationError, InvalidHashError):
        return False


def create_access_token(user_id: int) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": now + timedelta(minutes=config.ACCESS_TOKEN_EXPIRE_MINUTES),
    }
    return jwt.encode(payload, config.SECRET_KEY, algorithm=config.ALGORITHM)


def decode_access_token(token: str) -> Optional[int]:
    try:
        payload = jwt.decode(token, config.SECRET_KEY, algorithms=[config.ALGORITHM])
        return int(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        return None


def _cookie_options(http_only: bool) -> dict:
    return {
        "httponly": http_only,
        "secure": config.COOKIE_SECURE,
        "samesite": config.COOKIE_SAMESITE,
        "max_age": config.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "path": "/",
    }


def set_csrf_cookie(response: Response, token: str) -> None:
    # Readable by JavaScript on purpose: the frontend echoes it in the X-CSRF-Token header.
    response.set_cookie(config.CSRF_COOKIE_NAME, token, **_cookie_options(http_only=False))


def set_login_cookies(response: Response, user_id: int) -> str:
    response.set_cookie(
        config.ACCESS_COOKIE_NAME, create_access_token(user_id), **_cookie_options(http_only=True)
    )
    csrf_token = secrets.token_urlsafe(32)
    set_csrf_cookie(response, csrf_token)
    return csrf_token


def clear_login_cookies(response: Response) -> None:
    for name in (config.ACCESS_COOKIE_NAME, config.CSRF_COOKIE_NAME):
        response.delete_cookie(
            name, path="/", secure=config.COOKIE_SECURE, samesite=config.COOKIE_SAMESITE
        )
