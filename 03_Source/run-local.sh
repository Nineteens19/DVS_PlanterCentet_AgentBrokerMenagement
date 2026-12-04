#!/usr/bin/env bash

# ==============================================================================
# Insurance Agent & Broker Management System — Local Runner Script (macOS / Linux)
# ==============================================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
RED='\033[0;31m'
NC='\033[0m'
BOLD='\033[1m'

print_header() {
    echo -e "${CYAN}==============================================================================${NC}"
    echo -e "${BOLD}${BLUE}  🛡️  Insurance Agent & Broker Management System — Local Runner${NC}"
    echo -e "${CYAN}==============================================================================${NC}"
}

check_prerequisites() {
    echo -e "${YELLOW}🔍 Checking local environment prerequisites...${NC}"
    
    if command -v node >/dev/null 2>&1; then
        echo -e "  ✅ Node.js: $(node -v)"
    else
        echo -e "  ${RED}❌ Node.js is not installed or not in PATH!${NC}"
    fi

    if command -v npm >/dev/null 2>&1; then
        echo -e "  ✅ npm:     v$(npm -v)"
    else
        echo -e "  ${RED}❌ npm is not installed!${NC}"
    fi

    if command -v dotnet >/dev/null 2>&1; then
        echo -e "  ✅ .NET:    $(dotnet --version)"
    else
        echo -e "  ${YELLOW}⚠️  .NET SDK not detected (needed only for local backend run without Docker)${NC}"
    fi

    if command -v docker >/dev/null 2>&1; then
        if docker info >/dev/null 2>&1; then
            echo -e "  ✅ Docker:  Running ($(docker --version | awk '{print $3}' | tr -d ','))"
        else
            echo -e "  ${YELLOW}⚠️  Docker is installed but daemon is NOT running${NC}"
        fi
    else
        echo -e "  ${YELLOW}⚠️  Docker not installed${NC}"
    fi
    echo ""
}

run_frontend_only() {
    echo -e "${GREEN}🚀 Starting Frontend Portal (Standalone Demo Mode with In-Memory Mock Engine)...${NC}"
    echo -e "   URL: ${BOLD}http://localhost:3000${NC}"
    echo -e "   Demo Mode: ${GREEN}Enabled (Auto-fallback to Mock Engine, no DB setup required)${NC}"
    echo ""
    cd "$SCRIPT_DIR/src/frontend"
    if [ ! -d "node_modules" ]; then
        echo -e "${YELLOW}Installing frontend dependencies first...${NC}"
        npm install
    fi
    npm run dev
}

run_docker_full() {
    echo -e "${GREEN}🐳 Starting Full Stack via Docker Compose...${NC}"
    echo -e "   - SQL Server 2022:  localhost:1433"
    echo -e "   - Backend Web API:  http://localhost:5001"
    echo -e "   - Frontend Portal:  http://localhost:3000"
    echo ""
    docker compose up --build -d
    echo ""
    echo -e "${GREEN}✅ All containers started in background!${NC}"
    echo -e "   Check container status: ${BOLD}docker compose ps${NC}"
    echo -e "   View logs:              ${BOLD}docker compose logs -f${NC}"
    echo -e "   Stop containers:        ${BOLD}./run-local.sh stop${NC} or ${BOLD}docker compose down${NC}"
}

run_docker_db_only() {
    echo -e "${GREEN}🗄️ Starting Microsoft SQL Server 2022 Container only...${NC}"
    docker compose up -d database
    echo -e "${GREEN}✅ Database container ready on localhost:1433!${NC}"
    echo -e "   Now you can run the backend API locally via:"
    echo -e "   ${BOLD}dotnet run --project src/backend/ManagedAgentBroker.API${NC}"
}

run_backend_only() {
    echo -e "${GREEN}⚙️ Starting Backend API (.NET 8 Web API)...${NC}"
    echo -e "   Swagger / Health: ${BOLD}http://localhost:5000/swagger${NC}"
    echo ""
    dotnet run --project "$SCRIPT_DIR/src/backend/ManagedAgentBroker.API"
}

stop_docker() {
    echo -e "${YELLOW}🛑 Stopping all Docker containers...${NC}"
    docker compose down
    echo -e "${GREEN}✅ Containers stopped.${NC}"
}

MODE="${1:-}"

print_header
check_prerequisites

if [ -z "$MODE" ]; then
    echo -e "${BOLD}Select execution mode:${NC}"
    echo -e "  ${CYAN}[1]${NC} Frontend Portal (Standalone Demo Mode) — ${GREEN}Fastest, zero DB config, http://localhost:3000${NC}"
    echo -e "  ${CYAN}[2]${NC} Full Stack (Docker Compose) — ${BLUE}SQL Server + .NET API (5001) + Next.js (3000)${NC}"
    echo -e "  ${CYAN}[3]${NC} Database Only (Docker) — ${YELLOW}Start SQL Server on 1433 for local backend dev${NC}"
    echo -e "  ${CYAN}[4]${NC} Backend API Only (Local .NET) — ${BLUE}http://localhost:5000${NC}"
    echo -e "  ${CYAN}[5]${NC} Stop all Docker containers (${BOLD}docker compose down${NC})"
    echo -e "  ${CYAN}[0]${NC} Exit"
    echo ""
    read -p "Enter choice [1-5, default 1]: " CHOICE
    CHOICE="${CHOICE:-1}"
else
    case "$MODE" in
        "frontend"|"fe"|"1") CHOICE="1" ;;
        "docker"|"full"|"2") CHOICE="2" ;;
        "db"|"database"|"3") CHOICE="3" ;;
        "backend"|"api"|"4") CHOICE="4" ;;
        "stop"|"down"|"5")   CHOICE="5" ;;
        *)
            echo -e "${RED}Unknown mode: $MODE${NC}"
            echo "Usage: ./run-local.sh [frontend|docker|db|backend|stop]"
            exit 1
            ;;
    esac
fi

case "$CHOICE" in
    1) run_frontend_only ;;
    2) run_docker_full ;;
    3) run_docker_db_only ;;
    4) run_backend_only ;;
    5) stop_docker ;;
    0) echo "Exiting."; exit 0 ;;
    *) echo -e "${RED}Invalid selection. Exiting.${NC}"; exit 1 ;;
esac
