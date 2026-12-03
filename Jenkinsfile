pipeline {
    agent any

    environment {
        // Remplacer TON_USER par ton identifiant Docker Hub
        IMAGE     = "TON_USER/taskflow"
        TAG       = "${BUILD_NUMBER}"
        CONTAINER = "taskflow-app"
    }

    stages {
        stage('Checkout') {
            steps {
                git branch: 'main',
                    url: 'https://github.com/Assia-Daanouni/flask-cicd.git'
            }
        }

        stage('Install dependencies') {
            steps {
                bat 'python -m venv venv'
                bat 'venv\\Scripts\\pip install -r requirements.txt'
            }
        }

        stage('Unit tests') {
            steps {
                bat 'venv\\Scripts\\python -m pytest -v'
            }
        }

        stage('Build Docker image') {
            steps {
                bat 'docker build --build-arg BUILD_NUMBER=%TAG% -t %IMAGE%:%TAG% -t %IMAGE%:latest .'
            }
        }

        stage('Push to Docker Hub') {
            steps {
                withCredentials([usernamePassword(credentialsId: 'dockerhub-credentials',
                                 usernameVariable: 'DH_USER', passwordVariable: 'DH_PASS')]) {
                    bat 'echo %DH_PASS%| docker login -u %DH_USER% --password-stdin'
                    bat 'docker push %IMAGE%:%TAG%'
                    bat 'docker push %IMAGE%:latest'
                }
            }
        }

        stage('Pull from Docker Hub') {
            steps {
                bat 'docker pull %IMAGE%:%TAG%'
            }
        }

        stage('Deploy') {
            steps {
                bat 'docker rm -f %CONTAINER% 2>nul || exit 0'
                bat 'docker run -d --name %CONTAINER% -p 5000:5000 %IMAGE%:%TAG%'
            }
        }

        stage('Verify') {
            steps {
                bat 'ping -n 8 127.0.0.1 >nul'
                bat 'curl -f http://localhost:5000/health'
                bat 'curl -f http://localhost:5000/api/tasks'
            }
        }
    }

    post {
        always  { bat 'docker logout' }
        success { echo 'Application déployée et vérifiée sur http://localhost:5000' }
        failure { echo 'Pipeline en échec : consulter les logs' }
    }
}
