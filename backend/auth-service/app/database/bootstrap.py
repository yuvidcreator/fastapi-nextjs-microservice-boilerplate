"""
Bootstrap System - Initial Database Setup

This is the critical first-run initialization that sets up your CMS system.
When someone pulls your boilerplate code and runs it for the first time,
this creates the foundation:

1. Superadmin user (the system architect)
2. System permissions (from enums)
3. System roles (basic roles like Admin, Moderator)
4. Role-permission mappings
5. Default admin panel configuration

After this runs, the superadmin can log in and customize everything through
the admin panel - adding custom roles, permissions, and configuring the system
for their specific business needs.
"""

import secrets
import bcrypt
from typing import Dict, List, Optional
from datetime import datetime
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.models import User, Role, Permission, UserRole, RolePermission
from app.models.enums import (
    UserRole as UserRoleEnum,
    SystemPermission,
    UserPermission,
    RolePermission as RolePermEnum,
    ContentPermission,
    AnalyticsPermission,
    ROLE_PERMISSIONS
)
from app.services.rbac_service import RBACService
from app.core.config import settings


class BootstrapService:
    """
    Bootstrap Service - First-Run Database Setup
    
    This service runs once when the system is first deployed. It creates
    the essential foundation that makes your CMS system work.
    
    Think of it like installing an operating system - it sets up the basic
    structure that everything else builds on top of.
    """
    
    def __init__(self, session: AsyncSession):
        """
        Initialize bootstrap service
        
        Args:
            session: Database session
        """
        self.session = session
        self.rbac_service = RBACService(session)
    
    async def is_initialized(self) -> bool:
        """
        Check if system has been initialized
        
        We check if the superadmin user exists. If it does, the system
        has been initialized and we shouldn't run bootstrap again.
        
        Returns:
            True if system is initialized
        """
        result = await self.session.execute(
            select(User).where(User.is_superuser == True).limit(1)
        )
        return result.scalar_one_or_none() is not None
    
    async def run_full_initialization(
        self,
        superadmin_email: str = "admin@example.com",
        superadmin_username: str = "superadmin",
        superadmin_password: Optional[str] = None
    ) -> Dict[str, any]:
        """
        Run complete system initialization
        
        This is the main entry point for bootstrap. It orchestrates all
        the initialization steps in the correct order.
        
        Args:
            superadmin_email: Email for superadmin account
            superadmin_username: Username for superadmin
            superadmin_password: Password (auto-generated if not provided)
            
        Returns:
            Dictionary with initialization results and credentials
        """
        # Check if already initialized
        if await self.is_initialized():
            return {
                "status": "already_initialized",
                "message": "System has already been initialized"
            }
        
        print("🚀 Starting CMS system initialization...")
        
        # Step 1: Sync all system permissions to database
        print("📋 Step 1/5: Creating system permissions...")
        permissions_result = await self.sync_system_permissions()
        print(f"   ✅ Created {permissions_result['created']} permissions, "
              f"updated {permissions_result['updated']} permissions")
        
        # Step 2: Create system roles
        print("👥 Step 2/5: Creating system roles...")
        roles_result = await self.create_system_roles()
        print(f"   ✅ Created {len(roles_result)} roles")
        
        # Step 3: Assign permissions to roles
        print("🔗 Step 3/5: Assigning permissions to roles...")
        role_perms_result = await self.assign_role_permissions()
        print(f"   ✅ Created {role_perms_result['total_assignments']} role-permission assignments")
        
        # Step 4: Create superadmin user
        print("👤 Step 4/5: Creating superadmin user...")
        superadmin_result = await self.create_superadmin_user(
            email=superadmin_email,
            username=superadmin_username,
            password=superadmin_password
        )
        print(f"   ✅ Superadmin created: {superadmin_result['username']}")
        
        # Step 5: Create default admin configuration
        print("⚙️  Step 5/5: Creating admin panel configuration...")
        await self.create_admin_panel_config()
        print("   ✅ Admin panel configured")
        
        # Commit everything
        await self.session.commit()
        
        print("\n✨ System initialization complete!\n")
        print("=" * 60)
        print("SUPERADMIN CREDENTIALS")
        print("=" * 60)
        print(f"Email:    {superadmin_result['email']}")
        print(f"Username: {superadmin_result['username']}")
        print(f"Password: {superadmin_result['password']}")
        print("=" * 60)
        print("\n⚠️  IMPORTANT: Save these credentials securely!")
        print("   Change the password immediately after first login.\n")
        
        return {
            "status": "initialized",
            "superadmin": superadmin_result,
            "permissions_created": permissions_result['created'],
            "roles_created": len(roles_result),
            "role_permissions_assigned": role_perms_result['total_assignments']
        }
    
    async def sync_system_permissions(self) -> Dict[str, int]:
        """
        Sync all enum-defined permissions to database
        
        This creates Permission records for every permission defined in
        your enums. These are the "system permissions" that come with
        the boilerplate.
        
        Later, superadmin can create additional "custom permissions"
        through the admin panel.
        
        Returns:
            Dictionary with created and updated counts
        """
        created = 0
        updated = 0
        
        # Collect all permissions from enums
        all_permission_enums = [
            (SystemPermission, "system"),
            (UserPermission, "users"),
            (RolePermEnum, "roles"),
            (ContentPermission, None),  # Has multiple resources
            (AnalyticsPermission, "analytics")
        ]
        
        for enum_class, default_resource in all_permission_enums:
            for perm_enum in enum_class:
                # Parse permission name (format: "resource:action")
                parts = perm_enum.value.split(":")
                resource = default_resource or parts[0]
                action = parts[-1]
                
                # Generate display name from enum name
                display_name = perm_enum.name.replace("_", " ").title()
                
                # Check if permission exists
                existing = await self.rbac_service.get_permission_by_name(
                    perm_enum.value
                )
                
                if existing:
                    # Update existing permission
                    await self.rbac_service.update_permission(
                        permission_id=existing.id,
                        display_name=display_name,
                        description=f"System permission for {resource}:{action}"
                    )
                    updated += 1
                else:
                    # Create new permission
                    await self.rbac_service.create_permission(
                        name=perm_enum.value,
                        display_name=display_name,
                        resource=resource,
                        action=action,
                        description=f"System permission for {resource}:{action}",
                        is_system_permission=True
                    )
                    created += 1
        
        await self.session.flush()
        
        return {
            "created": created,
            "updated": updated,
            "total": created + updated
        }
    
    async def create_system_roles(self) -> List[Role]:
        """
        Create predefined system roles
        
        These are the roles defined in your UserRole enum:
        - SUPER_ADMIN (created separately with superadmin user)
        - ADMIN
        - EDITOR
        - MODERATOR
        - USER
        - GUEST
        
        Returns:
            List of created roles
        """
        created_roles = []
        
        # Define system roles with descriptions
        system_roles = [
            {
                "name": UserRoleEnum.ADMIN.value,
                "display_name": "Administrator",
                "description": "Full system access except system-level operations. Can manage users, roles, and content."
            },
            {
                "name": UserRoleEnum.EDITOR.value,
                "display_name": "Editor",
                "description": "Can create, edit, and publish content. Has access to analytics."
            },
            {
                "name": UserRoleEnum.MODERATOR.value,
                "display_name": "Moderator",
                "description": "Can moderate user-generated content and manage user accounts."
            },
            {
                "name": UserRoleEnum.USER.value,
                "display_name": "User",
                "description": "Standard authenticated user with basic content creation capabilities."
            },
            {
                "name": UserRoleEnum.GUEST.value,
                "display_name": "Guest",
                "description": "Limited read-only access to public content."
            }
        ]
        
        for role_data in system_roles:
            # Check if role already exists
            existing = await self.rbac_service.get_role_by_name(role_data["name"])
            
            if not existing:
                role = await self.rbac_service.create_role(
                    name=role_data["name"],
                    display_name=role_data["display_name"],
                    description=role_data["description"],
                    is_system_role=True
                )
                created_roles.append(role)
        
        await self.session.flush()
        
        return created_roles
    
    async def assign_role_permissions(self) -> Dict[str, int]:
        """
        Assign permissions to roles based on ROLE_PERMISSIONS mapping
        
        This creates the RolePermission associations that define what
        each role can do. The mapping comes from your enums.py file
        where you defined ROLE_PERMISSIONS dictionary.
        
        Returns:
            Dictionary with assignment statistics
        """
        total_assignments = 0
        roles_processed = 0
        
        # Process each role in the ROLE_PERMISSIONS mapping
        for role_enum, permission_values in ROLE_PERMISSIONS.items():
            # Skip SUPER_ADMIN - superadmins bypass permission checks
            if role_enum == UserRoleEnum.SUPER_ADMIN:
                continue
            
            # Get role from database
            role = await self.rbac_service.get_role_by_name(role_enum.value)
            if not role:
                print(f"   ⚠️  Warning: Role '{role_enum.value}' not found, skipping...")
                continue
            
            # Get all permissions for this role
            permission_ids = []
            for perm_value in permission_values:
                permission = await self.rbac_service.get_permission_by_name(perm_value)
                if permission:
                    permission_ids.append(permission.id)
            
            # Bulk assign all permissions to this role
            if permission_ids:
                assignments = await self.rbac_service.bulk_assign_permissions_to_role(
                    role_id=role.id,
                    permission_ids=permission_ids
                )
                total_assignments += len(assignments)
                roles_processed += 1
        
        await self.session.flush()
        
        return {
            "total_assignments": total_assignments,
            "roles_processed": roles_processed
        }
    
    async def create_superadmin_user(
        self,
        email: str,
        username: str,
        password: Optional[str] = None
    ) -> Dict[str, str]:
        """
        Create the initial superadmin user
        
        This is THE user who will set up everything else. They get:
        - is_superuser = True (bypasses all permission checks)
        - is_verified = True (no email verification needed)
        - is_active = True (immediately usable)
        - A secure random password (if not provided)
        
        The superadmin can then create other admin users and give them
        appropriate roles and permissions.
        
        Args:
            email: Superadmin email
            username: Superadmin username
            password: Password (generated if not provided)
            
        Returns:
            Dictionary with credentials
        """
        # Generate secure password if not provided
        if not password:
            # Generate a strong random password
            password = secrets.token_urlsafe(16)
        
        # Hash password with bcrypt
        password_bytes = password.encode('utf-8')
        if len(password_bytes) > 72:
            password_bytes = password_bytes[:72]
        
        hashed_password = bcrypt.hashpw(password_bytes, bcrypt.gensalt()).decode('utf-8')
        
        # Create superadmin user
        superadmin = User(
            email=email,
            username=username,
            hashed_password=hashed_password,
            first_name="Super",
            last_name="Admin",
            is_active=True,
            is_verified=True,
            is_superuser=True,  # This is the key - superuser status
            email_verified_at=datetime.utcnow()
        )
        
        self.session.add(superadmin)
        await self.session.flush()
        await self.session.refresh(superadmin)
        
        # Assign SUPER_ADMIN role (for consistency, even though is_superuser=True)
        user_role = UserRole(
            user_id=superadmin.id,
            role=UserRoleEnum.SUPER_ADMIN.value,
            is_active=True,
            assigned_at=datetime.utcnow()
        )
        self.session.add(user_role)
        await self.session.flush()
        
        return {
            "id": str(superadmin.id),
            "email": email,
            "username": username,
            "password": password,  # Return plain password for display
            "is_superuser": True
        }
    
    async def create_admin_panel_config(self) -> Dict[str, any]:
        """
        Create default admin panel configuration
        
        This sets up the initial configuration for your admin panel,
        including:
        - Which models are visible in admin
        - Default list/detail views
        - Field configurations
        
        This will be expanded when we implement the Django-like auto-admin
        discovery system.
        
        Returns:
            Configuration dictionary
        """
        # For now, this is a placeholder
        # In the next phase, we'll implement model discovery
        # and auto-registration like Django admin
        
        config = {
            "admin_title": "CMS Admin Panel",
            "admin_subtitle": "Enterprise Content Management System",
            "models_registered": [
                "User",
                "Role",
                "Permission",
                "UserRole",
                "RolePermission"
            ],
            "theme": {
                "primary_color": "#3b82f6",
                "sidebar_color": "#1e293b"
            }
        }
        
        # This would be stored in a configuration table
        # For now, we'll just return it
        return config


async def initialize_system(
    session: AsyncSession,
    superadmin_email: str = "admin@example.com",
    superadmin_username: str = "superadmin",
    superadmin_password: Optional[str] = None,
    force: bool = False
) -> Dict[str, any]:
    """
    Main initialization function
    
    This is the function you'll call when deploying the system for the
    first time. It can be called from:
    - A startup script
    - An admin CLI command
    - The application startup (if not already initialized)
    
    Usage:
        # In your deployment script
        from app.db.bootstrap import initialize_system
        
        async with get_async_session() as session:
            result = await initialize_system(session)
            print(f"System initialized: {result}")
    
    Args:
        session: Database session
        superadmin_email: Email for superadmin
        superadmin_username: Username for superadmin
        superadmin_password: Password (generated if not provided)
        force: Force re-initialization (dangerous!)
        
    Returns:
        Initialization results
    """
    bootstrap = BootstrapService(session)
    
    # Safety check - don't re-initialize unless forced
    if not force and await bootstrap.is_initialized():
        return {
            "status": "already_initialized",
            "message": "System is already initialized. Use force=True to re-initialize (this will fail if data exists)."
        }
    
    # Run full initialization
    result = await bootstrap.run_full_initialization(
        superadmin_email=superadmin_email,
        superadmin_username=superadmin_username,
        superadmin_password=superadmin_password
    )
    
    return result


# # Export
# __all__ = ["BootstrapService", "initialize_system"]