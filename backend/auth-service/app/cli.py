"""
CLI Management Commands

This module provides command-line tools for managing your CMS system.
Think of it like Django's manage.py commands or Rails' rake tasks.

Usage:
    python -m app.cli init-system          # Initialize database
    python -m app.cli create-admin         # Create additional admin user
    python -m app.cli sync-permissions     # Sync permissions from code to DB
    python -m app.cli list-roles           # List all roles
    python -m app.cli show-permissions     # Show all permissions
"""

import asyncio
import sys
from typing import Optional
import click
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import async_session_maker
from app.db.bootstrap import initialize_system, BootstrapService
from app.services.rbac_service import RBACService
from app.core.security import security_service


@click.group()
def cli():
    """CMS System Management Commands"""
    pass


@cli.command()
@click.option('--email', default='admin@example.com', help='Superadmin email')
@click.option('--username', default='superadmin', help='Superadmin username')
@click.option('--password', default=None, help='Superadmin password (auto-generated if not provided)')
@click.option('--force', is_flag=True, help='Force re-initialization')
def init_system(email: str, username: str, password: Optional[str], force: bool):
    """
    Initialize the CMS system with superadmin and basic data
    
    This is the first command you run after deploying the system.
    It creates:
    - Superadmin user
    - System permissions
    - System roles
    - Role-permission mappings
    
    Example:
        python -m app.cli init-system
        python -m app.cli init-system --email=admin@mycompany.com --username=admin
    """
    async def _init():
        async with async_session_maker() as session:
            result = await initialize_system(
                session=session,
                superadmin_email=email,
                superadmin_username=username,
                superadmin_password=password,
                force=force
            )
            
            if result['status'] == 'already_initialized':
                click.echo(click.style("❌ System already initialized", fg='yellow'))
                click.echo(f"   {result['message']}")
                return
            
            click.echo(click.style("\n✅ System initialized successfully!", fg='green'))
            click.echo("\nSuperadmin credentials:")
            click.echo(f"  Email:    {result['superadmin']['email']}")
            click.echo(f"  Username: {result['superadmin']['username']}")
            click.echo(f"  Password: {result['superadmin']['password']}")
            click.echo(click.style("\n⚠️  Save these credentials securely!", fg='yellow'))
    
    asyncio.run(_init())


@cli.command()
@click.option('--email', required=True, help='Admin email')
@click.option('--username', required=True, help='Admin username')
@click.option('--password', default=None, help='Admin password (auto-generated if not provided)')
@click.option('--role', default='admin', help='Role to assign (default: admin)')
def create_admin(email: str, username: str, password: Optional[str], role: str):
    """
    Create an additional admin user
    
    This is for the superadmin to create other admin users after
    the initial system setup.
    
    Example:
        python -m app.cli create-admin --email=john@company.com --username=john --role=admin
    """
    async def _create():
        async with async_session_maker() as session:
            from app.services.auth import AuthService
            from app.schemas import UserCreate
            
            # Generate password if not provided
            if not password:
                import secrets
                generated_password = secrets.token_urlsafe(16)
            else:
                generated_password = password
            
            # Create user
            auth_service = AuthService(session)
            user_data = UserCreate(
                email=email,
                username=username,
                password=generated_password,
                first_name="Admin",
                last_name="User"
            )
            
            try:
                user, _, _ = await auth_service.register(user_data, default_role=role)
                
                # Mark as verified
                user.is_verified = True
                await session.commit()
                
                click.echo(click.style("\n✅ Admin user created successfully!", fg='green'))
                click.echo(f"\nCredentials:")
                click.echo(f"  Email:    {email}")
                click.echo(f"  Username: {username}")
                click.echo(f"  Password: {generated_password}")
                click.echo(f"  Role:     {role}")
                
            except Exception as e:
                click.echo(click.style(f"\n❌ Error: {str(e)}", fg='red'))
    
    asyncio.run(_create())


@cli.command()
def sync_permissions():
    """
    Sync system permissions from code to database
    
    Run this after adding new permissions to your enums.
    
    Example:
        python -m app.cli sync-permissions
    """
    async def _sync():
        async with async_session_maker() as session:
            bootstrap = BootstrapService(session)
            result = await bootstrap.sync_system_permissions()
            await session.commit()
            
            click.echo(click.style("\n✅ Permissions synced!", fg='green'))
            click.echo(f"  Created: {result['created']}")
            click.echo(f"  Updated: {result['updated']}")
            click.echo(f"  Total:   {result['total']}")
    
    asyncio.run(_sync())


@cli.command()
def list_roles():
    """
    List all roles in the system
    
    Shows both system roles and custom roles.
    
    Example:
        python -m app.cli list-roles
    """
    async def _list():
        async with async_session_maker() as session:
            from sqlalchemy import select
            from app.models.models import Role
            
            result = await session.execute(
                select(Role).order_by(Role.is_system_role.desc(), Role.name)
            )
            roles = result.scalars().all()
            
            if not roles:
                click.echo(click.style("No roles found", fg='yellow'))
                return
            
            click.echo("\n" + "=" * 80)
            click.echo(f"{'ROLE NAME':<30} {'DISPLAY NAME':<30} {'TYPE':<10} {'STATUS'}")
            click.echo("=" * 80)
            
            for role in roles:
                role_type = "System" if role.is_system_role else "Custom"
                status = "Active" if role.is_active else "Inactive"
                click.echo(f"{role.name:<30} {role.display_name:<30} {role_type:<10} {status}")
            
            click.echo("=" * 80)
            click.echo(f"\nTotal: {len(roles)} roles")
    
    asyncio.run(_list())


@cli.command()
@click.option('--resource', default=None, help='Filter by resource type')
def show_permissions(resource: Optional[str]):
    """
    Show all permissions in the system
    
    Displays all permissions, optionally filtered by resource.
    
    Example:
        python -m app.cli show-permissions
        python -m app.cli show-permissions --resource=users
    """
    async def _show():
        async with async_session_maker() as session:
            rbac_service = RBACService(session)
            permissions = await rbac_service.get_all_permissions(resource=resource)
            
            if not permissions:
                click.echo(click.style("No permissions found", fg='yellow'))
                return
            
            # Group by resource
            by_resource = {}
            for perm in permissions:
                if perm.resource not in by_resource:
                    by_resource[perm.resource] = []
                by_resource[perm.resource].append(perm)
            
            click.echo("\n" + "=" * 80)
            click.echo("PERMISSIONS")
            click.echo("=" * 80)
            
            for resource_name, perms in sorted(by_resource.items()):
                click.echo(f"\n{resource_name.upper()}")
                click.echo("-" * 80)
                
                for perm in sorted(perms, key=lambda p: p.name):
                    perm_type = "System" if perm.is_system_permission else "Custom"
                    click.echo(f"  {perm.name:<40} {perm.display_name:<30} [{perm_type}]")
            
            click.echo("\n" + "=" * 80)
            click.echo(f"Total: {len(permissions)} permissions across {len(by_resource)} resources")
    
    asyncio.run(_show())


@cli.command()
@click.option('--role', required=True, help='Role name')
def show_role_permissions(role: str):
    """
    Show all permissions for a specific role
    
    Example:
        python -m app.cli show-role-permissions --role=admin
    """
    async def _show():
        async with async_session_maker() as session:
            rbac_service = RBACService(session)
            
            # Get role
            role_obj = await rbac_service.get_role_by_name(role)
            if not role_obj:
                click.echo(click.style(f"❌ Role '{role}' not found", fg='red'))
                return
            
            # Get permissions
            permissions = await rbac_service.get_role_permissions(role_obj.id)
            
            click.echo(f"\nRole: {role_obj.display_name}")
            click.echo(f"Description: {role_obj.description or 'N/A'}")
            click.echo("\n" + "=" * 80)
            click.echo("PERMISSIONS")
            click.echo("=" * 80)
            
            if not permissions:
                click.echo(click.style("No permissions assigned", fg='yellow'))
                return
            
            # Group by resource
            by_resource = {}
            for perm in permissions:
                if perm.resource not in by_resource:
                    by_resource[perm.resource] = []
                by_resource[perm.resource].append(perm)
            
            for resource_name, perms in sorted(by_resource.items()):
                click.echo(f"\n{resource_name.upper()}")
                for perm in sorted(perms, key=lambda p: p.name):
                    click.echo(f"  ✓ {perm.name:<40} {perm.display_name}")
            
            click.echo("\n" + "=" * 80)
            click.echo(f"Total: {len(permissions)} permissions")
    
    asyncio.run(_show())


@cli.command()
@click.option('--email', required=True, help='User email')
def show_user_permissions(email: str):
    """
    Show effective permissions for a user
    
    This shows all permissions the user has through their roles.
    
    Example:
        python -m app.cli show-user-permissions --email=admin@example.com
    """
    async def _show():
        async with async_session_maker() as session:
            from app.repositories.user_repository import UserRepository
            
            user_repo = UserRepository(session)
            user = await user_repo.get_by_email(email)
            
            if not user:
                click.echo(click.style(f"❌ User '{email}' not found", fg='red'))
                return
            
            click.echo(f"\nUser: {user.username} ({user.email})")
            click.echo(f"Roles: {', '.join([ur.role for ur in user.user_roles if ur.is_active])}")
            
            if user.is_superuser:
                click.echo(click.style("\n⭐ SUPERUSER - Has ALL permissions", fg='yellow'))
                return
            
            click.echo("\n" + "=" * 80)
            click.echo("EFFECTIVE PERMISSIONS")
            click.echo("=" * 80)
            
            permissions = user.permissions
            
            if not permissions:
                click.echo(click.style("No permissions", fg='yellow'))
                return
            
            # Group by resource
            by_resource = {}
            for perm_name in sorted(permissions):
                resource = perm_name.split(':')[0]
                if resource not in by_resource:
                    by_resource[resource] = []
                by_resource[resource].append(perm_name)
            
            for resource_name, perms in sorted(by_resource.items()):
                click.echo(f"\n{resource_name.upper()}")
                for perm in sorted(perms):
                    click.echo(f"  ✓ {perm}")
            
            click.echo("\n" + "=" * 80)
            click.echo(f"Total: {len(permissions)} permissions")
    
    asyncio.run(_show())


if __name__ == '__main__':
    cli()