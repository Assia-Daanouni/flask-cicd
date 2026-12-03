# TaskFlow — Projet 2 : Pipeline CI/CD Jenkins + Docker

Application Flask de gestion de tâches (API REST + interface web), testée avec pytest,
conteneurisée avec Docker et déployée par un pipeline Jenkins.

## Structure
    app.py            Application Flask (API + page web)
    test_app.py       Tests unitaires pytest
    templates/        Page HTML
    static/           CSS et JavaScript
    Dockerfile        Image de l'application
    Jenkinsfile       Pipeline CI/CD
    requirements.txt  Dépendances

## Lancer en local
    python -m venv venv
    venv\Scripts\activate
    pip install -r requirements.txt
    python app.py            # http://localhost:5000

## Tests
    python -m pytest -v

## API
| Méthode | Route             | Description          |
|---------|-------------------|----------------------|
| GET     | /health           | État de l'application|
| GET     | /api/info         | Version et uptime    |
| GET     | /api/tasks        | Lister les tâches    |
| POST    | /api/tasks        | Créer une tâche      |
| PUT     | /api/tasks/<id>   | Modifier une tâche   |
| DELETE  | /api/tasks/<id>   | Supprimer une tâche  |

## Docker
    docker build -t taskflow .
    docker run -d -p 5000:5000 --name taskflow-app taskflow

## Pipeline Jenkins
Checkout → Install → Tests → Build image → Push Docker Hub → Pull → Deploy → Verify.
Prérequis : credentials Jenkins `dockerhub-credentials` (identifiant + token Docker Hub)
et Docker Desktop démarré.
