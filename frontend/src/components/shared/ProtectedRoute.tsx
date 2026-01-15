// src/components/auth/ProtectedRoute.tsx
/**
 * Protected Route Component
 * 
 * Redirects to login if not authenticated, or to unauthorized page if lacking permission.
 */

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppSelector } from '@/store/hooks';
import { selectIsAuthenticated } from '@/store/slices/authSlice';
import { useHasPermission, useHasAnyPermission } from '@/hooks/usePermissions';

interface ProtectedRouteProps {
    children: React.ReactNode;
    permission?: string;
    anyPermission?: string[];
    redirectTo?: string;
}

export function ProtectedRoute({
    children,
    permission,
    anyPermission,
    redirectTo = '/login',
}: ProtectedRouteProps) {
    const router = useRouter();
    const isAuthenticated = useAppSelector(selectIsAuthenticated);
    const hasSinglePermission = useHasPermission(permission || '');
    const hasAnyPermission = useHasAnyPermission(anyPermission || []);

    useEffect(() => {
        if (!isAuthenticated) {
            router.push(redirectTo);
            return;
        }

        // Check permissions if specified
        if (permission && !hasSinglePermission) {
            router.push('/unauthorized');
            return;
        }

        if (anyPermission && anyPermission.length > 0 && !hasAnyPermission) {
            router.push('/unauthorized');
            return;
        }
    }, [
        isAuthenticated,
        permission,
        anyPermission,
        hasSinglePermission,
        hasAnyPermission,
        router,
        redirectTo,
    ]);

    if (!isAuthenticated) {
        return null;
    }

    if (permission && !hasSinglePermission) {
        return null;
    }

    if (anyPermission && anyPermission.length > 0 && !hasAnyPermission) {
        return null;
    }

    return <>{ children } </>;
}