"""
Permission Management API Endpoints

This module provides complete CRUD operations for permissions and
role-permission management in the RBAC system.

Endpoints:
- GET /permissions - List all permissions
- POST /permissions - Create new permission
- GET /permissions/{permission_id} - Get permission details
- PUT /permissions/{permission_id} - Update permission
- DELETE /permissions/{permission_id} - Delete permission
- GET /permissions/system - Get all system-defined permissions
- POST /roles/{role_id}/permissions - Assign permissions to role
- DELETE /roles/{role_id}/permissions/{permission_id} - Remove permission from role
- GET /roles/{role_id}/permissions - Get role's permissions
"""

from datetime import datetime
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from pydantic import BaseModel, Field

from app.database import get_db
from app.models.models import User, Permission, RolePermission, Role
from app.models.enums import (
    UserPermission,
    SystemPermission,
    RolePermission as RolePermEnum,
    ContentPermission,
    AnalyticsPermission
)
from app.api.v1.dependencies.auth import require_permission
from app.schemas import MessageResponse

router = APIRouter()


# ============================================================================
# Schemas
# ============================================================================

class PermissionCreate(BaseModel):
    """Schema for creating a new permission"""
    name: str = Field(..., description="Permission identifier (e.g., 'posts:create')")
    display_name: str = Field(..., description="Human-readable name")
    description: Optional[str] = Field(None, description="Permission description")
    resource: str = Field(..., description="Resource type (e.g., 'posts', 'users')")
    action: str = Field(..., description="Action allowed (e.g., 'create', 'delete')")


class PermissionUpdate(BaseModel):
    """Schema for updating a permission"""
    display_name: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None


class PermissionResponse(BaseModel):
    """Schema for permission response"""
    id: uuid.UUID
    name: str
    display_name: str
    description: Optional[str]
    resource: str
    action: str
    is_system_permission: bool
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class PermissionListResponse(BaseModel):
    """Schema for paginated permission list"""
    items: List[PermissionResponse]
    total: int
    page: int
    page_size: int


class RolePermissionCreate(BaseModel):
    """Schema for assigning permission to role"""
    permission_id: uuid.UUID = Field(..., description="Permission ID to assign")


class RolePermissionsResponse(BaseModel):
    """Schema for role's permissions"""
    role_id: uuid.UUID
    role_name: str
    permissions: List[PermissionResponse]


class SystemPermissionsResponse(BaseModel):
    """Schema for system-defined permissions"""
    category: str
    permissions: List[dict]


# ============================================================================
# Permission CRUD Operations
# ============================================================================

@router.get(
    "",
    response_model=PermissionListResponse,
    summary="List all permissions",
    description="""
    Get paginated list of all permissions in the system.
    
    **Permission required:** `roles:view`
    
    **Query parameters:**
    - skip: Pagination offset
    - limit: Number of items per page
    - search: Search in permission name or description
    - resource: Filter by resource type
    - is_active: Filter by active status
    """,
)
async def list_permissions(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(100, ge=1, le=1000, description="Maximum records to return"),
    search: Optional[str] = Query(None, description="Search term"),
    resource: Optional[str] = Query(None, description="Filter by resource"),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
    current_user: User = Depends(require_permission(RolePermEnum.VIEW_ROLES.value)),
    session: AsyncSession = Depends(get_db)
):
    """List all permissions with filtering and pagination"""
    
    # Build query
    query = select(Permission)
    
    # Apply filters
    if search:
        query = query.where(
            (Permission.name.ilike(f"%{search}%")) |
            (Permission.display_name.ilike(f"%{search}%")) |
            (Permission.description.ilike(f"%{search}%"))
        )
    
    if resource:
        query = query.where(Permission.resource == resource)
    
    if is_active is not None:
        query = query.where(Permission.is_active == is_active)
    
    # Get total count
    count_result = await session.execute(
        select(Permission).where(*query.whereclause.clauses if query.whereclause else [])
    )
    total = len(count_result.scalars().all())
    
    # Apply pagination
    query = query.offset(skip).limit(limit)
    
    # Execute query
    result = await session.execute(query)
    permissions = result.scalars().all()
    
    return PermissionListResponse(
        items=[PermissionResponse.model_validate(p) for p in permissions],
        total=total,
        page=skip // limit + 1 if limit > 0 else 1,
        page_size=limit
    )


@router.post(
    "",
    response_model=PermissionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create new permission",
    description="""
    Create a new custom permission.
    
    **Permission required:** `roles:create`
    
    **Note:** System-defined permissions cannot be created through this endpoint.
    Custom permissions can be created for application-specific needs.
    """,
)
async def create_permission(
    permission_data: PermissionCreate,
    current_user: User = Depends(require_permission(RolePermEnum.CREATE_ROLE.value)),
    session: AsyncSession = Depends(get_db)
):
    """Create a new permission"""
    
    # Check if permission already exists
    existing = await session.execute(
        select(Permission).where(Permission.name == permission_data.name)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Permission with this name already exists"
        )
    
    # Create permission
    permission = Permission(
        name=permission_data.name,
        display_name=permission_data.display_name,
        description=permission_data.description,
        resource=permission_data.resource,
        action=permission_data.action,
        is_system_permission=False,
        is_active=True
    )
    
    session.add(permission)
    await session.commit()
    await session.refresh(permission)
    
    return PermissionResponse.model_validate(permission)


@router.get(
    "/{permission_id}",
    response_model=PermissionResponse,
    summary="Get permission by ID",
    description="Retrieve detailed information about a specific permission.",
)
async def get_permission(
    permission_id: str,
    current_user: User = Depends(require_permission(RolePermEnum.VIEW_ROLES.value)),
    session: AsyncSession = Depends(get_db)
):
    """Get permission by ID"""
    
    result = await session.execute(
        select(Permission).where(Permission.id == permission_id)
    )
    permission = result.scalar_one_or_none()
    
    if not permission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Permission not found"
        )
    
    return PermissionResponse.model_validate(permission)


@router.put(
    "/{permission_id}",
    response_model=PermissionResponse,
    summary="Update permission",
    description="""
    Update permission details.
    
    **Permission required:** `roles:update`
    
    **Note:** System permissions cannot be modified.
    """,
)
async def update_permission(
    permission_id: str,
    permission_data: PermissionUpdate,
    current_user: User = Depends(require_permission(RolePermEnum.UPDATE_ROLE.value)),
    session: AsyncSession = Depends(get_db)
):
    """Update permission"""
    
    result = await session.execute(
        select(Permission).where(Permission.id == permission_id)
    )
    permission = result.scalar_one_or_none()
    
    if not permission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Permission not found"
        )
    
    if permission.is_system_permission:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot modify system permissions"
        )
    
    # Update fields
    update_data = permission_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(permission, field, value)
    
    await session.commit()
    await session.refresh(permission)
    
    return PermissionResponse.model_validate(permission)


@router.delete(
    "/{permission_id}",
    response_model=MessageResponse,
    summary="Delete permission",
    description="""
    Delete a custom permission.
    
    **Permission required:** `roles:delete`
    
    **Note:** System permissions cannot be deleted.
    This will also remove all role-permission associations.
    """,
)
async def delete_permission(
    permission_id: str,
    current_user: User = Depends(require_permission(RolePermEnum.DELETE_ROLE.value)),
    session: AsyncSession = Depends(get_db)
):
    """Delete permission"""
    
    result = await session.execute(
        select(Permission).where(Permission.id == permission_id)
    )
    permission = result.scalar_one_or_none()
    
    if not permission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Permission not found"
        )
    
    if permission.is_system_permission:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot delete system permissions"
        )
    
    await session.delete(permission)
    await session.commit()
    
    return MessageResponse(
        message=f"Permission '{permission.name}' deleted successfully"
    )


# ============================================================================
# System Permissions
# ============================================================================

@router.get(
    "/system/all",
    response_model=List[SystemPermissionsResponse],
    summary="Get all system-defined permissions",
    description="""
    Get all permissions defined in the system enums.
    
    Returns permissions grouped by category:
    - System Permissions
    - User Permissions
    - Role Permissions
    - Content Permissions
    - Analytics Permissions
    
    This is useful for understanding what permissions are available
    and for syncing enum-defined permissions to the database.
    """,
)
async def get_system_permissions(
    current_user: User = Depends(require_permission(RolePermEnum.VIEW_ROLES.value)),
):
    """Get all system-defined permissions from enums"""
    
    categories = [
        {
            "category": "System Permissions",
            "permissions": [
                {
                    "name": perm.value,
                    "display_name": perm.name.replace("_", " ").title(),
                    "resource": "system",
                    "action": perm.value.split(":")[-1]
                }
                for perm in SystemPermission
            ]
        },
        {
            "category": "User Permissions",
            "permissions": [
                {
                    "name": perm.value,
                    "display_name": perm.name.replace("_", " ").title(),
                    "resource": "users",
                    "action": perm.value.split(":")[-1]
                }
                for perm in UserPermission
            ]
        },
        {
            "category": "Role Permissions",
            "permissions": [
                {
                    "name": perm.value,
                    "display_name": perm.name.replace("_", " ").title(),
                    "resource": "roles",
                    "action": perm.value.split(":")[-1]
                }
                for perm in RolePermEnum
            ]
        },
        {
            "category": "Content Permissions",
            "permissions": [
                {
                    "name": perm.value,
                    "display_name": perm.name.replace("_", " ").title(),
                    "resource": perm.value.split(":")[0],
                    "action": perm.value.split(":")[-1]
                }
                for perm in ContentPermission
            ]
        },
        {
            "category": "Analytics Permissions",
            "permissions": [
                {
                    "name": perm.value,
                    "display_name": perm.name.replace("_", " ").title(),
                    "resource": "analytics",
                    "action": perm.value.split(":")[-1]
                }
                for perm in AnalyticsPermission
            ]
        }
    ]
    
    return categories


@router.post(
    "/system/sync",
    response_model=MessageResponse,
    summary="Sync system permissions to database",
    description="""
    Sync all enum-defined permissions to the database.
    
    **Permission required:** `system:manage_config`
    
    This creates Permission records for all permissions defined in enums.
    Existing permissions are updated, new ones are created.
    
    **Use this endpoint:**
    - After adding new permissions to enums
    - During initial system setup
    - To ensure database is in sync with code
    """,
)
async def sync_system_permissions(
    current_user: User = Depends(require_permission(SystemPermission.MANAGE_SYSTEM_CONFIG.value)),
    session: AsyncSession = Depends(get_db)
):
    """Sync system permissions from enums to database"""
    
    all_permissions = []
    
    # Collect all permissions from enums
    enum_classes = [
        (SystemPermission, "system"),
        (UserPermission, "users"),
        (RolePermEnum, "roles"),
        (ContentPermission, None),  # Has multiple resources
        (AnalyticsPermission, "analytics")
    ]
    
    for enum_class, default_resource in enum_classes:
        for perm in enum_class:
            resource = default_resource or perm.value.split(":")[0]
            action = perm.value.split(":")[-1]
            
            all_permissions.append({
                "name": perm.value,
                "display_name": perm.name.replace("_", " ").title(),
                "resource": resource,
                "action": action
            })
    
    created = 0
    updated = 0
    
    for perm_data in all_permissions:
        # Check if permission exists
        result = await session.execute(
            select(Permission).where(Permission.name == perm_data["name"])
        )
        existing = result.scalar_one_or_none()
        
        if existing:
            # Update existing
            existing.display_name = perm_data["display_name"]
            existing.resource = perm_data["resource"]
            existing.action = perm_data["action"]
            existing.is_system_permission = True
            existing.is_active = True
            updated += 1
        else:
            # Create new
            permission = Permission(
                name=perm_data["name"],
                display_name=perm_data["display_name"],
                description=f"System permission for {perm_data['resource']}:{perm_data['action']}",
                resource=perm_data["resource"],
                action=perm_data["action"],
                is_system_permission=True,
                is_active=True
            )
            session.add(permission)
            created += 1
    
    await session.commit()
    
    return MessageResponse(
        message=f"Synced system permissions: {created} created, {updated} updated"
    )


# ============================================================================
# Role-Permission Management
# ============================================================================

@router.post(
    "/roles/{role_id}/permissions",
    response_model=RolePermissionsResponse,
    summary="Assign permission to role",
    description="""
    Assign a permission to a role.
    
    **Permission required:** `roles:assign_permissions`
    
    This creates a role-permission association. Users with this role
    will automatically get this permission.
    """,
)
async def assign_permission_to_role(
    role_id: str,
    permission_data: RolePermissionCreate,
    current_user: User = Depends(require_permission(RolePermEnum.ASSIGN_PERMISSIONS.value)),
    session: AsyncSession = Depends(get_db)
):
    """Assign permission to role"""
    
    # Get role
    role_result = await session.execute(
        select(Role).where(Role.id == role_id)
    )
    role = role_result.scalar_one_or_none()
    
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found"
        )
    
    # Get permission
    perm_result = await session.execute(
        select(Permission).where(Permission.id == permission_data.permission_id)
    )
    permission = perm_result.scalar_one_or_none()
    
    if not permission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Permission not found"
        )
    
    # Check if already assigned
    existing = await session.execute(
        select(RolePermission).where(
            RolePermission.role_id == role_id,
            RolePermission.permission_id == permission_data.permission_id
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Permission already assigned to this role"
        )
    
    # Create role-permission association
    role_permission = RolePermission(
        role_id=role_id,
        permission_id=permission_data.permission_id
    )
    
    session.add(role_permission)
    await session.commit()
    
    # Refresh to get updated permissions
    await session.refresh(role)
    
    return RolePermissionsResponse(
        role_id=str(role.id),
        role_name=role.name,
        permissions=[
            PermissionResponse.model_validate(rp.permission)
            for rp in role.role_permissions
            if rp.permission
        ]
    )


@router.delete(
    "/roles/{role_id}/permissions/{permission_id}",
    response_model=RolePermissionsResponse,
    summary="Remove permission from role",
    description="""
    Remove a permission from a role.
    
    **Permission required:** `roles:assign_permissions`
    """,
)
async def remove_permission_from_role(
    role_id: str,
    permission_id: str,
    current_user: User = Depends(require_permission(RolePermEnum.ASSIGN_PERMISSIONS.value)),
    session: AsyncSession = Depends(get_db)
):
    """Remove permission from role"""
    
    # Get role
    role_result = await session.execute(
        select(Role).where(Role.id == role_id)
    )
    role = role_result.scalar_one_or_none()
    
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found"
        )
    
    # Find and delete role-permission association
    result = await session.execute(
        select(RolePermission).where(
            RolePermission.role_id == role_id,
            RolePermission.permission_id == permission_id
        )
    )
    role_permission = result.scalar_one_or_none()
    
    if not role_permission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Permission not assigned to this role"
        )
    
    await session.delete(role_permission)
    await session.commit()
    
    # Refresh to get updated permissions
    await session.refresh(role)
    
    return RolePermissionsResponse(
        role_id=str(role.id),
        role_name=role.name,
        permissions=[
            PermissionResponse.model_validate(rp.permission)
            for rp in role.role_permissions
            if rp.permission
        ]
    )


@router.get(
    "/roles/{role_id}/permissions",
    response_model=RolePermissionsResponse,
    summary="Get role's permissions",
    description="Get all permissions assigned to a specific role.",
)
async def get_role_permissions(
    role_id: str,
    current_user: User = Depends(require_permission(RolePermEnum.VIEW_ROLES.value)),
    session: AsyncSession = Depends(get_db)
):
    """Get all permissions for a role"""
    
    # Get role with permissions
    result = await session.execute(
        select(Role).where(Role.id == role_id)
    )
    role = result.scalar_one_or_none()
    
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found"
        )
    
    return RolePermissionsResponse(
        role_id=str(role.id),
        role_name=role.name,
        permissions=[
            PermissionResponse.model_validate(rp.permission)
            for rp in role.role_permissions
            if rp.permission
        ]
    )


@router.post(
    "/roles/{role_id}/permissions/bulk",
    response_model=RolePermissionsResponse,
    summary="Bulk assign permissions to role",
    description="""
    Assign multiple permissions to a role at once.
    
    **Permission required:** `roles:assign_permissions`
    
    This is more efficient than calling the single assignment endpoint
    multiple times.
    """,
)
async def bulk_assign_permissions(
    role_id: str,
    permission_ids: List[str],
    current_user: User = Depends(require_permission(RolePermEnum.ASSIGN_PERMISSIONS.value)),
    session: AsyncSession = Depends(get_db)
):
    """Bulk assign permissions to role"""
    
    # Get role
    role_result = await session.execute(
        select(Role).where(Role.id == role_id)
    )
    role = role_result.scalar_one_or_none()
    
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found"
        )
    
    # Get existing permissions
    existing_result = await session.execute(
        select(RolePermission.permission_id).where(
            RolePermission.role_id == role_id
        )
    )
    existing_ids = {str(row[0]) for row in existing_result.all()}
    
    # Add new permissions
    added = 0
    for permission_id in permission_ids:
        if permission_id not in existing_ids:
            # Verify permission exists
            perm_result = await session.execute(
                select(Permission).where(Permission.id == permission_id)
            )
            if perm_result.scalar_one_or_none():
                role_permission = RolePermission(
                    role_id=role_id,
                    permission_id=permission_id
                )
                session.add(role_permission)
                added += 1
    
    await session.commit()
    await session.refresh(role)
    
    return RolePermissionsResponse(
        role_id=str(role.id),
        role_name=role.name,
        permissions=[
            PermissionResponse.model_validate(rp.permission)
            for rp in role.role_permissions
            if rp.permission
        ]
    )


# Export router
__all__ = ["router"]