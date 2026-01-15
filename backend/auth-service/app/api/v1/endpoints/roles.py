"""
Complete FastAPI Routes Integration

This file shows how to register all RBAC routes in your FastAPI application.
Copy the relevant sections to your app/main.py or app/api/v1/endpoints/__init__.py
"""


# ============================================================================
# FILE: app/api/v1/endpoints/roles.py (UPDATED VERSION)
# ============================================================================

"""
Role Management API Endpoints

Complete role management with role-permission assignments.
"""

import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, distinct, or_
from sqlalchemy.orm import selectinload
from datetime import datetime
from pydantic import BaseModel, Field

from app.database import get_db
from app.models.models import RolePermission, User, UserRole, Role
from app.models.enums import UserPermission, RolePermission as RolePermEnum
from app.api.v1.dependencies.auth import get_current_user, require_permission
from app.schemas import MessageResponse, UserResponse, PaginatedResponse
from app.repositories.user_repository import UserRepository

router = APIRouter()


# ============================================================================
# Schemas
# ============================================================================

class RoleBase(BaseModel):
    name: str
    display_name: str
    description: Optional[str] = None
    is_active: bool = True


class RoleCreate(BaseModel):
    """Schema for creating a new role"""
    name: str = Field(..., description="Role identifier (e.g., 'content_manager')")
    display_name: str = Field(..., description="Human-readable name")
    description: Optional[str] = Field(None, description="Role description")


class RoleUpdate(BaseModel):
    """Schema for updating a role"""
    display_name: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None


# class RoleResponse(BaseModel):
#     """Schema for role response"""
#     id: uuid.UUID
#     name: str
#     display_name: str
#     description: Optional[str]
#     is_system_role: bool
#     is_active: bool
#     created_at: datetime
#     updated_at: datetime
    
#     class Config:
#         from_attributes = True

class RoleResponse(RoleBase):
    id: uuid.UUID
    name: str
    display_name: str
    description: Optional[str]
    is_system_role: bool
    user_count: int = 0
    permission_count: int = 0
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class RoleListResponse(RoleResponse):
    user_count: int
    permission_count: int

    class Config:
        from_attributes = True


# class RoleWithPermissionsResponse(BaseModel):
#     """Schema for role with its permissions"""
#     id: uuid.UUID
#     name: str
#     display_name: str
#     description: Optional[str]
#     is_system_role: bool
#     is_active: bool
#     permissions: List[str]
    
#     class Config:
#         from_attributes = True

class RoleWithPermissionsResponse(RoleResponse):
    id: uuid.UUID
    name: str
    display_name: str
    description: Optional[str]
    is_system_role: bool
    is_active: bool
    permissions: List[str]
    user_count: int

    class Config:
        from_attributes = True


class RoleAssignmentRequest(BaseModel):
    """Schema for assigning role to user"""
    role: str = Field(..., description="Role name to assign")
    expires_at: Optional[str] = Field(None, description="ISO format datetime for role expiration")


# ============================================================================
# Role CRUD Operations
# ============================================================================

@router.get(
    "",
    response_model=List[RoleResponse],
    summary="List all roles",
    description="Get all roles in the system"
)
async def list_roles(
    include_inactive: bool = Query(False, description="Include inactive roles"),
    current_user: User = Depends(require_permission(RolePermEnum.VIEW_ROLES.value)),
    session: AsyncSession = Depends(get_db)
):
    """List all roles"""
    query = select(Role)
    
    if not include_inactive:
        query = query.where(Role.is_active == True)
    
    result = await session.execute(query)
    roles = result.scalars().all()
    
    return [RoleResponse.model_validate(role) for role in roles]


@router.get(
    "/roles_list",
    response_model=PaginatedResponse[RoleResponse],
    summary="List roles with pagination",
)
async def list_roles(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(10, ge=1, le=100, description="Number of records to return"),
    search: Optional[str] = Query(None, description="Search term for role name or display name"),
    current_user: User = Depends(require_permission(RolePermEnum.VIEW_ROLES.value)),
    session: AsyncSession = Depends(get_db)
):
    """List all roles with pagination"""
    
    # Base query with counts
    base_query = (
        select(
            Role,
            func.count(distinct(User.id)).label("user_count"),
            func.count(distinct(RolePermission.id)).label("permission_count")
        )
        .select_from(Role)
        .outerjoin(User, User.role_id == Role.id)
        .outerjoin(RolePermission, RolePermission.role_id == Role.id)
    )
    
    # Apply search filter if provided
    if search:
        search_filter = or_(
            Role.name.ilike(f"%{search}%"),
            Role.display_name.ilike(f"%{search}%"),
            Role.description.ilike(f"%{search}%")
        )
        base_query = base_query.where(search_filter)
    
    # Group by role
    base_query = base_query.group_by(Role.id)
    
    # Get total count for pagination
    count_query = select(func.count()).select_from(Role)
    if search:
        count_query = count_query.where(search_filter)
    
    total_result = await session.execute(count_query)
    total = total_result.scalar()
    
    # Apply pagination
    query = base_query.offset(skip).limit(limit)
    
    # Execute query
    result = await session.execute(query)
    rows = result.all()
    
    # Format response
    roles = []
    for row in rows:
        role, user_count, permission_count = row
        roles.append(RoleResponse(
            id=str(role.id),
            name=role.name,
            display_name=role.display_name,
            description=role.description,
            is_system_role=role.is_system_role,
            is_active=role.is_active,
            user_count=user_count,
            permission_count=permission_count
        ))
    
    return PaginatedResponse(
        items=roles,
        total=total,
        page=skip // limit + 1 if limit > 0 else 1,
        limit=limit,
        pages=total // limit + 1 if total % limit > 0 else total // limit
    )


@router.post(
    "",
    response_model=RoleResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create new role",
)
async def create_role(
    role_data: RoleCreate,
    current_user: User = Depends(require_permission(RolePermEnum.CREATE_ROLE.value)),
    session: AsyncSession = Depends(get_db)
):
    """Create a new custom role"""
    
    # Check if role already exists
    existing = await session.execute(
        select(Role).where(Role.name == role_data.name)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Role with this name already exists"
        )
    
    role = Role(
        name=role_data.name,
        display_name=role_data.display_name,
        description=role_data.description,
        is_system_role=False,
        is_active=True
    )
    
    session.add(role)
    await session.commit()
    await session.refresh(role)
    
    return RoleResponse.model_validate(role)


@router.get(
    "/{role_id}",
    response_model=RoleWithPermissionsResponse,
    summary="Get role details",
)
async def get_role(
    role_id: str,
    current_user: User = Depends(require_permission(RolePermEnum.VIEW_ROLES.value)),
    session: AsyncSession = Depends(get_db)
):
    """Get role details with permissions"""
    # # earlier expression
    # result = await session.execute(
    #     select(Role).where(Role.id == role_id)
    # )
    # role = result.scalar_one_or_none()

    # Get role with permissions and user count
    result = await session.execute(
        select(
            Role,
            func.count(User.id).label("user_count")  # Add user count
        )
        .select_from(Role)
        .outerjoin(User, User.role_id == Role.id)  # Join with users
        .options(selectinload(Role.role_permissions).selectinload(RolePermission.permission))
        .where(Role.id == role_id)
        .group_by(Role.id)  # Group by role to get count
    )

    row = result.first()
    
    if not row or not row[0]:  # row[0] is the Role object
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found"
        )
    
    role, user_count = row

    # Get permissions
    permissions = [rp.permission.name for rp in role.role_permissions if rp.permission]
    
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found"
        )
    
    # Get permissions
    permissions = [rp.permission.name for rp in role.role_permissions if rp.permission]
    
    return RoleWithPermissionsResponse(
        id=str(role.id),
        name=role.name,
        display_name=role.display_name,
        description=role.description,
        is_system_role=role.is_system_role,
        is_active=role.is_active,
        permissions=permissions,
        user_count=user_count  # Add user count to response
    )


@router.put(
    "/{role_id}",
    response_model=RoleResponse,
    summary="Update role",
)
async def update_role(
    role_id: str,
    role_data: RoleUpdate,
    current_user: User = Depends(require_permission(RolePermEnum.UPDATE_ROLE.value)),
    session: AsyncSession = Depends(get_db)
):
    """Update role details"""
    
    result = await session.execute(
        select(Role).where(Role.id == role_id)
    )
    role = result.scalar_one_or_none()
    
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found"
        )
    
    if role.is_system_role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot modify system roles"
        )
    
    # Update fields
    update_data = role_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(role, field, value)
    
    await session.commit()
    await session.refresh(role)
    
    return RoleResponse.model_validate(role)


@router.delete(
    "/{role_id}",
    response_model=MessageResponse,
    summary="Delete role",
)
async def delete_role(
    role_id: str,
    current_user: User = Depends(require_permission(RolePermEnum.DELETE_ROLE.value)),
    session: AsyncSession = Depends(get_db)
):
    """Delete a custom role"""
    
    result = await session.execute(
        select(Role).where(Role.id == role_id)
    )
    role = result.scalar_one_or_none()
    
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found"
        )
    
    if role.is_system_role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot delete system roles"
        )
    
    await session.delete(role)
    await session.commit()
    
    return MessageResponse(message=f"Role '{role.name}' deleted successfully")


# ============================================================================
# User Role Assignment
# ============================================================================

@router.post(
    "/users/{user_id}/roles",
    response_model=UserResponse,
    summary="Assign role to user",
)
async def assign_role_to_user(
    user_id: int,
    role_data: RoleAssignmentRequest,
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
    existing_role = next((ur for ur in user.user_roles if ur.role == role_data.role), None)
    if existing_role:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User already has this role"
        )
    
    # Parse expiration date if provided
    expires_at = None
    if role_data.expires_at:
        from datetime import datetime
        try:
            expires_at = datetime.fromisoformat(role_data.expires_at.replace('Z', '+00:00'))
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid datetime format. Use ISO format (e.g., 2024-12-31T23:59:59Z)"
            )
    
    # Create new user role
    user_role = UserRole(
        user_id=user.id,
        role=role_data.role,
        is_active=True,
        expires_at=expires_at,
        assigned_by_user_id=current_user.id,
        assigned_at=datetime.utcnow()
    )
    
    session.add(user_role)
    await session.commit()
    await session.refresh(user)
    
    return UserResponse.model_validate(user)


@router.delete(
    "/users/{user_id}/roles/{role}",
    response_model=UserResponse,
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


# ============================================================================
# Quick API Testing Commands
# ============================================================================

"""
# Test Permission Endpoints with curl:

# 1. Sync system permissions to database (run this first!)
curl -X POST http://localhost:8000/api/v1/permissions/system/sync \
  -H "Content-Type: application/json" \
  -b cookies.txt

# 2. List all permissions
curl -X GET http://localhost:8000/api/v1/permissions \
  -b cookies.txt

# 3. Get system permissions (from enums)
curl -X GET http://localhost:8000/api/v1/permissions/system/all \
  -b cookies.txt

# 4. Search permissions
curl -X GET "http://localhost:8000/api/v1/permissions?search=users&limit=10" \
  -b cookies.txt

# 5. Filter by resource
curl -X GET "http://localhost:8000/api/v1/permissions?resource=users" \
  -b cookies.txt

# 6. Create custom permission
curl -X POST http://localhost:8000/api/v1/permissions \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "name": "posts:featured",
    "display_name": "Feature Posts",
    "description": "Can mark posts as featured",
    "resource": "posts",
    "action": "featured"
  }'

# 7. Assign permission to role
curl -X POST http://localhost:8000/api/v1/roles/{role_id}/permissions \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "permission_id": "PERMISSION_UUID_HERE"
  }'

# 8. Get role's permissions
curl -X GET http://localhost:8000/api/v1/roles/{role_id}/permissions \
  -b cookies.txt

# 9. Remove permission from role
curl -X DELETE http://localhost:8000/api/v1/roles/{role_id}/permissions/{permission_id} \
  -b cookies.txt

# 10. Bulk assign permissions
curl -X POST http://localhost:8000/api/v1/roles/{role_id}/permissions/bulk \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '["perm_id_1", "perm_id_2", "perm_id_3"]'
"""