// ============================================================================
// FILE 7: src/app/dashboard/page.tsx - SIMPLE DASHBOARD
// ============================================================================
'use client';

import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { selectUser, selectIsAuthenticated, logout } from '@/store/slices/authSlice';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { authService } from '@/services/auth';
import { toast } from 'sonner';
import { useEffect } from 'react';

export default function DashboardPage() {
    const user = useAppSelector(selectUser);
    const isAuthenticated = useAppSelector(selectIsAuthenticated);
    const dispatch = useAppDispatch();
    const router = useRouter();

    console.log(user);
    console.log(isAuthenticated);

    useEffect(() => {
        if (!isAuthenticated) {
            router.push('/login');
        }
    }, [isAuthenticated, router]);

    const handleLogout = async () => {
        try {
            await authService.logout();
            dispatch(logout());
            toast.success('Logged out successfully');
            router.push('/login');
        } catch (error) {
            console.error('Logout error:', error);
        }
    };

    if (!user) {
        return null;
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                    <div className="flex justify-between items-start mb-6">
                        <div>
                            <h1 className="text-3xl font-bold">Dashboard</h1>
                            <p className="text-gray-600 dark:text-gray-400 mt-2">
                                Welcome back, {user.username}!
                            </p>
                        </div>
                        <Button onClick={handleLogout} variant="outline">
                            Logout
                        </Button>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        <div className="p-4 border rounded-lg">
                            <h3 className="font-semibold mb-2">Email</h3>
                            <p className="text-gray-600 dark:text-gray-400">{user.email}</p>
                        </div>

                        <div className="p-4 border rounded-lg">
                            <h3 className="font-semibold mb-2">Username</h3>
                            <p className="text-gray-600 dark:text-gray-400">{user.username}</p>
                        </div>

                        <div className="p-4 border rounded-lg">
                            <h3 className="font-semibold mb-2">Account Status</h3>
                            <p className="text-gray-600 dark:text-gray-400">
                                {user.is_verified ? '✓ Verified' : '⚠ Not Verified'}
                            </p>
                        </div>

                        <div className="p-4 border rounded-lg">
                            <h3 className="font-semibold mb-2">Roles</h3>
                            <div className="flex flex-wrap gap-2">
                                {user.roles.map((role) => (
                                    <span
                                        key={role}
                                        className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-100 rounded text-sm"
                                    >
                                        {role}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className="p-4 border rounded-lg md:col-span-2">
                            <h3 className="font-semibold mb-2">Permissions</h3>
                            <div className="flex flex-wrap gap-2">
                                {user.permissions.slice(0, 10).map((permission) => (
                                    <span
                                        key={permission}
                                        className="px-2 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-100 rounded text-sm"
                                    >
                                        {permission}
                                    </span>
                                ))}
                                {user.permissions.length > 10 && (
                                    <span className="px-2 py-1 text-gray-600 dark:text-gray-400 text-sm">
                                        +{user.permissions.length - 10} more
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}