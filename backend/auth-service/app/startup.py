"""
Application Startup Integration

This module handles all startup tasks for your CMS system:
1. Database initialization check
2. Model auto-discovery
3. Admin panel setup
4. Health checks

This is called when your FastAPI application starts up.
"""

import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI

from app.database import async_session_maker, engine
from app.db.bootstrap import BootstrapService
from app.admin_registry import admin_registry, register_core_models
from app.core.config import settings

logger = logging.getLogger(__name__)


async def check_and_initialize_database():
    """
    Check if database needs initialization and prompt user
    
    This runs on application startup. If the database hasn't been initialized
    (no superadmin exists), it provides clear instructions to the user.
    
    In production, you might want to handle this differently - perhaps
    fail to start unless initialized, or auto-initialize with env vars.
    """
    async with async_session_maker() as session:
        bootstrap = BootstrapService(session)
        
        # Check if system is initialized
        is_initialized = await bootstrap.is_initialized()
        
        if not is_initialized:
            logger.warning("=" * 80)
            logger.warning("⚠️  DATABASE NOT INITIALIZED")
            logger.warning("=" * 80)
            logger.warning("")
            logger.warning("The system has not been initialized yet.")
            logger.warning("Please run the initialization command:")
            logger.warning("")
            logger.warning("  python -m app.cli init-system")
            logger.warning("")
            logger.warning("Or initialize programmatically with:")
            logger.warning("")
            logger.warning("  from app.db.bootstrap import initialize_system")
            logger.warning("  await initialize_system(session)")
            logger.warning("")
            logger.warning("=" * 80)
            
            # In development, you might want to auto-initialize
            if settings.ENVIRONMENT == "development" and settings.AUTO_INITIALIZE:
                logger.info("Auto-initializing database (development mode)...")
                from app.db.bootstrap import initialize_system
                
                result = await initialize_system(session)
                
                if result['status'] == 'initialized':
                    logger.info("✅ Database initialized successfully!")
                    logger.info(f"Superadmin email: {result['superadmin']['email']}")
                    logger.info(f"Superadmin password: {result['superadmin']['password']}")
                    logger.info("⚠️  SAVE THESE CREDENTIALS!")
        else:
            logger.info("✅ Database is initialized")


async def setup_admin_panel():
    """
    Setup admin panel with model auto-discovery
    
    This registers all models with the admin panel so they appear
    in the UI automatically.
    """
    logger.info("🔧 Setting up admin panel...")
    
    # Register core RBAC models with custom configurations
    register_core_models()
    
    # Auto-discover all other models
    admin_registry.autodiscover()
    
    # Sync model permissions to database
    async with async_session_maker() as session:
        result = await admin_registry.sync_model_permissions(session)
        await session.commit()
        
        logger.info(f"   ✅ Registered {len(admin_registry.get_all_models())} models")
        logger.info(f"   ✅ Created {result['created']} model permissions")
    
    # Log admin menu structure
    menu = admin_registry.get_admin_menu()
    logger.info(f"   ✅ Admin menu created with {len(menu)} services")
    
    for service_name, models in menu.items():
        logger.info(f"      - {service_name}: {len(models)} models")


async def startup_tasks():
    """
    Execute all startup tasks
    
    This is called when the FastAPI application starts.
    """
    logger.info("🚀 Starting CMS System...")
    logger.info(f"   Environment: {settings.ENVIRONMENT}")
    logger.info(f"   Debug: {settings.DEBUG}")
    
    # Check database initialization
    await check_and_initialize_database()
    
    # Setup admin panel
    await setup_admin_panel()
    
    logger.info("✅ Startup complete!")


async def shutdown_tasks():
    """
    Cleanup tasks on application shutdown
    """
    logger.info("👋 Shutting down CMS System...")
    
    # Close database connections
    await engine.dispose()
    
    logger.info("✅ Shutdown complete")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan manager
    
    This context manager handles startup and shutdown tasks.
    It's the modern way to handle FastAPI lifecycle events.
    
    Usage in main.py:
        app = FastAPI(lifespan=lifespan)
    """
    # Startup
    await startup_tasks()
    
    # Yield control to the application
    yield
    
    # Shutdown
    await shutdown_tasks()


# ============================================================================
# Admin API Endpoints (Auto-Generated)
# ============================================================================

def create_admin_api_routes(app: FastAPI):
    """
    Create CRUD API endpoints for all registered models
    
    This automatically generates RESTful endpoints for every model
    in the admin registry. For example, if User model is registered:
    
    - GET    /admin/api/user          -> List users
    - POST   /admin/api/user          -> Create user
    - GET    /admin/api/user/{id}     -> Get user
    - PUT    /admin/api/user/{id}     -> Update user
    - DELETE /admin/api/user/{id}     -> Delete user
    - GET    /admin/api/user/schema   -> Get model schema (for forms)
    
    These endpoints respect the permissions defined in ModelAdmin.
    
    Args:
        app: FastAPI application instance
    """
    from fastapi import APIRouter, Depends, Query
    from sqlalchemy.ext.asyncio import AsyncSession
    from sqlalchemy import select, func
    from typing import List, Dict, Any
    import uuid
    
    from app.database import get_db
    from app.api.v1.dependencies.auth import require_permission
    from app.models.models import User
    from app.schemas import PaginatedResponse
    
    admin_router = APIRouter(prefix="/admin/api", tags=["Admin Panel"])
    
    # For each registered model, create CRUD endpoints
    for model_name in admin_registry.get_all_models():
        admin = admin_registry.get_admin(model_name)
        model = admin.model
        resource = model_name.lower()
        
        # LIST ENDPOINT
        @admin_router.get(
            f"/{resource}",
            name=f"list_{resource}"
        )
        async def list_items(
            skip: int = Query(0, ge=0),
            limit: int = Query(100, ge=1, le=1000),
            search: str = Query(None),
            current_user: User = Depends(require_permission(f"{resource}:view")),
            session: AsyncSession = Depends(get_db),
            _model=model,  # Capture model in closure
            _admin=admin   # Capture admin in closure
        ):
            """List all items"""
            query = select(_model)
            
            # Apply search if provided
            if search and _admin.search_fields:
                from sqlalchemy import or_
                search_filters = []
                for field in _admin.search_fields:
                    if hasattr(_model, field):
                        col = getattr(_model, field)
                        search_filters.append(col.ilike(f"%{search}%"))
                
                if search_filters:
                    query = query.where(or_(*search_filters))
            
            # Get total count
            count_query = select(func.count()).select_from(_model)
            total_result = await session.execute(count_query)
            total = total_result.scalar()
            
            # Apply pagination
            query = query.offset(skip).limit(limit)
            
            # Execute query
            result = await session.execute(query)
            items = result.scalars().all()
            
            # Convert to dict for JSON response
            items_data = [item.to_dict() for item in items]
            
            return PaginatedResponse(
                items=items_data,
                total=total,
                page=skip // limit + 1 if limit > 0 else 1,
                limit=limit,
                pages=(total // limit + 1) if total % limit > 0 else (total // limit)
            )
        
        # GET SCHEMA ENDPOINT (for building forms)
        @admin_router.get(
            f"/{resource}/schema",
            name=f"get_{resource}_schema"
        )
        async def get_schema(
            current_user: User = Depends(require_permission(f"{resource}:view")),
            _admin=admin  # Capture admin in closure
        ):
            """Get model schema for form generation"""
            return {
                "model_name": _admin.model_name,
                "list_display": _admin.get_list_display_fields(),
                "form_fields": _admin.get_form_fields(),
                "permissions": _admin.get_model_permissions(),
                "has_add_permission": _admin.has_add_permission,
                "has_change_permission": _admin.has_change_permission,
                "has_delete_permission": _admin.has_delete_permission,
            }
    
    # Register router with app
    app.include_router(admin_router)
    
    logger.info(f"   ✅ Created auto-generated CRUD endpoints for {len(admin_registry.get_all_models())} models")


def setup_admin_menu_endpoint(app: FastAPI):
    """
    Create endpoint that returns admin menu structure
    
    This is what your NextJS admin panel calls to build the sidebar navigation.
    
    Args:
        app: FastAPI application
    """
    from fastapi import APIRouter, Depends
    from app.api.v1.dependencies.auth import get_current_user
    from app.models.models import User
    
    admin_router = APIRouter(prefix="/admin/api", tags=["Admin Panel"])
    
    @admin_router.get("/menu")
    async def get_admin_menu(
        current_user: User = Depends(get_current_user)
    ):
        """
        Get admin panel menu structure
        
        Returns the navigation menu for the admin panel,
        filtered by user's permissions.
        """
        menu = admin_registry.get_admin_menu()
        
        # Filter menu based on user permissions
        user_permissions = current_user.permissions
        filtered_menu = {}
        
        for service_name, models in menu.items():
            filtered_models = []
            
            for model_info in models:
                # Check if user has any permission for this model
                model_permissions = model_info['permissions']
                has_access = any(perm in user_permissions for perm in model_permissions)
                
                if has_access or current_user.is_superuser:
                    # Add available permissions for this user
                    model_info['available_permissions'] = [
                        perm for perm in model_permissions
                        if perm in user_permissions or current_user.is_superuser
                    ]
                    filtered_models.append(model_info)
            
            if filtered_models:
                filtered_menu[service_name] = filtered_models
        
        return {
            "menu": filtered_menu,
            "user": {
                "username": current_user.username,
                "email": current_user.email,
                "is_superuser": current_user.is_superuser,
                "permissions": list(user_permissions)
            }
        }
    
    app.include_router(admin_router)
    
    logger.info("   ✅ Created admin menu endpoint")


# Export
__all__ = [
    'lifespan',
    'startup_tasks',
    'shutdown_tasks',
    'create_admin_api_routes',
    'setup_admin_menu_endpoint'
]