#!/bin/bash

BACKUP_DIR="./postgres_backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/backup_$TIMESTAMP.sql"

echo "💾 Creating database backup..."

mkdir -p $BACKUP_DIR

# Create backup
docker compose exec cms-auth-postgres pg_dump -U admin rbac_auth > $BACKUP_FILE

if [ $? -eq 0 ]; then
    echo "✅ Backup created: $BACKUP_FILE"
    echo "   Size: $(du -h $BACKUP_FILE | cut -f1)"
else
    echo "❌ Backup failed!"
    exit 1
fi

# Keep only last 7 backups
echo "🧹 Cleaning old backups (keeping last 7)..."
cd $BACKUP_DIR
ls -t backup_*.sql | tail -n +8 | xargs rm -f
cd -

echo "🎉 Backup process complete!"