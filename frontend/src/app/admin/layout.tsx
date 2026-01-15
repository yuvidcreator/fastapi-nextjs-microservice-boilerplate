'use client';

import { ProtectedRoute } from '@/components/shared/ProtectedRoute';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    return (
        <ProtectedRoute
            // anyPermission={['users:view', 'users:create', 'users:update', 'users:delete']}
            // redirectTo="/unauthorized"
        >
            {children}
        </ProtectedRoute>
    );
}