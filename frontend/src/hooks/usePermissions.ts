// src/hooks/usePermissions.ts
/**
 * Permission Hooks
 * 
 * Custom hooks for checking user permissions and roles in components.
 */

import { useAppSelector } from '@/store/hooks';
import { selectUser, selectUserPermissions, selectUserRoles } from '@/store/slices/authSlice';

/**
 * Hook to check if user has a specific permission
 */
export function useHasPermission(permission: string): boolean {
    const permissions = useAppSelector(selectUserPermissions);
    return permissions.includes(permission);
}

/**
 * Hook to check if user has any of the specified permissions
 */
export function useHasAnyPermission(requiredPermissions: string[]): boolean {
    const permissions = useAppSelector(selectUserPermissions);
    return requiredPermissions.some(p => permissions.includes(p));
}

/**
 * Hook to check if user has all of the specified permissions
 */
export function useHasAllPermissions(requiredPermissions: string[]): boolean {
    const permissions = useAppSelector(selectUserPermissions);
    return requiredPermissions.every(p => permissions.includes(p));
}

/**
 * Hook to check if user has a specific role
 */
export function useHasRole(role: string): boolean {
    const roles = useAppSelector(selectUserRoles);
    return roles.includes(role);
}

/**
 * Hook to check if user has any of the specified roles
 */
export function useHasAnyRole(requiredRoles: string[]): boolean {
    const roles = useAppSelector(selectUserRoles);
    return requiredRoles.some(r => roles.includes(r));
}

/**
 * Hook to check if user is super admin
 */
export function useIsSuperAdmin(): boolean {
    return useHasRole('super_admin');
}

/**
 * Hook to check if user is admin or higher
 */
export function useIsAdmin(): boolean {
    return useHasAnyRole(['admin', 'super_admin']);
}

/**
 * Hook to get current user
 */
export function useCurrentUser() {
    return useAppSelector(selectUser);
}
