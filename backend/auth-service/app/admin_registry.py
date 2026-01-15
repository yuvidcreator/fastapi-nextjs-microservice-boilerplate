"""
Admin Registry - Django-like Model Auto-Discovery

This module provides automatic model discovery and registration for your
admin panel, just like Django's admin.site.register() system.

How it works:
1. Scans all your SQLAlchemy models
2. Auto-generates CRUD endpoints for each model
3. Creates permissions for each model's actions
4. Provides metadata for the admin panel UI

When you add a new model to your codebase, it automatically appears in
the admin panel with full CRUD capabilities. The superadmin can then
customize the permissions through the UI.
"""

import inspect
from typing import Dict, List, Type, Any, Optional, Set
from datetime import datetime
from sqlalchemy import inspect as sa_inspect
from sqlalchemy.ext.declarative import DeclarativeMeta

from app.models.base import Base
from app.models.models import User, Role, Permission, UserRole, RolePermission, OAuthAccount


class ModelAdmin:
    """
    Model Admin Configuration
    
    This class defines how a model appears and behaves in the admin panel.
    Think of it like Django's ModelAdmin class.
    
    You can customize this per model to control:
    - Which fields are displayed in list view
    - Which fields are editable
    - Which fields are searchable
    - Field ordering
    - Custom actions
    """
    
    # Display configuration
    list_display: List[str] = []  # Fields to show in list view
    list_filter: List[str] = []   # Fields for filtering
    search_fields: List[str] = []  # Fields for search
    ordering: List[str] = []       # Default ordering
    
    # Edit configuration
    readonly_fields: List[str] = []  # Read-only fields
    exclude: List[str] = []          # Fields to hide
    
    # Permissions
    has_add_permission: bool = True
    has_change_permission: bool = True
    has_delete_permission: bool = True
    has_view_permission: bool = True
    
    def __init__(self, model: Type[Base]):
        """
        Initialize model admin
        
        Args:
            model: SQLAlchemy model class
        """
        self.model = model
        self.model_name = model.__name__
        
        # Auto-populate configurations if not set
        if not self.list_display:
            self.list_display = self._get_default_list_display()
        
        if not self.search_fields:
            self.search_fields = self._get_searchable_fields()
    
    def _get_default_list_display(self) -> List[str]:
        """
        Get default fields to display in list view
        
        Shows: id, name/title/email (if exists), created_at, is_active
        """
        mapper = sa_inspect(self.model)
        fields = ['id']
        
        # Add name-like fields
        for col_name in ['name', 'title', 'email', 'username', 'display_name']:
            if col_name in mapper.columns:
                fields.append(col_name)
                break
        
        # Add common fields if they exist
        for col_name in ['is_active', 'created_at']:
            if col_name in mapper.columns:
                fields.append(col_name)
        
        return fields
    
    def _get_searchable_fields(self) -> List[str]:
        """
        Get fields that should be searchable
        
        Includes: text fields, varchar fields
        """
        mapper = sa_inspect(self.model)
        searchable = []
        
        for col in mapper.columns:
            # Search text and varchar fields
            if hasattr(col.type, 'python_type'):
                if col.type.python_type == str and col.name not in ['hashed_password', 'password']:
                    searchable.append(col.name)
        
        return searchable
    
    def get_model_permissions(self) -> List[str]:
        """
        Generate standard CRUD permissions for this model
        
        Returns list like:
        ["users:view", "users:create", "users:update", "users:delete"]
        """
        resource = self.model_name.lower()
        permissions = []
        
        if self.has_view_permission:
            permissions.append(f"{resource}:view")
        if self.has_add_permission:
            permissions.append(f"{resource}:create")
        if self.has_change_permission:
            permissions.append(f"{resource}:update")
        if self.has_delete_permission:
            permissions.append(f"{resource}:delete")
        
        return permissions
    
    def get_list_display_fields(self) -> List[Dict[str, Any]]:
        """
        Get field metadata for list display
        
        Returns field information for rendering in admin UI
        """
        mapper = sa_inspect(self.model)
        fields = []
        
        for field_name in self.list_display:
            if field_name in mapper.columns:
                col = mapper.columns[field_name]
                fields.append({
                    'name': field_name,
                    'label': field_name.replace('_', ' ').title(),
                    'type': col.type.python_type.__name__,
                    'nullable': col.nullable,
                    'primary_key': col.primary_key
                })
        
        return fields
    
    def get_form_fields(self) -> List[Dict[str, Any]]:
        """
        Get field metadata for create/edit forms
        
        Returns field information for rendering forms in admin UI
        """
        mapper = sa_inspect(self.model)
        fields = []
        
        for col_name, col in mapper.columns.items():
            # Skip excluded fields
            if col_name in self.exclude:
                continue
            
            # Skip auto-generated fields
            if col.primary_key or col.server_default:
                continue
            
            # Skip password fields (use special password input)
            if 'password' in col_name.lower():
                continue
            
            field_info = {
                'name': col_name,
                'label': col_name.replace('_', ' ').title(),
                'type': self._get_field_type(col),
                'required': not col.nullable,
                'readonly': col_name in self.readonly_fields,
                'max_length': getattr(col.type, 'length', None)
            }
            
            fields.append(field_info)
        
        return fields
    
    def _get_field_type(self, col) -> str:
        """
        Map SQLAlchemy column type to form field type
        
        Returns: 'text', 'textarea', 'number', 'date', 'datetime', 'boolean', etc.
        """
        type_mapping = {
            'String': 'text',
            'Text': 'textarea',
            'Integer': 'number',
            'Float': 'number',
            'Boolean': 'checkbox',
            'DateTime': 'datetime',
            'Date': 'date',
            'Time': 'time',
            'UUID': 'text'
        }
        
        col_type = col.type.__class__.__name__
        return type_mapping.get(col_type, 'text')


class AdminRegistry:
    """
    Admin Registry - Central Model Registration System
    
    This is like Django's admin.site. It keeps track of all models
    that should appear in the admin panel and their configurations.
    
    Usage:
        from app.admin_registry import admin_registry
        
        # Auto-register all models
        admin_registry.autodiscover()
        
        # Or register specific model with custom admin
        class CustomUserAdmin(ModelAdmin):
            list_display = ['email', 'username', 'is_active']
        
        admin_registry.register(User, CustomUserAdmin)
    """
    
    def __init__(self):
        """Initialize empty registry"""
        self._registry: Dict[str, ModelAdmin] = {}
        self._models_by_service: Dict[str, List[str]] = {}
    
    def register(
        self,
        model: Type[Base],
        admin_class: Optional[Type[ModelAdmin]] = None,
        service_name: str = "auth-service"
    ):
        """
        Register a model with the admin panel
        
        Args:
            model: SQLAlchemy model class
            admin_class: Custom ModelAdmin class (optional)
            service_name: Which microservice this model belongs to
        """
        model_name = model.__name__
        
        # Create admin instance
        if admin_class:
            admin = admin_class(model)
        else:
            admin = ModelAdmin(model)
        
        # Register
        self._registry[model_name] = admin
        
        # Track by service
        if service_name not in self._models_by_service:
            self._models_by_service[service_name] = []
        self._models_by_service[service_name].append(model_name)
    
    def unregister(self, model: Type[Base]):
        """
        Unregister a model from admin panel
        
        Args:
            model: Model to unregister
        """
        model_name = model.__name__
        if model_name in self._registry:
            del self._registry[model_name]
    
    def get_admin(self, model_name: str) -> Optional[ModelAdmin]:
        """
        Get ModelAdmin for a model
        
        Args:
            model_name: Name of model
            
        Returns:
            ModelAdmin instance or None
        """
        return self._registry.get(model_name)
    
    def get_all_models(self) -> List[str]:
        """
        Get names of all registered models
        
        Returns:
            List of model names
        """
        return list(self._registry.keys())
    
    def get_models_by_service(self, service_name: str) -> List[str]:
        """
        Get models for a specific microservice
        
        This is useful when you have multiple services and want to
        organize the admin panel by service.
        
        Args:
            service_name: Service name (e.g., "auth-service", "content-service")
            
        Returns:
            List of model names for that service
        """
        return self._models_by_service.get(service_name, [])
    
    def autodiscover(self, base_class: Type = Base):
        """
        Automatically discover and register all SQLAlchemy models
        
        This scans all subclasses of Base and registers them with
        default ModelAdmin configurations.
        
        Args:
            base_class: Base model class (default: Base)
        """
        # Get all subclasses of Base
        for model_class in self._get_all_subclasses(base_class):
            # Skip abstract models or models already registered
            if model_class.__name__ in self._registry:
                continue
            
            # Determine service from module name
            module = model_class.__module__
            if 'auth' in module:
                service_name = 'auth-service'
            elif 'content' in module:
                service_name = 'content-service'
            else:
                service_name = 'common'
            
            # Auto-register
            self.register(model_class, service_name=service_name)
    
    def _get_all_subclasses(self, cls):
        """
        Recursively get all subclasses of a class
        
        Args:
            cls: Parent class
            
        Returns:
            Set of all subclass types
        """
        all_subclasses = set()
        
        for subclass in cls.__subclasses__():
            all_subclasses.add(subclass)
            all_subclasses.update(self._get_all_subclasses(subclass))
        
        return all_subclasses
    
    def get_admin_menu(self) -> Dict[str, List[Dict[str, Any]]]:
        """
        Generate admin panel menu structure
        
        Returns menu organized by service with model metadata.
        This is what the frontend uses to render the sidebar navigation.
        
        Returns:
            Dictionary like:
            {
                "auth-service": [
                    {"name": "User", "icon": "user", "permissions": [...]},
                    {"name": "Role", "icon": "shield", "permissions": [...]}
                ],
                "content-service": [...]
            }
        """
        menu = {}
        
        for service_name, model_names in self._models_by_service.items():
            menu[service_name] = []
            
            for model_name in sorted(model_names):
                admin = self._registry[model_name]
                
                menu[service_name].append({
                    'name': model_name,
                    'label': self._humanize_name(model_name),
                    'icon': self._get_icon_for_model(model_name),
                    'permissions': admin.get_model_permissions(),
                    'list_url': f'/admin/api/{model_name.lower()}',
                    'create_url': f'/admin/api/{model_name.lower()}/create',
                })
        
        return menu
    
    def _humanize_name(self, model_name: str) -> str:
        """
        Convert model name to human-readable label
        
        UserRole -> User Roles
        BlogPost -> Blog Posts
        """
        # Add space before capitals
        import re
        name = re.sub('([A-Z])', r' \1', model_name).strip()
        
        # Pluralize
        if not name.endswith('s'):
            name += 's'
        
        return name
    
    def _get_icon_for_model(self, model_name: str) -> str:
        """
        Get icon name for a model (for UI)
        
        Maps models to appropriate icons from your icon library
        """
        icon_mapping = {
            'User': 'users',
            'Role': 'shield',
            'Permission': 'key',
            'UserRole': 'user-check',
            'RolePermission': 'link',
            'OAuthAccount': 'lock',
            'Article': 'file-text',
            'Category': 'folder',
            'Tag': 'tag',
        }
        
        return icon_mapping.get(model_name, 'database')
    
    async def sync_model_permissions(self, session):
        """
        Sync all model permissions to database
        
        This creates Permission records for all registered models.
        Should be called during bootstrap or when new models are added.
        
        Args:
            session: Database session
        """
        from app.services.rbac_service import RBACService
        
        rbac_service = RBACService(session)
        created_count = 0
        
        for model_name, admin in self._registry.items():
            permissions = admin.get_model_permissions()
            
            for perm_name in permissions:
                # Check if permission exists
                existing = await rbac_service.get_permission_by_name(perm_name)
                
                if not existing:
                    # Parse permission
                    resource, action = perm_name.split(':')
                    
                    # Create permission
                    await rbac_service.create_permission(
                        name=perm_name,
                        display_name=f"{action.title()} {self._humanize_name(model_name)}",
                        resource=resource,
                        action=action,
                        description=f"Permission to {action} {model_name} records",
                        is_system_permission=False  # Model permissions are custom
                    )
                    created_count += 1
        
        await session.flush()
        
        return {
            'created': created_count,
            'models_processed': len(self._registry)
        }


# Global registry instance
admin_registry = AdminRegistry()


# Auto-register core models
def register_core_models():
    """
    Register core RBAC models with custom configurations
    
    This is called during application startup
    """
    
    # User model with custom display
    class UserAdmin(ModelAdmin):
        list_display = ['username', 'email', 'is_active', 'is_verified', 'created_at']
        list_filter = ['is_active', 'is_verified', 'is_superuser']
        search_fields = ['username', 'email', 'first_name', 'last_name']
        readonly_fields = ['hashed_password', 'created_at', 'updated_at']
    
    admin_registry.register(User, UserAdmin, 'auth-service')
    
    # Role model
    class RoleAdmin(ModelAdmin):
        list_display = ['name', 'display_name', 'is_system_role', 'is_active']
        list_filter = ['is_system_role', 'is_active']
        search_fields = ['name', 'display_name']
    
    admin_registry.register(Role, RoleAdmin, 'auth-service')
    
    # Permission model
    class PermissionAdmin(ModelAdmin):
        list_display = ['name', 'display_name', 'resource', 'action', 'is_system_permission']
        list_filter = ['resource', 'is_system_permission', 'is_active']
        search_fields = ['name', 'display_name', 'description']
    
    admin_registry.register(Permission, PermissionAdmin, 'auth-service')
    
    # Other models with defaults
    admin_registry.register(UserRole, service_name='auth-service')
    admin_registry.register(RolePermission, service_name='auth-service')
    admin_registry.register(OAuthAccount, service_name='auth-service')


# Export
__all__ = ['AdminRegistry', 'ModelAdmin', 'admin_registry', 'register_core_models']