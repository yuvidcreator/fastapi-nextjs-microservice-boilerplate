// src/components/auth/PermissionGuard.tsx
/**
 * Permission Guard Component
 * 
 * Conditionally renders children based on user permissions.
 */

import { ReactNode } from 'react';
import { useHasPermission, useHasAnyPermission, useHasAllPermissions } from '@/hooks/usePermissions';

interface PermissionGuardProps {
    children: ReactNode;
    permission?: string;
    anyPermission?: string[];
    allPermissions?: string[];
    fallback?: ReactNode;
}

export function PermissionGuard({
    children,
    permission,
    anyPermission,
    allPermissions,
    fallback = null,
}: PermissionGuardProps) {
    const hasSinglePermission = useHasPermission(permission || '');
    const hasAnyPermission = useHasAnyPermission(anyPermission || []);
    const hasAllPermissions = useHasAllPermissions(allPermissions || []);

    let hasAccess = false;

    if (permission) {
        hasAccess = hasSinglePermission;
    } else if (anyPermission && anyPermission.length > 0) {
        hasAccess = hasAnyPermission;
    } else if (allPermissions && allPermissions.length > 0) {
        hasAccess = hasAllPermissions;
    }

    if (!hasAccess) {
        return <>{ fallback } </>;
    }

    return <>{ children } </>;
}
