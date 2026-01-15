"""
Base Repository - Abstract Repository Pattern

The Repository Pattern provides a collection-like interface for accessing
domain objects, abstracting the details of database operations.

Benefits:
1. Separation of Concerns: Database logic separated from business logic
2. Testability: Easy to create mock repositories for testing
3. DRY: Common operations (CRUD) defined once, reused everywhere
4. Swappable: Can change database without changing business logic

Design Patterns:
- Repository Pattern: Collection-like interface for data access
- Template Method: Base class defines structure, subclasses fill in details
- Generic Programming: Type hints make the code reusable for any model

SOLID Principles Applied:
- Single Responsibility: Each repository handles one entity
- Open/Closed: Can extend with new methods without modifying base
- Liskov Substitution: All repositories can be used interchangeably
- Dependency Inversion: Services depend on repository abstractions, not concrete implementations
"""
import uuid
from typing import Generic, TypeVar, Type, Optional, List, Dict, Any
from abc import ABC, abstractmethod

from sqlalchemy import select, update, delete, func
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import Select

from app.database.pg_db import Base


# Type variable for generic repository
# This allows us to write one base repository that works with any model
ModelType = TypeVar("ModelType", bound=Base)


class BaseRepository(Generic[ModelType], ABC):
    """
    Abstract Base Repository
    
    This is a generic repository that can work with any SQLAlchemy model.
    It provides common CRUD operations that every repository needs.
    
    Type Parameters:
        ModelType: The SQLAlchemy model this repository manages
    
    Usage:
        class UserRepository(BaseRepository[User]):
            def __init__(self, session: AsyncSession):
                super().__init__(User, session)
    
    The Generic[ModelType] makes this class type-safe - your IDE will
    know that UserRepository.get_by_id() returns a User, not just Any.
    """
    
    def __init__(self, model: Type[ModelType], session: AsyncSession):
        """
        Initialize repository
        
        Args:
            model: The SQLAlchemy model class (e.g., User, Role)
            session: Database session for this repository
        
        Note: Each repository instance is tied to a specific session.
        This allows proper transaction management - all operations in
        one request use the same session/transaction.
        """
        self.model = model
        self.session = session
    
    # ========================================================================
    # Basic CRUD Operations
    # ========================================================================
    
    async def get_by_id(self, id: uuid.UUID) -> Optional[ModelType]:
        """
        Retrieve a single record by ID
        
        Returns None if not found (instead of raising an exception).
        This allows the caller to decide how to handle missing records.
        
        Args:
            id: Primary key value
            
        Returns:
            Model instance or None
        """
        result = await self.session.execute(
            select(self.model).where(self.model.id == id)
        )
        return result.scalar_one_or_none()
    
    async def get_by_ids(self, ids: List[uuid.UUID]) -> List[ModelType]:
        """
        Retrieve multiple records by IDs
        
        Efficiently fetches multiple records in one query.
        
        Args:
            ids: List of primary key values
            
        Returns:
            List of model instances (may be empty)
        """
        result = await self.session.execute(
            select(self.model).where(self.model.id.in_(ids))
        )
        return list(result.scalars().all())
    
    async def get_by_id_role_details(self, id: uuid.UUID) -> Optional[ModelType]:
        """
        Retrieve a single Role Details Record by user ID
        
        Returns None if not found (instead of raising an exception).
        This allows the caller to decide how to handle missing records.
        
        Args:
            id: Primary key value
            
        Returns:
            Model instance or None
        """
        result = await self.session.execute(
            select(self.model)
            .options(selectinload(self.model.user_roles))  # Eager load user_roles
            .where(self.model.id == id)
        )
        first_r = result.scalar_one_or_none()

        # Get user with roles in a single query
        from app.models.models import UserRole, Role
        testresult = await self.session.execute(
            select(self.model, UserRole, Role)
            .join(UserRole, self.model.id == UserRole.user_id)
            .join(Role, UserRole.role_id == Role.id)
            .where(self.model.id == id)
        )
        # print(testresult.scalar_one_or_none())
        secnd_r = testresult.scalar_one_or_none()
        
        # return result.scalar_one_or_none()
        return first_r, secnd_r
    
    async def get_all(
        self,
        skip: int = 0,
        limit: int = 100,
        order_by: Optional[str] = None,
        order_desc: bool = False
    ) -> List[ModelType]:
        """
        Retrieve all records with pagination
        
        Pagination is essential for performance - never load all records
        from a table that might have millions of rows!
        
        Args:
            skip: Number of records to skip (for pagination)
            limit: Maximum number of records to return
            order_by: Field name to order by (e.g., "created_at")
            order_desc: If True, order descending
            
        Returns:
            List of model instances
        """
        query = select(self.model)
        
        # Add ordering if specified
        if order_by and hasattr(self.model, order_by):
            order_column = getattr(self.model, order_by)
            query = query.order_by(
                order_column.desc() if order_desc else order_column
            )
        
        # Add pagination
        query = query.offset(skip).limit(limit)
        
        result = await self.session.execute(query)
        return list(result.scalars().all())
    
    async def count(self, **filters) -> int:
        """
        Count records matching filters
        
        Useful for pagination - tells you how many total results exist.
        
        Args:
            **filters: Column=value pairs to filter by
            
        Returns:
            Count of matching records
            
        Example:
            await user_repo.count(is_active=True, is_verified=True)
        """
        query = select(func.count()).select_from(self.model)
        
        # Apply filters
        for key, value in filters.items():
            if hasattr(self.model, key):
                query = query.where(getattr(self.model, key) == value)
        
        result = await self.session.execute(query)
        return result.scalar_one()
    
    async def create(self, obj: ModelType) -> ModelType:
        """
        Create a new record
        
        Note: This doesn't commit - commit happens at the request level.
        This allows multiple operations in one transaction.
        
        Args:
            obj: Model instance to create
            
        Returns:
            Created model instance with ID populated
        """
        self.session.add(obj)
        await self.session.flush()  # Get ID without committing
        await self.session.refresh(obj)  # Load any database defaults
        return obj
    
    async def create_from_dict(self, data: Dict[str, Any]) -> ModelType:
        """
        Create a new record from a dictionary
        
        Convenience method for creating models from Pydantic schemas.
        
        Args:
            data: Dictionary of field names to values
            
        Returns:
            Created model instance
            
        Example:
            user_data = {"email": "user@example.com", "username": "user"}
            user = await user_repo.create_from_dict(user_data)
        """
        obj = self.model(**data)
        return await self.create(obj)
    
    async def update(
        self,
        obj: ModelType,
        data: Dict[str, Any],
        exclude_unset: bool = True
    ) -> ModelType:
        """
        Update an existing record
        
        Args:
            obj: Model instance to update
            data: Dictionary of fields to update
            exclude_unset: If True, only update fields present in data
                            (allows partial updates)
            
        Returns:
            Updated model instance
            
        Why exclude_unset?
        If the client sends {"email": "new@example.com"}, we only want
        to update email, not reset all other fields to None/defaults.
        """
        for key, value in data.items():
            if exclude_unset and value is None:
                continue  # Skip None values for partial updates
            
            if hasattr(obj, key):
                setattr(obj, key, value)
        
        await self.session.flush()
        await self.session.refresh(obj)
        return obj
    
    async def delete(self, obj: ModelType) -> None:
        """
        Delete a record
        
        This is a HARD delete - the record is permanently removed.
        Consider using soft delete (is_active=False) instead for
        entities that might be referenced by other tables.
        
        Args:
            obj: Model instance to delete
        """
        await self.session.delete(obj)
        await self.session.flush()
    
    async def delete_by_id(self, id: uuid.UUID) -> bool:
        """
        Delete a record by ID
        
        Args:
            id: Primary key value
            
        Returns:
            True if deleted, False if not found
        """
        result = await self.session.execute(
            delete(self.model).where(self.model.id == id)
        )
        await self.session.flush()
        return result.rowcount > 0
    
    # ========================================================================
    # Query Building
    # ========================================================================
    
    def _apply_filters(
        self,
        query: Select,
        filters: Dict[str, Any]
    ) -> Select:
        """
        Apply filters to a query
        
        This is a helper method for building complex queries.
        Subclasses can override to add custom filtering logic.
        
        Args:
            query: SQLAlchemy select query
            filters: Dictionary of field=value filters
            
        Returns:
            Query with filters applied
        """
        for key, value in filters.items():
            if hasattr(self.model, key):
                column = getattr(self.model, key)
                
                # Handle None values
                if value is None:
                    query = query.where(column.is_(None))
                # Handle lists (IN operator)
                elif isinstance(value, list):
                    query = query.where(column.in_(value))
                # Handle equality
                else:
                    query = query.where(column == value)
        
        return query
    
    async def find_one(self, **filters) -> Optional[ModelType]:
        """
        Find a single record matching filters
        
        Args:
            **filters: Column=value pairs
            
        Returns:
            First matching record or None
            
        Example:
            user = await user_repo.find_one(email="user@example.com")
        """
        query = select(self.model)
        query = self._apply_filters(query, filters)
        
        result = await self.session.execute(query)
        return result.scalar_one_or_none()
    
    async def find_all(
        self,
        skip: int = 0,
        limit: int = 100,
        order_by: Optional[str] = None,
        order_desc: bool = False,
        **filters
    ) -> List[ModelType]:
        """
        Find all records matching filters
        
        Args:
            skip: Pagination offset
            limit: Maximum results
            order_by: Field to order by
            order_desc: Descending order if True
            **filters: Column=value pairs
            
        Returns:
            List of matching records
            
        Example:
            active_users = await user_repo.find_all(
                is_active=True,
                order_by="created_at",
                order_desc=True
            )
        """
        query = select(self.model)
        query = self._apply_filters(query, filters)
        
        # Add ordering
        if order_by and hasattr(self.model, order_by):
            order_column = getattr(self.model, order_by)
            query = query.order_by(
                order_column.desc() if order_desc else order_column
            )
        
        # Add pagination
        query = query.offset(skip).limit(limit)
        
        result = await self.session.execute(query)
        return list(result.scalars().all())
    
    async def exists(self, **filters) -> bool:
        """
        Check if any records match filters
        
        More efficient than find_one() when you only need to know
        if something exists, not retrieve it.
        
        Args:
            **filters: Column=value pairs
            
        Returns:
            True if at least one record matches
        """
        query = select(func.count()).select_from(self.model)
        query = self._apply_filters(query, filters)
        
        result = await self.session.execute(query)
        count = result.scalar_one()
        return count > 0
    
    # ========================================================================
    # Bulk Operations
    # ========================================================================
    
    async def bulk_create(self, objects: List[ModelType]) -> List[ModelType]:
        """
        Create multiple records efficiently
        
        More efficient than calling create() in a loop because it
        uses fewer database round trips.
        
        Args:
            objects: List of model instances to create
            
        Returns:
            List of created instances
        """
        self.session.add_all(objects)
        await self.session.flush()
        
        # Refresh all objects to get IDs and defaults
        for obj in objects:
            await self.session.refresh(obj)
        
        return objects
    
    async def bulk_update(
        self,
        updates: List[Dict[str, Any]],
        id_field: str = "id"
    ) -> int:
        """
        Update multiple records efficiently
        
        Args:
            updates: List of dicts with id and fields to update
            id_field: Name of the ID field (usually "id")
            
        Returns:
            Number of records updated
            
        Example:
            await user_repo.bulk_update([
                {"id": 1, "is_active": False},
                {"id": 2, "is_active": False},
            ])
        """
        if not updates:
            return 0
        
        result = await self.session.execute(
            update(self.model),
            updates
        )
        await self.session.flush()
        return result.rowcount


# # Export
# __all__ = ["BaseRepository", "ModelType"]