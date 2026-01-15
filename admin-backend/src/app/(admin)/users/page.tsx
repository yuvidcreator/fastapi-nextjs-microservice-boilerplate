"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UsersTable } from "@/components/pages/users/user-table";
import { Plus, Download, Filter, RefreshCw } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PermissionGuard } from "@/components/shared/auth/permission-guard";
import { UserPermission } from "@/types";
import { usePermissions } from "@/hooks/use-permissions";
import { toast } from "sonner";
import Link from "next/link";


export default function UsersPage() {
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState<string | undefined>(undefined);
    const [statusFilter, setStatusFilter] = useState<boolean | undefined>(undefined);
    const { canCreateUsers, canViewUsers } = usePermissions();

    if (!canViewUsers) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <div className="text-center">
                    <h3 className="text-lg font-semibold">Access Denied</h3>
                    <p className="text-muted-foreground">
                        You don&apos;t have permission to view users.
                    </p>
                </div>
            </div>
        );
    }

    const handleExport = () => {
        toast.info("Export feature coming soon");
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
                    <p className="text-muted-foreground">
                        Manage your users and their permissions
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm">
                                <Filter className="mr-2 h-4 w-4" />
                                Filter
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                            <DropdownMenuItem onClick={() => setStatusFilter(true)}>
                                Active Users
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setStatusFilter(false)}>
                                Inactive Users
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setStatusFilter(undefined)}>
                                All Status
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>

                    <Button variant="outline" size="sm" onClick={handleExport}>
                        <Download className="mr-2 h-4 w-4" />
                        Export
                    </Button>

                    <PermissionGuard permission={UserPermission.CREATE_USER}>
                        <Button size="sm" asChild>
                            <Link href="/users/new">
                                <Plus className="mr-2 h-4 w-4" />
                                Add User
                            </Link>
                        </Button>
                    </PermissionGuard>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <CardTitle>All Users</CardTitle>
                        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                            <Input
                                placeholder="Search users by email or name..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full sm:w-[300px]"
                            />
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    setSearch("");
                                    setRoleFilter(undefined);
                                    setStatusFilter(undefined);
                                }}
                            >
                                <RefreshCw className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <UsersTable
                        search={search}
                        roleFilter={roleFilter}
                        statusFilter={statusFilter}
                    />
                </CardContent>
            </Card>
        </div>
    );
}