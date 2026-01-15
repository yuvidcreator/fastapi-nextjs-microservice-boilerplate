"""
Role Management API Endpoints
"""

from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.models import User, UserRole
from app.models.enums import UserRole as UserRoleEnum, UserPermission
from app.schemas import UserResponse, MessageResponse
from app.api.v1.dependencies.auth import require_permission, get_current_user
from app.repositories.user_repository import UserRepository


router = APIRouter()


@router.post(
    "/users/{user_id}/roles",
    summary="Assign role to user",
    description="Assign a role to a user (requires users:assign_roles permission)",
)
async def assign_role_to_user(
    user_id: int,
    role: str,
    current_user: User = Depends(require_permission(UserPermission.ASSIGN_ROLES.value)),
    session: AsyncSession = Depends(get_db)
):
    """Assign a role to a user"""
    
    
    user_repo = UserRepository(session)
    user = await user_repo.get_by_id(user_id)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Check if role already exists
    existing_role = next((ur for ur in user.user_roles if ur.role == role), None)
    if existing_role:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User already has this role"
        )
    
    # Create new user role
    user_role = UserRole(
        user_id=user.id,
        role=role,
        is_active=True,
        assigned_by_user_id=current_user.id,
        assigned_at=datetime.utcnow()
    )
    
    session.add(user_role)
    await session.commit()
    await session.refresh(user)
    
    return UserResponse.model_validate(user)


@router.delete(
    "/users/{user_id}/roles/{role}",
    summary="Remove role from user",
)
async def remove_role_from_user(
    user_id: int,
    role: str,
    current_user: User = Depends(require_permission(UserPermission.ASSIGN_ROLES.value)),
    session: AsyncSession = Depends(get_db)
):
    """Remove a role from a user"""
    
    user_repo = UserRepository(session)
    user = await user_repo.get_by_id(user_id)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Find and remove the role
    result = await session.execute(
        select(UserRole).where(
            UserRole.user_id == user_id,
            UserRole.role == role
        )
    )
    user_role = result.scalar_one_or_none()
    
    if not user_role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User does not have this role"
        )
    
    await session.delete(user_role)
    await session.commit()
    
    await session.refresh(user)
    return UserResponse.model_validate(user)


@router.get(
    "/users/{user_id}/roles",
    summary="Get user roles",
)
async def get_user_roles(
    user_id: int,
    current_user: User = Depends(require_permission(UserPermission.VIEW_USER_DETAILS.value)),
    session: AsyncSession = Depends(get_db)
):
    """Get all roles for a user"""
    
    user_repo = UserRepository(session)
    user = await user_repo.get_by_id(user_id)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    roles = [ur.role for ur in user.user_roles if ur.is_active]
    return {"roles": roles}


@router.get(
    "/users/{user_id}/permissions",
    summary="Get user permissions",
)
async def get_user_permissions(
    user_id: int,
    current_user: User = Depends(require_permission(UserPermission.VIEW_USER_DETAILS.value)),
    session: AsyncSession = Depends(get_db)
):
    """Get all permissions for a user"""
    
    user_repo = UserRepository(session)
    user = await user_repo.get_by_id(user_id)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return {"permissions": list(user.permissions)}


# Export router
__all__ = ["router"]