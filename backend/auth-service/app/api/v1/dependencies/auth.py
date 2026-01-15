"""
FastAPI Dependencies - Authentication & Authorization

Dependencies in FastAPI are functions that run before your route handlers.
They provide:
1. Dependency Injection (database sessions, current user, etc.)
2. Authorization (checking if user has required permissions)
3. Validation (ensuring requests are valid)

This is a powerful pattern that keeps route handlers clean and focused.

Example:
    @router.get("/admin-only")
    async def admin_route(current_user: User = Depends(get_current_superuser)):
        # This route only executes if user is a superuser
        # current_user is automatically injected
        return {"message": f"Welcome admin {current_user.username}"}

Design Patterns:
- Dependency Injection: FastAPI automatically provides dependencies
- Decorator Pattern: Dependencies wrap route handlers with additional logic
- Chain of Responsibility: Dependencies can depend on other dependencies
"""
import uuid
from typing import Optional, List, Callable
from fastapi import Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.core.security import security_service, TokenType
from app.core.config import settings
from app.repositories.user_repository import UserRepository
from app.models.models import User
from app.models.enums import UserRole as UserRoleEnum, has_permission, is_super_admin


# ============================================================================
# Security Scheme
# ============================================================================

# This tells FastAPI to look for "Authorization: Bearer <token>" header
# OR check cookies for our token
security = HTTPBearer(auto_error=False)  # auto_error=False allows cookie fallback


# ============================================================================
# Core Authentication Dependencies
# ============================================================================

async def get_token(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)
) -> Optional[str]:
    """
    Extract JWT token from Authorization header OR cookie
    
    FastAPI tries multiple sources for the token:
    1. Authorization header: "Authorization: Bearer <token>"
    2. Cookie: "access_token=<token>"
    
    This flexibility allows:
    - Web browsers to use cookies (httpOnly, secure)
    - Mobile apps to use Authorization headers
    - Postman/curl to use either method
    
    Args:
        request: FastAPI request object
        credentials: Parsed Authorization header (if present)
        
    Returns:
        JWT token string or None
    """
    # Try Authorization header first
    if credentials:
        return credentials.credentials
    
    # Fallback to cookie
    token = security_service.get_token_from_cookie(request)
    return token


async def get_current_user(
    token: Optional[str] = Depends(get_token),
    session: AsyncSession = Depends(get_db)
) -> User:
    """
    Get currently authenticated user
    
    This is the core authentication dependency. It:
    1. Validates the JWT token
    2. Extracts user ID from token
    3. Loads user from database
    4. Verifies user is active
    
    Args:
        token: JWT access token
        session: Database session
        
    Returns:
        Authenticated user
        
    Raises:
        HTTPException: If token invalid or user not found
        
    Usage in routes:
        @router.get("/profile")
        async def get_profile(user: User = Depends(get_current_user)):
            return user
    """
    # Check if token exists
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated. Please log in.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Decode and validate token
    payload = security_service.decode_token(token)
    
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Verify token type (must be access token, not refresh)
    if not security_service.verify_token_type(payload, TokenType.ACCESS):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Extract user ID from token
    user_id_str: Optional[str] = payload.get("sub")
    if not user_id_str:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
        )
    
    try:
        user_id = uuid.UUID(user_id_str)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
        )
    
    # Load user from database
    user_repo = UserRepository(session)
    user = await user_repo.get_by_id(user_id)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )
    
    # Verify user is active
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive",
        )
    
    # Verify user is not locked
    if user.is_locked:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is temporarily locked",
        )
    
    return user


async def get_current_active_user(
    current_user: User = Depends(get_current_user)
) -> User:
    """
    Get current active user
    
    This is redundant with get_current_user (which already checks is_active),
    but it's included for API clarity and backward compatibility.
    
    Args:
        current_user: User from get_current_user
        
    Returns:
        Active user
    """
    return current_user


async def get_current_verified_user(
    current_user: User = Depends(get_current_user)
) -> User:
    """
    Get current verified user
    
    Some routes might require email verification.
    For example, you might allow unverified users to view content
    but require verification to post comments.
    
    Args:
        current_user: User from get_current_user
        
    Returns:
        Verified user
        
    Raises:
        HTTPException: If user email not verified
        
    Usage:
        @router.post("/posts")
        async def create_post(user: User = Depends(get_current_verified_user)):
            # Only verified users can create posts
            pass
    """
    if not current_user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Email verification required. Please verify your email address.",
        )
    
    return current_user


# ============================================================================
# Role-Based Dependencies
# ============================================================================

async def get_current_superuser(
    current_user: User = Depends(get_current_user)
) -> User:
    """
    Require superuser role
    
    Superusers have unrestricted access to everything.
    Use this for admin-only routes.
    
    Args:
        current_user: User from get_current_user
        
    Returns:
        Superuser
        
    Raises:
        HTTPException: If user is not a superuser
        
    Usage:
        @router.get("/admin/users")
        async def list_all_users(user: User = Depends(get_current_superuser)):
            # Only superusers can access this
            pass
    """
    if not current_user.is_superuser:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Superuser access required",
        )
    
    return current_user


def require_role(required_role: UserRoleEnum) -> Callable:
    """
    Require specific role
    
    This is a dependency factory - it returns a dependency function.
    Use this when you need to check for a specific role.
    
    Args:
        required_role: Role required to access the route
        
    Returns:
        Dependency function
        
    Usage:
        @router.get("/moderator-only")
        async def moderator_route(
            user: User = Depends(require_role(UserRoleEnum.MODERATOR))
        ):
            # Only moderators (or higher) can access
            pass
    """
    async def check_role(current_user: User = Depends(get_current_user)) -> User:
        # Superusers bypass all role checks
        if current_user.is_superuser:
            return current_user
        
        # Check if user has required role
        if not current_user.has_role(required_role):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{required_role.value}' required",
            )
        
        return current_user
    
    return check_role


def require_any_role(required_roles: List[UserRoleEnum]) -> Callable:
    """
    Require ANY of the specified roles (OR logic)
    
    Args:
        required_roles: List of acceptable roles
        
    Returns:
        Dependency function
        
    Usage:
        @router.get("/content-manager")
        async def content_route(
            user: User = Depends(require_any_role([
                UserRoleEnum.EDITOR,
                UserRoleEnum.ADMIN
            ]))
        ):
            # Editors OR admins can access
            pass
    """
    async def check_roles(current_user: User = Depends(get_current_user)) -> User:
        if current_user.is_superuser:
            return current_user
        
        has_any_role = any(
            current_user.has_role(role) for role in required_roles
        )
        
        if not has_any_role:
            role_names = [role.value for role in required_roles]
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"One of these roles required: {', '.join(role_names)}",
            )
        
        return current_user
    
    return check_roles


# ============================================================================
# Permission-Based Dependencies
# ============================================================================

def require_permission(required_permission: str) -> Callable:
    """
    Require specific permission
    
    This is the most flexible authorization approach. Instead of checking
    roles, we check for specific permissions.
    
    Benefits:
    - Fine-grained control (check exact action user can perform)
    - Decoupled from roles (can grant permissions outside role system)
    - Easier to audit (exactly what permission is needed is explicit)
    
    Args:
        required_permission: Permission string (e.g., "users:create")
        
    Returns:
        Dependency function
        
    Usage:
        @router.post("/users")
        async def create_user(
            user: User = Depends(require_permission("users:create"))
        ):
            # Only users with "users:create" permission can access
            pass
    """
    async def check_permission(current_user: User = Depends(get_current_user)) -> User:
        # Superusers bypass all permission checks
        if current_user.is_superuser:
            return current_user
        
        # Check if user has permission
        if not current_user.has_permission(required_permission):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Permission '{required_permission}' required",
            )
        
        return current_user
    
    return check_permission


def require_any_permission(required_permissions: List[str]) -> Callable:
    """
    Require ANY of the specified permissions (OR logic)
    
    Args:
        required_permissions: List of permission strings
        
    Returns:
        Dependency function
        
    Usage:
        @router.get("/content")
        async def view_content(
            user: User = Depends(require_any_permission([
                "content:view",
                "content:view_all"
            ]))
        ):
            # User needs either permission
            pass
    """
    async def check_permissions(current_user: User = Depends(get_current_user)) -> User:
        if current_user.is_superuser:
            return current_user
        
        if not current_user.has_any_permission(required_permissions):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"One of these permissions required: {', '.join(required_permissions)}",
            )
        
        return current_user
    
    return check_permissions


def require_all_permissions(required_permissions: List[str]) -> Callable:
    """
    Require ALL of the specified permissions (AND logic)
    
    Args:
        required_permissions: List of permission strings
        
    Returns:
        Dependency function
        
    Usage:
        @router.delete("/users/{user_id}")
        async def delete_user(
            user: User = Depends(require_all_permissions([
                "users:delete",
                "users:view"
            ]))
        ):
            # User needs BOTH permissions
            pass
    """
    async def check_permissions(current_user: User = Depends(get_current_user)) -> User:
        if current_user.is_superuser:
            return current_user
        
        if not current_user.has_all_permissions(required_permissions):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"All of these permissions required: {', '.join(required_permissions)}",
            )
        
        return current_user
    
    return check_permissions


# ============================================================================
# Optional Authentication
# ============================================================================

async def get_current_user_optional(
    token: Optional[str] = Depends(get_token),
    session: AsyncSession = Depends(get_db)
) -> Optional[User]:
    """
    Get current user if authenticated, None otherwise
    
    Use this for routes that work differently for authenticated vs
    anonymous users, but don't require authentication.
    
    Example:
        Public blog posts can be viewed by anyone, but show
        "Edit" button only to authenticated authors.
    
    Args:
        token: JWT token (if present)
        session: Database session
        
    Returns:
        User if authenticated, None if not
        
    Usage:
        @router.get("/posts/{post_id}")
        async def get_post(
            post_id: int,
            current_user: Optional[User] = Depends(get_current_user_optional)
        ):
            post = await get_post(post_id)
            
            # Show edit button only to author
            can_edit = current_user and current_user.id == post.author_id
            
            return {"post": post, "can_edit": can_edit}
    """
    if not token:
        return None
    
    try:
        # Reuse get_current_user logic
        payload = security_service.decode_token(token)
        if not payload or not security_service.verify_token_type(payload, TokenType.ACCESS):
            return None
        
        user_id_str = payload.get("sub")
        if not user_id_str:
            return None
        
        user_repo = UserRepository(session)
        user = await user_repo.get_by_id(uuid.UUID(user_id_str))
        
        # Return user only if active
        if user and user.is_active and not user.is_locked:
            return user
        
        return None
    
    except Exception:
        # If anything goes wrong, just return None (not authenticated)
        return None


# # Export
# __all__ = [
#     "get_token",
#     "get_current_user",
#     "get_current_active_user",
#     "get_current_verified_user",
#     "get_current_superuser",
#     "get_current_user_optional",
#     "require_role",
#     "require_any_role",
#     "require_permission",
#     "require_any_permission",
#     "require_all_permissions",
# ]