#!/bin/bash

echo "🔍 Checking database persistence..."

# Check if volume exists
echo "1. Checking Docker volume..."
docker volume inspect cms_auth_postgres_data > /dev/null 2>&1
if [ $? -eq 0 ]; then
    echo "   ✅ Volume 'cms_auth_postgres_data' exists"
else
    echo "   ❌ Volume 'cms_auth_postgres_data' does not exist"
    echo "   Creating volume..."
    docker volume create cms_auth_postgres_data
fi

# Check volume mount point
echo "2. Checking volume mount..."
VOLUME_PATH=$(docker volume inspect cms_auth_postgres_data --format '{{.Mountpoint}}')
echo "   Volume mounted at: $VOLUME_PATH"

# Connect to database and check tables
echo "3. Checking database connection and tables..."
docker compose exec cms-auth-postgres psql -U admin -d rbac_auth -c "
SELECT 
    schemaname as schema,
    tablename as table,
    tableowner as owner,
    pg_size_pretty(pg_total_relation_size(schemaname || '.' || tablename)) as size
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY tablename;
"

echo "4. Checking Alembic version table..."
docker compose exec cms-auth-postgres psql -U admin -d rbac_auth -c "
SELECT * FROM alembic_version;
"

echo "✅ Database persistence check complete!"