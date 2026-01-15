"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Download, Filter, RefreshCw, Plus, Search } from "lucide-react";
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
import { useSyncSystemPermissions } from "@/hooks/api/permissions";
import { PermissionsTable } from "@/components/pages/Permissions/permissions-table";

export default function PermissionsPage() {
    const [search, setSearch] = useState("");
    const [resourceFilter, setResourceFilter] = useState<string | undefined>(undefined);
    const [typeFilter, setTypeFilter] = useState<"all" | "system" | "custom">("all");

    const { canViewRoles, canCreateRoles } = usePermissions();
    const syncPermissions = useSyncSystemPermissions();

    if (!canViewRoles) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <div className="text-center">
                    <h3 className="text-lg font-semibold">Access Denied</h3>
                    <p className="text-muted-foreground">
                        You don&apos;t have permission to view permissions.
                    </p>
                </div>
            </div>
        );
    }

    const handleExport = () => {
        toast.info("Export feature coming soon");
    };

    const handleSync = async () => {
        await syncPermissions.mutateAsync();
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Permission Management</h1>
                    <p className="text-muted-foreground">
                        Manage system and custom permissions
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
                            <DropdownMenuItem onClick={() => setTypeFilter("all")}>
                                All Types
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setTypeFilter("system")}>
                                System Permissions
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setTypeFilter("custom")}>
                                Custom Permissions
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>

                    <Button variant="outline" size="sm" onClick={handleExport}>
                        <Download className="mr-2 h-4 w-4" />
                        Export
                    </Button>

                    <Button
                        size="sm"
                        onClick={handleSync}
                        disabled={syncPermissions.isPending}
                        variant="outline"
                    >
                        <RefreshCw className={`mr-2 h-4 w-4 ${syncPermissions.isPending ? "animate-spin" : ""}`} />
                        Sync System Permissions
                    </Button>

                    <PermissionGuard permission={RolePermission.CREATE_ROLE}>
                        <Button size="sm" asChild>
                            <a href="/permissions/new">
                                <Plus className="mr-2 h-4 w-4" />
                                Add Permission
                            </a>
                        </Button>
                    </PermissionGuard>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <CardTitle>All Permissions</CardTitle>
                        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                                <Input
                                    placeholder="Search permissions..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="pl-10 w-full sm:w-[300px]"
                                />
                            </div>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    setSearch("");
                                    setResourceFilter(undefined);
                                    setTypeFilter("all");
                                }}
                            >
                                <RefreshCw className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <PermissionsTable
                        search={search}
                        resourceFilter={resourceFilter}
                        typeFilter={typeFilter}
                    />
                </CardContent>
            </Card>
        </div>
    );
}