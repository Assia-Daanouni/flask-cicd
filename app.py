import os
import threading
import time
from datetime import datetime, timezone

from flask import Flask, jsonify, render_template, request

PRIORITIES = ("low", "medium", "high")


def create_app():
    app = Flask(__name__)
    started = time.time()
    lock = threading.Lock()
    store = {"next_id": 1, "tasks": []}

    def now():
        return datetime.now(timezone.utc).isoformat(timespec="seconds")

    def add_task(title, priority="medium"):
        task = {
            "id": store["next_id"],
            "title": title,
            "priority": priority,
            "done": False,
            "created_at": now(),
        }
        store["next_id"] += 1
        store["tasks"].append(task)
        return task

    # Données de démonstration
    add_task("Écrire les tests unitaires avec pytest", "high")
    add_task("Configurer le pipeline Jenkins", "high")
    add_task("Publier l'image sur Docker Hub", "medium")
    store["tasks"][0]["done"] = True

    def find(task_id):
        return next((t for t in store["tasks"] if t["id"] == task_id), None)

    @app.route("/")
    def home():
        return render_template("index.html")

    @app.route("/health")
    def health():
        return jsonify(status="ok")

    @app.route("/api/info")
    def info():
        return jsonify(
            name="TaskFlow",
            version=os.environ.get("APP_VERSION", "dev"),
            uptime_seconds=int(time.time() - started),
        )

    @app.route("/api/tasks", methods=["GET"])
    def list_tasks():
        with lock:
            return jsonify(store["tasks"])

    @app.route("/api/tasks", methods=["POST"])
    def create_task():
        data = request.get_json(silent=True) or {}
        title = str(data.get("title", "")).strip()
        priority = data.get("priority", "medium")
        if not title:
            return jsonify(error="Le titre est obligatoire"), 400
        if len(title) > 120:
            return jsonify(error="Titre trop long (120 max)"), 400
        if priority not in PRIORITIES:
            return jsonify(error="Priorité invalide"), 400
        with lock:
            task = add_task(title, priority)
        return jsonify(task), 201

    @app.route("/api/tasks/<int:task_id>", methods=["PUT"])
    def update_task(task_id):
        data = request.get_json(silent=True) or {}
        with lock:
            task = find(task_id)
            if task is None:
                return jsonify(error="Tâche introuvable"), 404
            if "title" in data:
                title = str(data["title"]).strip()
                if not title or len(title) > 120:
                    return jsonify(error="Titre invalide"), 400
                task["title"] = title
            if "priority" in data:
                if data["priority"] not in PRIORITIES:
                    return jsonify(error="Priorité invalide"), 400
                task["priority"] = data["priority"]
            if "done" in data:
                task["done"] = bool(data["done"])
            return jsonify(task)

    @app.route("/api/tasks/<int:task_id>", methods=["DELETE"])
    def delete_task(task_id):
        with lock:
            task = find(task_id)
            if task is None:
                return jsonify(error="Tâche introuvable"), 404
            store["tasks"].remove(task)
        return "", 204

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
