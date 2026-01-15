// src/components/auth/RoleGuard.tsx
/**
 * Role Guard Component
 * 
 * Conditionally renders children based on user roles.
 */

import { ReactNode } from 'react';
import { useHasRole, useHasAnyRole } from '@/hooks/usePermissions';

interface RoleGuardProps {
    children: ReactNode;
    role?: string;
    anyRole?: string[];
    fallback?: ReactNode;
}

export function RoleGuard({
    children,
    role,
    anyRole,
    fallback = null,
}: RoleGuardProps) {
    const hasSingleRole = useHasRole(role || '');
    const hasAnyRole = useHasAnyRole(anyRole || []);

    let hasAccess = false;

    if (role) {
        hasAccess = hasSingleRole;
    } else if (anyRole && anyRole.length > 0) {
        hasAccess = hasAnyRole;
    }

    if (!hasAccess) {
        return <>{ fallback } </>;
    }

    return <>{ children } </>;
}