// src/components/shared/auth/protected-route.tsx

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';

interface ProtectedRouteProps {
    children: React.ReactNode;
    requiredPermissions?: string[];
    fallback?: React.ReactNode;
}

export function ProtectedRoute({
    children,
    requiredPermissions = [],
    fallback = null
}: ProtectedRouteProps) {
    const { user, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!isLoading && !user) {
            router.push('/login');
        }
    }, [user, isLoading, router]);

    if (isLoading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <div className="text-center">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent mx-auto"></div>
                    <p className="mt-2 text-sm text-gray-500">Loading...</p>
                </div>
            </div>
        );
    }

    if (!user) {
        return fallback;
    }

    // Check permissions if required
    if (requiredPermissions.length > 0 && !user.is_superuser) {
        const hasAllPermissions = requiredPermissions.every(permission =>
            user.permissions.includes(permission)
        );

        if (!hasAllPermissions) {
            return (
                <div className="flex h-[50vh] items-center justify-center">
                    <div className="text-center">
                        <h3 className="text-lg font-semibold">Access Denied</h3>
                        <p className="text-muted-foreground">
                            You don&apos;t have permission to access this page.
                        </p>
                    </div>
                </div>
            );
        }
    }

    return <>{children}</>;
}