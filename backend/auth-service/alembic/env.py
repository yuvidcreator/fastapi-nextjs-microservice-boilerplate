import asyncio
from logging.config import fileConfig
import sys
from pathlib import Path

# Add the app directory to the path so we can import our models and settings
sys.path.append(str(Path(__file__).parent.parent))

from sqlalchemy import pool
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import async_engine_from_config

from alembic import context

# Import your models and settings
from app.models import Base, models
from app.core.config import settings

# this is the Alembic Config object, which provides
# access to the values within the .ini file in use.
config = context.config

# Interpret the config file for Python logging.
# This line sets up loggers basically.
if config.config_file_name is not None:
    try:
        fileConfig(config.config_file_name)
    except Exception:
        # If logging config fails, set up basic logging
        import logging
        logging.basicConfig(level=logging.INFO)

# Set target metadata
target_metadata = Base.metadata

# # Override sqlalchemy.url from settings if not in alembic.ini
# if not config.get_main_option("sqlalchemy.url"):
#     # Get database URL from settings (remove async driver for alembic)
#     db_url = settings.DATABASE_URL.replace("+asyncpg", "").replace("+aiosqlite", "")
#     config.set_main_option("sqlalchemy.url", db_url)

# Override the sqlalchemy.url from settings
# Alembic uses synchronous SQLAlchemy, so we need to convert async URL to sync URL
def get_sync_url():
    url = settings.DATABASE_URL
    
    # Replace async driver with sync driver
    # if url.startswith("postgresql+asyncpg"):
    #     # url = url.replace("postgresql+asyncpg", "postgresql")
    #     pass
    
    if url.startswith("sqlite+aiosqlite"):
        url = url.replace("sqlite+aiosqlite", "sqlite")
    
    print(url)
    return url

config.set_main_option("sqlalchemy.url", get_sync_url())

def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode.

    This configures the context with just a URL
    and not an Engine, though an Engine is acceptable
    here as well.  By skipping the Engine creation
    we don't even need a DBAPI to be available.

    Calls to context.execute() here emit the given string to the
    script output.

    """
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection: Connection) -> None:
    context.configure(connection=connection, target_metadata=target_metadata)

    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    """In this scenario we need to create an Engine
    and associate a connection with the context."""

    connectable = async_engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)

    await connectable.dispose()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode."""

    asyncio.run(run_async_migrations())


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()