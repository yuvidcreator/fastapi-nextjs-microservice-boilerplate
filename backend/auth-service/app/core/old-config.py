"""
Core Configuration Module - FIXED CORS Origins Parsing

This version properly handles CORS origins from multiple sources:
1. Direct Python list (default in code)
2. Comma-separated string (from .env file)
3. JSON array string (from docker-compose environment)

The key fix is in the field_validator for BACKEND_CORS_ORIGINS.
"""

from functools import lru_cache
from typing import List, Optional, Union
import json

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from dotenv import load_dotenv


load_dotenv()


class DatabaseSettings(BaseSettings):
    """Database configuration"""
    
    DB_USER: str = "admin"
    DB_PASSWORD: str = "admin123"
    DB_HOST: str = "cms-auth-postgres"
    DB_PORT: int = 5432
    DB_NAME: str = "rbac_auth"
    
    @property
    def DATABASE_URL(self) -> str:
        return f"postgresql+asyncpg://{self.DB_USER}:{self.DB_PASSWORD}@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"
    
    DB_POOL_SIZE: int = 20
    DB_MAX_OVERFLOW: int = 40
    DB_POOL_PRE_PING: bool = True
    DB_ECHO: bool = False


class RedisSettings(BaseSettings):
    """Redis configuration"""
    
    REDIS_HOST: str = "cms-redis"
    REDIS_PORT: int = 6379
    REDIS_DB: int = 0
    REDIS_PASSWORD: Optional[str] = "redis123"
    
    @property
    def REDIS_URL(self) -> str:
        if self.REDIS_PASSWORD:
            return f"redis://:{self.REDIS_PASSWORD}@{self.REDIS_HOST}:{self.REDIS_PORT}/{self.REDIS_DB}"
        return f"redis://{self.REDIS_HOST}:{self.REDIS_PORT}/{self.REDIS_DB}"
    
    SESSION_EXPIRE_SECONDS: int = 86400


class SecuritySettings(BaseSettings):
    """Security configuration"""
    
    SECRET_KEY: str = Field(
        default="your-super-secret-key-change-in-production-use-openssl-rand-hex-32",
        description="Secret key for JWT encoding"
    )
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    COOKIE_NAME: str = "access_token"
    COOKIE_HTTPONLY: bool = True
    COOKIE_SECURE: bool = False
    COOKIE_SAMESITE: str = "lax"
    COOKIE_DOMAIN: Optional[str] = None
    COOKIE_MAX_AGE: int = 1800
    
    MIN_PASSWORD_LENGTH: int = 8
    REQUIRE_UPPERCASE: bool = True
    REQUIRE_LOWERCASE: bool = True
    REQUIRE_DIGITS: bool = True
    REQUIRE_SPECIAL_CHARS: bool = False
    
    RATE_LIMIT_PER_MINUTE: int = 60
    
    @field_validator("SECRET_KEY")
    @classmethod
    def validate_secret_key(cls, v: str) -> str:
        if len(v) < 32:
            raise ValueError("SECRET_KEY must be at least 32 characters long")
        return v


class OAuthSettings(BaseSettings):
    """OAuth 2.0 Provider Configuration"""
    
    GOOGLE_CLIENT_ID: Optional[str] = None
    GOOGLE_CLIENT_SECRET: Optional[str] = None
    GOOGLE_REDIRECT_URI: str = "http://localhost:3000/auth/callback/google"
    GOOGLE_SCOPE: str = "openid email profile"
    
    FACEBOOK_CLIENT_ID: Optional[str] = None
    FACEBOOK_CLIENT_SECRET: Optional[str] = None
    FACEBOOK_REDIRECT_URI: str = "http://localhost:3000/auth/callback/facebook"
    FACEBOOK_SCOPE: str = "email public_profile"
    
    TWITTER_CLIENT_ID: Optional[str] = None
    TWITTER_CLIENT_SECRET: Optional[str] = None
    TWITTER_REDIRECT_URI: str = "http://localhost:3000/auth/callback/twitter"
    TWITTER_SCOPE: str = "tweet.read users.read"
    
    @property
    def is_google_enabled(self) -> bool:
        return bool(self.GOOGLE_CLIENT_ID and self.GOOGLE_CLIENT_SECRET)
    
    @property
    def is_facebook_enabled(self) -> bool:
        return bool(self.FACEBOOK_CLIENT_ID and self.FACEBOOK_CLIENT_SECRET)
    
    @property
    def is_twitter_enabled(self) -> bool:
        return bool(self.TWITTER_CLIENT_ID and self.TWITTER_CLIENT_SECRET)


class CORSSettings(BaseSettings):
    """
    CORS configuration - FIXED VERSION
    
    This version handles three different input formats:
    1. Python list: ["http://localhost:3000", "http://localhost:8001"]
    2. Comma-separated string: "http://localhost:3000,http://localhost:8001"
    3. JSON array string: '["http://localhost:3000","http://localhost:8001"]'
    
    The validator intelligently detects which format it received and
    converts it appropriately.
    """
    
    # BACKEND_CORS_ORIGINS: list[str] = [
    #     "http://localhost:3000",
    #     "http://localhost:3001",
    #     "http://localhost:8080",
    #     "http://gateway",
    #     "http://127.0.0.1:3000",
    #     "http://127.0.0.1:8080",
    #     "http://127.0.0.1:3001",
    # ]

    # CORS
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:8000",
        "http://localhost:8001",
        "http://localhost:8080",
    ]
    
    # @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    # @classmethod
    # def assemble_cors_origins(cls, v):
    # # def assemble_cors_origins(cls, v: Union[str, List[str]]):
    #     """
    #     Parse CORS origins from multiple possible formats
        
    #     This validator handles three cases:
        
    #     Case 1: Already a list (from Python default or programmatic setting)
    #     Example: ["http://localhost:3000", "http://localhost:8001"]
    #     Action: Return as-is
        
    #     Case 2: Comma-separated string (from .env file)
    #     Example: "http://localhost:3000,http://localhost:8001"
    #     Action: Split on commas, strip whitespace
        
    #     Case 3: JSON array string (from docker-compose or shell)
    #     Example: '["http://localhost:3000","http://localhost:8001"]'
    #     Action: Parse as JSON, then validate it's a list
        
    #     Args:
    #         v: The value from the environment (could be list or string)
            
    #     Returns:
    #         List[str]: Properly formatted list of CORS origins
            
    #     Raises:
    #         ValueError: If the format is invalid or unparseable
    #     """
    #     # Case 1: Already a list - just return it
    #     if isinstance(v, list):
    #         return v
        
    #     # Case 2 & 3: It's a string, need to parse it
    #     if isinstance(v, str):
    #         # Remove any surrounding whitespace
    #         v = v.strip()
            
    #         # Check if it looks like JSON (starts with [ and ends with ])
    #         if v.startswith('[') and v.endswith(']'):
    #             try:
    #                 # Try to parse as JSON
    #                 parsed = json.loads(v)
                    
    #                 # Verify it's actually a list
    #                 if not isinstance(parsed, list):
    #                     raise ValueError(
    #                         f"BACKEND_CORS_ORIGINS JSON must be an array, got {type(parsed).__name__}"
    #                     )
                    
    #                 # Verify all items are strings
    #                 if not all(isinstance(item, str) for item in parsed):
    #                     raise ValueError(
    #                         "BACKEND_CORS_ORIGINS must contain only strings"
    #                     )
                    
    #                 return parsed
                    
    #             except json.JSONDecodeError as e:
    #                 # JSON parsing failed
    #                 raise ValueError(
    #                     f"BACKEND_CORS_ORIGINS looks like JSON but failed to parse: {e}"
    #                 )
            
    #         # Not JSON format, treat as comma-separated string
    #         # Split on commas and strip whitespace from each origin
    #         origins = [origin.strip() for origin in v.split(",")]
            
    #         # Filter out empty strings (in case of trailing commas)
    #         origins = [origin for origin in origins if origin]
            
    #         if not origins:
    #             raise ValueError(
    #                 "BACKEND_CORS_ORIGINS cannot be empty"
    #             )
            
    #         return origins
        
    #     # Unexpected type
    #     raise ValueError(
    #         f"BACKEND_CORS_ORIGINS must be a list or string, got {type(v).__name__}"
    #     )
    
    @field_validator('BACKEND_CORS_ORIGINS', mode='before')
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        """Parse CORS origins from string or list"""
        if isinstance(v, str):
            try:
                # Try to parse as JSON
                parsed = json.loads(v)
                if isinstance(parsed, list):
                    return parsed
                return [v]
            except (json.JSONDecodeError, ValueError):
                # If not valid JSON, treat as comma-separated or single value
                if ',' in v:
                    return [origin.strip() for origin in v.split(',')]
                return [v]
        return v
    
    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    def split_cors(cls, v):
        if isinstance(v, str):
            return [i.strip() for i in v.split(",") if i.strip()]
        return v


class Settings(
    DatabaseSettings,
    RedisSettings, 
    SecuritySettings,
    OAuthSettings,
    CORSSettings,
    BaseSettings
):
    """Main Settings Class"""
    
    APP_NAME: str = "FastAPI Next.js RBAC Auth"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    API_V1_PREFIX: str = "/api/v1"
    
    ENVIRONMENT: str = Field(default="development", description="Environment: development, staging, production")
    
    CELERY_BROKER_URL: str = "redis://:redis123@cms-redis/1"
    CELERY_RESULT_BACKEND: str = "redis://:redis123@cms-redis/2"
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )
    
    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"
    
    @property
    def is_development(self) -> bool:
        return self.ENVIRONMENT == "development"


@lru_cache()
def get_settings() -> Settings:
    """Singleton Factory Function"""
    return Settings()


old_settings = get_settings()