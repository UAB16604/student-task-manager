# Student Task Manager

A small website where students keep track of their tasks: add a task with a subject and due date, mark it as done, or delete it. The project shows a full DevOps setup around it, from code to a monitored app on AWS.

## How it fits together

| Part | Tool | Folder |
|---|---|---|
| Frontend, backend, database | nginx, Node.js (Express), MongoDB | `app/` |
| Containers | Docker, Docker Compose | `docker-compose.yml` |
| Servers | Terraform (VPC, security group, 3 EC2 servers, ECR, IAM role) | `infra/terraform/` |
| Server setup | Ansible | `infra/ansible/` |
| CI on every pull request | GitHub Actions | `.github/workflows/` |
| CI/CD on `main` | Jenkins, SonarQube, Trivy, Playwright | `Jenkinsfile`, `ci/` |
| Running the app | Kubernetes (Minikube) | `k8s/` |
| Monitoring and alerts | Prometheus, Grafana, Alertmanager | `monitoring/` |

The browser talks only to nginx. nginx serves the page and passes `/api` calls to the backend, and only the backend can log in to MongoDB.

## Try it without Docker

Needs Node.js 24. Tasks are kept in memory, so they are gone after a restart.

```
cd app/backend
npm install
npm test
npm run dev
```

Then open http://localhost:3000.

## Run all three tiers with Docker

```
cp .env.example .env
docker compose up --build --wait
```

Then open http://localhost:8080. Change the password in `.env` first if others can reach your computer.

## Put it on AWS

Needs Terraform, the AWS CLI (signed in with `aws login`) and an SSH key pair.

```
export SSH_KEY=~/keys/task-manager
bash infra/up.sh
```

This creates the servers, installs everything and prints the links. Running it again only changes what is different. Only your own IP address can open the servers; run it again if your address changes.

| Command | What it does |
|---|---|
| `bash infra/stop.sh` | Stops the servers, so they cost nothing per hour |
| `bash infra/start.sh` | Starts them again and prints the new links |
| `bash infra/destroy.sh` | Deletes everything on AWS |

## The pipeline

Jenkins checks `main` every two minutes and runs each change through these steps. If one fails, nothing after it runs.

1. Unit tests
2. SonarQube code check, which must pass its quality gate
3. Build the images
4. Trivy scan, which fails on critical vulnerabilities that have a fix
5. Playwright tests in a real browser against all three tiers
6. Push the images to Amazon ECR
7. Deploy to Kubernetes and wait until the new version answers

Branches named `demo/...` run through steps 1 to 5 in a separate job and are never deployed.

## Branches

`feature/...` and `fix/...` branches are merged into `dev` by pull request. `dev` is merged into `main` for a release.
