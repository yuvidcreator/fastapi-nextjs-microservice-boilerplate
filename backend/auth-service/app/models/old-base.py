import uuid
import re
from datetime import datetime
from typing import Any
from sqlalchemy.types import TypeDecorator, CHAR
from sqlalchemy.orm import DeclarativeBase, declared_attr, Mapped, mapped_column
from sqlalchemy import MetaData, DateTime, func, String, Boolean, Text, ForeignKey
from app.core.config import settings

# Naming convention for constraints (improves Alembic migrations)
# This ensures consistent naming across different databases
NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",           # Index
    "uq": "uq_%(table_name)s_%(column_0_name)s",  # Unique constraint
    "ck": "ck_%(table_name)s_%(constraint_name)s",  # Check constraint
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",  # Foreign key
    "pk": "pk_%(table_name)s"                # Primary key
}

metadata = MetaData(naming_convention=NAMING_CONVENTION)


class UUIDString(TypeDecorator):
    """Store UUID as string (36 characters) in the database."""
    # impl = CHAR(36)
    impl = String(36)
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return value
        if isinstance(value, uuid.UUID):
            return str(value)
        # else:
        #     return value  # Assume it's already a string
        return str(uuid.UUID(value))  # This will raise if value is not a valid UUID string

    def process_result_value(self, value, dialect):
        if value is None:
            return value
        
        # Convert string to UUID object
        return uuid.UUID(value)


class Base(DeclarativeBase):
    """
    Base class for all ORM models
    
    Provides:
    - Automatic table name generation (snake_case from class name)
    - Shared metadata with naming conventions
    - Foundation for model mixins
    """
    
    metadata = metadata
    
    @declared_attr.directive
    def __tablename__(cls) -> str:
        """
        Auto-generate table names from class names
        Example: UserRole -> user_role
        
        This follows the DRY principle - no need to specify table names manually
        """
        # Convert CamelCase to snake_case
        name = re.sub('(.)([A-Z][a-z]+)', r'\1_\2', cls.__name__)
        return re.sub('([a-z0-9])([A-Z])', r'\1_\2', name).lower()
    
    # Common columns for all models
    id: Mapped[uuid.UUID] = mapped_column(
        UUIDString(), 
        primary_key=True, 
        index=True,
        default=lambda: str(uuid.uuid4())
    )

    # ========================================================================
    # Audit Timestamps
    # ========================================================================
    
    # created_at: Mapped[datetime] = mapped_column(
    #     DateTime,
    #     default=datetime.utcnow,
    #     nullable=False,
    #     comment="Account creation timestamp"
    # )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), 
        server_default=func.now(),
        nullable=False
    )
    
    # updated_at: Mapped[datetime] = mapped_column(
    #     DateTime,
    #     default=datetime.utcnow,
    #     onupdate=datetime.utcnow,
    #     nullable=False,
    #     comment="Last update timestamp"
    # )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), 
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )

    def to_dict(self) -> dict[str, Any]:
        """Convert model instance to dictionary"""
        return {
            column.name: getattr(self, column.name)
            for column in self.__table__.columns
        }
    
    def __repr__(self) -> str:
        """String representation of model"""
        return f"<{self.__class__.__name__}(id={self.id})>"
    

