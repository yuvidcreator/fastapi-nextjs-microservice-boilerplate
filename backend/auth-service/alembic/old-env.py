"""
Alembic Migration Environment

This file configures how Alembic connects to your database and runs migrations.
It's the bridge between Alembic and your application's database configuration.

What happens here:
1. Import your application's Base and models
2. Connect to the database using your application's settings
3. Run migrations in the correct context (online vs offline)

Two Migration Modes:

**Offline Mode** (generate SQL without executing):
- Used for manual SQL generation
- Run: alembic upgrade head --sql > migration.sql
- Useful for DBAs who want to review SQL before applying
- No database connection needed

**Online Mode** (execute migrations directly):
- Used for automatic migrations
- Run: alembic upgrade head
- Connects to database and applies changes immediately
- This is what you'll use most of the time

Understanding the Process:

When you run `alembic upgrade head`:
1. Alembic reads alembic.ini to find this env.py file
2. env.py imports your models and database configuration
3. Alembic compares current database schema to your models
4. Alembic executes migration scripts to bring database up to date
5. Alembic updates alembic_version table to track current version
"""

from logging.config import fileConfig
import asyncio

from sqlalchemy import engine_from_config
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import async_engine_from_config
from sqlalchemy import pool

from alembic import context

# ============================================================================
# Import Application Components
# ============================================================================

# Import your application's database Base
# This gives Alembic access to all your model metadata
from app.database import Base

# Import settings to get database URL
from app.core.config import settings

# CRITICAL: Import ALL models here!
# Alembic needs to see all models to detect schema changes.
# If you create a new model and forget to import it here,
# Alembic won't detect it and won't create the table.
from app.models import (
    User,
    Role,
    UserRole,
    Permission,
    RolePermission,
    OAuthAccount,
)

# this is the Alembic Config object, which provides
# access to the values within the .ini file in use.
config = context.config

# Override database URL from settings
# This allows us to use the same database URL as the application
config.set_main_option("sqlalchemy.url", settings.DATABASE_URL)

# Interpret the config file for Python logging.
# This line sets up loggers basically.
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# ============================================================================
# Target Metadata
# ============================================================================

# This is the metadata that Alembic will compare against the database
# It comes from all the models we imported above
# add your model's MetaData object here
# for 'autogenerate' support
# from myapp import mymodel
# target_metadata = mymodel.Base.metadata
# target_metadata = None
target_metadata = Base.metadata

# other values from the config, defined by the needs of env.py,
# can be acquired:
# my_important_option = config.get_main_option("my_important_option")
# ... etc.

def do_run_migrations(connection: Connection) -> None:
    """
    Run migrations with the given connection.
    
    This is the actual migration execution function.
    It's called by run_async_migrations with a database connection.
    
    Args:
        connection: SQLAlchemy connection to the database
    """
    context.configure(
        connection=connection,
        target_metadata=target_metadata,
        
        # Optional: Customize autogenerate
        # compare_type=True,  # Detect type changes
        # compare_server_default=True,  # Detect default value changes
        # include_object=include_object,  # Filter objects
        
        # Optional: Transaction per migration
        # transaction_per_migration=True,
    )
    
    with context.begin_transaction():
        context.run_migrations()
    

async def run_async_migrations() -> None:
    """
    Run migrations in 'online' mode (async version).
    
    This is the modern way to run migrations with async SQLAlchemy.
    In this mode, we:
    1. Create an async engine
    2. Connect to the database
    3. Run migrations within a transaction
    4. Dispose of the engine
    
    Why async?
    - Consistent with our application (which uses async SQLAlchemy)
    - Allows running migrations from within async application startup
    - Better resource usage for large migrations
    
    The migration runs in a synchronous context (do_run_migrations)
    but the connection is async. This is handled by run_sync().
    """
    # Create async engine from configuration
    # NullPool is used because we don't need connection pooling for migrations
    connectable = async_engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    
    # Connect to database and run migrations
    async with connectable.connect() as connection:
        # run_sync converts our sync function to run in async context
        # This is necessary because Alembic's migration scripts are synchronous
        await connection.run_sync(do_run_migrations)
    
    # Clean up
    await connectable.dispose()
    

def run_migrations_offline() -> None:
    ## Old way
    # """Run migrations in 'offline' mode.

    # This configures the context with just a URL
    # and not an Engine, though an Engine is acceptable
    # here as well.  By skipping the Engine creation
    # we don't even need a DBAPI to be available.

    # Calls to context.execute() here emit the given string to the
    # script output.

    # """
    # url = config.get_main_option("sqlalchemy.url")
    # context.configure(
    #     url=url,
    #     target_metadata=target_metadata,
    #     literal_binds=True,
    #     dialect_opts={"paramstyle": "named"},

    #     # Optional: Customize table comparisons
    #     # include_object=include_object,
        
    #     # Optional: Custom naming convention
    #     # render_as_batch=True,  # For SQLite
    # )

    # New way
    """
    Run migrations in 'online' mode.
    
    This is the default mode when you run `alembic upgrade head`.
    It connects to the database and executes migrations directly.
    
    How it works:
    1. Create async engine (using our application's database URL)
    2. Run async migration function
    3. Close connection
    
    The asyncio.run() call starts the async event loop and runs
    the migration process.
    """
    asyncio.run(run_async_migrations())

    with context.begin_transaction():
        context.run_migrations()
    

def run_migrations_online() -> None:
    """Run migrations in 'online' mode.

    In this scenario we need to create an Engine
    and associate a connection with the context.

    """
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection, target_metadata=target_metadata
        )

        with context.begin_transaction():
            context.run_migrations()
    

if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
