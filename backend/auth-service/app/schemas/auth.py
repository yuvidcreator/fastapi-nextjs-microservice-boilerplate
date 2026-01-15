"""
Pydantic Schemas - Request/Response Data Validation

Pydantic schemas serve two critical purposes:
1. Request Validation: Ensure incoming data is valid before processing
2. Response Serialization: Control what data is sent to the client

Design Principles:
- Separation of Concerns: Different schemas for different operations
- Immutability: Use separate classes for create vs update vs read
- Security: Never include sensitive fields like hashed_password in responses
- Composition: Base schemas are extended for specific use cases

Schema Naming Convention:
- Base: Shared fields used by multiple schemas
- Create: Fields required when creating a resource
- Update: Fields that can be updated (all optional)
- InDB: Complete database representation (internal use)
- Response: What the API returns to clients (public-safe)
"""
import uuid
from datetime import datetime
from typing import Optional, List
from enum import Enum

from pydantic import (
    BaseModel,
    EmailStr,
    Field,
    ConfigDict,
    field_validator,
    model_validator,
)
from pydantic_extra_types.phone_numbers import PhoneNumber

from app.models.enums import UserRole as UserRoleEnum

# ============================================================================
# Configuration
# ============================================================================

# Define a Pydantic type for the E.164 format (includes country code)
# E164PhoneNumber = PhoneNumber(phone_format="E164")

class BaseSchema(BaseModel):
    """
    Base class for all schemas
    
    model_config sets defaults for all schemas:
    - from_attributes: Allows creating Pydantic models from SQLAlchemy models
    - validate_assignment: Validates data even after model creation
    - str_strip_whitespace: Prevents "admin " from being different than "admin"
    """
    
    model_config = ConfigDict(
        from_attributes=True,       # Essential for ORM integration
        validate_assignment=True,    # Validate even after creation
        str_strip_whitespace=True,   # Auto-strip whitespace from strings
        use_enum_values=True,        # Serialize enums to their values
    )



# ============================================================================
# User Schemas
# ============================================================================

class UserBase(BaseSchema):
    """
    User Base Schema
    
    Contains fields shared across user operations.
    Other user schemas extend this to avoid repetition (DRY principle).
    """
    
    email: EmailStr = Field(
        ...,  # ... means required
        description="User's email address",
        examples=["user@example.com"]
    )

    mobile_number: Optional[str] = Field(
        ...,
        pattern="^[0-9-+]+$",  # Numbers, hyphen, plus only
        description="Unique mobile number",
        examples=["+91-998877665544"]
    )
    
    username: Optional[str] = Field(
        ...,
        min_length=3,
        max_length=50,
        pattern="^[a-zA-Z0-9_-]+$",  # Alphanumeric, underscore, hyphen only
        description="Unique username",
        examples=["john_doe"]
    )
    
    first_name: Optional[str] = Field(
        None,
        max_length=255,
        description="User's first name",
        examples=["John"]
    )

    last_name: Optional[str] = Field(
        None,
        max_length=255,
        description="User's last name",
        examples=["Doe"]
    )
    
    bio: Optional[str] = Field(
        None,
        max_length=500,
        description="User biography",
        examples=["Software developer passionate about Python"]
    )


class UserCreate(UserBase):
    """
    User Creation Schema
    
    Used when registering a new user. Requires password validation.
    This is separate from UserBase to enforce password requirements
    only during creation.
    """
    
    password: str = Field(
        ...,
        min_length=8,
        max_length=100,
        description="User password (will be hashed)",
        examples=["SecurePass123!"]
    )
    
    confirm_password: str = Field(
        ...,
        description="Password confirmation (must match password)"
    )
    
    @model_validator(mode='after')
    def passwords_match(self):
        """
        Validate that password and confirm_password match
        
        This is a "model validator" that checks relationships between
        fields. It runs after individual field validation.
        """
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match")
        return self
    
    @field_validator('password')
    @classmethod
    def validate_password_complexity(cls, v: str) -> str:
        """
        Validate password meets complexity requirements
        
        This runs before the model is created, ensuring only
        valid passwords make it into the system.
        """
        from app.core.security import security_service
        
        is_valid, error_msg = security_service.validate_password_strength(v)
        if not is_valid:
            raise ValueError(error_msg)
        
        return v


class UserUpdate(BaseSchema):
    """
    User Update Schema
    
    All fields are optional because users might only want to update
    one field at a time. Use `exclude_unset=True` when updating to
    only modify fields that were actually provided.
    """
    
    email: Optional[EmailStr] = None
    mobile_number: Optional[str] = None
    username: Optional[str] = Field(None, min_length=3, max_length=50)
    first_name: Optional[str] = Field(None, max_length=255)
    last_name: Optional[str] = Field(None, max_length=255)
    bio: Optional[str] = Field(None, max_length=500)
    avatar_url: Optional[str] = Field(None, max_length=500)


class UserUpdatePassword(BaseSchema):
    """
    Password Change Schema
    
    Separate from UserUpdate for security. Changing password requires
    the current password as verification.
    """
    
    current_password: str = Field(..., description="Current password for verification")
    new_password: str = Field(..., min_length=8, description="New password")
    confirm_new_password: str = Field(..., description="Confirm new password")
    
    @model_validator(mode='after')
    def passwords_match(self):
        """Ensure new passwords match"""
        if self.new_password != self.confirm_new_password:
            raise ValueError("New passwords do not match")
        return self
    
    @field_validator('new_password')
    @classmethod
    def validate_password_complexity(cls, v: str) -> str:
        """Validate new password meets requirements"""
        from app.core.security import security_service
        
        is_valid, error_msg = security_service.validate_password_strength(v)
        if not is_valid:
            raise ValueError(error_msg)
        
        return v


class UserInDB(UserBase):
    """
    User Database Schema
    
    Represents the complete user record as stored in the database.
    This is used internally - never send this to clients!
    
    Notice we DON'T include hashed_password. Even in internal use,
    we don't need to serialize the password hash.
    """
    
    id: uuid.UUID
    is_active: bool
    is_verified: bool
    is_superuser: bool
    avatar_url: Optional[str] = None
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    
    # Include role information
    roles: List[str] = Field(default_factory=list, description="User roles")
    
    @field_validator('roles', mode='before')
    @classmethod
    def extract_roles(cls, v):
        """
        Extract role names from UserRole objects
        
        This handles the case where we get ORM objects instead of strings.
        """
        if not v:
            return []
        
        # If we get UserRole objects, extract the role names
        if hasattr(v, '__iter__') and len(v) > 0:
            if hasattr(v[0], 'role'):
                return [ur.role.value if hasattr(ur.role, 'value') else ur.role for ur in v if ur.is_active]
        
        return v


class RoleResponse(BaseSchema):
    # id: uuid.UUID
    # name: str
    display_name: str
    is_system_role: bool
    # is_active: bool

class UserRoleResponse(BaseSchema):
    role_id: uuid.UUID
    role: str  # The enum value (e.g., "super_admin")
    role_obj: RoleResponse
    is_active: bool


class UserResponse(BaseSchema):
    """
    User Response Schema
    
    What the API returns when clients request user data.
    This is the "public view" of a user.
    
    Security: Never include sensitive fields like:
    - hashed_password
    - password_reset_token
    - email_verification_token
    - Internal IDs of related objects
    """
    
    id: uuid.UUID
    email: EmailStr
    mobile_number: Optional[str] = None
    username: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: bool
    is_verified: bool
    is_superuser: bool
    is_locked: bool
    # roles: List[str] = Field(default_factory=list)
    roles: List[str] = []
    # user_roles: List[UserRoleResponse]  # Full user_role details
    created_at: Optional[datetime]
    # updated_at: Optional[datetime]
    last_login_at: Optional[datetime] = None
    email_verified_at: Optional[datetime] = None
    password_changed_at: Optional[datetime] = None
    
    # Computed fields
    permissions: List[str] = Field(
        default_factory=list,
        description="All permissions from user's roles"
    )
    
    class Config:
        from_attributes = True
    
    @field_validator('roles', mode='before')
    @classmethod
    def extract_roles(cls, v):
        """Extract role names from UserRole objects"""
        if not v:
            return []
        
        if hasattr(v, '__iter__') and len(v) > 0:
            if hasattr(v[0], 'role'):
                return [ur.role.value if hasattr(ur.role, 'value') else ur.role for ur in v if ur.is_active]
                # return [ur.role if hasattr(ur.role, 'value') else ur.role for ur in v if ur.is_active]
        
        return v
    
    @field_validator('permissions', mode='before')
    @classmethod
    def extract_permissions(cls, v):
        """
        Extract permissions from User.permissions property
        
        This converts the set of permissions to a list for JSON serialization.
        """
        if isinstance(v, set):
            return sorted(list(v))  # Sort for consistent ordering
        return v if v else []


class UserListResponse(BaseSchema):
    """
    Paginated User List Response
    
    When returning lists, we include pagination metadata.
    This tells clients how many pages exist and where they are.
    """
    
    items: List[UserResponse]
    total: int = Field(..., description="Total number of users matching query")
    page: int = Field(..., description="Current page number")
    page_size: int = Field(..., description="Items per page")
    pages: int = Field(..., description="Total number of pages")
    
    @model_validator(mode='after')
    def calculate_pages(self):
        """Calculate total pages from total and page_size"""
        import math
        self.pages = math.ceil(self.total / self.page_size) if self.page_size > 0 else 0
        print(self.pages)
        return self


# ============================================================================
# Authentication Schemas
# ============================================================================

class LoginRequest(BaseSchema):
    """
    Login Request Schema
    
    Users can log in with either email or username.
    The backend will check both.
    """
    
    email_or_username: str = Field(
        ...,
        description="Email address or username",
        examples=["user@example.com", "john_doe"]
    )
    
    password: str = Field(
        ...,
        description="User password"
    )


class TokenResponse(BaseSchema):
    """
    Token Response Schema
    
    Returned after successful login. In our cookie-based auth,
    the tokens are set as httpOnly cookies, but we also return
    them in the response for clients that want to manage them manually.
    """
    
    access_token: str = Field(..., description="JWT access token")
    refresh_token: str = Field(..., description="JWT refresh token")
    token_type: str = Field(default="bearer", description="Token type")
    expires_in: int = Field(..., description="Access token expiration in seconds")
    user: UserResponse = Field(..., description="Authenticated user information")


class RefreshTokenRequest(BaseSchema):
    """
    Refresh Token Request
    
    When the access token expires, clients can use the refresh token
    to get a new access token without re-authenticating.
    """
    
    refresh_token: str = Field(..., description="Valid refresh token")


# ============================================================================
# OAuth Schemas
# ============================================================================

class OAuthProvider(str, Enum):
    """Supported OAuth providers"""
    GOOGLE = "google"
    FACEBOOK = "facebook"
    TWITTER = "twitter"


class OAuthLoginRequest(BaseSchema):
    """
    OAuth Login Request
    
    After the OAuth provider redirects back with an authorization code,
    we exchange it for tokens and user info.
    """
    
    provider: OAuthProvider = Field(..., description="OAuth provider name")
    code: str = Field(..., description="Authorization code from provider")
    state: Optional[str] = Field(None, description="CSRF protection state")
    redirect_uri: str = Field(..., description="Redirect URI used in authorization")


class OAuthAccountResponse(BaseSchema):
    """
    OAuth Account Response
    
    Information about linked OAuth accounts.
    """
    
    id: uuid.UUID
    provider: str
    provider_email: Optional[str] = None
    provider_name: Optional[str] = None
    provider_picture: Optional[str] = None
    created_at: datetime


# ============================================================================
# Role Schemas
# ============================================================================

class RoleBase(BaseSchema):
    """Base role schema"""
    
    name: str = Field(..., max_length=50, description="Role name (e.g., 'admin')")
    display_name: str = Field(..., max_length=100, description="Display name")
    description: Optional[str] = Field(None, description="Role description")


class RoleCreate(RoleBase):
    """Create role schema"""
    
    permissions: List[str] = Field(
        default_factory=list,
        description="Permission names to assign to role"
    )


class RoleUpdate(BaseSchema):
    """Update role schema - all fields optional"""
    
    display_name: Optional[str] = None
    description: Optional[str] = None
    permissions: Optional[List[str]] = None


class RoleResponse(RoleBase):
    """Role response schema"""
    
    id: uuid.UUID
    is_system_role: bool
    is_active: bool
    permissions: List[str] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


# ============================================================================
# Permission Schemas
# ============================================================================

class PermissionBase(BaseSchema):
    """Base permission schema"""
    
    name: str = Field(..., description="Permission identifier (resource:action)")
    display_name: str
    description: Optional[str] = None
    resource: str = Field(..., description="Resource type (e.g., 'users')")
    action: str = Field(..., description="Action (e.g., 'create')")


class PermissionCreate(PermissionBase):
    """Create permission schema"""
    pass


class PermissionResponse(PermissionBase):
    """Permission response schema"""
    
    id: uuid.UUID
    is_system_permission: bool
    is_active: bool
    created_at: datetime


# ============================================================================
# Email Verification Schemas
# ============================================================================

class EmailVerificationRequest(BaseSchema):
    """Request email verification"""
    
    email: EmailStr


class EmailVerificationConfirm(BaseSchema):
    """Confirm email with token"""
    
    token: str = Field(..., description="Email verification token")


# ============================================================================
# Password Reset Schemas
# ============================================================================

class PasswordResetRequest(BaseSchema):
    """Request password reset"""
    
    email: EmailStr


class PasswordResetConfirm(BaseSchema):
    """Confirm password reset with token"""
    
    token: str = Field(..., description="Password reset token")
    new_password: str = Field(..., min_length=8)
    confirm_password: str
    
    @model_validator(mode='after')
    def passwords_match(self):
        """Ensure passwords match"""
        if self.new_password != self.confirm_password:
            raise ValueError("Passwords do not match")
        return self


# ============================================================================
# Generic Responses
# ============================================================================

class MessageResponse(BaseSchema):
    """Generic message response"""
    
    message: str
    detail: Optional[str] = None


class ErrorResponse(BaseSchema):
    """Error response schema"""
    
    error: str
    detail: Optional[str] = None
    field_errors: Optional[dict] = Field(
        None,
        description="Field-specific validation errors"
    )

