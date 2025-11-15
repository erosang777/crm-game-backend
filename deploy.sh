#!/bin/bash

# Deployment script for CRM Game Application
# Domain: test-crm.duckdns.org
# Server: 152.53.13.94

set -e

echo "🚀 Starting deployment for test-crm.duckdns.org..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if .env exists
if [ ! -f .env ]; then
    echo -e "${RED}❌ .env file not found!${NC}"
    echo "Please copy .env.production to .env and fill in your values"
    exit 1
fi

echo -e "${GREEN}✅ Environment file found${NC}"

# Stop existing containers
echo -e "${YELLOW}📦 Stopping existing containers...${NC}"
# docker-compose -f docker-compose.prod.yml down

# Remove old images (optional - comment out if you want to keep them)
# echo -e "${YELLOW}🗑️  Removing old images...${NC}"
# docker-compose -f docker-compose.prod.yml rm -f

# Build images
echo -e "${YELLOW}🔨 Building Docker images...${NC}"
docker compose -f docker-compose.prod.yml build --no-cache

# Start services
echo -e "${YELLOW}🚀 Starting services...${NC}"
docker compose -f docker-compose.prod.yml up -d

# Wait for services to be healthy
echo -e "${YELLOW}⏳ Waiting for services to be healthy...${NC}"
sleep 10

# Check service status
echo -e "${YELLOW}📊 Checking service status...${NC}"
docker compose -f docker-compose.prod.yml ps

# Show logs
echo -e "${GREEN}📝 Recent logs:${NC}"
docker compose -f docker-compose.prod.yml logs --tail=50

echo ""
echo -e "${GREEN}✅ Deployment completed!${NC}"
echo ""
echo "🌐 Application URLs:"
echo "   Frontend: http://test-crm.duckdns.org"
echo "   Backend API: http://test-crm.duckdns.org/api"
echo "   API Docs: http://test-crm.duckdns.org/api/api-docs"
echo ""
echo "📊 Monitor logs with:"
echo "   docker-compose -f docker-compose.prod.yml logs -f"
echo ""
echo "🔄 To setup SSL, run:"
echo "   ./setup-ssl.sh"
