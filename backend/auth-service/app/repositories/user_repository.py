"""
User Repository - User-specific data access operations

This repository extends BaseRepository with user-specific queries.
While BaseRepository provides generic CRUD, this adds business-specific
operations like "find by email" or "get active users with role X".

Design Principle:
Keep business logic OUT of repositories. Repositories should only:
1. Execute database queries
2. Transform query results to model objects
3. NOT contain business rules or validation

Business logic belongs in the Service layer.
"""
import uuid
from typing import Optional, List
from datetime import datetime

from sqlalchemy import select, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.repositories.base import BaseRepository
from app.models.models import User, UserRole, OAuthAccount
from app.models.enums import UserRole as UserRoleEnum


class UserRepository(BaseRepository[User]):
    """
    User Repository
    
    Handles all database operations for User entities.
    Provides user-specific queries that are commonly needed.
    """
    
    def __init__(self, session: AsyncSession):
        """
        Initialize user repository
        
        Args:
            session: Database session
        """
        super().__init__(User, session)
    
    # ========================================================================
    # Authentication Queries
    # ========================================================================
    
    async def get_by_email(self, email: str) -> Optional[User]:
        """
        Find user by email address
        
        Email is case-insensitive in most systems. We use lower() to
        ensure "User@Example.com" matches "user@example.com".
        
        Args:
            email: Email address (case-insensitive)
            
        Returns:
            User if found, None otherwise
        """
        result = await self.session.execute(
            select(User)
            .where(User.email.ilike(email))  # Case-insensitive comparison
            .options(selectinload(User.user_roles))  # Eager load roles
        )
        return result.scalar_one_or_none()
    
    async def get_by_username(self, username: str) -> Optional[User]:
        """
        Find user by username
        
        Usernames are typically case-insensitive for better UX.
        
        Args:
            username: Username (case-insensitive)
            
        Returns:
            User if found, None otherwise
        """
        result = await self.session.execute(
            select(User)
            .where(User.username.ilike(username))
            .options(selectinload(User.user_roles))
        )
        return result.scalar_one_or_none()
    
    async def get_by_email_or_username(
        self,
        email_or_username: str
    ) -> Optional[User]:
        """
        Find user by email OR username
        
        Useful for login - users can enter either their email or username.
        
        Args:
            email_or_username: Email address or username
            
        Returns:
            User if found, None otherwise
        """
        result = await self.session.execute(
            select(User)
            .where(
                or_(
                    User.email.ilike(email_or_username),
                    User.username.ilike(email_or_username)
                )
            )
            .options(selectinload(User.user_roles))
        )
        # user = result.scalars().first()
        return result.scalar_one_or_none()
        # return user
    
    async def email_exists(self, email: str, exclude_user_id: Optional[uuid.UUID] = None) -> bool:
        """
        Check if email is already taken
        
        Useful for validation during registration and profile updates.
        
        Args:
            email: Email to check
            exclude_user_id: User ID to exclude (for updates)
            
        Returns:
            True if email exists, False otherwise
            
        Example:
            # During registration
            if await user_repo.email_exists("new@example.com"):
                raise ValueError("Email already taken")
            
            # During profile update (exclude current user)
            if await user_repo.email_exists("new@example.com", exclude_user_id=current_user.id):
                raise ValueError("Email already taken")
        """
        query = select(User.id).where(User.email.ilike(email))
        
        # Exclude specific user (for profile updates)
        if exclude_user_id:
            query = query.where(User.id != exclude_user_id)
        
        result = await self.session.execute(query)
        return result.scalar_one_or_none() is not None
    
    async def username_exists(self, username: str, exclude_user_id: Optional[uuid.UUID] = None) -> bool:
        """
        Check if username is already taken
        
        Args:
            username: Username to check
            exclude_user_id: User ID to exclude (for updates)
            
        Returns:
            True if username exists, False otherwise
        """
        query = select(User.id).where(User.username.ilike(username))
        
        if exclude_user_id:
            query = query.where(User.id != exclude_user_id)
        
        result = await self.session.execute(query)
        return result.scalar_one_or_none() is not None
    
    # In user_repository.py, add this method:
    async def user_to_dict(self, user: User) -> dict:
        """
        Convert User SQLAlchemy model to dictionary for Pydantic validation
        
        This avoids lazy loading issues when Pydantic tries to access attributes
        """
        # Ensure we have the latest state with relationships loaded
        refreshed_user = await self.session.get(
            User,
            user.id,
            options=[
                selectinload(User.user_roles)
            ]
        )
        
        return {
            "id": refreshed_user.id,
            "email": refreshed_user.email,
            "username": refreshed_user.username,
            "first_name": refreshed_user.first_name,
            "last_name": refreshed_user.last_name,
            "mobile_number": refreshed_user.mobile_number,
            "bio": refreshed_user.bio,
            "avatar_url": refreshed_user.avatar_url,
            "is_active": refreshed_user.is_active,
            "is_verified": refreshed_user.is_verified,
            "is_superuser": refreshed_user.is_superuser,
            "is_locked": refreshed_user.is_locked,
            "created_at": refreshed_user.created_at,
            "updated_at": refreshed_user.updated_at,
            "last_login_at": refreshed_user.last_login_at,
            "email_verified_at": refreshed_user.email_verified_at,
            "password_changed_at": refreshed_user.password_changed_at,
            "roles": [ur.role for ur in refreshed_user.user_roles if ur.is_active],
        }
    
    # ========================================================================
    # Token-based Queries
    # ========================================================================
    
    async def get_by_email_verification_token(
        self,
        token: str
    ) -> Optional[User]:
        """
        Find user by email verification token
        
        Args:
            token: Email verification token
            
        Returns:
            User if found and token is valid, None otherwise
        """
        result = await self.session.execute(
            select(User).where(User.email_verification_token == token)
        )
        return result.scalar_one_or_none()
    
    async def get_by_password_reset_token(
        self,
        token: str
    ) -> Optional[User]:
        """
        Find user by password reset token
        
        Args:
            token: Password reset token
            
        Returns:
            User if found and token is valid, None otherwise
        """
        result = await self.session.execute(
            select(User).where(User.password_reset_token == token)
        )
        return result.scalar_one_or_none()
    
    # ========================================================================
    # Role-based Queries
    # ========================================================================
    
    async def get_users_by_role(
        self,
        role: UserRoleEnum,
        skip: int = 0,
        limit: int = 100
    ) -> List[User]:
        """
        Get all users with a specific role
        
        Args:
            role: Role to filter by
            skip: Pagination offset
            limit: Maximum results
            
        Returns:
            List of users with the specified role
        """
        result = await self.session.execute(
            select(User)
            .join(User.user_roles)
            .where(
                and_(
                    UserRole.role == role,
                    UserRole.is_active == True,
                    User.is_active == True
                )
            )
            .options(selectinload(User.user_roles))
            .offset(skip)
            .limit(limit)
            .distinct()  # Prevent duplicates if user has multiple roles
        )
        return list(result.scalars().all())
    
    async def user_has_role(self, user_id: uuid.UUID, role: UserRoleEnum) -> bool:
        """
        Check if user has a specific role
        
        Args:
            user_id: User ID
            role: Role to check
            
        Returns:
            True if user has the role, False otherwise
        """
        result = await self.session.execute(
            select(UserRole)
            .where(
                and_(
                    UserRole.user_id == user_id,
                    UserRole.role == role,
                    UserRole.is_active == True
                )
            )
        )
        return result.scalar_one_or_none() is not None
    
    # ========================================================================
    # Status-based Queries
    # ========================================================================
    
    async def get_active_users(
        self,
        skip: int = 0,
        limit: int = 100
    ) -> List[User]:
        """
        Get all active users
        
        Args:
            skip: Pagination offset
            limit: Maximum results
            
        Returns:
            List of active users
        """
        return await self.find_all(
            is_active=True,
            skip=skip,
            limit=limit,
            order_by="created_at",
            order_desc=True
        )
    
    async def get_verified_users(
        self,
        skip: int = 0,
        limit: int = 100
    ) -> List[User]:
        """
        Get all verified users
        
        Args:
            skip: Pagination offset
            limit: Maximum results
            
        Returns:
            List of verified users
        """
        return await self.find_all(
            is_verified=True,
            skip=skip,
            limit=limit,
            order_by="created_at",
            order_desc=True
        )
    
    async def get_unverified_users(
        self,
        days_since_registration: Optional[int] = None
    ) -> List[User]:
        """
        Get users who haven't verified their email
        
        Useful for cleanup or reminder emails.
        
        Args:
            days_since_registration: Only users registered N+ days ago
            
        Returns:
            List of unverified users
        """
        query = select(User).where(
            and_(
                User.is_verified == False,
                User.is_active == True
            )
        )
        
        # Filter by registration date if specified
        if days_since_registration:
            from datetime import timedelta
            cutoff_date = datetime.utcnow() - timedelta(days=days_since_registration)
            query = query.where(User.created_at <= cutoff_date)
        
        result = await self.session.execute(query)
        return list(result.scalars().all())
    
    # ========================================================================
    # Security Queries
    # ========================================================================
    
    async def update_last_login(
        self,
        user_id: uuid.UUID,
        ip_address: Optional[str] = None
    ) -> None:
        """
        Update user's last login timestamp and IP
        
        Args:
            user_id: User ID
            ip_address: IP address of the login
        """
        user = await self.get_by_id(user_id)
        if user:
            user.last_login_at = datetime.utcnow()
            user.last_login_ip = ip_address
            user.failed_login_attempts = 0  # Reset on successful login
            user.locked_until = None
            await self.session.flush()
    
    async def increment_failed_login(self, user_id: uuid.UUID) -> int:
        """
        Increment failed login attempts
        
        Args:
            user_id: User ID
            
        Returns:
            New failed login attempts count
        """
        user = await self.get_by_id(user_id)
        if user:
            user.failed_login_attempts += 1
            
            # Lock account after 5 failed attempts for 30 minutes
            if user.failed_login_attempts >= 5:
                from datetime import timedelta
                user.locked_until = datetime.utcnow() + timedelta(minutes=30)
            
            await self.session.flush()
            return user.failed_login_attempts
        return 0
    
    async def unlock_account(self, user_id: uuid.UUID) -> None:
        """
        Manually unlock a locked account
        
        Args:
            user_id: User ID
        """
        user = await self.get_by_id(user_id)
        if user:
            user.locked_until = None
            user.failed_login_attempts = 0
            await self.session.flush()
    
    # ========================================================================
    # OAuth Queries
    # ========================================================================
    
    async def get_by_oauth(
        self,
        provider: str,
        provider_user_id: str
    ) -> Optional[User]:
        """
        Find user by OAuth provider and provider user ID
        
        Args:
            provider: OAuth provider name (google, facebook, twitter)
            provider_user_id: User ID from the provider
            
        Returns:
            User if found, None otherwise
        """
        result = await self.session.execute(
            select(User)
            .join(User.oauth_accounts)
            .where(
                and_(
                    OAuthAccount.provider == provider,
                    OAuthAccount.provider_user_id == provider_user_id
                )
            )
            .options(selectinload(User.oauth_accounts))
        )
        return result.scalar_one_or_none()
    
    async def link_oauth_account(
        self,
        user_id: uuid.UUID,
        provider: str,
        provider_user_id: str,
        provider_email: Optional[str],
        provider_name: Optional[str],
        access_token: Optional[str],
        refresh_token: Optional[str],
        expires_at: Optional[datetime]
    ) -> OAuthAccount:
        """
        Link an OAuth account to a user
        
        Args:
            user_id: User ID
            provider: OAuth provider name
            provider_user_id: User ID from provider
            provider_email: Email from provider
            provider_name: Display name from provider
            access_token: OAuth access token
            refresh_token: OAuth refresh token
            expires_at: Token expiration time
            
        Returns:
            Created OAuth account
        """
        oauth_account = OAuthAccount(
            user_id=user_id,
            provider=provider,
            provider_user_id=provider_user_id,
            provider_email=provider_email,
            provider_name=provider_name,
            access_token=access_token,
            refresh_token=refresh_token,
            token_expires_at=expires_at
        )
        
        self.session.add(oauth_account)
        await self.session.flush()
        await self.session.refresh(oauth_account)
        
        return oauth_account
    
    # ========================================================================
    # Search
    # ========================================================================
    
    async def search_users(
        self,
        search_term: str,
        skip: int = 0,
        limit: int = 100
    ) -> List[User]:
        """
        Search users by email, username, or full name
        
        Args:
            search_term: Search query
            skip: Pagination offset
            limit: Maximum results
            
        Returns:
            List of matching users
        """
        search_pattern = f"%{search_term}%"
        
        result = await self.session.execute(
            select(User)
            .where(
                and_(
                    User.is_active == True,
                    or_(
                        User.email.ilike(search_pattern),
                        User.mobile_number.ilike(search_pattern),
                        User.username.ilike(search_pattern),
                        User.first_name.ilike(search_pattern),
                        User.last_name.ilike(search_pattern),
                    )
                )
            )
            .options(selectinload(User.user_roles))
            .offset(skip)
            .limit(limit)
        )
        return list(result.scalars().all())


# Export
__all__ = ["UserRepository"]