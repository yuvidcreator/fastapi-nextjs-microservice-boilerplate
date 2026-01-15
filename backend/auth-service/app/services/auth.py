"""
Authentication Service - CORRECTED OAuth Implementation

This version properly uses authlib's built-in OAuth client methods instead
of trying to manually handle OAuth HTTP requests.

Key changes:
1. Uses oauth_client.authorize_access_token() to exchange code for token
2. Uses oauth_client.get() to fetch user info (authlib knows the endpoints)
3. Proper error handling for OAuth failures
"""

from typing import Optional, Dict, Any, Tuple
from datetime import datetime, timedelta
import secrets
import bcrypt
from fastapi import HTTPException, status, Response, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlalchemy import select, and_, or_

from app.core.security import security_service, oauth_service, OAuthProvider
from app.core.config import settings
from app.repositories.user_repository import UserRepository
from app.models.models import User, UserRole, OAuthAccount
from app.models.enums import UserRole as UserRoleEnum
from app.schemas import (
    UserCreate,
    LoginRequest,
    OAuthLoginRequest,
    UserResponse,
    TokenResponse
)


class AuthService:
    """Authentication Service with corrected OAuth implementation"""
    
    def __init__(self, session: AsyncSession):
        self.session = session
        self.user_repo = UserRepository(session)
    
    # ========================================================================
    # Registration (No changes needed)
    # ========================================================================
    
    async def register(
        self,
        user_data: UserCreate,
        default_role: UserRoleEnum = UserRoleEnum.USER.value
    ) -> Tuple[User, str, str]:
        """Register a new user"""
        
        if await self.user_repo.email_exists(user_data.email):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        
        if await self.user_repo.username_exists(user_data.username):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already taken"
            )
        print(user_data)
        password_bytes = user_data.password.encode()

        # if len(password_bytes) > 72:
        #     password_bytes = password_bytes[:72]
        
        hashed_password = bcrypt.hashpw(password_bytes, bcrypt.gensalt()).decode()
        
        user = User(
            email=user_data.email,
            username=user_data.username,
            mobile_number=user_data.mobile_number,
            # hashed_password=security_service.get_password_hash(user_data.password),
            hashed_password=hashed_password,
            first_name=user_data.first_name,
            last_name=user_data.last_name,
            bio=user_data.bio,
            is_active=True,
            is_verified=False,
            is_superuser=False,
        )
        
        user.email_verification_token = secrets.token_urlsafe(32)
        user.email_verification_sent_at = datetime.utcnow()
        
        user = await self.user_repo.create(user)
        
        user_role = UserRole(
            user_id=user.id,
            role=default_role,
            is_active=True
        )
        self.session.add(user_role)
        await self.session.flush()

        # After creating user and role, refresh to load relationships
        await self.session.refresh(user, ["user_roles"])
        
        # Or use explicit loading
        stmt = select(User).where(User.id == user.id).options(selectinload(User.user_roles))
        result = await self.session.execute(stmt)
        user_with_roles = result.scalar_one()
        
        # token_data = {
        #     "sub": str(user.id),
        #     "email": user.email,
        #     "mobile": user.mobile_number,
        #     "username": user.username,
        #     # "roles": [default_role.value]
        #     "roles": [default_role]
        # }
        token_data = {
            "sub": str(user_with_roles.id),
            "email": user_with_roles.email,
            "mobile": user_with_roles.mobile_number,
            "username": user_with_roles.username,
            "roles": [default_role]  # No .value needed
        }
        
        access_token = security_service.create_access_token(token_data)
        refresh_token = security_service.create_refresh_token(token_data)
        
        return user, access_token, refresh_token
    
    # ========================================================================
    # Login (No changes needed)
    # ========================================================================
    
    async def login(
        self,
        login_data: LoginRequest,
        response: Response,
        ip_address: Optional[str] = None
    ) -> TokenResponse:
        """Authenticate user with password"""
        
        user = await self.user_repo.get_by_email_or_username(
            login_data.email_or_username
        )

        # password_bytes = login_data.password.encode()
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email/username or password"
            )
        
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is inactive. Please contact support."
            )
        
        if user.is_locked:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is temporarily locked due to failed login attempts. Try again later."
            )
        
        # if not user.hashed_password:
        #     raise HTTPException(
        #         status_code=status.HTTP_400_BAD_REQUEST,
        #         detail="This account uses social login. Please use Google/Facebook/Twitter to log in."
        #     )

        # if len(password_bytes) > 72:
        #     password_bytes = password_bytes[:72]
        
        # if not bcrypt.checkpw(password_bytes, user.hashed_password.encode()):
        #     raise HTTPException(...)
        
        if not security_service.verify_password(login_data.password, user.hashed_password):
            await self.user_repo.increment_failed_login(user.id)
            await self.session.commit()
            
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email/username or password"
            )
        
        await self.user_repo.update_last_login(user.id, ip_address)
        await self.session.commit()
        self.session.expunge_all()
        
        # user_roles = [ur.role.value for ur in user.user_roles if ur.is_active]
        
        # Get user roles as strings (not enums)
        user_roles = [ur.role for ur in user.user_roles if ur.is_active]  # FIXED: removed .value

        token_data = {
            "sub": str(user.id),
            "email": user.email,
            "mobile": user.mobile_number,
            "username": user.username,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "roles": user_roles
        }
        
        access_token = security_service.create_access_token(token_data)
        refresh_token = security_service.create_refresh_token(token_data)
        
        security_service.set_auth_cookies(response, access_token, refresh_token)
        
        return TokenResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            token_type="bearer",
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            user=UserResponse.model_validate(user)
        )
    
    # ========================================================================
    # OAuth Login - CORRECTED IMPLEMENTATION
    # ========================================================================
    
    async def oauth_login(
        self,
        oauth_data: OAuthLoginRequest,
        response: Response,
        request: Request
    ) -> TokenResponse:
        """
        Authenticate user with OAuth provider - CORRECTED
        
        This implementation properly uses authlib's built-in methods:
        1. authorize_access_token() exchanges code for access token
        2. The client knows the correct API endpoints for each provider
        3. Error handling for OAuth failures
        """
        try:
            # Get the OAuth client for this provider
            oauth_client = oauth_service.get_oauth_client(
                OAuthProvider(oauth_data.provider)
            )
            
            # Exchange authorization code for access token
            # This method does everything:
            # - Makes POST request to provider's token endpoint
            # - Includes client_id, client_secret, and redirect_uri
            # - Returns the token and user info in one call
            token = await oauth_client.authorize_access_token(request)
            
            # Extract user information from the token response
            # Different providers structure this differently:
            # - Google: token['userinfo'] or need to call userinfo endpoint
            # - Facebook: need to make separate API call
            # - Twitter: similar to Google
            
            user_info = None
            
            if oauth_data.provider == "google":
                # Google includes user info in the token response
                user_info = token.get('userinfo')
                if not user_info:
                    # Fallback: fetch from userinfo endpoint
                    resp = await oauth_client.get('userinfo')
                    user_info = resp.json()
            
            elif oauth_data.provider == "facebook":
                # Facebook requires explicit API call
                resp = await oauth_client.get('me?fields=id,name,email')
                user_info = resp.json()
            
            elif oauth_data.provider == "twitter":
                # Twitter v2 API
                resp = await oauth_client.get('users/me?user.fields=profile_image_url')
                user_info = resp.json().get('data', {})
            
            if not user_info or not user_info.get('email'):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Could not retrieve email from OAuth provider. Please ensure email permission is granted."
                )
            
            # Extract standardized user information
            provider_user_id = user_info.get('id') or user_info.get('sub')
            provider_email = user_info.get('email')
            provider_name = user_info.get('name')
            provider_picture = user_info.get('picture') or user_info.get('profile_image_url')
            
            # Find existing user or create new one
            user = await self.user_repo.get_by_oauth(
                oauth_data.provider,
                provider_user_id
            )
            
            if not user:
                # Try to find by email
                user = await self.user_repo.get_by_email(provider_email)
                
                if user:
                    # Link OAuth to existing account
                    await self.user_repo.link_oauth_account(
                        user_id=user.id,
                        provider=oauth_data.provider,
                        provider_user_id=provider_user_id,
                        provider_email=provider_email,
                        provider_name=provider_name,
                        access_token=token.get('access_token'),
                        refresh_token=token.get('refresh_token'),
                        expires_at=datetime.utcnow() + timedelta(
                            seconds=token.get('expires_in', 3600)
                        ) if token.get('expires_in') else None
                    )
                else:
                    # Create new user from OAuth
                    base_username = provider_email.split('@')[0]
                    username = base_username
                    counter = 1
                    
                    while await self.user_repo.username_exists(username):
                        username = f"{base_username}{counter}"
                        counter += 1
                    
                    user = User(
                        email=provider_email,
                        username=username,
                        full_name=provider_name,
                        avatar_url=provider_picture,
                        is_active=True,
                        is_verified=True,  # Email verified by OAuth provider
                        is_superuser=False,
                    )
                    
                    user = await self.user_repo.create(user)
                    
                    # Assign default role
                    user_role = UserRole(
                        user_id=user.id,
                        # role=UserRoleEnum.USER,
                        role=UserRoleEnum.USER.value,  # String
                        is_active=True
                    )
                    self.session.add(user_role)
                    
                    # Link OAuth account
                    await self.user_repo.link_oauth_account(
                        user_id=user.id,
                        provider=oauth_data.provider,
                        provider_user_id=provider_user_id,
                        provider_email=provider_email,
                        provider_name=provider_name,
                        access_token=token.get('access_token'),
                        refresh_token=token.get('refresh_token'),
                        expires_at=datetime.utcnow() + timedelta(
                            seconds=token.get('expires_in', 3600)
                        ) if token.get('expires_in') else None
                    )
            
            # Update last login
            await self.user_repo.update_last_login(user.id)
            await self.session.commit()
            
            # Generate our tokens
            # user_roles = [ur.role.value for ur in user.user_roles if ur.is_active]
            
            # Get user roles as strings (not enums)
            user_roles = [ur.role for ur in user.user_roles if ur.is_active]  # FIXED: removed .value

            token_data = {
                "sub": str(user.id),
                "email": user.email,
                "username": user.username,
                "roles": user_roles
            }
            
            access_token = security_service.create_access_token(token_data)
            refresh_token = security_service.create_refresh_token(token_data)
            
            security_service.set_auth_cookies(response, access_token, refresh_token)
            
            return TokenResponse(
                access_token=access_token,
                refresh_token=refresh_token,
                token_type="bearer",
                expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
                user=UserResponse.model_validate(user)
            )
            
        except HTTPException:
            # Re-raise HTTP exceptions as-is
            raise
        except Exception as e:
            # Log the actual error for debugging
            print(f"OAuth error: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"OAuth authentication failed. Please try again or use email/password login."
            )
    
    # ========================================================================
    # Other methods (No changes needed)
    # ========================================================================
    
    async def logout(self, response: Response) -> Dict[str, str]:
        """Log out user"""
        security_service.clear_auth_cookies(response)
        return {"message": "Successfully logged out"}
    
    async def verify_email(self, token: str) -> User:
        """Verify user's email address"""
        user = await self.user_repo.get_by_email_verification_token(token)
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid verification token"
            )
        
        if user.email_verification_sent_at:
            age = datetime.utcnow() - user.email_verification_sent_at
            if age > timedelta(hours=24):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Verification token expired. Please request a new one."
                )
        
        user.is_verified = True
        user.email_verified_at = datetime.utcnow()
        user.email_verification_token = None
        
        await self.session.commit()
        
        return user
    
    async def request_password_reset(self, email: str) -> None:
        """Request password reset"""
        user = await self.user_repo.get_by_email(email)
        
        if user and user.is_active:
            user.password_reset_token = secrets.token_urlsafe(32)
            user.password_reset_sent_at = datetime.utcnow()
            
            await self.session.commit()
    
    async def reset_password(self, token: str, new_password: str) -> User:
        """Reset password using token"""
        user = await self.user_repo.get_by_password_reset_token(token)
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid reset token"
            )
        
        if user.password_reset_sent_at:
            age = datetime.utcnow() - user.password_reset_sent_at
            if age > timedelta(hours=1):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Reset token expired. Please request a new one."
                )
        
        user.hashed_password = security_service.get_password_hash(new_password)
        user.password_changed_at = datetime.utcnow()
        user.password_reset_token = None
        
        await self.session.commit()
        
        return user

    def hash_password(password: str) -> str:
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


# __all__ = ["AuthService"]