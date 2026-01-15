"""
RBAC Database Models

This module defines the database schema for our Role-Based Access Control system.

Architecture Overview:
┌─────────┐       ┌──────────────┐       ┌──────────┐
│  User   │───────│  UserRole    │───────│   Role   │
└─────────┘  1:N  └──────────────┘  N:1  └──────────┘
     │                                         │
     │                                         │
     │ 1:N                                  N:M│
     │                                         │
┌─────────────┐                      ┌────────────────┐
│ OAuthAccount│                      │ RolePermission │
└─────────────┘                      └────────────────┘
                                            │ N:1
                                            │
                                     ┌──────────────┐
                                     │  Permission  │
                                     └──────────────┘

Design Patterns:
- Active Record Pattern: Models contain both data and behavior
- Many-to-Many with Association Table: UserRole and RolePermission
- Audit Trail: created_at, updated_at on all models
- Soft Delete: is_active flag instead of hard deletion

Security Principles:
- Never store plain passwords, only bcrypt hashes
- OAuth tokens are encrypted at rest
- Email verification required before activation
- Account lockout after failed login attempts
"""
import uuid
from datetime import datetime
from typing import List, Optional, Union

from sqlalchemy import (
    String, Boolean, DateTime, Integer, Text, ForeignKey,
    UniqueConstraint, Index, CheckConstraint
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.ext.hybrid import hybrid_property

from app.models.base import Base
from app.models.enums import UserRole as UserRoleEnum, get_permissions_for_roles



# ============================================================================
# User Model
# ============================================================================

class User(Base):
    """
    User Model - Central entity in our system
    
    This model represents a user account with all authentication
    and profile information.
    
    Design Decisions:
    - email is the primary identifier (more memorable than username)
    - Passwords are NEVER stored in plain text
    - Both local auth (password) and OAuth are supported
    - Soft delete with is_active flag (preserve referential integrity)
    - Email verification before account activation
    - Failed login tracking for security
    """

    # ========================================================================
    # Authentication Fields
    # ========================================================================

    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        index=True,
        nullable=False,
        comment="User's email address (primary identifier)"
    )
    
    mobile_number: Mapped[Optional[str]] = mapped_column(
        String(20),
        unique=True,
        index=True,
        nullable=True,
        default=None,
        comment="Mobile No. for display"
    )
    
    username: Mapped[Optional[str]] = mapped_column(
        String(100),
        unique=True,
        index=True,
        nullable=False,
        comment="Username for display and @mentions"
    )
    
    hashed_password: Mapped[Optional[str]] = mapped_column(
        String(255),
        nullable=True,  # Nullable because OAuth users may not have password
        comment="Bcrypt password hash. NULL for OAuth-only users"
    )
    salt: Mapped[Optional[str]] = mapped_column(
        String(32), 
        nullable=True,
        comment="Auth salt"
    )
    
    # ========================================================================
    # Profile Fields
    # ========================================================================
    
    first_name: Mapped[Optional[str]] = mapped_column(
        String(255),
        nullable=True,
        comment="User's first name"
    )

    last_name: Mapped[Optional[str]] = mapped_column(
        String(255),
        nullable=True,
        comment="User's last name"
    )
    
    avatar_url: Mapped[Optional[str]] = mapped_column(
        String(500),
        nullable=True,
        comment="URL to user's profile picture"
    )
    
    bio: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        comment="User biography or description"
    )
    
    # ========================================================================
    # Account Status Fields
    # ========================================================================
    
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        index=True,
        comment="Active accounts can log in. False = soft deleted or banned"
    )
    
    is_verified: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        index=True,
        comment="Email has been verified. May restrict features until verified"
    )
    
    is_superuser: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        index=True,
        comment="Superuser bypasses all permission checks. Use sparingly!"
    )
    
    # ========================================================================
    # Security Fields
    # ========================================================================
    
    failed_login_attempts: Mapped[int] = mapped_column(
        Integer,
        default=0,
        comment="Track failed logins for account lockout protection"
    )
    
    locked_until: Mapped[Optional[datetime]] = mapped_column(
        DateTime,
        nullable=True,
        comment="Account locked until this timestamp after too many failed logins"
    )
    
    last_login_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime,
        nullable=True,
        comment="Last successful login timestamp"
    )
    
    last_login_ip: Mapped[Optional[str]] = mapped_column(
        String(45),  # IPv6 max length
        nullable=True,
        comment="IP address of last login (for security audit)"
    )
    
    # ========================================================================
    # Email Verification
    # ========================================================================
    
    email_verification_token: Mapped[Optional[str]] = mapped_column(
        String(255),
        unique=True,
        nullable=True,
        comment="Token for email verification link"
    )
    
    email_verification_sent_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime,
        nullable=True,
        comment="When verification email was sent"
    )
    
    email_verified_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime,
        nullable=True,
        comment="When email was verified"
    )

    mobile_verification_sent_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime,
        nullable=True,
        comment="When verification mobile OTP was sent"
    )

    mobile_verified_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime,
        nullable=True,
        comment="When mobile no. was verified"
    )
    
    # ========================================================================
    # Password Reset
    # ========================================================================
    
    password_reset_token: Mapped[Optional[str]] = mapped_column(
        String(255),
        unique=True,
        nullable=True,
        comment="Token for password reset link"
    )
    
    password_reset_sent_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime,
        nullable=True,
        comment="When reset email was sent"
    )
    
    password_changed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime,
        nullable=True,
        comment="Last password change timestamp"
    )
    
    # ========================================================================
    # Relationships
    # ========================================================================
    
    # User can have multiple roles (many-to-many through UserRole)
    user_roles: Mapped[List["UserRole"]] = relationship(
        "UserRole",
        back_populates="user",
        cascade="all, delete-orphan",  # Delete roles when user deleted
        lazy="selectin",  # Eager load to avoid N+1 queries
        foreign_keys="[UserRole.user_id]"  # Specify which foreign key to use
    )
    
    # User can have multiple OAuth accounts (Google, Facebook, etc.)
    oauth_accounts: Mapped[List["OAuthAccount"]] = relationship(
        "OAuthAccount",
        back_populates="user",
        cascade="all, delete-orphan",
        lazy="selectin",
        foreign_keys="[OAuthAccount.user_id]"
    )
    
    # ========================================================================
    # Hybrid Properties (Computed fields)
    # ========================================================================
    
    @hybrid_property
    def is_locked(self) -> bool:
        """
        Check if account is currently locked
        
        Accounts get locked after too many failed login attempts.
        They automatically unlock after the lockout period expires.
        """
        if not self.locked_until:
            return False
        return datetime.utcnow() < self.locked_until
    
    @hybrid_property
    def permissions(self) -> set[str]:
        if self.is_superuser:
            # Superusers have ALL permissions
            from app.models.enums import (
                SystemPermission, UserPermission, RolePermission,
                ContentPermission, AnalyticsPermission
            )
            return {
                *[p.value for p in SystemPermission],
                *[p.value for p in UserPermission],
                *[p.value for p in RolePermission],
                *[p.value for p in ContentPermission],
                *[p.value for p in AnalyticsPermission],
            }
        
        permissions = set()
        
        # Collect permissions from all roles
        
        enum_roles = []
        for ur in self.user_roles:
            if ur.is_active:
                try:
                    # Convert string to enum
                    enum_roles.append(UserRoleEnum(ur.role))
                except ValueError:
                    # If it's not a valid UserRoleEnum, skip (or handle custom role)
                    # Handle case where role string doesn't match any enum
                    # This could be a custom role from the Role table
                    pass
        
        permissions.update(get_permissions_for_roles(enum_roles))

        # Collect from custom roles (via role_id)
        for ur in self.user_roles:
            if ur.is_active and ur.role_obj:
                for role_perm in ur.role_obj.role_permissions:
                    if role_perm.permission and role_perm.permission.is_active:
                        permissions.add(role_perm.permission.name)
        
        return permissions
    
    def has_permission(self, permission: str) -> bool:
        """Check if user has specific permission"""
        return permission in self.permissions
    
    # def has_any_permission(self, permissions: list[str]) -> bool:
    #     """Check if user has ANY of the specified permissions"""
    #     return any(p in self.permissions for p in permissions)

    def has_any_permission(self, permissions: list[str]) -> bool:
        """Check if user has ANY of the specified permissions"""
        return any(p in self.permissions for p in permissions)
    
    # def has_all_permissions(self, permissions: list[str]) -> bool:
    #     """Check if user has ALL of the specified permissions"""
    #     return all(p in self.permissions for p in permissions)

    def has_all_permissions(self, permissions: list[str]) -> bool:
        """Check if user has ALL of the specified permissions"""
        return all(p in self.permissions for p in permissions)
    
    # def has_role(self, role: Union[UserRoleEnum, str]) -> bool:
    #     """Check if user has specific role"""
    #     # role_str = role.value if isinstance(role, UserRoleEnum) else role
    #     # return any(ur.role == role_str and ur.is_active for ur in self.user_roles)
    #     return any(ur.role == role and ur.is_active for ur in self.user_roles)

    def has_role(self, role: UserRoleEnum) -> bool:
        """Check if user has specific role"""
        # Compare enum's string value with stored string
        role_str = role.value
        return any(ur.role == role_str and ur.is_active for ur in self.user_roles)

    
    # ========================================================================
    # String Representation
    # ========================================================================
    
    def __repr__(self) -> str:
        return f"<User(id={self.id}, email='{self.email}', username='{self.username}')>"


# Alternative: Separate audit table
class UserRoleAudit(Base):
    user_role_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("user_roles.id"))
    assigned_by_user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("user.id"))
    assigned_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)
    action: Mapped[str] = mapped_column(String(20))  # 'ASSIGN', 'REMOVE', etc.

    # def __repr__(self) -> str:
    #     return f"<UserRoleAudit(id={self.id}, name='{self.name}')>"
    

# ============================================================================
# Role Model
# ============================================================================

class Role(Base):
    """
    Role Model - Represents a role in the RBAC system
    
    While we have predefined roles in enums.py, this model allows
    for dynamic role creation at runtime if needed. Most applications
    will just use the predefined roles.
    
    In a simpler system, you might skip this table and just use
    the UserRole table directly with enum values. We include it
    here for enterprise applications that need custom roles.
    """
    
    # Role name must match UserRoleEnum values for predefined roles
    name: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        index=True,
        nullable=False,
        comment="Role name (e.g., 'admin', 'editor')"
    )
    
    display_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        comment="Human-readable role name (e.g., 'Administrator')"
    )
    
    description: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        comment="Description of what this role can do"
    )
    
    is_system_role: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        comment="System roles can't be deleted or modified"
    )
    
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        index=True,
        comment="Inactive roles can't be assigned to users"
    )
    
    # Relationships
    user_roles: Mapped[List["UserRole"]] = relationship(
        "UserRole",
        back_populates="role_obj",
        cascade="all, delete-orphan",
    )
    
    role_permissions: Mapped[List["RolePermission"]] = relationship(
        "RolePermission",
        back_populates="role_obj",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    
    def __repr__(self) -> str:
        return f"<Role(id={self.id}, name='{self.name}')>"


# ============================================================================
# UserRole Association Table (Many-to-Many)
# ============================================================================

class UserRole(Base):
    """
    User-Role Association Table
    
    This implements the many-to-many relationship between Users and Roles.
    A user can have multiple roles, and a role can be assigned to multiple users.
    
    Why not just use a simple association table?
    By making this a full model, we can add:
    - Audit trail (when role was assigned, by whom)
    - Temporary roles (expires_at)
    - Role activation/deactivation without deletion
    
    This is the "Association Object" pattern - turning a many-to-many
    relationship into two one-to-many relationships.
    """
    
    __tablename__ = "user_roles"
    
    # Foreign Keys
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("user.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    
    # We store role as enum directly for simplicity
    # For dynamic roles, you would use role_id: FK to Role table instead
    role: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        index=True,
        comment="Role enum value (e.g., 'admin', 'user')"
    )
    
    # Optional: Reference to Role table for custom roles
    role_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("role.id", ondelete="CASCADE"),
        nullable=True,
    )
    
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        comment="Allow temporarily disabling a role without removing it"
    )
    
    # Temporary roles support
    expires_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime,
        nullable=True,
        comment="Role automatically deactivates after this time"
    )
    
    # Audit fields
    assigned_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("user.id", ondelete="SET NULL"),
        nullable=True,
        comment="Who assigned this role (for audit trail)"
    )
    
    assigned_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        comment="When role was assigned"
    )
    
    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="user_roles", foreign_keys=[user_id])
    role_obj: Mapped[Optional["Role"]] = relationship(
        "Role", 
        back_populates="user_roles",
        lazy="selectin"
    )
    assigned_by: Mapped[Optional["User"]] = relationship("User", foreign_keys=[assigned_by_user_id])
    
    # Constraints
    __table_args__ = (
        # User can't have same role twice
        UniqueConstraint("user_id", "role", name="uq_user_role"),
        # Index for querying active roles
        Index("ix_user_roles_active", "user_id", "is_active"),
    )
    
    @hybrid_property
    def is_expired(self) -> bool:
        """Check if role has expired"""
        if not self.expires_at:
            return False
        return datetime.utcnow() > self.expires_at
    
    def __repr__(self) -> str:
        return f"<UserRole(user_id={self.user_id}, role='{self.role}')>"


# ============================================================================
# Permission Model
# ============================================================================

class Permission(Base):
    """
    Permission Model - Fine-grained access control
    
    While we have predefined permissions in enums.py, this table allows
    storing them in the database for dynamic permission assignment.
    
    Format: "resource:action" (e.g., "users:create", "posts:delete")
    """
    
    name: Mapped[str] = mapped_column(
        String(100),
        unique=True,
        index=True,
        nullable=False,
        comment="Permission identifier (e.g., 'users:create')"
    )
    
    display_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        comment="Human-readable permission name"
    )
    
    description: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        comment="Description of what this permission allows"
    )
    
    resource: Mapped[str] = mapped_column(
        String(50),
        index=True,
        nullable=False,
        comment="Resource type (e.g., 'users', 'posts')"
    )
    
    action: Mapped[str] = mapped_column(
        String(50),
        index=True,
        nullable=False,
        comment="Action allowed (e.g., 'create', 'delete')"
    )
    
    is_system_permission: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        comment="System permissions can't be deleted or modified"
    )
    
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    
    # Relationships
    role_permissions: Mapped[List["RolePermission"]] = relationship(
        "RolePermission",
        back_populates="permission",
        cascade="all, delete-orphan",
    )
    
    __table_args__ = (
        # Ensure resource:action combination is unique
        UniqueConstraint("resource", "action", name="uq_permission_resource_action"),
    )
    
    def __repr__(self) -> str:
        return f"<Permission(id={self.id}, name='{self.name}')>"


# ============================================================================
# RolePermission Association Table
# ============================================================================

class RolePermission(Base):
    """
    Role-Permission Association Table
    
    Links roles to their permissions. When you assign a role to a user,
    they get all permissions associated with that role.
    """
    
    __tablename__ = "role_permissions"
    
    role_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("role.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    
    permission_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("permission.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    
    granted_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        comment="When permission was granted to role"
    )
    
    # Relationships
    role_obj: Mapped["Role"] = relationship("Role", back_populates="role_permissions")
    permission: Mapped["Permission"] = relationship("Permission", back_populates="role_permissions")
    
    __table_args__ = (
        UniqueConstraint("role_id", "permission_id", name="uq_role_permission"),
    )
    
    def __repr__(self) -> str:
        return f"<RolePermission(role_id={self.role_id}, permission_id={self.permission_id})>"


# ============================================================================
# OAuth Account Model
# ============================================================================

class OAuthAccount(Base):
    """
    OAuth Account Model - Social Login Integration
    
    Stores OAuth provider information for each user. A user can link
    multiple OAuth providers (Google, Facebook, Twitter) to one account.
    
    Security Considerations:
    - OAuth tokens should be encrypted at rest in production
    - Access tokens expire, refresh tokens used to get new ones
    - provider_user_id is the unique identifier from the OAuth provider
    """
    
    __tablename__ = "oauth_accounts"
    
    # Foreign Key to User
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("user.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    
    # OAuth Provider Info
    provider: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        index=True,
        comment="OAuth provider (google, facebook, twitter)"
    )
    
    provider_user_id: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        index=True,
        comment="User ID from OAuth provider"
    )
    
    # OAuth Tokens (should be encrypted in production!)
    access_token: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        comment="OAuth access token (ENCRYPT IN PRODUCTION)"
    )
    
    refresh_token: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        comment="OAuth refresh token (ENCRYPT IN PRODUCTION)"
    )
    
    token_expires_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime,
        nullable=True,
        comment="When access token expires"
    )
    
    # Provider Profile Data
    provider_email: Mapped[Optional[str]] = mapped_column(
        String(255),
        nullable=True,
        comment="Email from OAuth provider"
    )
    
    provider_name: Mapped[Optional[str]] = mapped_column(
        String(255),
        nullable=True,
        comment="Display name from OAuth provider"
    )
    
    provider_picture: Mapped[Optional[str]] = mapped_column(
        String(500),
        nullable=True,
        comment="Profile picture URL from OAuth provider"
    )
    
    # Extra data from provider (stored as JSON)
    extra_data: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        comment="Additional provider data as JSON"
    )
    
    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="oauth_accounts")
    
    __table_args__ = (
        # Each provider can only be linked once per user
        UniqueConstraint("user_id", "provider", name="uq_user_provider"),
        # Provider user ID must be unique per provider
        UniqueConstraint("provider", "provider_user_id", name="uq_provider_user_id"),
    )
    
    def __repr__(self) -> str:
        return f"<OAuthAccount(user_id={self.user_id}, provider='{self.provider}')>"


# # Export all models
# __all__ = [
#     "User",
#     "Role",
#     "UserRole",
#     "Permission",
#     "RolePermission",
#     "OAuthAccount",
# ]