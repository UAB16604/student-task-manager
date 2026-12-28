// Jenkins runs this for every change on main. The "demo" job runs the same checks on demo/*
// branches, but never pushes or deploys them.
pipeline {
  agent any

  options {
    timestamps()
    disableConcurrentBuilds()
    timeout(time: 40, unit: 'MINUTES')
    buildDiscarder(logRotator(numToKeepStr: '20'))
  }

  environment {
    TAG = "${env.BUILD_NUMBER}"
    COMPOSE_PROJECT_NAME = "ui-${env.JOB_BASE_NAME}"
    SONAR_PROJECT = "student-${env.JOB_BASE_NAME}"
    MONGO_PASSWORD = 'only-needed-to-read-the-compose-file'
  }

  stages {
    stage('Unit Tests') {
      steps {
        sh 'docker build --target test --tag task-backend-test app/backend'
        sh 'docker run --rm task-backend-test'
      }
    }

    stage('SonarQube Analysis') {
      steps {
        withCredentials([string(credentialsId: 'sonar-token', variable: 'SONAR_TOKEN')]) {
          sh '''
            docker run --rm --network host --user "$(id -u):$(id -g)" \
              --env SONAR_HOST_URL=http://localhost:9000 --env SONAR_TOKEN --env SONAR_USER_HOME=/tmp/.sonar \
              --volume "$WORKSPACE:/usr/src" sonarsource/sonar-scanner-cli:12.5 \
              -Dsonar.projectKey="$SONAR_PROJECT" -Dsonar.projectName="$SONAR_PROJECT"
          '''
        }
      }
    }

    stage('Build Images') {
      steps {
        sh 'docker compose build --pull'
      }
    }

    stage('Trivy Image Scan') {
      steps {
        sh 'bash scripts/scan-image.sh "$REGISTRY/task-backend:$TAG" trivy-backend.txt'
        sh 'bash scripts/scan-image.sh "$REGISTRY/task-frontend:$TAG" trivy-frontend.txt'
      }
    }

    stage('UI Tests (Playwright)') {
      steps {
        sh 'bash scripts/ui-tests.sh'
      }
      post {
        always {
          junit testResults: 'tests/ui/results/junit.xml', allowEmptyResults: true
        }
      }
    }

    stage('Push to ECR') {
      when { expression { env.JOB_BASE_NAME == 'task-manager' } }
      steps {
        sh '''
          aws ecr get-login-password --region "$AWS_REGION" |
            docker login --username AWS --password-stdin "$REGISTRY"
          docker push "$REGISTRY/task-backend:$TAG"
          docker push "$REGISTRY/task-frontend:$TAG"
        '''
      }
    }

    stage('Deploy to Kubernetes') {
      when { expression { env.JOB_BASE_NAME == 'task-manager' } }
      steps {
        withCredentials([sshUserPrivateKey(credentialsId: 'app-server', keyFileVariable: 'SSH_KEY')]) {
          sh 'bash scripts/deploy.sh'
        }
      }
    }
  }

  post {
    always {
      archiveArtifacts artifacts: 'trivy-*.txt, tests/ui/results/**/*.png', allowEmptyArchive: true
      sh 'docker logout "$REGISTRY" || true; docker image prune --force --filter until=48h'
    }
  }
}
