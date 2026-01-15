#!/bin/bash

# Script to run alembic migrations for different environments

ENV=${1:-docker}  # Default to local if no environment specified

echo "Running migrations for $ENV environment..."

case $ENV in
    "local")
        # For local SQLite
        cp alembic/local.ini alembic.ini
        alembic upgrade head
        ;;
    "docker")
        # For Docker PostgreSQL
        cp alembic/docker.ini alembic.ini
        alembic upgrade head
        ;;
    "production")
        # For production PostgreSQL
        cp alembic/production.ini alembic.ini
        alembic upgrade head
        ;;
    *)
        echo "Unknown environment: $ENV"
        echo "Usage: ./scripts/migrate.sh [local|docker|production]"
        exit 1
        ;;
esac