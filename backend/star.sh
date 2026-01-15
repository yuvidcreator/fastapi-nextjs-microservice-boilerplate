#!/bin/bash
# =============================================================================
# FastAPI Backend Quick Start Script
# =============================================================================
#
# This script helps you get the backend running in 5 minutes.
# It walks you through each step with clear explanations.
#
# Usage: ./quick-start.sh
#
# =============================================================================

set -e  # Exit on any error

# Colors for pretty output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}"
echo "═══════════════════════════════════════════════════════════════"
echo "  FastAPI RBAC Backend - Quick Start"
echo "═══════════════════════════════════════════════════════════════"
echo -e "${NC}"

# =============================================================================
# Step 1: Check Prerequisites
# =============================================================================

echo -e "${YELLOW}📋 Step 1: Checking prerequisites...${NC}"

# Check Docker
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker is not installed${NC}"
    echo "Please install Docker from: https://docs.docker.com/get-docker/"
    exit 1
fi

# Check Docker Compose
if ! command -v docker compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose is not installed${NC}"
    echo "Please install Docker Compose from: https://docs.docker.com/compose/install/"
    exit 1
fi

echo -e "${GREEN}✅ Docker found: $(docker --version)${NC}"
echo -e "${GREEN}✅ Docker Compose found: $(docker compose --version)${NC}"
echo ""

# =============================================================================
# Step 2: Environment Setup
# =============================================================================

echo -e "${YELLOW}📝 Step 2: Setting up environment...${NC}"

if [ ! -f .env ]; then
    echo "Creating .env file from template..."
    cp .env.example .env
    echo -e "${GREEN}✅ .env file created${NC}"
    echo -e "${YELLOW}⚠️  Remember to update .env with your settings:${NC}"
    echo "   - SECRET_KEY (generate with: openssl rand -hex 32)"
    echo "   - OAuth credentials (if you want social login)"
    echo ""
else
    echo -e "${GREEN}✅ .env file already exists${NC}"
    echo ""
fi

# =============================================================================
# Step 3: Start Services
# =============================================================================

echo -e "${YELLOW}🚀 Step 3: Starting Docker services...${NC}"
echo "This will start:"
echo "  - PostgreSQL (database)"
echo "  - Redis (cache/sessions)"
echo "  - FastAPI Auth backend (your application)"
echo ""

# Stop any existing containers
docker compose down 2>/dev/null || true

# Build and start services
echo "Building containers (this may take a few minutes)..."
docker compose build

echo "Starting services..."
docker compose up -d

# Wait for services to be healthy
echo "Waiting for services to be ready..."
sleep 10

# Check service health
if docker compose ps | grep -q "unhealthy\|Exit"; then
    echo -e "${RED}❌ Some services failed to start${NC}"
    echo "Check logs with: docker compose logs"
    exit 1
fi

echo -e "${GREEN}✅ All services started successfully${NC}"
echo ""

# =============================================================================
# Step 4: Database Setup
# =============================================================================

echo -e "${YELLOW}🗄️  Step 4: Setting up database...${NC}"

# Run migrations
echo "Creating database tables..."
docker compose exec -T backend alembic upgrade head

echo -e "${GREEN}✅ Database tables created${NC}"
echo ""

# =============================================================================
# Step 5: Success!
# =============================================================================

echo -e "${GREEN}"
echo "═══════════════════════════════════════════════════════════════"
echo "  ✅ Backend Started Successfully!"
echo "═══════════════════════════════════════════════════════════════"
echo -e "${NC}"

echo "🌐 Your API is now running at:"
echo ""
echo "   📚 API Documentation:  http://localhost:8000/docs"
echo "   📖 Alternative Docs:   http://localhost:8000/redoc"
echo "   ❤️  Health Check:      http://localhost:8000/api/v1/health"
echo ""

echo "🔧 Useful commands:"
echo ""
echo "   View logs:             docker compose logs -f"
echo "   Stop services:         docker compose down"
echo "   Restart services:      docker compose restart"
echo "   Access database:       docker compose exec postgres psql -U admin -d rbac_auth"
echo "   Run migrations:        docker compose exec backend alembic upgrade head"
echo ""

echo "📝 Next steps:"
echo ""
echo "   1. Test the API at http://localhost:8000/docs"
echo "   2. Register a test user using the /auth/register endpoint"
echo "   3. Explore the interactive API documentation"
echo "   4. Build the Next.js frontend to connect to this backend"
echo ""

echo -e "${BLUE}🎉 Happy coding!${NC}"
echo ""