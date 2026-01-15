#!/bin/bash

if [ -z "$1" ]; then
    echo "Usage: $0 <backup_file.sql>"
    echo "Available backups:"
    ls -la postgres_backups/backup_*.sql 2>/dev/null || echo "No backups found"
    exit 1
fi

BACKUP_FILE=$1

if [ ! -f "$BACKUP_FILE" ]; then
    echo "❌ Backup file not found: $BACKUP_FILE"
    exit 1
fi

echo "🔄 Restoring database from: $BACKUP_FILE"

read -p "⚠️  This will overwrite existing data. Continue? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Restoration cancelled."
    exit 1
fi

# Drop and recreate database
echo "1. Preparing database..."
docker compose exec cms-auth-postgres psql -U admin -d postgres -c "
DROP DATABASE IF EXISTS rbac_auth;
CREATE DATABASE rbac_auth;
"

# Restore from backup
echo "2. Restoring data..."
docker compose exec -T cms-auth-postgres psql -U admin rbac_auth < $BACKUP_FILE

echo "✅ Database restored successfully!"