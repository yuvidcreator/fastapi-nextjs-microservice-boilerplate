"""
Core Configuration Module - Multi-Environment Database Setup

This version supports:
1. docker (default): PostgreSQL in Docker container
2. local: SQLite for local development/testing
3. staging/production: PostgreSQL with production settings
"""

from functools import lru_cache
from typing import List, Optional, Union, Dict, Any
import json
import os

from pydantic import Field, field_validator, computed_field
from pydantic_settings import BaseSettings, SettingsConfigDict

from dotenv import load_dotenv

load_dotenv()


class DatabaseSettings(BaseSettings):
    """
    Database configuration for multiple environments
    
    Supported environments:
    - docker: PostgreSQL in Docker (default)
    - local: SQLite for local development
    - staging/production: PostgreSQL with production settings
    """
    
    # Environment
    ENVIRONMENT: str = Field(default=os.getenv("ENVIRONMENT"), description="Environment: local, development, staging, production")
    
    # PostgreSQL settings (used for docker/production)
    DB_USER: str = "admin"
    DB_PASSWORD: str = "admin123"
    DB_HOST: str = "cms-auth-postgres"
    DB_PORT: int = 5432
    DB_NAME: str = "rbac_auth"
    
    # SQLite settings (used for local)
    SQLITE_DB_PATH: str = "local.db"
    SQLITE_CONNECTION_TIMEOUT: int = 30
    SQLITE_CHECK_SAME_THREAD: bool = False
    
    # Common database settings
    DB_POOL_SIZE: int = 20
    DB_MAX_OVERFLOW: int = 40
    DB_POOL_PRE_PING: bool = True
    DB_ECHO: bool = True
    DB_ECHO_POOL: bool = False
    DB_POOL_RECYCLE: int = 3600
    
    @computed_field
    @property
    def DATABASE_URL(self) -> str:
        """Generate appropriate database URL based on environment"""
        if self.ENVIRONMENT == "local":
            # SQLite for local development
            return f"sqlite+aiosqlite:///{self.SQLITE_DB_PATH}"
        else:
            # PostgreSQL for docker/staging/production
            return f"postgresql+asyncpg://{self.DB_USER}:{self.DB_PASSWORD}@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"
    
    @computed_field
    @property
    def DATABASE_CONFIG(self) -> Dict[str, Any]:
        """Get database configuration for SQLAlchemy"""
        config = {
            "pool_size": self.DB_POOL_SIZE,
            "max_overflow": self.DB_MAX_OVERFLOW,
            "pool_pre_ping": self.DB_POOL_PRE_PING,
            "echo": self.DB_ECHO,
            "echo_pool": self.DB_ECHO_POOL,
            "pool_recycle": self.DB_POOL_RECYCLE,
        }
        
        # Add SQLite-specific config for local environment
        if self.ENVIRONMENT == "local":
            config.update({
                "connect_args": {
                    "timeout": self.SQLITE_CONNECTION_TIMEOUT,
                    "check_same_thread": self.SQLITE_CHECK_SAME_THREAD,
                }
            })
        
        return config
    
    @field_validator("ENVIRONMENT")
    @classmethod
    def validate_environment(cls, v: str) -> str:
        """Validate environment value"""
        allowed = ["local", "development", "staging", "production"]
        if v not in allowed:
            raise ValueError(f"ENVIRONMENT must be one of {allowed}")
        return v
    
    @field_validator("SQLITE_DB_PATH", mode="after")
    @classmethod
    def resolve_sqlite_path(cls, v: str, info) -> str:
        """Resolve SQLite database path relative to project root"""
        # If it's already an absolute path, use as-is
        if os.path.isabs(v):
            return v
        
        # Get environment from validation info
        environment = info.data.get("ENVIRONMENT", "docker")
        
        # Only resolve path for local environment
        if environment == "local":
            # Try to get project root from various sources
            project_root = os.getenv("PROJECT_ROOT", os.getcwd())
            
            # Handle nested structure (auth-service directory)
            if "auth-service" in project_root:
                # We're already in auth-service directory
                return os.path.join(project_root, v)
            else:
                # We're in project root, go into auth-service
                return os.path.join(project_root, "auth-service", v)
        
        return v


class RedisSettings(BaseSettings):
    """Redis configuration"""
    
    REDIS_HOST: str = "cms-redis"
    REDIS_PORT: int = 6379
    REDIS_DB: int = 0
    REDIS_PASSWORD: Optional[str] = "redis123"
    
    @computed_field
    @property
    def REDIS_URL(self) -> str:
        if self.REDIS_PASSWORD:
            return f"redis://:{self.REDIS_PASSWORD}@{self.REDIS_HOST}:{self.REDIS_PORT}/{self.REDIS_DB}"
        return f"redis://{self.REDIS_HOST}:{self.REDIS_PORT}/{self.REDIS_DB}"
    
    SESSION_EXPIRE_SECONDS: int = 86400
    
    # Redis settings for local environment (mock or disable)
    USE_REDIS_MOCK: bool = False
    REDIS_MOCK_HOST: str = "localhost"
    REDIS_MOCK_PORT: int = 6379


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


class Settings(
    DatabaseSettings,
    RedisSettings, 
    SecuritySettings,
    OAuthSettings,
    BaseSettings
):
    """Main Settings Class"""
    
    APP_NAME: str = "FastAPI Next.js RBAC Auth"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    ROOT_PATH: str = "/auth-service"
    API_V1_PREFIX: str = "/api/v1"
    PROXY_PORT: str = "8001"

    AUTO_CREATE_TABLES: bool = False  # Disable auto table creation
    
    # CORS configuration
    BACKEND_CORS_ORIGINS: Union[str, List[str]] = Field(
        default=[
            "http://localhost:3000",
            "http://localhost:3001",
            "http://localhost:4000",
            "http://localhost:4001",
            "http://localhost:8080",
            "http://gateway",
            "http://127.0.0.1:3000",
            "http://127.0.0.1:8080",
            "http://127.0.0.1:3001",
        ],
        description="CORS origins. Can be a comma-separated string or JSON array"
    )
    
    # Celery settings (can be disabled for local)
    CELERY_BROKER_URL: str = "redis://:redis123@cms-redis/1"
    CELERY_RESULT_BACKEND: str = "redis://:redis123@cms-redis/2"
    
    # Development settings
    AUTO_MIGRATE: bool = True
    CREATE_DEFAULT_DATA: bool = True
    LOG_LEVEL: str = "INFO"
    LOG_SQL_QUERIES: bool = False
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )
    
    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v):
        if isinstance(v, list):
            return v
        
        if isinstance(v, str):
            v = v.strip()
            
            if not v:
                return []
            
            if v.startswith('[') and v.endswith(']'):
                try:
                    return json.loads(v)
                except json.JSONDecodeError:
                    pass
            
            origins = [origin.strip() for origin in v.split(",")]
            return [origin for origin in origins if origin]
        
        return v
    
    @field_validator("DEBUG", mode="before")
    @classmethod
    def set_debug_based_on_environment(cls, v, info):
        """Automatically set DEBUG based on environment if not explicitly set"""
        if v is None:
            environment = info.data.get("ENVIRONMENT", "docker")
            return environment in ["local", "development"]
        return v
    
    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"
    
    @property
    def is_development(self) -> bool:
        return self.ENVIRONMENT in ["local", "development"]
    
    @property
    def is_docker(self) -> bool:
        return self.ENVIRONMENT == "docker"
    
    @property
    def is_local(self) -> bool:
        return self.ENVIRONMENT == "local"
    
    @property
    def should_use_sqlite(self) -> bool:
        """Check if we should use SQLite"""
        return self.ENVIRONMENT == "local"
    
    @property
    def should_use_postgresql(self) -> bool:
        """Check if we should use PostgreSQL"""
        return self.ENVIRONMENT in ["development", "staging", "production"]
    
    @property
    def should_create_tables(self) -> bool:
        """Only create tables in development if explicitly enabled"""
        # return self.is_development and self.AUTO_CREATE_TABLES
        return self.ENVIRONMENT in ["local", "development", "staging"] and self.AUTO_CREATE_TABLES


@lru_cache()
def get_settings() -> Settings:
    """Singleton Factory Function"""
    return Settings()


settings = get_settings()