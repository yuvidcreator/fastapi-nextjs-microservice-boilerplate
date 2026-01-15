#!/bin/bash

set -e

# Set environment to local
export ENVIRONMENT=local

# Run migrations
# alembic upgrade head
./scripts/migrate.sh

# Run the application
uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload