"""
API v1 Router - Central Router Configuration

This module acts as the central hub for all API v1 endpoints.
It combines routers from different modules (auth, users, etc.) into
a single API router.

Why organize routes this way?

1. **Scalability**: Each feature gets its own module (auth.py, user.py, posts.py, etc.)
2. **Versioning**: All v1 routes under /api/v1, easy to add v2 later
3. **Organization**: Related endpoints grouped together
4. **Discoverability**: All routes visible in one place
5. **Testing**: Can test modules independently

URL Structure:
/api/v1/auth/*      - Authentication endpoints
/api/v1/users/*     - User management endpoints
/api/v1/roles/*     - Role management (future)
/api/v1/permissions/* - Permission management (future)

OpenAPI Documentation:
FastAPI automatically generates docs at:
- /docs - Swagger UI (interactive API testing)
- /redoc - ReDoc (beautiful documentation)

Tags in Swagger UI group related endpoints together.
"""

from fastapi import APIRouter

# Import endpoint routers
from app.api.v1.endpoints import auth, user, roles, permissions

# Create main API router for version 1
# All routes will be prefixed with /api/v1 (configured in main.py)
api_router = APIRouter()


# ============================================================================
# Include Routers
# ============================================================================

# Authentication routes: /api/v1/auth
api_router.include_router(
    auth.router,
    prefix="/auth",
    tags=["Authentication"],
    responses={
        401: {"description": "Unauthorized - Invalid or missing authentication"},
        403: {"description": "Forbidden - Valid authentication but insufficient permissions"},
    }
)

# User management routes: /api/v1/users
api_router.include_router(
    user.router,
    prefix="/users",
    tags=["Users"],
    responses={
        401: {"description": "Unauthorized - Invalid or missing authentication"},
        403: {"description": "Forbidden - Insufficient permissions"},
        404: {"description": "Not Found - User does not exist"},
    }
)


# ============================================================================
# Future Routers (Commented Out - Implement as Needed)
# ============================================================================

# Role management routes: /api/v1/roles
api_router.include_router(
    roles.router,
    prefix="/roles",
    tags=["Roles"],
)

# Permission management routes: /api/v1/permissions
api_router.include_router(
    permissions.router,
    prefix="/permissions",
    tags=["Permissions"],
)

# Content management routes: /api/v1/posts
# api_router.include_router(
#     posts.router,
#     prefix="/posts",
#     tags=["Posts"],
# )


# ============================================================================
# Health Check (Useful for Load Balancers)
# ============================================================================

@api_router.get(
    "/health",
    tags=["System"],
    summary="Health check",
    description="""
    Simple health check endpoint.
    
    **Use cases:**
    - Load balancer health checks
    - Kubernetes liveness probes
    - Monitoring systems
    - Uptime monitors
    
    **Returns:**
    - 200 OK if service is running
    - Basic service information
    
    **Note:** This is a simple check. For production, implement:
    - Database connectivity check
    - Redis connectivity check
    - External service checks
    - Disk space check
    - Memory usage check
    """,
)
async def health_check():
    """
    Health check endpoint
    
    In production, you would check:
    1. Database is accessible (try a simple query)
    2. Redis is accessible (try a ping)
    3. Disk space is sufficient
    4. Memory usage is acceptable
    
    Return 503 Service Unavailable if any critical service is down.
    """
    from app.core.config import settings
    
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
    }


# Export
__all__ = ["api_router"]