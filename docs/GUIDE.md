# Simple guide to each part

Short answers to "what is this and why is it here?"

**3 tiers.** The frontend is what you see. The backend checks and saves tasks. The database keeps them. Keeping them apart means each one can be changed, scaled or restarted alone.

**Docker.** Packs an app with everything it needs into an image, so it runs the same everywhere. Docker Compose starts all three containers with one command.

**Terraform.** Describes the AWS setup as code. It compares the code with what exists and changes only the difference. It creates a private network (VPC), a firewall (security group), 3 servers (EC2), an image store (ECR) and a role that lets only the CI server push images.

**Ansible.** Installs and sets up software on the servers. Terraform builds the machines, Ansible fills them. Running it twice is safe because each step first checks whether it is already done. It runs from the CI server, because Ansible does not run on Windows.

**GitHub Actions and Jenkins.** Both run checks automatically. GitHub Actions checks every pull request before it is merged. Jenkins takes what is on `main`, checks it again and puts it live.

**SonarQube.** Reads the code and reports bugs, security problems and messy code.

**Trivy.** Looks inside the images for software with known security holes.

**Playwright.** Opens a real browser and uses the site like a person would.

**Kubernetes.** Keeps the app running. We say "2 copies of the backend" and it makes sure there are always 2. If one crashes, it is replaced. Minikube is a small Kubernetes that fits on one server.

**Database storage.** The tasks are on a persistent volume, not inside the database pod, so deleting the pod does not delete the tasks.

**Prometheus, Grafana, Alertmanager.** Prometheus collects numbers every 15 seconds. Grafana draws them. If the app does not answer for 30 seconds, Prometheus raises an alert and Alertmanager receives it.

**Passwords.** None are in the code. They are made on the servers the first time and stay there. Jenkins uses an AWS role, so no AWS keys are stored.
