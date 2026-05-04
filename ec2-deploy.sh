#!/bin/bash
# ============================================================
#  ec2-deploy.sh
#  Run this script ON your EC2 instance (Amazon Linux 2023 / Ubuntu 22.04)
#  to install Docker, clone the project and start PropTour.
#
#  Usage (after SSH-ing into EC2):
#    chmod +x ec2-deploy.sh
#    ./ec2-deploy.sh
# ============================================================

set -e

echo "======================================================"
echo "  PropTour — EC2 Deployment Script"
echo "======================================================"

# ── Detect OS ─────────────────────────────────────────────────────────────
if [ -f /etc/os-release ]; then
  . /etc/os-release
  OS=$ID
fi

# ── Install Docker ────────────────────────────────────────────────────────
echo "▶  Installing Docker…"
if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
  sudo apt-get update -y
  sudo apt-get install -y ca-certificates curl gnupg lsb-release
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] \
    https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list
  sudo apt-get update -y
  sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
else
  # Amazon Linux 2023
  sudo yum update -y
  sudo yum install -y docker
  sudo systemctl start docker
  sudo systemctl enable docker
  # Install Docker Compose v2
  COMPOSE_VERSION=$(curl -s https://api.github.com/repos/docker/compose/releases/latest | grep '"tag_name"' | cut -d'"' -f4)
  sudo curl -L "https://github.com/docker/compose/releases/download/${COMPOSE_VERSION}/docker-compose-$(uname -s)-$(uname -m)" \
    -o /usr/local/bin/docker-compose
  sudo chmod +x /usr/local/bin/docker-compose
fi

sudo usermod -aG docker $USER
echo "✅  Docker installed"

# ── Clone project ─────────────────────────────────────────────────────────
echo ""
echo "▶  Cloning PropTour repository…"
# Replace this URL with your actual GitHub repo
git clone https://github.com/YOUR_USERNAME/proptour.git /opt/proptour || {
  echo "  Repo already cloned, pulling latest…"
  cd /opt/proptour && git pull
}
cd /opt/proptour

# ── Copy env file ─────────────────────────────────────────────────────────
echo ""
echo "⚠️  Copy your backend/.env file to /opt/proptour/backend/.env"
echo "   You can use: scp -i key.pem backend/.env ec2-user@<EC2_IP>:/opt/proptour/backend/.env"
echo ""
read -p "Press ENTER once you've copied the .env file…"

# ── Build and start ───────────────────────────────────────────────────────
echo ""
echo "▶  Building and starting Docker containers…"
docker compose up --build -d

echo ""
echo "▶  Checking container health…"
sleep 15
docker compose ps

echo ""
echo "======================================================"
echo "  ✅  PropTour is running!"
echo "  Open http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4)"
echo "  Make sure EC2 Security Group allows port 80 (HTTP)"
echo "======================================================"
