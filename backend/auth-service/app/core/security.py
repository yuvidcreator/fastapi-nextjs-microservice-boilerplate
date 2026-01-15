"""
Security Module - Authentication & Authorization

This module implements a multi-layered security approach with proper OAuth integration.

IMPORTANT: This version fixes the OAuth implementation to use authlib correctly.
The previous version tried to manually handle OAuth HTTP requests, but authlib's
Starlette integration already does this for us automatically.
"""

from datetime import datetime, timedelta
from typing import Optional, Dict, Any, List
from enum import Enum

from jose import jwt, JWTError
from passlib.context import CryptContext
from fastapi import Response, Request, HTTPException, status
from authlib.integrations.starlette_client import OAuth
import bcrypt

from app.core.config import settings


# ============================================================================
# Password Hashing
# ============================================================================

pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto",
    bcrypt__rounds=12
)


class TokenType(str, Enum):
    """Token Types Enumeration"""
    ACCESS = "access"
    REFRESH = "refresh"
    RESET_PASSWORD = "reset_password"
    EMAIL_VERIFICATION = "email_verification"


class OAuthProvider(str, Enum):
    """Supported OAuth providers"""
    GOOGLE = "google"
    FACEBOOK = "facebook"
    TWITTER = "twitter"


# ============================================================================
# Security Service Class
# ============================================================================

class SecurityService:
    """
    Comprehensive Security Service
    
    This class encapsulates all security-related operations.
    """
    
    # ========================================================================
    # Password Operations
    # ========================================================================
    
    # @staticmethod
    # def verify_password(plain_password: str, hashed_password: str) -> bool:
    #     """Verify a password against its hash"""
    #     return pwd_context.verify(plain_password, hashed_password)

    @staticmethod
    def verify_password(plain_password: str, hashed_password: str) -> bool:
        """
        Verify password against hash, handling the 72-byte limit.
        """
        plain_bytes = plain_password.encode('utf-8')
        
        # Truncate to 72 bytes if necessary
        if len(plain_bytes) > 72:
            plain_bytes = plain_bytes[:72]
        
        hashed_bytes = hashed_password.encode('utf-8')
        return bcrypt.checkpw(plain_bytes, hashed_bytes)
    
    # @staticmethod
    # def get_password_hash(password: str) -> str:
    #     """Hash a password for storage"""
    #     return pwd_context.hash(password)

    @staticmethod
    def get_password_hash(password: str) -> str:
        """
        Hash password with bcrypt, handling the 72-byte limit.
        """
        # Convert to bytes
        password_bytes = password.encode('utf-8')
        
        # Truncate to 72 bytes if necessary
        if len(password_bytes) > 72:
            # Log a warning (optional)
            import warnings
            warnings.warn("Password truncated to 72 bytes for bcrypt")
            password_bytes = password_bytes[:72]
        
        # Hash and return
        salt = bcrypt.gensalt()
        return bcrypt.hashpw(password_bytes, salt).decode('utf-8')
    
    @staticmethod
    def validate_password_strength(password: str) -> tuple[bool, Optional[str]]:
        """
        Validate password meets security requirements
        
        Returns:
            tuple: (is_valid, error_message)
        """
        if len(password) < settings.MIN_PASSWORD_LENGTH:
            return False, f"Password must be at least {settings.MIN_PASSWORD_LENGTH} characters"
        
        if settings.REQUIRE_UPPERCASE and not any(c.isupper() for c in password):
            return False, "Password must contain at least one uppercase letter"
        
        if settings.REQUIRE_LOWERCASE and not any(c.islower() for c in password):
            return False, "Password must contain at least one lowercase letter"
        
        if settings.REQUIRE_DIGITS and not any(c.isdigit() for c in password):
            return False, "Password must contain at least one digit"
        
        if settings.REQUIRE_SPECIAL_CHARS and not any(c in "!@#$%^&*()_+-=[]{}|;:,.<>?" for c in password):
            return False, "Password must contain at least one special character"
        
        return True, None
    
    
    # ========================================================================
    # JWT Token Operations
    # ========================================================================
    
    @staticmethod
    def create_token(
        data: Dict[str, Any],
        token_type: TokenType,
        expires_delta: Optional[timedelta] = None
    ) -> str:
        """Create a JWT token"""
        to_encode = data.copy()
        
        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            if token_type == TokenType.ACCESS:
                expire = datetime.utcnow() + timedelta(
                    minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
                )
            elif token_type == TokenType.REFRESH:
                expire = datetime.utcnow() + timedelta(
                    days=settings.REFRESH_TOKEN_EXPIRE_DAYS
                )
            else:
                expire = datetime.utcnow() + timedelta(hours=24)
        
        to_encode.update({
            "exp": expire,
            "iat": datetime.utcnow(),
            "type": token_type.value
        })
        
        return jwt.encode(
            to_encode,
            settings.SECRET_KEY,
            algorithm=settings.ALGORITHM
        )
    
    @staticmethod
    def create_access_token(data: Dict[str, Any]) -> str:
        """Create an access token"""
        return SecurityService.create_token(data, TokenType.ACCESS)
    
    @staticmethod
    def create_refresh_token(data: Dict[str, Any]) -> str:
        """Create a refresh token"""
        return SecurityService.create_token(data, TokenType.REFRESH)
    
    @staticmethod
    def decode_token(token: str) -> Optional[Dict[str, Any]]:
        """Decode and verify a JWT token"""
        try:
            payload = jwt.decode(
                token,
                settings.SECRET_KEY,
                algorithms=[settings.ALGORITHM]
            )
            return payload
        except JWTError:
            return None
    
    @staticmethod
    def verify_token_type(payload: Dict[str, Any], expected_type: TokenType) -> bool:
        """Verify the token is the expected type"""
        return payload.get("type") == expected_type.value
    
    # ========================================================================
    # Cookie Operations
    # ========================================================================
    
    @staticmethod
    def set_auth_cookies(
        response: Response,
        access_token: str,
        refresh_token: str
    ) -> None:
        """Set authentication cookies in the response"""
        response.set_cookie(
            key=settings.COOKIE_NAME,
            value=access_token,
            max_age=settings.COOKIE_MAX_AGE,
            httponly=settings.COOKIE_HTTPONLY,
            secure=settings.COOKIE_SECURE,
            samesite=settings.COOKIE_SAMESITE,
            domain=settings.COOKIE_DOMAIN,
        )
        
        response.set_cookie(
            key=f"{settings.COOKIE_NAME}_refresh",
            value=refresh_token,
            max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
            httponly=True,
            secure=settings.COOKIE_SECURE,
            samesite=settings.COOKIE_SAMESITE,
            domain=settings.COOKIE_DOMAIN,
        )
    
    @staticmethod
    def clear_auth_cookies(response: Response) -> None:
        """Clear authentication cookies (logout)"""
        response.delete_cookie(
            key=settings.COOKIE_NAME,
            domain=settings.COOKIE_DOMAIN
        )
        response.delete_cookie(
            key=f"{settings.COOKIE_NAME}_refresh",
            domain=settings.COOKIE_DOMAIN
        )
    
    @staticmethod
    def get_token_from_cookie(request: Request) -> Optional[str]:
        """Extract JWT token from cookie"""
        return request.cookies.get(settings.COOKIE_NAME)
    
    # ========================================================================
    # RBAC (Role-Based Access Control)
    # ========================================================================
    
    @staticmethod
    def check_permission(
        user_permissions: List[str],
        required_permission: str
    ) -> bool:
        """Check if user has required permission"""
        return required_permission in user_permissions
    
    @staticmethod
    def check_any_permission(
        user_permissions: List[str],
        required_permissions: List[str]
    ) -> bool:
        """Check if user has ANY of the required permissions (OR logic)"""
        return any(perm in user_permissions for perm in required_permissions)
    
    @staticmethod
    def check_all_permissions(
        user_permissions: List[str],
        required_permissions: List[str]
    ) -> bool:
        """Check if user has ALL required permissions (AND logic)"""
        return all(perm in user_permissions for perm in required_permissions)


# ============================================================================
# OAuth Configuration - CORRECTED IMPLEMENTATION
# ============================================================================

class OAuthService:
    """
    OAuth Service for Social Login
    
    IMPORTANT: This corrected version properly uses authlib's Starlette integration.
    The OAuth client handles all HTTP requests automatically - we don't need to
    manually create HTTP clients or fetch user info ourselves.
    """
    
    def __init__(self):
        """
        Initialize OAuth clients for each provider
        
        The OAuth() object from authlib creates a registry of OAuth clients.
        Each registered client knows how to:
        1. Generate authorization URLs
        2. Exchange authorization codes for access tokens
        3. Fetch user information from the provider's API
        
        All of this happens automatically when we call the client's methods.
        """
        self.oauth = OAuth()
        
        # Register Google OAuth
        if settings.is_google_enabled:
            self.oauth.register(
                name='google',
                client_id=settings.GOOGLE_CLIENT_ID,
                client_secret=settings.GOOGLE_CLIENT_SECRET,
                server_metadata_url='https://accounts.google.com/.well-known/openid-configuration',
                client_kwargs={'scope': settings.GOOGLE_SCOPE}
            )
        
        # Register Facebook OAuth
        if settings.is_facebook_enabled:
            self.oauth.register(
                name='facebook',
                client_id=settings.FACEBOOK_CLIENT_ID,
                client_secret=settings.FACEBOOK_CLIENT_SECRET,
                access_token_url='https://graph.facebook.com/oauth/access_token',
                authorize_url='https://www.facebook.com/dialog/oauth',
                api_base_url='https://graph.facebook.com/',
                client_kwargs={'scope': settings.FACEBOOK_SCOPE}
            )
        
        # Register Twitter OAuth 2.0
        if settings.is_twitter_enabled:
            self.oauth.register(
                name='twitter',
                client_id=settings.TWITTER_CLIENT_ID,
                client_secret=settings.TWITTER_CLIENT_SECRET,
                access_token_url='https://api.twitter.com/2/oauth2/token',
                authorize_url='https://twitter.com/i/oauth2/authorize',
                api_base_url='https://api.twitter.com/2/',
                client_kwargs={'scope': settings.TWITTER_SCOPE}
            )
    
    def get_oauth_client(self, provider: OAuthProvider):
        """
        Get OAuth client for specific provider
        
        This returns a configured OAuth client that knows how to talk
        to the specific provider (Google, Facebook, or Twitter).
        """
        return self.oauth.create_client(provider.value)


# Singleton instances
security_service = SecurityService()
oauth_service = OAuthService()


# Export
__all__ = [
    "SecurityService",
    "OAuthService",
    "TokenType",
    "OAuthProvider",
    "security_service",
    "oauth_service",
]