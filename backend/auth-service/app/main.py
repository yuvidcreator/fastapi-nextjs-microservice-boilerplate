"""
Main FastAPI Application

This is the entry point of our backend application. Think of it as the conductor
of an orchestra - it brings together all the different components and makes sure
they work harmoniously.

What happens here:
1. Application initialization (create FastAPI instance)
2. Middleware setup (CORS, security headers, rate limiting)
3. Database lifecycle management (startup/shutdown)
4. Route registration (mount our API endpoints)
5. Exception handlers (convert errors to proper HTTP responses)
6. OpenAPI documentation (automatic API docs)

The application follows a lifecycle:
Startup → Handle Requests → Shutdown

During startup, we:
- Create database tables (in development)
- Initialize connection pools
- Load configuration

During request handling, we:
- Apply middleware (CORS, security, rate limiting)
- Route to appropriate endpoint
- Execute business logic
- Return response

During shutdown, we:
- Close database connections gracefully
- Clean up resources
- Log shutdown event
"""
import os
from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.config import settings
from app.database import db_manager
from app.api.v1 import api_router
from app.middleware.rate_limit import RateLimitMiddleware


# ============================================================================
# Application Lifecycle
# ============================================================================

@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator:
    """
    Application Lifecycle Manager
    
    This context manager handles startup and shutdown events.
    It's the modern way to handle lifecycle in FastAPI (replaces @app.on_event).
    
    Startup (before yield):
    - Create database tables if they don't exist
    - Initialize connection pools
    - Log application start
    
    Shutdown (after yield):
    - Close database connections gracefully
    - Clean up resources
    - Log application shutdown
    
    Why use a context manager?
    - Guarantees cleanup even if application crashes
    - Clear structure (before yield = startup, after yield = shutdown)
    - Exception handling is automatic
    
    Args:
        app: FastAPI application instance
        
    Yields:
        Control back to FastAPI (application runs here)
    """
    # ========================================================================
    # STARTUP
    # ========================================================================
    
    print("=" * 80)
    print(f"🚀 Starting {settings.APP_NAME} v{settings.APP_VERSION}")
    print(f"   Environment: {settings.ENVIRONMENT}")
    print(f"   Debug Mode: {settings.DEBUG}")
    print("=" * 80)
    
    # Create database tables (development only!)
    # In production, use Alembic migrations instead
    # if settings.is_development:
    #     print("📊 Creating database tables (development mode)...")
    #     await db_manager.create_all_tables()
    #     print("✅ Database tables created")

    # if settings.is_development:
    #     # Check if tables exist, only create if they don't
    #     from sqlalchemy import inspect, text
    #     from app.models.base import Base
        
    #     # Get database inspector
    #     inspector = inspect(db_manager.engine)
    #     existing_tables = inspector.get_table_names()
        
    #     if not existing_tables:
    #         print("📊 Creating database tables (first time setup)...")
    #         await db_manager.create_all_tables()
    #         print("✅ Database tables created")
    #     else:
    #         print("📊 Database tables already exist, skipping creation")
    #         print(f"   Found tables: {', '.join(existing_tables[:5])}")

    if settings.is_development:
        print("📊 Checking database migrations...")
        
        # Run Alembic migrations instead
        import subprocess
        import sys
        
        try:
            # Run alembic upgrade head
            result = subprocess.run(
                [sys.executable, "-m", "alembic", "upgrade", "head"],
                capture_output=True,
                text=True
            )
            
            if result.returncode == 0:
                print("✅ Database migrations applied successfully")
            else:
                print(f"⚠️  Migration warning: {result.stderr}")
        except Exception as e:
            print(f"⚠️  Could not run migrations: {e}")
    
    # Initialize other services here if needed
    # - Redis connection pool
    # - Background task queue
    # - Email service
    # - etc.
    
    print("✅ Application started successfully")
    # print(f"📚 API Documentation: http://localhost:8000/docs")
    print(f"📚 Documentation: http://localhost:{settings.PROXY_PORT}{settings.ROOT_PATH}/docs")
    # print(f"🔐 Admin Panel: http://localhost:3000/admin")
    print("=" * 80)
    
    yield  # Application runs here (handles requests)
    
    # ========================================================================
    # SHUTDOWN
    # ========================================================================
    
    print("=" * 80)
    print(f"🛑 Shutting down {settings.APP_NAME}...")
    
    # Close database connections
    print("📊 Closing database connections...")
    await db_manager.close()
    
    print("✅ Shutdown complete")
    print("=" * 80)


# OPENAPI_PREFIX = os.getenv("OPENAPI_PREFIX", "")
# Get root path from environment (for proxy setups)
# root_path = os.getenv("ROOT_PATH", "")
root_path = settings.ROOT_PATH if settings.ROOT_PATH else ""

# ============================================================================
# FastAPI Application Instance
# ============================================================================

app = FastAPI(
    # Application Metadata (appears in OpenAPI docs)
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="""
    ## Enterprise RBAC Authentication System
    
    A production-ready authentication and authorization system with:
    
    * **JWT Authentication** - Secure token-based auth with httpOnly cookies
    * **OAuth 2.0 Integration** - Google, Facebook, Twitter login
    * **Role-Based Access Control** - Fine-grained permissions
    * **User Management** - Complete CRUD with proper authorization
    * **Email Verification** - Secure email confirmation workflow
    * **Password Reset** - Secure password recovery
    
    ### Architecture
    
    Built with FastAPI, SQLAlchemy 2.0, and PostgreSQL using:
    * Repository Pattern for data access
    * Service Layer for business logic
    * Dependency Injection for clean code
    * SOLID principles throughout
    
    ### Authentication
    
    The API uses JWT tokens stored in httpOnly cookies for web clients.
    Mobile apps can use the tokens from response bodies with Bearer authentication.
    
    1. **Register** at `/api/v1/auth/register`
    2. **Login** at `/api/v1/auth/login`
    3. **Access protected routes** with automatic token validation
    
    ### Permissions
    
    Different endpoints require different permissions. Check the endpoint
    documentation for specific permission requirements.
    """,
    
    # OpenAPI Documentation URLs
    docs_url="/docs",        # Swagger UI
    redoc_url="/redoc",      # ReDoc
    openapi_url="/openapi.json",  # OpenAPI schema
    root_path=root_path,
    
    # Application Lifecycle
    lifespan=lifespan,
    
    # Debug mode (disable in production!)
    debug=settings.DEBUG,
)


# ============================================================================
# Middleware (Order Matters!)
# ============================================================================

# Middleware executes in the order it's added for requests,
# and in REVERSE order for responses. Think of it like Russian dolls.

# 1. Trusted Host Middleware (First line of defense)
# Prevents Host header attacks
if not settings.is_development:
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=["*"] if settings.is_development else [
            "yourdomain.com",
            "www.yourdomain.com",
            "api.yourdomain.com",
        ]
    )

# 2. CORS Middleware (Allow frontend to access API)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,  # Essential for cookies
    allow_methods=["*"],     # Allow all HTTP methods
    allow_headers=["*"],     # Allow all headers
    expose_headers=["*"],    # Expose all response headers to frontend
    max_age=3600,            # Cache preflight requests for 1 hour
)

# 3. GZip Compression (Reduce bandwidth)
# Compresses responses over 1KB
app.add_middleware(
    GZipMiddleware,
    minimum_size=1000,  # Only compress responses > 1KB
)

# 4. Rate Limiting (Prevent abuse)
# Limits requests per IP address
app.add_middleware(
    RateLimitMiddleware,
    calls=settings.RATE_LIMIT_PER_MINUTE,
    period=60
)

# 5. Security Headers (Future enhancement)
# Add middleware for:
# - X-Frame-Options
# - X-Content-Type-Options
# - Strict-Transport-Security
# - Content-Security-Policy


# ============================================================================
# Exception Handlers
# ============================================================================

@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    """
    Handle HTTP exceptions
    
    Converts all HTTP exceptions to consistent JSON format.
    This ensures all error responses have the same structure.
    
    Example error response:
    {
        "error": "Not Found",
        "detail": "User not found",
        "status_code": 404
    }
    
    Args:
        request: The request that caused the error
        exc: The exception that was raised
    """
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": exc.detail,
            "detail": exc.detail,
            "status_code": exc.status_code,
        },
        headers=exc.headers,
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """
    Handle validation errors
    
    When Pydantic validation fails (e.g., invalid email format,
    missing required field), this handler formats the errors nicely.
    
    Example validation error:
    {
        "error": "Validation Error",
        "detail": "Invalid request data",
        "errors": [
            {
                "loc": ["body", "email"],
                "msg": "value is not a valid email address",
                "type": "value_error.email"
            }
        ]
    }
    
    Args:
        request: The request that caused validation error
        exc: The validation exception
    """
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "error": "Validation Error",
            "detail": "Invalid request data",
            "errors": exc.errors(),
        },
    )


@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    """
    Catch-all exception handler
    
    Handles any unexpected errors that weren't caught elsewhere.
    In production, this should:
    1. Log the error (with stack trace)
    2. Send alert to monitoring service
    3. Return generic error (don't expose internal details)
    
    Args:
        request: The request that caused the error
        exc: The exception that was raised
    """
    # In production, log this to a monitoring service (Sentry, etc.)
    import traceback
    print("=" * 80)
    print("⚠️  UNHANDLED EXCEPTION")
    print("=" * 80)
    print(f"Path: {request.url.path}")
    print(f"Method: {request.method}")
    print(f"Error: {str(exc)}")
    print("Traceback:")
    traceback.print_exc()
    print("=" * 80)
    
    # Don't expose internal errors to clients in production
    if settings.is_production:
        detail = "An internal server error occurred. Please try again later."
    else:
        detail = str(exc)
    
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": "Internal Server Error",
            "detail": detail,
        },
    )


# ============================================================================
# Root Route
# ============================================================================

@app.get(
    "/",
    tags=["Root"],
    summary="API Root",
    description="Welcome message and API information"
)
async def root():
    """
    Root endpoint
    
    Provides basic API information and links to documentation.
    Useful for:
    - Quick check that API is running
    - Discovery of API features
    - Links to documentation
    """
    return {
        "message": f"Welcome to {settings.APP_NAME}",
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
        "docs": "/auth-service/docs",
        "redoc": "/auth-service/redoc",
        "openapi": "/auth-service/openapi.json",
        "health": "/auth-service/api/v1/health",
        "features": {
            "authentication": "JWT with httpOnly cookies",
            "oauth_providers": [
                "google" if settings.is_google_enabled else None,
                "facebook" if settings.is_facebook_enabled else None,
                "twitter" if settings.is_twitter_enabled else None,
            ],
            "rbac": "Role-based access control with fine-grained permissions",
            "email_verification": "Secure email confirmation workflow",
            "password_reset": "Secure password recovery",
        }
    }


# ============================================================================
# Mount API Router
# ============================================================================

# Include all API v1 routes under /api/v1 prefix
app.include_router(
    api_router,
    prefix=settings.API_V1_PREFIX,  # /api/v1
)


# Include API router
# app.include_router(api_router, prefix=settings.API_V1_PREFIX)

# Health check endpoint (works at both root and /health)
@app.get("/")
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "auth-service",
        "version": "1.0.0",
        "docs": "/docs" if not root_path else f"{root_path}/docs",
        "openapi": "/openapi.json" if not root_path else f"{root_path}/openapi.json"
    }


@app.get("/api/v1/health")
async def api_health_check():
    return {"status": "healthy", "service": "auth-service"}

# ============================================================================
# Development Utilities
# ============================================================================

if settings.is_development:
    @app.get("/debug/routes", include_in_schema=False)
    async def debug_routes():
        """
        Debug endpoint to list all registered routes
        
        Useful for development to see what routes are available.
        Not included in OpenAPI documentation (include_in_schema=False).
        Only available in development mode.
        """
        routes = []
        for route in app.routes:
            if hasattr(route, "methods"):
                routes.append({
                    "path": route.path,
                    "methods": list(route.methods),
                    "name": route.name,
                })
        return {"routes": routes}


# ============================================================================
# Export
# ============================================================================

__all__ = ["app"]