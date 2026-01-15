"""
RBAC Enums - Roles and Permissions

This module defines the role and permission hierarchy for our RBAC system.

Design Philosophy:
- Granular permissions: Break down actions into smallest units
- Role-based grouping: Roles are collections of permissions
- Extensible: Easy to add new roles/permissions without code changes
- Type-safe: Using enums prevents typos and enables IDE autocomplete

RBAC Hierarchy:
- Permissions: Specific actions (e.g., "users:create", "posts:delete")
- Roles: Collections of permissions (e.g., Admin has all permissions)
- Users: Assigned one or more roles

The format "resource:action" makes it clear what each permission controls.
"""

from enum import Enum, unique
from typing import Dict, List, Set


# ============================================================================
# Permission Enums
# ============================================================================

@unique
class SystemPermission(str, Enum):
    """
    System-level permissions
    
    These control access to system administration functions.
    Only the highest-level admins should have these.
    """
    # System monitoring and health
    VIEW_SYSTEM_HEALTH = "system:view_health"
    VIEW_SYSTEM_METRICS = "system:view_metrics"
    MANAGE_SYSTEM_CONFIG = "system:manage_config"
    
    # System maintenance
    PERFORM_SYSTEM_BACKUP = "system:backup"
    PERFORM_SYSTEM_RESTORE = "system:restore"
    VIEW_SYSTEM_LOGS = "system:view_logs"


@unique
class UserPermission(str, Enum):
    """
    User management permissions
    
    Following the principle of least privilege, we separate
    different user operations into distinct permissions.
    """
    # Read operations (least privileged)
    VIEW_USERS = "users:view"              # List/search users
    VIEW_USER_DETAILS = "users:view_details"  # View individual user
    
    # Write operations (more privileged)
    CREATE_USER = "users:create"           # Create new users
    UPDATE_USER = "users:update"           # Update user info
    DELETE_USER = "users:delete"           # Delete users
    
    # Advanced operations (most privileged)
    ASSIGN_ROLES = "users:assign_roles"    # Change user roles
    DEACTIVATE_USER = "users:deactivate"   # Deactivate user accounts
    IMPERSONATE_USER = "users:impersonate"  # Login as another user (audit)


@unique
class RolePermission(str, Enum):
    """
    Role management permissions
    
    Controls who can create and modify roles (meta-permissions).
    """
    VIEW_ROLES = "roles:view"
    CREATE_ROLE = "roles:create"
    UPDATE_ROLE = "roles:update"
    DELETE_ROLE = "roles:delete"
    ASSIGN_PERMISSIONS = "roles:assign_permissions"


@unique
class ContentPermission(str, Enum):
    """
    Content management permissions
    
    Example permissions for managing content in your application.
    Customize these based on your specific business needs.
    """
    # Posts/Articles
    VIEW_CONTENT = "content:view"
    CREATE_CONTENT = "content:create"
    UPDATE_CONTENT = "content:update"
    DELETE_CONTENT = "content:delete"
    PUBLISH_CONTENT = "content:publish"
    
    # Comments
    VIEW_COMMENTS = "comments:view"
    CREATE_COMMENT = "comments:create"
    UPDATE_COMMENT = "comments:update"
    DELETE_COMMENT = "comments:delete"
    MODERATE_COMMENTS = "comments:moderate"


@unique
class AnalyticsPermission(str, Enum):
    """
    Analytics and reporting permissions
    
    Separate permissions for different levels of analytics access.
    """
    VIEW_BASIC_ANALYTICS = "analytics:view_basic"
    VIEW_DETAILED_ANALYTICS = "analytics:view_detailed"
    EXPORT_ANALYTICS = "analytics:export"
    VIEW_USER_ANALYTICS = "analytics:view_users"  # May contain PII


# ============================================================================
# Role Enums
# ============================================================================

@unique
class UserRole(str, Enum):
    """
    User Roles
    
    Roles are predefined collections of permissions. This approach
    (predefined roles) is easier to manage than pure permission-based
    systems, while still being flexible.
    
    Role Hierarchy (from least to most privileged):
    1. GUEST: Read-only access to public content
    2. USER: Basic authenticated user
    3. MODERATOR: Can moderate user-generated content
    4. EDITOR: Can create and manage content
    5. ADMIN: Full system access
    6. SUPER_ADMIN: System-level access, can't be restricted
    """
    
    GUEST = "guest"          # Unauthenticated or limited access users
    USER = "user"            # Standard authenticated user
    MODERATOR = "moderator"  # Can moderate content and users
    EDITOR = "editor"        # Can create and manage content
    ADMIN = "admin"          # Full application access
    SUPER_ADMIN = "super_admin"  # System administrator, unrestricted


# ============================================================================
# Role to Permission Mapping
# ============================================================================

"""
Role Permission Matrix

This dictionary maps each role to its permissions. When you assign
a role to a user, they automatically get all these permissions.
"""

# First, define direct permissions for each role without inheritance
_ROLE_DIRECT_PERMISSIONS: Dict[UserRole, List[str]] = {
    # Guest: Can only view public content
    UserRole.GUEST: [
        ContentPermission.VIEW_CONTENT.value,
        ContentPermission.VIEW_COMMENTS.value,
    ],
    
    # User: Basic authenticated user (only NEW permissions, not including GUEST)
    UserRole.USER: [
        # Own profile management
        UserPermission.VIEW_USER_DETAILS.value,
        UserPermission.UPDATE_USER.value,
        
        # Content creation
        ContentPermission.CREATE_CONTENT.value,
        ContentPermission.UPDATE_CONTENT.value,
        ContentPermission.CREATE_COMMENT.value,
        ContentPermission.UPDATE_COMMENT.value,
        
        # Basic analytics
        AnalyticsPermission.VIEW_BASIC_ANALYTICS.value,
    ],
    
    # Moderator: Can moderate user content (only NEW permissions)
    UserRole.MODERATOR: [
        # User moderation
        UserPermission.VIEW_USERS.value,
        UserPermission.DEACTIVATE_USER.value,
        
        # Content moderation
        ContentPermission.DELETE_CONTENT.value,
        ContentPermission.DELETE_COMMENT.value,
        ContentPermission.MODERATE_COMMENTS.value,
        
        # View system logs for moderation
        SystemPermission.VIEW_SYSTEM_LOGS.value,
    ],
    
    # Editor: Can create and manage all content (only NEW permissions)
    UserRole.EDITOR: [
        # Advanced content management
        ContentPermission.PUBLISH_CONTENT.value,
        
        # Detailed analytics
        AnalyticsPermission.VIEW_DETAILED_ANALYTICS.value,
        AnalyticsPermission.EXPORT_ANALYTICS.value,
    ],
    
    # Admin: Full application access (only NEW permissions)
    UserRole.ADMIN: [
        # User management
        UserPermission.CREATE_USER.value,
        UserPermission.DELETE_USER.value,
        UserPermission.ASSIGN_ROLES.value,
        
        # Role management
        RolePermission.VIEW_ROLES.value,
        RolePermission.ASSIGN_PERMISSIONS.value,
        
        # System monitoring
        SystemPermission.VIEW_SYSTEM_HEALTH.value,
        SystemPermission.VIEW_SYSTEM_METRICS.value,
        SystemPermission.MANAGE_SYSTEM_CONFIG.value,
        SystemPermission.PERFORM_SYSTEM_BACKUP.value,
        SystemPermission.PERFORM_SYSTEM_RESTORE.value,
        
        # Advanced analytics
        AnalyticsPermission.VIEW_USER_ANALYTICS.value,
    ],
    
    # Super Admin: Unrestricted system access (all permissions)
    UserRole.SUPER_ADMIN: [
        # All permissions - collect all unique permissions from all enums
        *[p.value for p in SystemPermission],
        *[p.value for p in UserPermission],
        *[p.value for p in RolePermission],
        *[p.value for p in ContentPermission],
        *[p.value for p in AnalyticsPermission],
    ],
}

# Now build the complete permissions with inheritance
ROLE_PERMISSIONS: Dict[UserRole, List[str]] = {}

# Helper function to build permissions with inheritance
def _build_role_permissions() -> Dict[UserRole, List[str]]:
    """Build role permissions with proper inheritance."""
    result = {}
    
    # Get all roles in hierarchy order
    roles_in_order = [
        UserRole.GUEST,
        UserRole.USER, 
        UserRole.MODERATOR,
        UserRole.EDITOR,
        UserRole.ADMIN,
        UserRole.SUPER_ADMIN
    ]
    
    for i, role in enumerate(roles_in_order):
        if role == UserRole.GUEST:
            # Base role - just use its direct permissions
            result[role] = _ROLE_DIRECT_PERMISSIONS[role][:]
        elif role == UserRole.SUPER_ADMIN:
            # Super admin gets all permissions
            result[role] = _ROLE_DIRECT_PERMISSIONS[role][:]
        else:
            # For other roles, inherit from previous role + add own permissions
            previous_role = roles_in_order[i - 1]
            # Combine previous role's permissions with current role's direct permissions
            result[role] = result[previous_role] + _ROLE_DIRECT_PERMISSIONS[role]
    
    return result

# Initialize the ROLE_PERMISSIONS dictionary
ROLE_PERMISSIONS = _build_role_permissions()


# ============================================================================
# Helper Functions
# ============================================================================

def get_role_permissions(role: UserRole) -> List[str]:
    """
    Get all permissions for a role
    
    Args:
        role: The user role
        
    Returns:
        List of permission strings
    """
    return ROLE_PERMISSIONS.get(role, []).copy()  # Return a copy to prevent mutation


def get_permissions_for_roles(roles: List[UserRole]) -> Set[str]:
    """
    Get combined permissions for multiple roles
    
    If a user has multiple roles, they get the union of all permissions.
    This is more flexible than single-role systems.
    
    Args:
        roles: List of user roles
        
    Returns:
        Set of unique permission strings
    """
    permissions = set()
    for role in roles:
        permissions.update(get_role_permissions(role))
    return permissions


def has_permission(user_roles: List[UserRole], required_permission: str) -> bool:
    """
    Check if any of the user's roles grants the required permission
    
    Args:
        user_roles: List of roles assigned to user
        required_permission: Permission string to check
        
    Returns:
        bool: True if user has permission
    """
    user_permissions = get_permissions_for_roles(user_roles)
    return required_permission in user_permissions


def is_super_admin(user_roles: List[UserRole]) -> bool:
    """
    Check if user has super admin role
    
    Super admins bypass all permission checks.
    """
    return UserRole.SUPER_ADMIN in user_roles


def get_role_hierarchy() -> List[UserRole]:
    """
    Get the role hierarchy in order of increasing privilege
    
    Returns:
        List of roles from least to most privileged
    """
    return [
        UserRole.GUEST,
        UserRole.USER,
        UserRole.MODERATOR,
        UserRole.EDITOR,
        UserRole.ADMIN,
        UserRole.SUPER_ADMIN
    ]


# # Optional: Export for easy import
# __all__ = [
#     # Enums
#     "SystemPermission",
#     "UserPermission",
#     "RolePermission",
#     "ContentPermission",
#     "AnalyticsPermission",
#     "UserRole",
    
#     # Constants
#     "ROLE_PERMISSIONS",
    
#     # Helper functions
#     "get_role_permissions",
#     "get_permissions_for_roles",
#     "has_permission",
#     "is_super_admin",
#     "get_role_hierarchy",
# ]