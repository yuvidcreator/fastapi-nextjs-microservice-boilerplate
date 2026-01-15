// src/components/auth/permission-guard.tsx
'use client';

import { ReactNode } from 'react';
import { usePermissions } from '@/hooks/use-permissions';
import { UserRoleEnum } from '@/types';

interface PermissionGuardProps {
    children: ReactNode;
    permission?: string;
    permissions?: string[];
    role?: UserRoleEnum;
    roles?: UserRoleEnum[];
    fallback?: ReactNode;
}

export function PermissionGuard({
    children,
    permission,
    permissions,
    role,
    roles,
    fallback = null,
}: PermissionGuardProps) {
    const { hasPermission, hasAnyPermission, hasRole, hasAnyRole } = usePermissions();

    let hasAccess = false;

    if (permission) {
        hasAccess = hasPermission(permission);
    } else if (permissions) {
        hasAccess = hasAnyPermission(permissions);
    } else if (role) {
        hasAccess = hasRole(role);
    } else if (roles) {
        hasAccess = hasAnyRole(roles);
    } else {
        hasAccess = true;
    }

    return hasAccess ? <>{children}</> : <>{fallback}</>;
}