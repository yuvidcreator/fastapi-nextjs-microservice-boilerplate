# In your schemas/base.py file
from typing import Generic, TypeVar, List
from pydantic import BaseModel
from pydantic.generics import GenericModel
from typing import Optional, List

# Generic type for the items in the paginated response
M = TypeVar('M')

class PaginatedResponse(GenericModel, Generic[M]):
    """Generic model for a paginated API response."""
    items: List[M]
    total: int
    page: int
    limit: int
    pages: int


class RoleBase(BaseModel):
    name: str
    display_name: str
    description: Optional[str] = None
    is_active: bool = True