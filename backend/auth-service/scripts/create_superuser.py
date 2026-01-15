#!/usr/bin/env python3
"""
CLI tool to create superusers for development.
Run: docker compose exec auth-service python scripts/create_superuser.py
"""
import sys
from pathlib import Path
sys.path.append(str(Path(__file__).parent.parent))

import asyncio
import getpass
from typing import Optional
from uuid import uuid4

import bcrypt
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select

# Import your existing configuration and models
from app.core.config import settings
from app.models.models import User, UserRole
from app.models.enums import UserRole as UserRoleEnum



async def create_superuser(
    email: str,
    password: str,
    username: Optional[str] = None,
    first_name: Optional[str] = "Super",
    last_name: Optional[str] = "Admin"
):
    """
    Create a superuser with full administrative privileges.
    """
    # Database setup
    engine = create_async_engine(settings.DATABASE_URL)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    async with async_session() as session:
        # Check if user already exists
        result = await session.execute(select(User).where(User.email == email))
        existing_user = result.scalar_one_or_none()
        
        if existing_user:
            print(f"❌ User with email '{email}' already exists.")
            return False
        
        # Create new superuser
        hashed_password = bcrypt.hashpw(password.encode(), bcrypt.gensalt())
        
        # Create user with superuser flag
        user = User(
            email=email,
            username=username or email.split('@')[0],
            hashed_password=hashed_password.decode(),
            first_name=first_name,
            last_name=last_name,
            is_active=True,
            is_verified=True,
            is_superuser=True,  # Critical: Set the superuser flag
            mobile_number="+919876543210"  # Optional
        )
        
        session.add(user)
        await session.flush()  # Get the user ID
        print(user.id)
        # IMPORTANT: Use UserRoleModel (the SQLAlchemy model)
        user_role = UserRole(
            user_id=user.id,
            # role=UserRoleEnum.SUPER_ADMIN,  # Use the enum value
            role=UserRoleEnum.SUPER_ADMIN.value,  # String value
            is_active=True
        )
        session.add(user_role)
        
        await session.commit()
        
        print(f"✅ Superuser created successfully!")
        print(f"   Email: {email}")
        print(f"   User ID: {user.id}")
        print(f"   Role: {UserRoleEnum.SUPER_ADMIN.value}")
        
        return True

# ... rest of your script remains the same ...
async def interactive_create():
    """Interactive CLI for creating superusers."""
    print("=" * 50)
    print("FastAPI RBAC - Superuser Creation Tool")
    print("=" * 50)
    
    # Get user input
    email = input("Enter superuser email: ").strip()
    
    while True:
        password = getpass.getpass("Enter password: ")
        confirm_password = getpass.getpass("Confirm password: ")
        
        if password != confirm_password:
            print("❌ Passwords don't match. Try again.")
            continue
        
        if len(password) < 8:
            print("❌ Password must be at least 8 characters.")
            continue
        
        if not any(c.isupper() for c in password):
            print("❌ Password must contain at least one uppercase letter.")
            continue
        
        if not any(c.islower() for c in password):
            print("❌ Password must contain at least one lowercase letter.")
            continue
        
        if not any(c.isdigit() for c in password):
            print("❌ Password must contain at least one digit.")
            continue
        
        break
    
    username = input("Enter username (optional, press Enter to skip): ").strip() or None
    first_name = input("Enter first name (default: Super): ").strip() or "Super"
    last_name = input("Enter last name (default: Admin): ").strip() or "Admin"
    
    print("\nCreating superuser...")
    success = await create_superuser(
        email=email,
        password=password,
        username=username,
        first_name=first_name,
        last_name=last_name
    )
    
    if success:
        print("\n🎉 Superuser creation complete!")
        print("You can now log in to the NextJS admin UI with these credentials.")
    else:
        print("\n❌ Superuser creation failed.")

if __name__ == "__main__":
    asyncio.run(interactive_create())