"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Key, Shield, TrendingUp } from "lucide-react";
import { useUsers } from "@/hooks/api/users";
import { useAuth } from "@/contexts/auth-context";
import { PermissionGuard } from "@/components/shared/auth/permission-guard";
import { UserPermission, RolePermission, User } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useRoles } from "@/hooks/api/roles";
import { usePermissions as usePermissionApi} from "@/hooks/api/permissions";
import Link from "next/link";

export default function DashboardPage() {
    const { user } = useAuth();
    const { data: usersData } = useUsers({ limit: 5 });
    const { data: roles } = useRoles();
    const { data: permissionsData } = usePermissionApi({ limit: 5 });

    const statCards = [
        {
            title: "Total Users",
            value: usersData?.total || 0,
            icon: Users,
            description: "Active users in system",
            permission: UserPermission.VIEW_USERS,
        },
        {
            title: "Total Roles",
            value: roles?.length || 0,
            icon: Key,
            description: "System and custom roles",
            permission: RolePermission.VIEW_ROLES,
        },
        {
            title: "Total Permissions",
            value: permissionsData?.total || 0,
            icon: Shield,
            description: "Available permissions",
            permission: RolePermission.VIEW_ROLES,
        },
        {
            title: "Your Permissions",
            value: user?.permissions?.length || 0,
            icon: TrendingUp,
            description: "Permissions assigned to you",
        },
    ];

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
                    <p className="text-muted-foreground">
                        Welcome back, {user?.first_name || user?.email}! Here&apos;s what&apos;s happening.
                    </p>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {statCards.map((stat) => {
                    const Icon = stat.icon;

                    // Show all stats for superusers, check permission for others
                    if (user?.is_superuser || !stat.permission) {
                        return (
                            <Card key={stat.title}>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">
                                        {stat.title}
                                    </CardTitle>
                                    <div className="p-2 rounded-lg bg-primary/10">
                                        <Icon className="h-4 w-4 text-primary" />
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{stat.value}</div>
                                    <p className="text-xs text-muted-foreground">
                                        {stat.description}
                                    </p>
                                </CardContent>
                            </Card>
                        );
                    }

                    return (
                        <PermissionGuard key={stat.title} permission={stat.permission}>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">
                                        {stat.title}
                                    </CardTitle>
                                    <div className="p-2 rounded-lg bg-primary/10">
                                        <Icon className="h-4 w-4 text-primary" />
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{stat.value}</div>
                                    <p className="text-xs text-muted-foreground">
                                        {stat.description}
                                    </p>
                                </CardContent>
                            </Card>
                        </PermissionGuard>
                    );
                })}
            </div>

            {/* Recent Activity & Quick Actions */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
                <Card className="col-span-4">
                    <CardHeader>
                        <CardTitle>Recent Users</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {usersData?.items?.length ? (
                            <div className="space-y-4">
                                {usersData.items.slice(0, 5).map((user: User) => (
                                    <div key={user.id} className="flex items-center justify-between">
                                        <div className="flex items-center space-x-4">
                                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                                                <span className="font-medium text-primary">
                                                    {user.first_name?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
                                                </span>
                                            </div>
                                            <div>
                                                <p className="font-medium">
                                                    {user.first_name && user.last_name
                                                        ? `${user.first_name} ${user.last_name}`
                                                        : user.email}
                                                </p>
                                                <p className="text-sm text-muted-foreground">
                                                    {user.email}
                                                </p>
                                            </div>
                                        </div>
                                        <Badge variant={user.is_active ? "default" : "secondary"}>
                                            {user.is_active ? "Active" : "Inactive"}
                                        </Badge>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-muted-foreground">No recent users</p>
                        )}
                    </CardContent>
                </Card>

                <Card className="col-span-3">
                    <CardHeader>
                        <CardTitle>Quick Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <PermissionGuard permission={UserPermission.CREATE_USER}>
                            <Button variant="outline" className="w-full justify-start" asChild>
                                <Link href="/users/new">
                                    <Users className="mr-2 h-4 w-4" />
                                    Create New User
                                </Link>
                            </Button>
                        </PermissionGuard>

                        <PermissionGuard permission={RolePermission.CREATE_ROLE}>
                            <Button variant="outline" className="w-full justify-start" asChild>
                                <a href="/roles/new">
                                    <Key className="mr-2 h-4 w-4" />
                                    Create New Role
                                </a>
                            </Button>
                        </PermissionGuard>

                        <PermissionGuard permission={RolePermission.ASSIGN_PERMISSIONS}>
                            <Button variant="outline" className="w-full justify-start" asChild>
                                <a href="/permissions">
                                    <Shield className="mr-2 h-4 w-4" />
                                    Manage Permissions
                                </a>
                            </Button>
                        </PermissionGuard>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}