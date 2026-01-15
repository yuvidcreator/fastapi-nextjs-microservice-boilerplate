#!/usr/bin/env python3
"""
Database seeding script for RBAC system.
Creates roles, permissions, and a default superuser.
"""
import sys
from pathlib import Path
sys.path.append(str(Path(__file__).parent.parent))
import asyncio
import bcrypt
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select

from app.core.config import settings
from app.models.models import User, Role, UserRole, Permission, RolePermission
from app.models.enums import (
    UserRole as UserRoleEnum, SystemPermission, UserPermission, 
    RolePermission as RolePermEnum, ContentPermission, AnalyticsPermission
)

async def seed_database():
    """Seed the database with initial data."""
    engine = create_async_engine(settings.DATABASE_URL)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    async with async_session() as session:
        print("🌱 Seeding database...")
        
        # 1. Create Roles
        roles_data = [
            {"name": UserRoleEnum.SUPER_ADMIN.value, "display_name": "Super Admin", "description": "Full system access"},
            {"name": UserRoleEnum.ADMIN.value, "display_name": "Administrator", "description": "Administrative access"},
            {"name": UserRoleEnum.EDITOR.value, "display_name": "Editor", "description": "Content editing access"},
            {"name": UserRoleEnum.USER.value, "display_name": "User", "description": "Regular user"},
            {"name": UserRoleEnum.GUEST.value, "display_name": "Guest", "description": "Read-only access"},
        ]
        
        roles = {}
        for role_data in roles_data:
            result = await session.execute(
                select(Role).where(Role.name == role_data["name"].value)
            )
            role = result.scalar_one_or_none()
            
            if not role:
                role = Role(
                    name=role_data["name"].value,
                    display_name=role_data["display_name"],
                    description=role_data["description"],
                    is_system_role=True,
                    is_active=True
                )
                session.add(role)
                await session.flush()
            
            roles[role_data["name"]] = role
        
        await session.commit()
        print("✅ Created roles")
        
        # 2. Create Permissions
        all_permissions = []
        for enum_class in [SystemPermission, UserPermission, RolePermEnum, ContentPermission, AnalyticsPermission]:
            all_permissions.extend(list(enum_class))
        
        permissions_map = {}
        for perm_enum in all_permissions:
            result = await session.execute(
                select(Permission).where(Permission.name == perm_enum.value)
            )
            permission = result.scalar_one_or_none()
            
            if not permission:
                # Extract resource and action from "resource:action"
                resource, action = perm_enum.value.split(":")
                
                permission = Permission(
                    name=perm_enum.value,
                    display_name=perm_enum.value.replace(":", " ").title(),
                    description=f"Permission to {action} {resource}",
                    resource=resource,
                    action=action,
                    is_system_permission=True,
                    is_active=True
                )
                session.add(permission)
                await session.flush()
            
            permissions_map[perm_enum] = permission
        
        await session.commit()
        print("✅ Created permissions")
        
        # 3. Assign permissions to SUPER_ADMIN role
        super_admin_role = roles[UserRoleEnum.SUPER_ADMIN.value]
        
        # Get existing role permissions
        result = await session.execute(
            select(RolePermission).where(RolePermission.role_id == super_admin_role.id)
        )
        existing_permissions = result.scalars().all()
        existing_permission_ids = {rp.permission_id for rp in existing_permissions}
        
        # Add missing permissions
        for perm_enum, permission in permissions_map.items():
            if permission.id not in existing_permission_ids:
                role_perm = RolePermission(
                    role_id=super_admin_role.id,
                    permission_id=permission.id
                )
                session.add(role_perm)
        
        await session.commit()
        print("✅ Assigned permissions to Super Admin role")
        
        # 4. Check if superuser exists
        result = await session.execute(
            select(User).where(User.email == "admin@example.com")
        )
        superuser = result.scalar_one_or_none()
        
        if not superuser:
            # Create default superuser
            hashed_password = bcrypt.hashpw("Admin123!".encode(), bcrypt.gensalt()).decode()
            # hashed_password = bcrypt.hashpw(b"Admin123!", bcrypt.gensalt()).decode()
            
            superuser = User(
                email="admin@example.com",
                username="superadmin",
                hashed_password=hashed_password,
                first_name="Super",
                last_name="Admin",
                is_active=True,
                is_verified=True,
                is_superuser=True,
                mobile_number="+919876543210"
            )
            session.add(superuser)
            await session.flush()
            
            # Assign SUPER_ADMIN role
            user_role = UserRole(
                user_id=superuser.id,
                role=UserRoleEnum.SUPER_ADMIN,
                # role=UserRoleEnum.SUPER_ADMIN.value,  # String value
                role_id=super_admin_role.id,
                is_active=True
            )
            session.add(user_role)
            
            await session.commit()
            print("✅ Created default superuser: admin@example.com / Admin123!")
        
        print("\n🎉 Database seeding complete!")
        print("\nDefault superuser credentials:")
        print("   Email: admin@example.com")
        print("   Password: Admin123!")
        print("\nYou can change these credentials after login.")

if __name__ == "__main__":
    asyncio.run(seed_database())