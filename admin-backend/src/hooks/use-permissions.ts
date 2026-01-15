// src/hooks/use-permissions.ts
"use client";

import { useAuth } from '@/contexts/auth-context';
import {
    UserRoleEnum,
    SystemPermission,
    UserPermission,
    RolePermission,
    ContentPermission,
    AnalyticsPermission
} from '@/types';
import { useMemo } from 'react';

export function usePermissions() {
    const { user } = useAuth();
    
    // Extract values for clean dependency tracking
    const userPermissions = user?.permissions;
    const userRoles = user?.roles;
    const isSuperUser = user?.is_superuser;

    // Use direct dependencies without optional chaining
    const permissionsSet = useMemo(() => {
        if (userPermissions) {
            return new Set(userPermissions);
        }
        return new Set<string>();
    }, [userPermissions]); // Use extracted value

    // Memoized permission check functions
    const hasPermission = useMemo(() => 
        (requiredPermission: string): boolean => {
            if (userRoles?.includes("super_admin") || isSuperUser) {
                return true;
            }
            return permissionsSet.has(requiredPermission);
        },
        [userRoles, isSuperUser, permissionsSet]
    );

    const hasAnyPermission = useMemo(() =>
        (requiredPermissions: string[]): boolean => {
            if (userRoles?.includes("super_admin") || isSuperUser) {
                return true;
            }
            return requiredPermissions.some(permission => permissionsSet.has(permission));
        },
        [userRoles, isSuperUser, permissionsSet]
    );

    const hasAllPermissions = useMemo(() =>
        (requiredPermissions: string[]): boolean => {
            if (userRoles?.includes("super_admin") || isSuperUser) {
                return true;
            }
            return requiredPermissions.every(permission => permissionsSet.has(permission));
        },
        [userRoles, isSuperUser, permissionsSet]
    );

    const hasRole = useMemo(() =>
        (role: UserRoleEnum): boolean => {
            if (!user) return false;
            if (isSuperUser) return true;
            return userRoles?.includes(role) || false;
        },
        [user, userRoles, isSuperUser]
    );

    const hasAnyRole = useMemo(() =>
        (roles: UserRoleEnum[]): boolean => {
            if (!user) return false;
            if (isSuperUser) return true;
            return roles.some(role => userRoles?.includes(role) || false);
        },
        [user, userRoles, isSuperUser]
    );

    // Individual permission checks using useMemo
    const computedPermissions = useMemo(() => {
        return {
            // Core permission checks
            hasPermission,
            hasAnyPermission,
            hasAllPermissions,
            hasRole,
            hasAnyRole,
            permissions: Array.from(permissionsSet),

            // Individual permission checks
            canViewUsers: hasPermission(UserPermission.VIEW_USERS),
            canCreateUsers: hasPermission(UserPermission.CREATE_USER),
            canUpdateUsers: hasPermission(UserPermission.UPDATE_USER),
            canDeleteUsers: hasPermission(UserPermission.DELETE_USER),
            canAssignRoles: hasPermission(UserPermission.ASSIGN_ROLES),
            canDeactivateUser: hasPermission(UserPermission.DEACTIVATE_USER),
            canImpersonateUser: hasPermission(UserPermission.IMPERSONATE_USER),
            
            canViewRoles: hasPermission(RolePermission.VIEW_ROLES),
            canCreateRoles: hasPermission(RolePermission.CREATE_ROLE),
            canUpdateRoles: hasPermission(RolePermission.UPDATE_ROLE),
            canDeleteRoles: hasPermission(RolePermission.DELETE_ROLE),
            canAssignPermissions: hasPermission(RolePermission.ASSIGN_PERMISSIONS),
            
            canViewContent: hasPermission(ContentPermission.VIEW_CONTENT),
            canCreateContent: hasPermission(ContentPermission.CREATE_CONTENT),
            canUpdateContent: hasPermission(ContentPermission.UPDATE_CONTENT),
            canDeleteContent: hasPermission(ContentPermission.DELETE_CONTENT),
            canPublishContent: hasPermission(ContentPermission.PUBLISH_CONTENT),
            canViewComments: hasPermission(ContentPermission.VIEW_COMMENTS),
            canCreateComment: hasPermission(ContentPermission.CREATE_COMMENT),
            canUpdateComment: hasPermission(ContentPermission.UPDATE_COMMENT),
            canDeleteComment: hasPermission(ContentPermission.DELETE_COMMENT),
            canModerateComments: hasPermission(ContentPermission.MODERATE_COMMENTS),
            
            canViewBasicAnalytics: hasPermission(AnalyticsPermission.VIEW_BASIC_ANALYTICS),
            canViewDetailedAnalytics: hasPermission(AnalyticsPermission.VIEW_DETAILED_ANALYTICS),
            canExportAnalytics: hasPermission(AnalyticsPermission.EXPORT_ANALYTICS),
            canViewUserAnalytics: hasPermission(AnalyticsPermission.VIEW_USER_ANALYTICS),
            
            canViewSystemHealth: hasPermission(SystemPermission.VIEW_SYSTEM_HEALTH),
            canViewSystemMetrics: hasPermission(SystemPermission.VIEW_SYSTEM_METRICS),
            canManageSystemConfig: hasPermission(SystemPermission.MANAGE_SYSTEM_CONFIG),
            canPerformSystemBackup: hasPermission(SystemPermission.PERFORM_SYSTEM_BACKUP),
            canPerformSystemRestore: hasPermission(SystemPermission.PERFORM_SYSTEM_RESTORE),
            canViewSystemLogs: hasPermission(SystemPermission.VIEW_SYSTEM_LOGS),

            // Role checks
            isSuperAdmin: isSuperUser || userRoles?.includes("super_admin") || false,
            isAdmin: hasRole(UserRoleEnum.ADMIN) || isSuperUser || false,
            isModerator: hasRole(UserRoleEnum.MODERATOR),
            isEditor: hasRole(UserRoleEnum.EDITOR),
        };
    }, [hasPermission, hasAnyPermission, hasAllPermissions, hasRole, hasAnyRole, permissionsSet, userRoles, isSuperUser]);

    return computedPermissions;
}