"""
Database Module - Async SQLAlchemy 2.0 Implementation

This module implements the Repository pattern's foundation, providing:
- Async database connection management
- Declarative base for ORM models
- Session factory with proper lifecycle management
- Dependency injection for FastAPI routes

Design Patterns:
- Factory Pattern: create_async_engine creates database connections
- Dependency Injection: get_db() provides database sessions to routes
- Context Manager: Ensures proper resource cleanup

The async approach allows our API to handle thousands of concurrent
requests without blocking, essential for production applications.
"""

import asyncio
from typing import Optional, AsyncGenerator
from contextlib import asynccontextmanager

from sqlalchemy.ext.asyncio import (
    AsyncSession,
    create_async_engine,
    async_sessionmaker,
    AsyncEngine
)
from sqlalchemy.orm import DeclarativeBase, declared_attr
from sqlalchemy.pool import NullPool
from sqlalchemy import MetaData

from app.core.config import settings
from app.models.base import Base
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.models import User, UserRole, Role, Permission, RolePermission
from app.core.security import SecurityService

"""
Database Setup - Multi-Environment Support

Handles:
- PostgreSQL for docker/staging/production
- SQLite for local development/testing
"""


class DatabaseManager:
    """
    Database Manager - Singleton Pattern
    
    Manages the lifecycle of database connections and sessions.
    This class encapsulates all database-related operations,
    making it easy to swap out databases or change configurations.
    """
    
    def __init__(self):
        """Initialize the database engine with production-ready settings"""
        
        # Create async engine with connection pooling
        self.engine: AsyncEngine = create_async_engine(
            settings.DATABASE_URL,
            
            # Echo SQL queries in development for debugging
            echo=settings.DB_ECHO,
            
            # Connection pool settings for high-traffic applications
            pool_size=settings.DB_POOL_SIZE,        # Max connections in pool
            max_overflow=settings.DB_MAX_OVERFLOW,   # Additional connections when pool is full
            pool_pre_ping=settings.DB_POOL_PRE_PING, # Test connection before using
            
            # Pool recycle prevents stale connections
            pool_recycle=3600,  # Recycle connections after 1 hour
            
            # Important for async operations
            future=True,  # Enable SQLAlchemy 2.0 behaviors
        )
        
        # Session factory - creates new sessions on demand
        # expire_on_commit=False prevents lazy-loading issues in async contexts
        self.async_session_maker = async_sessionmaker(
            self.engine,
            class_=AsyncSession,
            expire_on_commit=False,  # Critical for async: prevents detached instance errors
            autocommit=False,        # Explicit transaction control
            autoflush=False,         # Manual flush for better control
        )
    
    async def create_all_tables(self):
        """
        Create all database tables
        
        This should only be used in development. In production,
        use Alembic migrations for schema changes.
        """
        async with self.engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    
    async def drop_all_tables(self):
        """
        Drop all database tables
        
        WARNING: This will delete all data! Only use in development/testing.
        """
        async with self.engine.begin() as conn:
            await conn.run_sync(Base.metadata.drop_all)
    
    async def close(self):
        """
        Close all database connections
        
        Call this during application shutdown to cleanup resources properly.
        """
        await self.engine.dispose()
    
    @asynccontextmanager
    async def session(self) -> AsyncGenerator[AsyncSession, None]:
        """
        Context manager for database sessions
        
        Usage:
            async with db_manager.session() as session:
                # Your database operations
                await session.execute(...)
        
        Automatically handles:
        - Session creation
        - Transaction management
        - Rollback on errors
        - Session cleanup
        """
        async with self.async_session_maker() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise
            finally:
                await session.close()


# Global database manager instance (Singleton)
db_manager = DatabaseManager()

# Convenience alias for the engine
engine = db_manager.engine


async def init_db() -> None:
    """Initialize database (for FastAPI lifespan)"""
    await db_manager.init_database()


def get_database_url() -> str:
    """Get database URL for Alembic migrations"""
    if settings.is_local:
        return settings.DATABASE_URL.replace("+asyncpg", "").replace("+aiosqlite", "")
    
    return settings.DATABASE_URL


def get_alembic_config() -> dict:
    """Get Alembic configuration based on environment"""
    if settings.is_local:
        return {
            "sqlalchemy.url": get_database_url(),
            "version_locations": "alembic/local/versions",
            "script_location": "alembic",
            "file_template": "%%(year)d_%%(month).2d_%%(day).2d_%%(hour).2d%%(minute).2d%%(second).2d_%%(rev)s_%%(slug)s",
        }
    else:
        return {
            "sqlalchemy.url": get_database_url(),
            "version_locations": "alembic/versions",
            "script_location": "alembic",
        }
    

async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """
    Dependency Injection for FastAPI Routes
    
    This function is used as a FastAPI dependency to provide
    database sessions to route handlers.
    
    Usage in routes:
        @router.get("/users")
        async def get_users(db: AsyncSession = Depends(get_db)):
            # db is automatically injected here
            users = await db.execute(select(User))
            return users.scalars().all()
    
    Benefits:
    - Automatic session management
    - Proper transaction handling
    - Resource cleanup even if route raises exception
    - Makes testing easier (can inject mock sessions)
    """
    async with db_manager.session() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def close_db() -> None:
    """Close database connections (for FastAPI lifespan)"""
    await db_manager.close_database()


# Test database setup for local environment
async def create_test_database():
    """Create test database with sample data for local development"""
    if not settings.is_local:
        return
    
    async with db_manager.get_session() as session:
        # Check if database is empty
        result = await session.execute("SELECT COUNT(*) FROM users")
        count = result.scalar()
        
        if count == 0:
            print("📝 Creating initial data for local database...")
            
            # Create permissions
            permissions = [
                Permission(name="users:view", description="View users"),
                Permission(name="users:create", description="Create users"),
                Permission(name="users:update", description="Update users"),
                Permission(name="users:delete", description="Delete users"),
                Permission(name="roles:view", description="View roles"),
                Permission(name="roles:assign", description="Assign roles"),
            ]
            
            session.add_all(permissions)
            await session.flush()
            
            # Create roles
            admin_role = Role(
                name="admin",
                description="System Administrator",
                is_system=True
            )
            
            user_role = Role(
                name="user", 
                description="Regular User",
                is_system=True
            )
            
            session.add_all([admin_role, user_role])
            await session.flush()
            
            # Assign permissions to roles
            role_permissions = [
                RolePermission(role_id=admin_role.id, permission_id=perm.id)
                for perm in permissions
            ]
            session.add_all(role_permissions)
            
            # Create admin user
            admin_user = User(
                email="admin@example.com",
                username="admin",
                hashed_password=SecurityService.get_password_hash("Admin123!"),
                full_name="System Administrator",
                is_active=True,
                is_verified=True,
                is_superuser=True,
            )
            
            session.add(admin_user)
            await session.flush()
            
            # Assign admin role to admin user
            admin_user_role = UserRole(
                user_id=admin_user.id,
                role_id=admin_role.id
            )
            session.add(admin_user_role)
            
            await session.commit()
            print("✅ Initial data created successfully")
    

# # # Export commonly used items
# # __all__ = [
# #     "Base",
# #     "engine",
# #     "db_manager",
# #     "get_db",
# #     "AsyncSession",
# # ]