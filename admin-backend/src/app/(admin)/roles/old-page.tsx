"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Download, Filter, RefreshCw } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PermissionGuard } from "@/components/shared/auth/permission-guard";
import { RolePermission } from "@/types";
import { usePermissions } from "@/hooks/use-permissions";
import { toast } from "sonner";
import { RolesTable } from "@/components/pages/Roles/roles-table";

export default function RolesPage() {
    const [search, setSearch] = useState("");
    const [includeInactive, setIncludeInactive] = useState(false);
    const { canViewRoles, canCreateRoles } = usePermissions();

    if (!canViewRoles) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <div className="text-center">
                    <h3 className="text-lg font-semibold">Access Denied</h3>
                    <p className="text-muted-foreground">
                        You don&apos;t have permission to view roles.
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
                    <h1 className="text-3xl font-bold tracking-tight">Role Management</h1>
                    <p className="text-muted-foreground">
                        Manage roles and their permissions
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
                            <DropdownMenuItem onClick={() => setIncludeInactive(false)}>
                                Active Roles
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setIncludeInactive(true)}>
                                All Roles
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>

                    <Button variant="outline" size="sm" onClick={handleExport}>
                        <Download className="mr-2 h-4 w-4" />
                        Export
                    </Button>

                    <PermissionGuard permission={RolePermission.CREATE_ROLE}>
                        <Button size="sm" asChild>
                            <a href="/roles/new">
                                <Plus className="mr-2 h-4 w-4" />
                                Add Role
                            </a>
                        </Button>
                    </PermissionGuard>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <CardTitle>All Roles</CardTitle>
                        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                            <Input
                                placeholder="Search roles by name..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full sm:w-[300px]"
                            />
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    setSearch("");
                                    setIncludeInactive(false);
                                }}
                            >
                                <RefreshCw className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <RolesTable
                        search={search}
                        // includeInactive={includeInactive}
                    />
                </CardContent>
            </Card>
        </div>
    );
}