from app.schemas.auth import (
    UserBase, UserCreate, UserUpdate, UserUpdatePassword, 
    UserInDB, UserResponse, UserListResponse, 
    LoginRequest, TokenResponse, RefreshTokenRequest,
    OAuthProvider, OAuthLoginRequest, OAuthAccountResponse,
    RoleBase, RoleCreate, RoleUpdate, RoleResponse,
    PermissionBase, PermissionCreate, PermissionResponse,
    EmailVerificationRequest, EmailVerificationConfirm, 
    PasswordResetRequest, PasswordResetConfirm,
    MessageResponse, ErrorResponse,
)
from app.schemas.base import (PaginatedResponse)

# Export all schemas
__all__ = [
    # Base 
    "PaginatedResponse",
    
    # User schemas
    "UserBase",
    "UserCreate",
    "UserUpdate",
    "UserUpdatePassword",
    "UserInDB",
    "UserResponse",
    "UserListResponse",
    
    # Auth schemas
    "LoginRequest",
    "TokenResponse",
    "RefreshTokenRequest",
    
    # OAuth schemas
    "OAuthProvider",
    "OAuthLoginRequest",
    "OAuthAccountResponse",
    
    # Role schemas
    "RoleBase",
    "RoleCreate",
    "RoleUpdate",
    "RoleResponse",
    
    # Permission schemas
    "PermissionBase",
    "PermissionCreate",
    "PermissionResponse",
    
    # Email/Password schemas
    "EmailVerificationRequest",
    "EmailVerificationConfirm",
    "PasswordResetRequest",
    "PasswordResetConfirm",
    
    # Generic schemas
    "MessageResponse",
    "ErrorResponse",
]