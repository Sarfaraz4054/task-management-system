from fastapi.testclient import TestClient

from main import app
from models import User

CREDS = {"name": "Alice", "email": "alice@example.com", "password": "Password123"}


def test_register_success_hides_password():
    client = TestClient(app)
    r = client.post("/auth/register", json=CREDS)
    assert r.status_code == 201
    body = r.json()
    assert body["email"] == "alice@example.com"
    assert "password" not in body and "hashed_password" not in body


def test_password_is_stored_as_argon2_hash(db_session):
    TestClient(app).post("/auth/register", json=CREDS)
    user = db_session.query(User).one()
    assert user.hashed_password.startswith("$argon2")
    assert user.hashed_password != CREDS["password"]


def test_duplicate_email_rejected():
    client = TestClient(app)
    client.post("/auth/register", json=CREDS)
    r = client.post("/auth/register", json={**CREDS, "email": "ALICE@example.com"})
    assert r.status_code == 409


def test_weak_password_rejected():
    r = TestClient(app).post("/auth/register", json={**CREDS, "password": "short"})
    assert r.status_code == 422
    assert r.json()["detail"] == "Validation failed"
    assert any(e["field"] == "password" for e in r.json()["errors"])


def test_login_sets_http_only_cookie():
    client = TestClient(app)
    client.post("/auth/register", json=CREDS)
    r = client.post("/auth/login", json={"email": CREDS["email"], "password": CREDS["password"]})
    assert r.status_code == 200
    set_cookie_headers = r.headers.get_list("set-cookie")
    access = next(h for h in set_cookie_headers if h.startswith("access_token="))
    assert "httponly" in access.lower()
    assert "access_token" not in r.json()  # token must never be in the JSON body


def test_login_wrong_password():
    client = TestClient(app)
    client.post("/auth/register", json=CREDS)
    r = client.post("/auth/login", json={"email": CREDS["email"], "password": "WrongPass999"})
    assert r.status_code == 401


def test_login_unknown_email():
    r = TestClient(app).post("/auth/login", json={"email": "nobody@example.com", "password": "x"})
    assert r.status_code == 401


def test_me_requires_authentication():
    assert TestClient(app).get("/auth/me").status_code == 401


def test_me_returns_user_after_login(make_client):
    client = make_client()
    r = client.get("/auth/me")
    assert r.status_code == 200
    assert r.json()["user"]["email"] == "alice@example.com"


def test_logout_ends_session(make_client):
    client = make_client()
    assert client.post("/auth/logout").status_code == 204
    client.cookies.clear()
    assert client.get("/auth/me").status_code == 401


def test_tampered_token_rejected():
    client = TestClient(app)
    client.cookies.set("access_token", "not.a.real.token")
    assert client.get("/tasks").status_code == 401
