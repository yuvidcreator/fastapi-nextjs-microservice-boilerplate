// src/app/(admin)/dashboard/page.tsx
'use client';

import { useAuth } from '@/contexts/auth-context';
import { usePermissions } from '@/hooks/use-permissions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
    Users,
    Shield,
    Key,
    FileText,
    BarChart,
    UserCheck,
    AlertCircle
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { format } from 'date-fns';
// import { isUserWithPermissions } from '@/types';


const stats = [
    {
        title: 'Total Users',
        value: '1,234',
        icon: Users,
        change: '+12%',
        href: '/users',
        permission: 'users:view',
    },
    {
        title: 'Active Roles',
        value: '12',
        icon: Shield,
        change: '+2',
        href: '/roles',
        permission: 'roles:view',
    },
    {
        title: 'Permissions',
        value: '156',
        icon: Key,
        change: 'System',
        href: '/permissions',
        permission: 'roles:view',
    },
    {
        title: 'Content Items',
        value: '5,678',
        icon: FileText,
        change: '+23%',
        href: '/content',
        permission: 'content:view',
    },
];

export default function OldDashboardPage() {
    const { user } = useAuth();
    const { hasPermission, permissions } = usePermissions(); // Get permissions from hook
    // const safeUser = isUserWithPermissions(user) ? user : null;

    // Use safe default values
    const userPermissions = user?.permissions || [];
    const userRoles = user?.roles || [];
    const userName = user?.first_name && user?.last_name 
        ? `${user.first_name} ${user.last_name}`
        : user?.username || user?.email || 'User';
    const primaryRole = user?.is_superuser 
        ? 'Super Admin' 
        : userRoles[0] || 'User';

    const filteredStats = stats.filter((stat) =>
        !stat.permission || hasPermission(stat.permission)
    );

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                    <p className="text-muted-foreground">
                        Welcome back, {userName}
                    </p>
                </div>
                <div className="flex items-center space-x-2">
                    <Badge variant={user?.is_superuser ? "destructive" : "secondary"}>
                        {primaryRole}
                    </Badge>
                    <Badge variant="outline">
                        Last login: {user?.last_login_at ? format(new Date(user.last_login_at), 'PPp') : 'Never'}
                    </Badge>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {filteredStats.map((stat) => (
                    <Link key={stat.title} href={stat.href}>
                        <Card className="hover:bg-gray-50 transition-colors cursor-pointer">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">
                                    {stat.title}
                                </CardTitle>
                                <stat.icon className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{stat.value}</div>
                                <p className="text-xs text-muted-foreground">
                                    {stat.change} from last month
                                </p>
                            </CardContent>
                        </Card>
                    </Link>
                ))}
            </div>

            {/* Quick Actions */}
            <Card>
                <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <Button variant="outline" className="justify-start" asChild>
                            <Link href="/users/create">
                                <UserCheck className="mr-2 h-4 w-4" />
                                Add New User
                            </Link>
                        </Button>
                        <Button variant="outline" className="justify-start" asChild>
                            <Link href="/roles/create">
                                <Shield className="mr-2 h-4 w-4" />
                                Create Role
                            </Link>
                        </Button>
                        <Button variant="outline" className="justify-start" asChild>
                            <Link href="/content/create">
                                <FileText className="mr-2 h-4 w-4" />
                                Create Content
                            </Link>
                        </Button>
                        <Button variant="outline" className="justify-start" asChild>
                            <Link href="/analytics">
                                <BarChart className="mr-2 h-4 w-4" />
                                View Analytics
                            </Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Recent Activity & System Status */}
            <div className="grid gap-6 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Recent Activity</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {[1, 2, 3, 4, 5].map((i) => (
                                <div key={i} className="flex items-center">
                                    <div className="ml-4 space-y-1">
                                        <p className="text-sm font-medium leading-none">
                                            User #{i} created
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            2 hours ago
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>System Status</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium">API Status</span>
                                <Badge variant="default">Online</Badge>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium">Database</span>
                                <Badge variant="default">Healthy</Badge>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium">Cache</span>
                                <Badge variant="default">Active</Badge>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium">Security</span>
                                <Badge variant="default">Protected</Badge>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Permissions Summary */}
            <Card>
                <CardHeader>
                    <CardTitle>Your Permissions</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-2">
                        {/* Use permissions from hook instead of user object */}
                        {permissions.slice(0, 20).map((permission) => (
                            <Badge key={permission} variant="secondary">
                                {permission}
                            </Badge>
                        ))}
                        {permissions.length > 20 && (
                            <Badge variant="outline">
                                +{permissions.length - 20} more
                            </Badge>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}