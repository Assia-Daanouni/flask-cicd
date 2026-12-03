import pytest

from app import create_app


@pytest.fixture
def client():
    return create_app().test_client()


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.get_json() == {"status": "ok"}


def test_home_page(client):
    r = client.get("/")
    assert r.status_code == 200
    assert b"TaskFlow" in r.data


def test_info(client):
    data = client.get("/api/info").get_json()
    assert data["name"] == "TaskFlow"
    assert "version" in data and "uptime_seconds" in data


def test_list_tasks_seeded(client):
    tasks = client.get("/api/tasks").get_json()
    assert len(tasks) == 3
    assert {"id", "title", "priority", "done"} <= set(tasks[0])


def test_create_task(client):
    r = client.post("/api/tasks", json={"title": "Nouvelle tâche", "priority": "low"})
    assert r.status_code == 201
    assert r.get_json()["title"] == "Nouvelle tâche"
    assert len(client.get("/api/tasks").get_json()) == 4


@pytest.mark.parametrize(
    "payload",
    [{}, {"title": "   "}, {"title": "x" * 121}, {"title": "ok", "priority": "urgent"}],
)
def test_create_task_invalid(client, payload):
    assert client.post("/api/tasks", json=payload).status_code == 400


def test_update_task(client):
    r = client.put("/api/tasks/2", json={"done": True, "priority": "low"})
    assert r.status_code == 200
    body = r.get_json()
    assert body["done"] is True and body["priority"] == "low"


def test_update_missing_task(client):
    assert client.put("/api/tasks/999", json={"done": True}).status_code == 404


def test_update_invalid_priority(client):
    assert client.put("/api/tasks/1", json={"priority": "x"}).status_code == 400


def test_delete_task(client):
    assert client.delete("/api/tasks/1").status_code == 204
    assert len(client.get("/api/tasks").get_json()) == 2


def test_delete_missing_task(client):
    assert client.delete("/api/tasks/999").status_code == 404


def test_unknown_route(client):
    assert client.get("/nope").status_code == 404
