from datetime import date, timedelta

from fastapi.testclient import TestClient

from main import app


def make_task(client, **overrides):
    payload = {"title": "Write report", "priority": "high", "status": "todo"}
    payload.update(overrides)
    r = client.post("/tasks", json=payload)
    assert r.status_code == 201, r.text
    return r.json()


def test_tasks_require_login():
    assert TestClient(app).get("/tasks").status_code == 401
    assert TestClient(app).post("/tasks", json={"title": "x"}).status_code == 401


def test_create_and_get_task(make_client):
    client = make_client()
    task = make_task(client, description="  details  ")
    assert task["description"] == "details"
    r = client.get(f"/tasks/{task['id']}")
    assert r.status_code == 200 and r.json()["title"] == "Write report"


def test_csrf_header_is_required_for_writes(make_client):
    client = make_client()
    del client.headers["X-CSRF-Token"]
    r = client.post("/tasks", json={"title": "No csrf"})
    assert r.status_code == 403


def test_validation_errors(make_client):
    client = make_client()
    assert client.post("/tasks", json={"title": "   "}).status_code == 422
    assert client.post("/tasks", json={"title": "x", "priority": "urgent"}).status_code == 422


def test_user_cannot_access_another_users_task(make_client):
    alice = make_client()
    bob = make_client(name="Bob", email="bob@example.com")
    task = make_task(alice)
    tid = task["id"]

    assert bob.get(f"/tasks/{tid}").status_code == 404
    assert bob.put(f"/tasks/{tid}", json={"title": "hacked"}).status_code == 404
    assert bob.patch(f"/tasks/{tid}/status", json={"status": "completed"}).status_code == 404
    assert bob.delete(f"/tasks/{tid}").status_code == 404

    # Alice's task is untouched
    r = alice.get(f"/tasks/{tid}")
    assert r.status_code == 200 and r.json()["title"] == "Write report"


def test_list_only_returns_own_tasks(make_client):
    alice = make_client()
    bob = make_client(name="Bob", email="bob@example.com")
    make_task(alice, title="Alice task")
    make_task(bob, title="Bob task")
    titles = [t["title"] for t in alice.get("/tasks").json()["items"]]
    assert titles == ["Alice task"]


def test_update_status_and_delete(make_client):
    client = make_client()
    tid = make_task(client)["id"]
    r = client.patch(f"/tasks/{tid}/status", json={"status": "completed"})
    assert r.status_code == 200 and r.json()["status"] == "completed"
    assert client.put(
        f"/tasks/{tid}", json={"title": "Renamed", "status": "in_progress", "priority": "low"}
    ).json()["title"] == "Renamed"
    assert client.delete(f"/tasks/{tid}").status_code == 204
    assert client.get(f"/tasks/{tid}").status_code == 404


def test_search_filter_sort_and_pagination(make_client):
    client = make_client()
    make_task(client, title="Buy milk", priority="low", due_date=str(date.today() + timedelta(days=5)))
    make_task(client, title="Buy 100% organic", priority="high", due_date=str(date.today() + timedelta(days=1)))
    make_task(client, title="Plan trip", priority="high", status="completed")

    assert client.get("/tasks", params={"search": "buy"}).json()["total"] == 2
    assert client.get("/tasks", params={"search": "%"}).json()["total"] == 1  # literal %, not wildcard
    assert client.get("/tasks", params={"priority": "high", "status": "completed"}).json()["total"] == 1

    by_due = client.get("/tasks", params={"sort_by": "due_date", "order": "asc"}).json()["items"]
    assert [t["title"] for t in by_due] == ["Buy 100% organic", "Buy milk", "Plan trip"]  # no date last

    page = client.get("/tasks", params={"page": 2, "page_size": 2}).json()
    assert page["total"] == 3 and page["pages"] == 2 and len(page["items"]) == 1


def test_dashboard_stats_are_per_user(make_client):
    alice = make_client()
    bob = make_client(name="Bob", email="bob@example.com")
    yesterday = str(date.today() - timedelta(days=1))
    make_task(alice, status="completed")
    make_task(alice, status="todo", due_date=yesterday)  # overdue
    make_task(alice, status="in_progress")
    make_task(bob)

    stats = alice.get("/dashboard/stats").json()
    assert stats["total"] == 3
    assert stats["completed"] == 1
    assert stats["pending"] == 2
    assert stats["overdue"] == 1
    assert stats["completion_percentage"] == 33.3
    assert stats["status_breakdown"]["in_progress"] == 1
    assert len(stats["recent_tasks"]) == 3
