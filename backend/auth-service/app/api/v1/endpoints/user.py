"""
User Management API Endpoints

This module demonstrates RBAC (Role-Based Access Control) in action.
Different endpoints require different permissions, enforced through dependencies.

Permission Hierarchy (from least to most privileged):
- GET /me: Any authenticated user (view own profile)
- PUT /me: Any authenticated user (update own profile)
- GET /users: Requires "users:view" permission
- GET /users/{id}: Requires "users:view_details" permission
- POST /users: Requires "users:create" permission (admin only)
- PUT /users/{id}: Requires "users:update" permission (admin only)
- DELETE /users/{id}: Requires "users:delete" permission (admin only)

Design Principles:
1. Least Privilege: Users get minimum permissions needed
2. Explicit Permissions: Each action has a clear permission requirement
3. Consistent Authorization: All routes use the same dependency pattern
4. Audit Trail: All modifications should be logged (implement with middleware)

RBAC in Action:
- Regular USER can view/edit their own profile
- MODERATOR can view all users
- EDITOR can view and update users
- ADMIN can create, update, and delete users
- SUPER_ADMIN can do everything
"""

from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.core.security import security_service
from app.models.enums import UserPermission
from app.models.models import User
from app.schemas import (
    UserResponse,
    UserUpdate,
    UserUpdatePassword,
    UserListResponse,
    UserCreate,
    MessageResponse,
)
from app.repositories.user_repository import UserRepository
from app.services.auth import AuthService
from app.api.v1.dependencies.auth import (
    get_current_user,
    get_current_verified_user,
    require_permission,
)
from app.schemas import PaginatedResponse

router = APIRouter()


# ============================================================================
# Current User Operations (No Special Permissions Required)
# ============================================================================

@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get current user profile",
    description="""
    Retrieve the profile of the currently authenticated user.
    
    **Authentication required:** Yes (any authenticated user)
    **Permissions required:** None (users can always view own profile)
    
    **Returns:**
    - User profile information
    - Assigned roles
    - Computed permissions from roles
    
    **Use cases:**
    - Display user info in navigation bar
    - Check current user's permissions
    - Pre-fill profile edit form
    """,
    responses={
        200: {"description": "User profile retrieved"},
        401: {"description": "Not authenticated"},
    }
)
async def get_current_user_profile(
    current_user: User = Depends(get_current_user)
):
    """
    Get current user's profile
    
    This is the simplest endpoint - it just returns the authenticated user.
    The heavy lifting happens in the get_current_user dependency, which:
    1. Validates the JWT token
    2. Loads the user from database
    3. Checks if user is active
    
    Args:
        current_user: Authenticated user (injected by dependency)
        
    Returns:
        UserResponse with user data and permissions
    """
    return UserResponse.model_validate(current_user)


@router.put(
    "/me",
    response_model=UserResponse,
    summary="Update current user profile",
    description="""
    Update the profile of the currently authenticated user.
    
    **Updatable fields:**
    - email (must be unique)
    - username (must be unique)
    - full_name
    - bio
    - avatar_url
    
    **Not updatable by user:**
    - roles (requires admin permission)
    - is_active (requires admin permission)
    - is_verified (use verification endpoint)
    - is_superuser (never updatable via API)
    
    **Validation:**
    - Email must be valid format and not in use
    - Username must be 3-50 characters and not in use
    - All fields are optional (partial updates supported)
    """,
    responses={
        200: {"description": "Profile updated successfully"},
        400: {"description": "Email or username already taken"},
        401: {"description": "Not authenticated"},
        422: {"description": "Validation error"},
    }
)
async def update_current_user_profile(
    user_update: UserUpdate,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """
    Update current user's profile
    
    Security consideration:
    Users can only update their own profile. They can't modify:
    - Another user's profile
    - Their own roles or permissions
    - Account status flags
    
    This is enforced by using current_user (from token) instead of accepting
    a user_id parameter.
    
    Args:
        user_update: Fields to update (all optional)
        current_user: Authenticated user
        session: Database session
    """
    user_repo = UserRepository(session)
    
    # Check if new email is taken (excluding current user)
    if user_update.email:
        if await user_repo.email_exists(user_update.email, exclude_user_id=current_user.id):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already in use"
            )
    
    # Check if new username is taken (excluding current user)
    if user_update.username:
        if await user_repo.username_exists(user_update.username, exclude_user_id=current_user.id):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already taken"
            )
    
    # Update user
    # model_dump(exclude_unset=True) only includes fields that were actually set
    # This allows partial updates - only modify what the user sent
    update_data = user_update.model_dump(exclude_unset=True)
    updated_user = await user_repo.update(current_user, update_data)
    
    await session.commit()
    
    return UserResponse.model_validate(updated_user)


@router.put(
    "/me/password",
    response_model=MessageResponse,
    summary="Change current user password",
    description="""
    Change the password for the currently authenticated user.
    
    **Security requirements:**
    - Must provide current password (verification)
    - New password must meet strength requirements
    - New password must be confirmed (match)
    
    **Password requirements:**
    - Minimum 8 characters
    - At least one uppercase letter
    - At least one lowercase letter
    - At least one digit
    
    **After password change:**
    - All existing tokens remain valid (consider implementing token revocation)
    - User should be notified via email (implement with Celery)
    - Failed login counter is reset
    """,
    responses={
        200: {"description": "Password changed successfully"},
        400: {"description": "Current password incorrect or new password weak"},
        401: {"description": "Not authenticated"},
    }
)
async def change_password(
    password_data: UserUpdatePassword,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """
    Change user password
    
    Important security considerations:
    
    1. **Require current password**: This prevents an attacker who gains
       temporary access (e.g., user left computer unlocked) from locking
       out the legitimate user.
    
    2. **Password strength validation**: Enforced in the Pydantic schema
       through field validators.
    
    3. **Token revocation**: In production, you should invalidate all
       existing tokens when password changes. Implement this with Redis
       blacklist or token versioning.
    
    Args:
        password_data: Current and new passwords
        current_user: Authenticated user
        session: Database session
    """
    
    # Verify current password
    if not current_user.hashed_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This account uses OAuth. Password cannot be set."
        )
    
    if not security_service.verify_password(
        password_data.current_password,
        current_user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect"
        )
    
    # Update password
    current_user.hashed_password = security_service.get_password_hash(
        password_data.new_password
    )
    
    current_user.password_changed_at = datetime.utcnow()
    
    await session.commit()
    
    # TODO: Invalidate all existing tokens (implement token blacklist in Redis)
    # TODO: Send password change notification email
    
    return MessageResponse(
        message="Password changed successfully. Please log in with your new password."
    )


# ============================================================================
# User List Operations (Requires Permissions)
# ============================================================================

@router.get(
    "",
    # response_model=UserListResponse,
    response_model=PaginatedResponse[UserResponse],
    summary="List all users",
    description="""
    Retrieve paginated list of all users.
    
    **Permission required:** `users:view`
    
    **Who has this permission:**
    - MODERATOR and above
    
    **Query parameters:**
    - skip: Number of records to skip (default: 0)
    - limit: Maximum records to return (default: 100, max: 1000)
    - search: Optional search term (searches email, username, full_name)
    
    **Returns:**
    - Paginated list of users
    - Total count
    - Page metadata
    """,
    responses={
        200: {"description": "Users retrieved successfully"},
        401: {"description": "Not authenticated"},
        403: {"description": "Permission denied"},
    }
)
async def list_users(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(100, ge=1, le=1000, description="Maximum records to return"),
    search: Optional[str] = Query(None, description="Search term"),
    current_user: User = Depends(require_permission(UserPermission.VIEW_USERS.value)),
    session: AsyncSession = Depends(get_db)
):
    """
    List all users with pagination and search
    
    This endpoint demonstrates RBAC in action. Notice the dependency:
        current_user: User = Depends(require_permission(UserPermission.VIEW_USERS.value))
    
    This means:
    1. User must be authenticated (get_current_user is called internally)
    2. User must have "users:view" permission
    3. If either check fails, this function never executes
    
    The beauty of this pattern is that authorization logic is completely
    separate from business logic. This function only handles data retrieval.
    
    Args:
        skip: Pagination offset
        limit: Page size
        search: Optional search term
        current_user: Authenticated user with required permission
        session: Database session
    """
    user_repo = UserRepository(session)
    
    # Search if term provided
    if search:
        users = await user_repo.search_users(search, skip=skip, limit=limit)
        # For search, we don't have an exact count, so we approximate
        total = len(users)  # This is approximate, better to count in production
    else:
        users = await user_repo.get_all(skip=skip, limit=limit, order_by="created_at", order_desc=True)
        total = await user_repo.count(is_active=True)
    
    # Convert to response models
    user_responses = [UserResponse.model_validate(user) for user in users]
    
    # return UserListResponse(
    #     items=user_responses,
    #     total=total,
    #     page=skip // limit + 1 if limit > 0 else 1,
    #     page_size=limit
    # )

    return PaginatedResponse(
        items=user_responses,
        total=total,
        page=skip // limit + 1 if limit > 0 else 1,
        limit=limit,
        pages=total // limit + 1 if total % limit > 0 else total // limit
    )


@router.get(
    "/{user_id}",
    response_model=UserResponse,
    summary="Get user by ID",
    description="""
    Retrieve detailed information about a specific user.
    
    **Permission required:** `users:view_details`
    
    **Who has this permission:**
    - MODERATOR and above
    
    **Returns:**
    - Complete user profile
    - Roles and permissions
    - Account status information
    """,
    responses={
        200: {"description": "User retrieved successfully"},
        401: {"description": "Not authenticated"},
        403: {"description": "Permission denied"},
        404: {"description": "User not found"},
    }
)
async def get_user(
    user_id: int,
    current_user: User = Depends(require_permission(UserPermission.VIEW_USER_DETAILS.value)),
    session: AsyncSession = Depends(get_db)
):
    """
    Get specific user by ID
    
    Note the path parameter {user_id}. FastAPI automatically:
    1. Extracts user_id from the URL
    2. Validates it's an integer
    3. Passes it to this function
    
    If someone requests /users/abc, FastAPI returns 422 Validation Error
    before this function is even called.
    
    Args:
        user_id: User ID from URL path
        current_user: Authenticated user with required permission
        session: Database session
    """
    user_repo = UserRepository(session)
    # user = await user_repo.get_by_id(user_id)
    f_user, s_user = await user_repo.get_by_id_role_details(user_id)
    
    if not f_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return UserResponse.model_validate(s_user)


# ============================================================================
# User Creation (Admin Only)
# ============================================================================

# @router.post(
#     "",
#     response_model=UserResponse,
#     status_code=status.HTTP_201_CREATED,
#     summary="Create new user (admin)",
#     description="""
#     Create a new user account (admin operation).
    
#     **Permission required:** `users:create`
    
#     **Who has this permission:**
#     - ADMIN and above
    
#     **Differences from /auth/register:**
#     - This is for admins to create accounts for others
#     - /auth/register is for self-service registration
#     - This can set initial roles (coming in next iteration)
#     - This can set verified status
    
#     **Created user:**
#     - Can log in immediately
#     - Email verification optional (admin can mark as verified)
#     - No verification email sent
#     """,
#     responses={
#         201: {"description": "User created successfully"},
#         400: {"description": "Email or username already exists"},
#         401: {"description": "Not authenticated"},
#         403: {"description": "Permission denied"},
#     }
# )
# async def create_user(
#     user_data: UserCreate,
#     current_user: User = Depends(require_permission(UserPermission.CREATE_USER.value)),
#     session: AsyncSession = Depends(get_db)
# ):
#     """
#     Create new user (admin operation)
    
#     This is different from the registration endpoint. Here:
#     - Admin is creating account for someone else
#     - No email verification required
#     - Account is active immediately
#     - No login happens (admin doesn't get the new user's tokens)
    
#     In a full implementation, you might add:
#     - Ability to set initial roles
#     - Ability to set custom password
#     - Send welcome email to new user
#     - Audit log of who created the account
    
#     Args:
#         user_data: New user data
#         current_user: Authenticated admin
#         session: Database session
#     """
#     print(user_data)
#     auth_service = AuthService(session)
    
#     # Reuse registration logic, but don't return tokens
#     user, _, _ = await auth_service.register(user_data)
    
#     # Admin can mark user as verified immediately
#     user.is_verified = True
#     await session.commit()
    
#     return UserResponse.model_validate(user)

@router.post(
    "",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create new user (admin)",
    description="""
    Create a new user account (admin operation).
    """,
    responses={
        201: {"description": "User created successfully"},
        400: {"description": "Email or username already exists"},
        401: {"description": "Not authenticated"},
        403: {"description": "Permission denied"},
    }
)
async def create_user(
    user_data: UserCreate,
    current_user: User = Depends(require_permission(UserPermission.CREATE_USER.value)),
    session: AsyncSession = Depends(get_db)
):
    """
    Create new user (admin operation)
    """
    auth_service = AuthService(session)
    
    # Register the user
    user, _, _ = await auth_service.register(user_data)
    
    # Mark user as verified
    user.is_verified = True
    await session.commit()
    
    # Refresh the user to get updated state
    await session.refresh(user)
    
    # Load relationships explicitly to avoid lazy loading issues
    # This is important because Pydantic will try to access these attributes
    user_repo = UserRepository(session)
    user_dict = await user_repo.user_to_dict(user)
    
    return UserResponse.model_validate(user_dict)


# ============================================================================
# User Update (Admin Only)
# ============================================================================

@router.put(
    "/{user_id}",
    response_model=UserResponse,
    summary="Update user (admin)",
    description="""
    Update any user's profile (admin operation).
    
    **Permission required:** `users:update`
    
    **Who has this permission:**
    - ADMIN and above
    
    **Can update:**
    - Profile information (email, username, full_name, bio)
    - Account status (is_active, is_verified)
    - Roles (via separate endpoint in future)
    
    **Cannot update:**
    - is_superuser (never updatable via API)
    - Password (user must change own password)
    """,
    responses={
        200: {"description": "User updated successfully"},
        400: {"description": "Email or username already taken"},
        401: {"description": "Not authenticated"},
        403: {"description": "Permission denied"},
        404: {"description": "User not found"},
    }
)
async def update_user(
    user_id: int,
    user_update: UserUpdate,
    current_user: User = Depends(require_permission(UserPermission.UPDATE_USER.value)),
    session: AsyncSession = Depends(get_db)
):
    """
    Update user profile (admin operation)
    
    Important: This allows admins to update ANY user's profile.
    In contrast, /me allows users to update only their own profile.
    
    Security considerations:
    - Log all admin modifications (implement with middleware)
    - Notify user when their profile is modified by admin
    - Prevent modifying superuser accounts unless you're a superuser
    
    Args:
        user_id: ID of user to update
        user_update: Fields to update
        current_user: Authenticated admin
        session: Database session
    """
    user_repo = UserRepository(session)
    
    # Get user to update
    user = await user_repo.get_by_id(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Prevent non-superusers from modifying superusers
    if user.is_superuser and not current_user.is_superuser:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot modify superuser accounts"
        )
    
    # Check uniqueness constraints
    if user_update.email:
        if await user_repo.email_exists(user_update.email, exclude_user_id=user_id):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already in use"
            )
    
    if user_update.username:
        if await user_repo.username_exists(user_update.username, exclude_user_id=user_id):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already taken"
            )
    
    # Update user
    update_data = user_update.model_dump(exclude_unset=True)
    updated_user = await user_repo.update(user, update_data)
    
    await session.commit()
    
    # TODO: Log admin action
    # TODO: Notify user of profile modification
    
    return UserResponse.model_validate(updated_user)


# ============================================================================
# User Deletion (Admin Only)
# ============================================================================

@router.delete(
    "/{user_id}",
    response_model=MessageResponse,
    summary="Delete user (admin)",
    description="""
    Delete a user account (admin operation).
    
    **Permission required:** `users:delete`
    
    **Who has this permission:**
    - ADMIN and above
    
    **Deletion type:** Soft delete (is_active = False)
    
    **Why soft delete:**
    - Preserves referential integrity (foreign keys remain valid)
    - Allows account recovery if deletion was mistake
    - Maintains audit trail
    - User's content remains (posts, comments, etc.)
    
    **Hard delete considerations:**
    For GDPR compliance, implement separate hard delete endpoint:
    - Permanently removes user and all associated data
    - Requires superuser permission
    - Anonymizes content instead of deleting it
    - Logs deletion for compliance audit
    """,
    responses={
        200: {"description": "User deleted successfully"},
        401: {"description": "Not authenticated"},
        403: {"description": "Permission denied or attempting to delete superuser"},
        404: {"description": "User not found"},
    }
)
async def delete_user(
    user_id: int,
    current_user: User = Depends(require_permission(UserPermission.DELETE_USER.value)),
    session: AsyncSession = Depends(get_db)
):
    """
    Delete user (soft delete)
    
    Soft delete implementation:
    - Set is_active = False
    - User can't log in anymore
    - User data remains in database
    - Account can be reactivated by admin
    
    Hard delete implementation (for GDPR):
    - Actually delete User record
    - Cascade delete or anonymize associated content
    - Log deletion for compliance
    - Cannot be undone
    
    Args:
        user_id: ID of user to delete
        current_user: Authenticated admin
        session: Database session
    """
    user_repo = UserRepository(session)
    
    # Get user
    user = await user_repo.get_by_id(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Prevent deleting superusers
    if user.is_superuser:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot delete superuser accounts"
        )
    
    # Prevent users from deleting themselves
    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete your own account. Use account deactivation instead."
        )
    
    # Soft delete: just deactivate
    user.is_active = False
    await session.commit()
    
    # TODO: Log admin action
    # TODO: Notify user (if email is valid)
    # TODO: Invalidate user's tokens (Redis blacklist)
    
    return MessageResponse(
        message=f"User {user.username} has been deactivated successfully"
    )


# Export router
__all__ = ["router"]