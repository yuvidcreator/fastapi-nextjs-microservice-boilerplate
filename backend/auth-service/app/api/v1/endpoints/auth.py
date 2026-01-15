"""
Authentication API Endpoints

This module defines all authentication-related routes. Each endpoint represents
one user action (register, login, logout, etc.) and delegates the actual work
to the AuthService.

API Design Principles:
1. RESTful: Use HTTP methods correctly (POST for creation, GET for retrieval)
2. Stateless: Each request contains all needed information (JWT in cookie)
3. Self-documenting: OpenAPI/Swagger docs generated automatically
4. Consistent errors: All endpoints use same error format

Route Organization:
- POST /auth/register - Create new account
- POST /auth/login - Authenticate with password
- POST /auth/oauth/{provider} - Authenticate with OAuth
- POST /auth/logout - End session
- POST /auth/refresh - Get new access token
- POST /auth/verify-email - Verify email address
- POST /auth/forgot-password - Request password reset
- POST /auth/reset-password - Reset password with token

Each endpoint includes:
- Request validation (Pydantic schemas)
- Response models (automatic serialization)
- Error handling (consistent HTTP status codes)
- OpenAPI documentation (visible in /docs)
"""

from typing import Dict
import uuid
from fastapi import APIRouter, Depends, HTTPException, status, Response, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories.user_repository import UserRepository
from app.database import get_db
from app.services.auth import AuthService
from app.schemas import (
    UserCreate,
    UserResponse,
    LoginRequest,
    TokenResponse,
    RefreshTokenRequest,
    OAuthLoginRequest,
    EmailVerificationRequest,
    EmailVerificationConfirm,
    PasswordResetRequest,
    PasswordResetConfirm,
    MessageResponse,
)
from app.core.security import security_service, TokenType

# Create router with prefix /auth and tag for documentation
router = APIRouter()


# ============================================================================
# Registration
# ============================================================================

@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register new user",
    description="""
    Create a new user account with email and password.
    
    **Process:**
    1. Validates email is unique
    2. Validates username is unique
    3. Validates password meets security requirements
    4. Creates user account (email unverified initially)
    5. Assigns default USER role
    6. Sends verification email (TODO: implement with Celery)
    7. Returns authentication tokens in httpOnly cookies
    
    **Security:**
    - Password is hashed with bcrypt (never stored in plain text)
    - Email verification token generated for account activation
    - Immediate login after registration (better UX)
    
    **Note:** Users can use the system immediately after registration,
    but some features may require email verification.
    """,
    responses={
        201: {
            "description": "User created successfully",
            "content": {
                "application/json": {
                    "example": {
                        "access_token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
                        "refresh_token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
                        "token_type": "bearer",
                        "expires_in": 1800,
                        "user": {
                            "id": 1,
                            "email": "user@example.com",
                            "username": "john_doe",
                            "is_verified": False,
                            "roles": ["user"]
                        }
                    }
                }
            }
        },
        400: {"description": "Email or username already exists"},
        422: {"description": "Validation error (invalid email, weak password)"}
    }
)
async def register(
    user_data: UserCreate,
    response: Response,
    session: AsyncSession = Depends(get_db)
):
    """
    Register a new user account
    
    This endpoint demonstrates several important patterns:
    
    1. **Automatic validation**: Pydantic validates user_data before this function runs
    2. **Dependency injection**: Database session is automatically provided
    3. **Response manipulation**: We can set cookies on the response object
    4. **Service delegation**: Business logic lives in AuthService, not here
    
    Args:
        user_data: User registration data (validated by Pydantic)
        response: FastAPI response object (for setting cookies)
        session: Database session (injected by FastAPI)
        
    Returns:
        TokenResponse with user data and authentication tokens
        
    The separation of concerns here is crucial:
    - This function: HTTP handling only
    - AuthService: Business logic
    - UserRepository: Database operations
    """
    auth_service = AuthService(session)
    
    # Service handles all business logic
    user, access_token, refresh_token = await auth_service.register(user_data)
    
    # Set httpOnly cookies for web browsers
    # Mobile apps can use the tokens from the response body instead
    security_service.set_auth_cookies(response, access_token, refresh_token)
    
    # Return token response
    # The UserResponse is automatically serialized from the User ORM object
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=1800,  # 30 minutes
        user=UserResponse.model_validate(user)
    )


# ============================================================================
# Login (Password)
# ============================================================================

@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Login with password",
    description="""
    Authenticate using email/username and password.
    
    **Flexible authentication:**
    - Users can log in with email OR username
    - Case-insensitive matching
    
    **Security features:**
    - Account lockout after 5 failed attempts
    - Automatic unlock after 30 minutes
    - Last login tracking (timestamp and IP)
    - Failed attempt counter reset on success
    
    **Returns:**
    - Access token (30 minutes validity)
    - Refresh token (7 days validity)
    - Both set as httpOnly cookies
    - User information including roles and permissions
    """,
    responses={
        200: {"description": "Login successful"},
        401: {"description": "Invalid credentials"},
        403: {"description": "Account locked or inactive"},
    }
)
async def login(
    login_data: LoginRequest,
    response: Response,
    request: Request,
    session: AsyncSession = Depends(get_db)
):
    """
    Authenticate user with password
    
    Important security considerations:
    
    1. **Generic error messages**: We don't reveal whether the email exists.
       Both "email not found" and "wrong password" return the same error.
       This prevents account enumeration attacks.
    
    2. **Rate limiting**: Should be implemented at the middleware level
       to prevent brute force attacks.
    
    3. **Account lockout**: After 5 failed attempts, account locks for 30 minutes.
       This is implemented in the AuthService.
    
    Args:
        login_data: Email/username and password
        response: FastAPI response (for cookies)
        request: FastAPI request (for IP address)
        session: Database session
    """
    # Add password validation and truncation
    password = login_data.password

    # Check if password is too long (bcrypt limit)
    if len(password.encode('utf-8')) > 72:
        # Option 1: Reject with error
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password too long (max 72 bytes/characters)"
        )
        # Option 2: Truncate silently (less secure but compatible)
        # password = password[:72]  # Truncate to 72 characters
    
    auth_service = AuthService(session)
    
    # Extract client IP for audit logging
    # In production, check X-Forwarded-For header if behind proxy
    client_ip = request.client.host if request.client else None
    
    # Service handles authentication logic
    token_response = await auth_service.login(login_data, response, client_ip)
    
    return token_response


# ============================================================================
# OAuth Login
# ============================================================================

@router.post(
    "/oauth/{provider}",
    response_model=TokenResponse,
    summary="Login with OAuth provider",
    description="""
    Authenticate using OAuth provider (Google, Facebook, Twitter).
    
    **OAuth Flow:**
    1. Frontend redirects user to OAuth provider
    2. User grants permission
    3. Provider redirects back to frontend with authorization code
    4. Frontend sends code to this endpoint
    5. Backend exchanges code for user information
    6. Backend creates/updates user account
    7. Backend returns our authentication tokens
    
    **Account Linking:**
    - If email exists, OAuth is linked to existing account
    - If new email, new account is created
    - Email is automatically verified (provider confirmed it)
    
    **Supported Providers:**
    - google
    - facebook
    - twitter
    """,
    responses={
        200: {"description": "OAuth login successful"},
        400: {"description": "OAuth flow failed or provider not configured"},
    }
)
async def oauth_login(
    provider: str,
    oauth_data: OAuthLoginRequest,
    response: Response,
    session: AsyncSession = Depends(get_db)
):
    """
    Handle OAuth authentication
    
    OAuth is more complex than password auth because it involves three parties:
    1. User (the person logging in)
    2. OAuth provider (Google, Facebook, etc.)
    3. Our application
    
    The "authorization code" flow is used for security:
    - Frontend gets a temporary code
    - Backend exchanges code for tokens (client secret never exposed to frontend)
    - Backend uses tokens to fetch user information
    
    This endpoint should be called AFTER the user has been redirected back
    from the OAuth provider.
    
    Args:
        provider: OAuth provider name (google, facebook, twitter)
        oauth_data: Authorization code and redirect URI
        response: FastAPI response (for cookies)
        session: Database session
    """
    auth_service = AuthService(session)
    
    # Validate provider is in oauth_data (Pydantic should handle this)
    # Service handles the OAuth exchange and user creation/linking
    token_response = await auth_service.oauth_login(oauth_data, response)
    
    return token_response


# ============================================================================
# Logout
# ============================================================================

@router.post(
    "/logout",
    response_model=MessageResponse,
    summary="Logout user",
    description="""
    End user session by clearing authentication cookies.
    
    **For cookie-based auth:**
    - Clears access_token cookie
    - Clears refresh_token cookie
    
    **For token-based clients:**
    - Client should discard tokens
    
    **Note:** Tokens themselves remain valid until expiration.
    For instant revocation, implement token blacklist in Redis.
    """,
    responses={
        200: {"description": "Logged out successfully"},
    }
)
async def logout(response: Response):
    """
    Logout user
    
    In a cookie-based auth system, logout is simple: clear the cookies.
    The tokens themselves remain valid until they expire, but the browser
    won't send them anymore.
    
    For instant token revocation (e.g., when user changes password or
    reports device stolen), you would:
    1. Store token ID in Redis blacklist
    2. Check blacklist in get_current_user dependency
    3. Set Redis expiry to match token expiry
    
    This endpoint doesn't require authentication - anyone can call it.
    It simply clears cookies if they exist.
    
    Args:
        response: FastAPI response (for clearing cookies)
    """
    from app.core.security import security_service
    security_service.clear_auth_cookies(response)
    
    return MessageResponse(message="Successfully logged out")


# ============================================================================
# Refresh Token
# ============================================================================

@router.post(
    "/refresh",
    response_model=TokenResponse,
    summary="Refresh access token",
    description="""
    Get a new access token using a refresh token.
    
    **When to use:**
    - Access token expired (you'll get 401 Unauthorized)
    - Proactive refresh before expiry
    
    **Security:**
    - Only refresh tokens are accepted (not access tokens)
    - New access token inherits permissions from refresh token
    - Refresh token remains valid (not rotated in this implementation)
    
    **Token Rotation (Future Enhancement):**
    For maximum security, implement refresh token rotation:
    - Each refresh returns NEW refresh token
    - Old refresh token is invalidated
    - Limits damage if refresh token is stolen
    """,
    responses={
        200: {"description": "Token refreshed successfully"},
        401: {"description": "Invalid or expired refresh token"},
    }
)
async def refresh_token(
    request: Request,
    response: Response,
    session: AsyncSession = Depends(get_db)
):
    """
    Refresh access token
    
    This endpoint demonstrates token lifecycle management:
    
    1. Access tokens are short-lived (30 minutes) for security
    2. Refresh tokens are long-lived (7 days) for convenience
    3. When access token expires, use refresh token to get new one
    4. This allows users to stay logged in without re-entering password
    
    Implementation note:
    We accept refresh token from cookie OR request body.
    This supports both web browsers (cookies) and mobile apps (manual token management).
    
    Args:
        request: FastAPI request (for reading cookies)
        response: FastAPI response (for setting new cookies)
        session: Database session
    """
    
    
    # Try to get refresh token from cookie first, then request body
    refresh_token = request.cookies.get("access_token_refresh")
    
    if not refresh_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token not provided"
        )
    
    # Decode and validate refresh token
    payload = security_service.decode_token(refresh_token)
    
    if not payload or not security_service.verify_token_type(payload, TokenType.REFRESH):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token"
        )
    
    # Extract user ID
    user_id_str = payload.get("sub")
    if not user_id_str:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload"
        )
    
    # Load user from database
    user_repo = UserRepository(session)
    user = await user_repo.get_by_id(str(user_id_str))
    
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive"
        )
    
    # Generate new access token (refresh token stays the same)
    # user_roles = [ur.role.value for ur in user.user_roles if ur.is_active]
    
    # Get user roles as strings (not enums)
    user_roles = [ur.role for ur in user.user_roles if ur.is_active] 

    token_data = {
        "sub": str(user.id),
        "email": user.email,
        "mobile": user.mobile_number,
        "username": user.username,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "roles": user_roles
    }
    
    new_access_token = security_service.create_access_token(token_data)
    
    # Set new access token in cookie
    response.set_cookie(
        key="access_token",
        value=new_access_token,
        max_age=1800,  # 30 minutes
        httponly=True,
        secure=False,  # Set True in production with HTTPS
        samesite="lax"
    )
    
    return TokenResponse(
        access_token=new_access_token,
        refresh_token=refresh_token,  # Same refresh token
        token_type="bearer",
        expires_in=1800,
        user=UserResponse.model_validate(user)
    )


# ============================================================================
# Email Verification
# ============================================================================

@router.post(
    "/verify-email/request",
    response_model=MessageResponse,
    summary="Request email verification",
    description="""
    Send (or resend) email verification link.
    
    **Use cases:**
    - User didn't receive original verification email
    - Verification link expired (24 hours)
    - User changed email address
    
    **Security:**
    - Always returns success (doesn't reveal if email exists)
    - Rate limited to prevent abuse
    - New token invalidates old one
    """,
    responses={
        200: {"description": "Verification email sent (if account exists)"},
    }
)
async def request_email_verification(
    email_data: EmailVerificationRequest,
    session: AsyncSession = Depends(get_db)
):
    """
    Request email verification
    
    Note: This always returns success, even if the email doesn't exist.
    This is a security best practice to prevent email enumeration.
    
    In production, you would:
    1. Generate verification token
    2. Send email via Celery task (async, doesn't block request)
    3. Email contains link: https://yourapp.com/verify?token=xxx
    
    Args:
        email_data: Email address to verify
        session: Database session
    """
    # TODO: Implement email sending with Celery
    # For now, just return success
    return MessageResponse(
        message="If this email is registered, a verification link has been sent."
    )


@router.post(
    "/verify-email/confirm",
    response_model=MessageResponse,
    summary="Verify email with token",
    description="""
    Confirm email address using verification token.
    
    **Token validation:**
    - Must match token in database
    - Must not be expired (24 hours)
    - Must belong to unverified account
    
    **After verification:**
    - User.is_verified = True
    - Token is cleared from database
    - User may unlock additional features
    """,
    responses={
        200: {"description": "Email verified successfully"},
        400: {"description": "Invalid or expired token"},
    }
)
async def verify_email(
    verification_data: EmailVerificationConfirm,
    session: AsyncSession = Depends(get_db)
):
    """
    Verify email address
    
    This endpoint is called when user clicks the verification link in their email.
    The link looks like: https://yourapp.com/verify?token=abc123
    
    Args:
        verification_data: Verification token from email
        session: Database session
    """
    auth_service = AuthService(session)
    await auth_service.verify_email(verification_data.token)
    
    return MessageResponse(
        message="Email verified successfully! You can now access all features."
    )


# ============================================================================
# Password Reset
# ============================================================================

@router.post(
    "/forgot-password",
    response_model=MessageResponse,
    summary="Request password reset",
    description="""
    Send password reset email.
    
    **Process:**
    1. User enters their email
    2. If account exists, generate reset token
    3. Send email with reset link (expires in 1 hour)
    4. User clicks link, redirected to reset form
    
    **Security:**
    - Always returns success (doesn't reveal if email exists)
    - Token expires in 1 hour
    - One token per user (new request invalidates old token)
    - Rate limited to prevent abuse
    """,
    responses={
        200: {"description": "Reset email sent (if account exists)"},
    }
)
async def forgot_password(
    reset_request: PasswordResetRequest,
    session: AsyncSession = Depends(get_db)
):
    """
    Request password reset
    
    Security note: Always return success, don't reveal if email exists.
    
    In production:
    1. Generate secure random token
    2. Store token in database with expiry
    3. Send email via Celery (async)
    4. Email contains: https://yourapp.com/reset-password?token=xxx
    
    Args:
        reset_request: Email address
        session: Database session
    """
    auth_service = AuthService(session)
    await auth_service.request_password_reset(reset_request.email)
    
    return MessageResponse(
        message="If this email is registered, a password reset link has been sent."
    )


@router.post(
    "/reset-password",
    response_model=MessageResponse,
    summary="Reset password with token",
    description="""
    Set new password using reset token.
    
    **Token validation:**
    - Must match token in database
    - Must not be expired (1 hour)
    - Must belong to active account
    
    **Password requirements:**
    - Minimum 8 characters
    - At least one uppercase letter
    - At least one lowercase letter
    - At least one digit
    
    **After reset:**
    - Password is updated
    - Token is cleared
    - User must log in with new password
    """,
    responses={
        200: {"description": "Password reset successfully"},
        400: {"description": "Invalid or expired token, or weak password"},
    }
)
async def reset_password(
    reset_data: PasswordResetConfirm,
    session: AsyncSession = Depends(get_db)
):
    """
    Reset password using token
    
    This endpoint is called when user submits the password reset form.
    The form is shown after they click the link in the reset email.
    
    Args:
        reset_data: Reset token and new password
        session: Database session
    """
    auth_service = AuthService(session)
    await auth_service.reset_password(reset_data.token, reset_data.new_password)
    
    return MessageResponse(
        message="Password reset successfully! You can now log in with your new password."
    )


# Export router
__all__ = ["router"]