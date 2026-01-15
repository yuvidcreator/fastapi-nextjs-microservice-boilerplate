"""
RBAC Service - Core Role-Based Access Control Service

This service is the heart of your CMS permission system. It handles:
1. Role assignment and management
2. Permission assignment to roles
3. Dynamic permission creation (superadmin can create new permissions)
4. User effective permissions calculation

Design Philosophy:
- Superadmin is the architect of all permissions
- All other admins work within the permission structure superadmin defines
- Permissions are dynamic and can be created on-the-fly
- The system supports both predefined (enum) and custom permissions
"""

import uuid
from typing import List, Set, Optional, Dict, Any
from datetime import datetime, timedelta
from sqlalchemy import select, and_, or_, delete
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, status

from app.models.models import User, Role, Permission, UserRole, RolePermission
from app.models.enums import UserRole as UserRoleEnum
from app.repositories.user_repository import UserRepository


class RBACService:
    """
    Role-Based Access Control Service
    
    This service manages the entire RBAC system with a focus on dynamic
    permission management. Unlike traditional RBAC where permissions are
    hardcoded, this allows superadmins to create and assign permissions
    through the admin panel.
    
    Key Concepts:
    - System Roles: Predefined roles like ADMIN, MODERATOR (from enums)
    - Custom Roles: Roles created by superadmin through admin panel
    - System Permissions: Predefined permissions (from enums)
    - Custom Permissions: Permissions created by superadmin on-the-fly
    """
    
    def __init__(self, session: AsyncSession):
        """
        Initialize RBAC service with database session
        
        Args:
            session: Database session for all operations
        """
        self.session = session
        self.user_repo = UserRepository(session)
    
    # ========================================================================
    # Role Management
    # ========================================================================
    
    async def create_role(
        self,
        name: str,
        display_name: str,
        description: Optional[str] = None,
        is_system_role: bool = False,
        created_by_user_id: Optional[uuid.UUID] = None
    ) -> Role:
        """
        Create a new role in the system
        
        This is how superadmins extend your system. They can create roles
        like "Content Manager", "SEO Specialist", "Sales Rep" - whatever
        roles their specific business needs.
        
        Args:
            name: Role identifier (e.g., "content_manager")
            display_name: Human-readable name (e.g., "Content Manager")
            description: What this role can do
            is_system_role: True for predefined roles, False for custom
            created_by_user_id: Who created this role (for audit trail)
            
        Returns:
            Created role
            
        Raises:
            HTTPException: If role name already exists
        """
        # Check if role name already exists
        existing = await self.session.execute(
            select(Role).where(Role.name == name)
        )
        if existing.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Role '{name}' already exists"
            )
        
        # Create the role
        role = Role(
            name=name,
            display_name=display_name,
            description=description,
            is_system_role=is_system_role,
            is_active=True
        )
        
        self.session.add(role)
        await self.session.flush()
        await self.session.refresh(role)
        
        return role
    
    async def get_role_by_name(self, name: str) -> Optional[Role]:
        """
        Get role by name
        
        Args:
            name: Role name
            
        Returns:
            Role or None if not found
        """
        result = await self.session.execute(
            select(Role)
            .where(Role.name == name)
            .options(selectinload(Role.role_permissions))
        )
        return result.scalar_one_or_none()
    
    async def get_role_by_id(self, role_id: uuid.UUID) -> Optional[Role]:
        """
        Get role by ID with all relationships loaded
        
        Args:
            role_id: Role UUID
            
        Returns:
            Role with permissions loaded, or None
        """
        result = await self.session.execute(
            select(Role)
            .where(Role.id == role_id)
            .options(
                selectinload(Role.role_permissions).selectinload(RolePermission.permission)
            )
        )
        return result.scalar_one_or_none()
    
    async def update_role(
        self,
        role_id: uuid.UUID,
        display_name: Optional[str] = None,
        description: Optional[str] = None,
        is_active: Optional[bool] = None
    ) -> Role:
        """
        Update role details
        
        Note: System roles can be updated but not deleted. This allows
        superadmin to modify even the predefined roles if needed.
        
        Args:
            role_id: Role to update
            display_name: New display name
            description: New description
            is_active: Active status
            
        Returns:
            Updated role
            
        Raises:
            HTTPException: If role not found
        """
        role = await self.get_role_by_id(role_id)
        if not role:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Role not found"
            )
        
        # Update fields if provided
        if display_name is not None:
            role.display_name = display_name
        if description is not None:
            role.description = description
        if is_active is not None:
            role.is_active = is_active
        
        await self.session.flush()
        await self.session.refresh(role)
        
        return role
    
    async def delete_role(self, role_id: uuid.UUID) -> bool:
        """
        Delete a custom role
        
        System roles cannot be deleted to maintain system integrity.
        Before deletion, we verify no users have this role.
        
        Args:
            role_id: Role to delete
            
        Returns:
            True if deleted
            
        Raises:
            HTTPException: If role is system role or has users
        """
        role = await self.get_role_by_id(role_id)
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
        
        # Check if any users have this role
        users_count = await self.session.execute(
            select(UserRole).where(UserRole.role_id == role_id)
        )
        if users_count.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot delete role that is assigned to users. Remove all user assignments first."
            )
        
        await self.session.delete(role)
        await self.session.flush()
        
        return True
    
    # ========================================================================
    # Permission Management
    # ========================================================================
    
    async def create_permission(
        self,
        name: str,
        display_name: str,
        resource: str,
        action: str,
        description: Optional[str] = None,
        is_system_permission: bool = False
    ) -> Permission:
        """
        Create a new permission
        
        This is crucial for your CMS system. When a superadmin adds a new
        model or feature, they can create corresponding permissions:
        - "blog_posts:create"
        - "products:approve"
        - "invoices:generate"
        
        The permission then appears in the admin panel for assignment to roles.
        
        Args:
            name: Permission identifier (format: "resource:action")
            display_name: Human-readable name
            resource: Resource type (e.g., "blog_posts", "users")
            action: Action allowed (e.g., "create", "approve")
            description: What this permission allows
            is_system_permission: True for predefined, False for custom
            
        Returns:
            Created permission
            
        Raises:
            HTTPException: If permission name already exists
        """
        # Check if permission already exists
        existing = await self.session.execute(
            select(Permission).where(Permission.name == name)
        )
        if existing.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Permission '{name}' already exists"
            )
        
        # Validate name format (should be "resource:action")
        if ":" not in name:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Permission name must be in format 'resource:action'"
            )
        
        permission = Permission(
            name=name,
            display_name=display_name,
            description=description,
            resource=resource,
            action=action,
            is_system_permission=is_system_permission,
            is_active=True
        )
        
        self.session.add(permission)
        await self.session.flush()
        await self.session.refresh(permission)
        
        return permission
    
    async def get_permission_by_name(self, name: str) -> Optional[Permission]:
        """
        Get permission by name
        
        Args:
            name: Permission name
            
        Returns:
            Permission or None
        """
        result = await self.session.execute(
            select(Permission).where(Permission.name == name)
        )
        return result.scalar_one_or_none()
    
    async def get_all_permissions(
        self,
        resource: Optional[str] = None,
        is_active: bool = True
    ) -> List[Permission]:
        """
        Get all permissions, optionally filtered
        
        This is useful for the admin panel dropdown when assigning
        permissions to roles.
        
        Args:
            resource: Filter by resource type
            is_active: Only active permissions
            
        Returns:
            List of permissions
        """
        query = select(Permission).where(Permission.is_active == is_active)
        
        if resource:
            query = query.where(Permission.resource == resource)
        
        result = await self.session.execute(query)
        return list(result.scalars().all())
    
    async def update_permission(
        self,
        permission_id: uuid.UUID,
        display_name: Optional[str] = None,
        description: Optional[str] = None,
        is_active: Optional[bool] = None
    ) -> Permission:
        """
        Update permission details
        
        Args:
            permission_id: Permission to update
            display_name: New display name
            description: New description
            is_active: Active status
            
        Returns:
            Updated permission
        """
        result = await self.session.execute(
            select(Permission).where(Permission.id == permission_id)
        )
        permission = result.scalar_one_or_none()
        
        if not permission:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Permission not found"
            )
        
        if display_name is not None:
            permission.display_name = display_name
        if description is not None:
            permission.description = description
        if is_active is not None:
            permission.is_active = is_active
        
        await self.session.flush()
        await self.session.refresh(permission)
        
        return permission
    
    # ========================================================================
    # Role-Permission Assignment
    # ========================================================================
    
    async def assign_permission_to_role(
        self,
        role_id: uuid.UUID,
        permission_id: uuid.UUID
    ) -> RolePermission:
        """
        Assign a permission to a role
        
        This is how you build up role capabilities. For example:
        - Content Manager role gets: blog_posts:create, blog_posts:update
        - SEO Specialist gets: blog_posts:view, analytics:view
        
        Args:
            role_id: Role to assign to
            permission_id: Permission to assign
            
        Returns:
            Created role-permission association
            
        Raises:
            HTTPException: If role or permission not found, or already assigned
        """
        # Verify role exists
        role = await self.get_role_by_id(role_id)
        if not role:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Role not found"
            )
        
        # Verify permission exists
        result = await self.session.execute(
            select(Permission).where(Permission.id == permission_id)
        )
        permission = result.scalar_one_or_none()
        if not permission:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Permission not found"
            )
        
        # Check if already assigned
        existing = await self.session.execute(
            select(RolePermission).where(
                and_(
                    RolePermission.role_id == role_id,
                    RolePermission.permission_id == permission_id
                )
            )
        )
        if existing.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Permission already assigned to this role"
            )
        
        # Create association
        role_permission = RolePermission(
            role_id=role_id,
            permission_id=permission_id,
            granted_at=datetime.utcnow()
        )
        
        self.session.add(role_permission)
        await self.session.flush()
        await self.session.refresh(role_permission)
        
        return role_permission
    
    async def remove_permission_from_role(
        self,
        role_id: uuid.UUID,
        permission_id: uuid.UUID
    ) -> bool:
        """
        Remove a permission from a role
        
        Args:
            role_id: Role to remove from
            permission_id: Permission to remove
            
        Returns:
            True if removed
            
        Raises:
            HTTPException: If assignment not found
        """
        result = await self.session.execute(
            select(RolePermission).where(
                and_(
                    RolePermission.role_id == role_id,
                    RolePermission.permission_id == permission_id
                )
            )
        )
        role_permission = result.scalar_one_or_none()
        
        if not role_permission:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Permission not assigned to this role"
            )
        
        await self.session.delete(role_permission)
        await self.session.flush()
        
        return True
    
    async def bulk_assign_permissions_to_role(
        self,
        role_id: uuid.UUID,
        permission_ids: List[uuid.UUID]
    ) -> List[RolePermission]:
        """
        Assign multiple permissions to a role at once
        
        This is more efficient than calling assign_permission_to_role
        multiple times. It's also atomic - either all succeed or none do.
        
        Args:
            role_id: Role to assign to
            permission_ids: List of permission IDs
            
        Returns:
            List of created associations
        """
        # Verify role exists
        role = await self.get_role_by_id(role_id)
        if not role:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Role not found"
            )
        
        # Verify all permissions exist
        result = await self.session.execute(
            select(Permission).where(Permission.id.in_(permission_ids))
        )
        permissions = result.scalars().all()
        
        if len(permissions) != len(permission_ids):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more permissions not found"
            )
        
        # Get existing assignments to avoid duplicates
        existing_result = await self.session.execute(
            select(RolePermission.permission_id).where(
                RolePermission.role_id == role_id
            )
        )
        existing_ids = {row[0] for row in existing_result.all()}
        
        # Create new assignments
        created_associations = []
        for permission_id in permission_ids:
            if permission_id not in existing_ids:
                role_permission = RolePermission(
                    role_id=role_id,
                    permission_id=permission_id,
                    granted_at=datetime.utcnow()
                )
                self.session.add(role_permission)
                created_associations.append(role_permission)
        
        await self.session.flush()
        
        # Refresh all to get IDs
        for rp in created_associations:
            await self.session.refresh(rp)
        
        return created_associations
    
    async def get_role_permissions(self, role_id: uuid.UUID) -> List[Permission]:
        """
        Get all permissions assigned to a role
        
        Args:
            role_id: Role ID
            
        Returns:
            List of permissions
        """
        result = await self.session.execute(
            select(Permission)
            .join(RolePermission, RolePermission.permission_id == Permission.id)
            .where(RolePermission.role_id == role_id)
            .where(Permission.is_active == True)
        )
        return list(result.scalars().all())
    
    # ========================================================================
    # User-Role Assignment
    # ========================================================================
    
    async def assign_role_to_user(
        self,
        user_id: uuid.UUID,
        role_name: str,
        assigned_by_user_id: Optional[uuid.UUID] = None,
        expires_at: Optional[datetime] = None
    ) -> User:
        """
        Assign a role to a user
        
        This is the key function that gives users their permissions. When you
        assign "Content Manager" role to a user, they automatically get all
        permissions that role has.
        
        The function handles both system roles (from enums) and custom roles
        (from database). It creates the appropriate UserRole record.
        
        Args:
            user_id: User to assign role to
            role_name: Name of role (e.g., "admin", "content_manager")
            assigned_by_user_id: Who is assigning this role
            expires_at: When role expires (for temporary access)
            
        Returns:
            User with updated roles
            
        Raises:
            HTTPException: If user or role not found, or already assigned
        """
        # Get user
        user = await self.user_repo.get_by_id(user_id)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        
        # Check if user already has this role
        existing = await self.session.execute(
            select(UserRole).where(
                and_(
                    UserRole.user_id == user_id,
                    UserRole.role == role_name,
                    UserRole.is_active == True
                )
            )
        )
        if existing.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"User already has role '{role_name}'"
            )
        
        # Check if this is a custom role (exists in Role table)
        role_in_db = await self.get_role_by_name(role_name)
        
        # Create user role assignment
        user_role = UserRole(
            user_id=user_id,
            role=role_name,
            role_id=role_in_db.id if role_in_db else None,
            is_active=True,
            assigned_by_user_id=assigned_by_user_id,
            assigned_at=datetime.utcnow(),
            expires_at=expires_at
        )
        
        self.session.add(user_role)
        await self.session.flush()
        
        # Refresh user to get updated roles
        await self.session.refresh(user, ['user_roles'])
        
        return user
    
    async def remove_role_from_user(
        self,
        user_id: uuid.UUID,
        role_name: str
    ) -> User:
        """
        Remove a role from a user
        
        Args:
            user_id: User to remove role from
            role_name: Name of role to remove
            
        Returns:
            User with updated roles
            
        Raises:
            HTTPException: If user doesn't have this role
        """
        # Find the user role assignment
        result = await self.session.execute(
            select(UserRole).where(
                and_(
                    UserRole.user_id == user_id,
                    UserRole.role == role_name
                )
            )
        )
        user_role = result.scalar_one_or_none()
        
        if not user_role:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"User does not have role '{role_name}'"
            )
        
        await self.session.delete(user_role)
        await self.session.flush()
        
        # Get updated user
        user = await self.user_repo.get_by_id(user_id)
        return user
    
    async def get_user_roles(self, user_id: uuid.UUID) -> List[str]:
        """
        Get all role names for a user
        
        Args:
            user_id: User ID
            
        Returns:
            List of role names
        """
        result = await self.session.execute(
            select(UserRole.role).where(
                and_(
                    UserRole.user_id == user_id,
                    UserRole.is_active == True
                )
            )
        )
        return [row[0] for row in result.all()]
    
    async def get_user_effective_permissions(
        self,
        user_id: uuid.UUID
    ) -> Set[str]:
        """
        Calculate all effective permissions for a user
        
        This is the heart of your permission checking. It combines:
        1. Permissions from system roles (enum-based)
        2. Permissions from custom roles (database)
        
        The result is a set of permission strings like:
        {"users:create", "blog_posts:update", "analytics:view"}
        
        Args:
            user_id: User ID
            
        Returns:
            Set of permission names the user has
        """
        user = await self.user_repo.get_by_id(user_id)
        if not user:
            return set()
        
        # Superusers have ALL permissions
        if user.is_superuser:
            # Get all permissions from database
            result = await self.session.execute(select(Permission.name))
            return {row[0] for row in result.all()}
        
        # Use the hybrid property which already calculates permissions
        # from both enum-based roles and custom database roles
        return user.permissions
    
    async def user_has_permission(
        self,
        user_id: uuid.UUID,
        permission_name: str
    ) -> bool:
        """
        Check if user has a specific permission
        
        Args:
            user_id: User ID
            permission_name: Permission to check (e.g., "users:create")
            
        Returns:
            True if user has permission
        """
        permissions = await self.get_user_effective_permissions(user_id)
        return permission_name in permissions
    
    # ========================================================================
    # Bulk Operations
    # ========================================================================
    
    async def assign_multiple_roles_to_user(
        self,
        user_id: uuid.UUID,
        role_names: List[str],
        assigned_by_user_id: Optional[uuid.UUID] = None
    ) -> User:
        """
        Assign multiple roles to a user at once
        
        This is useful when setting up a new admin user who needs
        multiple roles immediately.
        
        Args:
            user_id: User to assign roles to
            role_names: List of role names
            assigned_by_user_id: Who is making the assignments
            
        Returns:
            User with all roles assigned
        """
        user = await self.user_repo.get_by_id(user_id)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        
        # Get existing role names to avoid duplicates
        existing_roles = set(await self.get_user_roles(user_id))
        
        # Assign each role that's not already assigned
        for role_name in role_names:
            if role_name not in existing_roles:
                await self.assign_role_to_user(
                    user_id=user_id,
                    role_name=role_name,
                    assigned_by_user_id=assigned_by_user_id
                )
        
        # Get updated user
        user = await self.user_repo.get_by_id(user_id)
        return user


# Export
# __all__ = ["RBACService"]