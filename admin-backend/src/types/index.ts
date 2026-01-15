// src/types/index.ts

export interface UserRoles {
    role_id: string;
    role: string;
    role_obj: Role;
    is_active: boolean;
}

// User Types
export interface User {
    id: string;
    email: string;
    mobile_number?: string;
    username?: string;
    password?: string;
    confirm_password?: string;
    first_name?: string;
    last_name?: string;
    bio?: string;
    avatar_url?: string;
    is_active?: boolean;
    is_verified?: boolean;
    is_superuser?: boolean;
    roles?: string[];
    user_roles?: UserRoles[];
    permissions?: string[] | undefined;
    created_at: string;
    last_login_at?: string;
}

// Form-specific types
export interface UserFormData {
    email: string;
    username: string;
    password?: string;           // For create only
    confirm_password?: string;   // For create only
    mobile_number?: string;      // Optional string (not string | null)
    first_name?: string;
    last_name?: string;
    bio?: string;
    roles?: string[];            // For role assignment
    is_active: boolean;
    is_verified: boolean;
}

export interface SafeUser {
    id: string;
    email: string;
    username: string;
    first_name?: string;
    last_name?: string;
    permissions: string[]; // Guaranteed to exist
    roles: string[];       // Guaranteed to exist
    is_superuser: boolean;
    last_login_at?: string;
    created_at: string;
    updated_at: string;
}

// Type guard function
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function isUserWithPermissions(user: any): user is SafeUser {
    return user &&
        Array.isArray(user.permissions) &&
        Array.isArray(user.roles);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function convertFormDataToUser(data: any): Partial<User> {
    return {
        ...data,
        mobile_number: data.mobile_number || undefined,
        first_name: data.first_name || undefined,
        last_name: data.last_name || undefined,
        bio: data.bio || undefined,
    };
}

export interface UserCreateDTO {
    email: string;
    mobile_number?: string;
    username?: string;
    password: string;
    confirm_password: string;
    first_name?: string;
    last_name?: string;
    bio?: string;
}

export interface UserUpdateDTO {
    email?: string;
    mobile_number?: string;
    username?: string;
    first_name?: string;
    last_name?: string;
    bio?: string;
    avatar_url?: string;
    is_active?: boolean;
    is_verified?: boolean;
}

// Auth Types
export interface LoginDTO {
    email_or_username: string;
    password: string;
}

export interface TokenResponse {
    access_token: string;
    refresh_token: string;
    token_type: string;
    expires_in: number;
    user: User;
}

export interface AuthState {
    user: User | null;
    token: string | null;
    isAuthenticated: boolean;
    isLoading: boolean;
}

// Role Types
export interface Role {
    id: string;
    name: string;
    display_name: string;
    description?: string;
    is_system_role?: boolean;
    is_active?: boolean;
    permissions?: string[];
    created_at?: string;
    updated_at?: string;
    user_count?: number;
}

export interface RolesResponse {
    items: Role[];
    total: number;
    page: number;
    limit: number;
}

export interface UseRolesParams {
    page?: number;
    limit?: number;
    search?: string | undefined;
}

export interface RolePermissionUpdateType {
    roleId: string;
    permissionIds: string[];
}

export interface RoleCreateDTO {
    name: string;
    display_name: string;
    description?: string;
    is_active?: boolean;
}

export interface RoleUpdateDTO {
    display_name?: string;
    description?: string;
    is_active?: boolean;
}

// Permission Types
export interface Permission {
    id: string;
    name: string;
    display_name: string;
    description?: string;
    resource: string;
    action: string;
    is_system_permission: boolean;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface PermissionCreateDTO {
    name: string;
    display_name: string;
    description?: string;
    resource: string;
    action: string;
}

// API Response Types
export interface PaginatedResponse<T> {
    items: T[];
    total: number;
    page: number;
    page_size: number;
    pages: number;
}

export interface ApiError {
    error: string;
    detail?: string;
    field_errors?: Record<string, string[]>;
}

// RBAC Enums (mirroring backend)
export enum UserRoleEnum {
    GUEST = 'guest',
    USER = 'user',
    MODERATOR = 'moderator',
    EDITOR = 'editor',
    ADMIN = 'admin',
    SUPER_ADMIN = 'super_admin'
}

export enum SystemPermission {
    VIEW_SYSTEM_HEALTH = 'system:view_health',
    VIEW_SYSTEM_METRICS = 'system:view_metrics',
    MANAGE_SYSTEM_CONFIG = 'system:manage_config',
    PERFORM_SYSTEM_BACKUP = 'system:backup',
    PERFORM_SYSTEM_RESTORE = 'system:restore',
    VIEW_SYSTEM_LOGS = 'system:view_logs'
}

export enum UserPermission {
    VIEW_USERS = "users:view",
    VIEW_USER_DETAILS = "users:view_details",
    CREATE_USER = "users:create",
    UPDATE_USER = "users:update",
    DELETE_USER = "users:delete",
    ASSIGN_ROLES = "users:assign_roles",
    DEACTIVATE_USER = "users:deactivate",
    IMPERSONATE_USER = "users:impersonate",
}

export enum RolePermission {
    VIEW_ROLES = 'roles:view',
    CREATE_ROLE = 'roles:create',
    UPDATE_ROLE = 'roles:update',
    DELETE_ROLE = 'roles:delete',
    ASSIGN_PERMISSIONS = 'roles:assign_permissions'
}

export enum ContentPermission {
    VIEW_CONTENT = 'content:view',
    CREATE_CONTENT = 'content:create',
    UPDATE_CONTENT = 'content:update',
    DELETE_CONTENT = 'content:delete',
    PUBLISH_CONTENT = 'content:publish',
    VIEW_COMMENTS = 'comments:view',
    CREATE_COMMENT = 'comments:create',
    UPDATE_COMMENT = 'comments:update',
    DELETE_COMMENT = 'comments:delete',
    MODERATE_COMMENTS = 'comments:moderate'
}

export enum AnalyticsPermission {
    VIEW_BASIC_ANALYTICS = 'analytics:view_basic',
    VIEW_DETAILED_ANALYTICS = 'analytics:view_detailed',
    EXPORT_ANALYTICS = 'analytics:export',
    VIEW_USER_ANALYTICS = 'analytics:view_users'
}