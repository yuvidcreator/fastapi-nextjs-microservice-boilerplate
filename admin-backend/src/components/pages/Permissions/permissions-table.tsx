"use client";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    MoreHorizontal,
    Edit,
    Trash2,
    Shield,
    Copy,
    Eye,
} from "lucide-react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useState } from "react";
import Link from "next/link";
import { Permission } from "@/types";
import { usePermissions } from "@/hooks/use-permissions";
import { RolePermission } from "@/types";
import { usePermissions as usePermissionsApi, useDeletePermission } from "@/hooks/api/permissions";
import { useDebounce } from "@/hooks/use-debounce";
import { Input } from "@/components/ui/input";
import { Search, Filter, RefreshCw } from "lucide-react";
import { PermissionGuard } from "@/components/shared/auth/permission-guard";

interface PermissionsTableProps {
    search: string;
    resourceFilter?: string;
    typeFilter?: "all" | "system" | "custom";
}

export function PermissionsTable({ search, resourceFilter, typeFilter = "all" }: PermissionsTableProps) {
    const [deleteDialog, setDeleteDialog] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [localSearch, setLocalSearch] = useState(search);

    const debouncedSearch = useDebounce(localSearch, 300);

    const { data: permissionsData, isLoading, error } = usePermissionsApi({
        page,
        limit,
        search: debouncedSearch,
        resource: resourceFilter,
        is_active: typeFilter === "all" ? undefined : true,
    });

    const deletePermissionMutation = useDeletePermission();

    const {
        canUpdateRoles,
        canDeleteRoles
    } = usePermissions();

    const permissions = permissionsData?.items || [];
    const total = permissionsData?.total || 0;

    // Filter by type (system/custom) if specified
    const filteredPermissions = permissions.filter(permission => {
        if (typeFilter === "system") return permission.is_system_permission;
        if (typeFilter === "custom") return !permission.is_system_permission;
        return true;
    });

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    const handleDelete = async () => {
        if (deleteDialog) {
            try {
                await deletePermissionMutation.mutateAsync(deleteDialog);
            } catch (error) {
                console.error("Failed to delete permission:", error);
            }
            setDeleteDialog(null);
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        // You could add a toast notification here
    };

    // Get unique resources for filter
    const uniqueResources = Array.from(new Set(permissions.map(p => p.resource))).sort();

    if (error) {
        return (
            <div className="rounded-lg border p-8 text-center">
                <p className="text-destructive">Failed to load permissions</p>
                <p className="text-sm text-muted-foreground mt-2">
                    {
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        (error as any)?.response?.data?.detail || "Please try again later"
                    }
                </p>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="rounded-lg border p-8 text-center">
                <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                <p className="mt-2 text-sm text-muted-foreground">Loading permissions...</p>
            </div>
        );
    }

    return (
        <>
            {/* Search and Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                    <Input
                        placeholder="Search permissions by name or description..."
                        value={localSearch}
                        onChange={(e) => setLocalSearch(e.target.value)}
                        className="pl-10"
                    />
                </div>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="gap-2">
                            <Filter className="h-4 w-4" />
                            {resourceFilter || "All Resources"}
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => window.location.href = window.location.pathname}>
                            All Resources
                        </DropdownMenuItem>
                        {uniqueResources.map(resource => (
                            <DropdownMenuItem
                                key={resource}
                                onClick={() => window.location.href = `${window.location.pathname}?resource=${resource}`}
                            >
                                {resource}
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            {/* Permissions Table */}
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Permission</TableHead>
                            <TableHead>Resource</TableHead>
                            <TableHead>Action</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Created</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredPermissions.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center py-8">
                                    <div className="text-muted-foreground">No permissions found</div>
                                    {search && (
                                        <p className="text-sm mt-2">Try adjusting your search or filters</p>
                                    )}
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredPermissions.map((permission: Permission) => (
                                <TableRow key={permission.id}>
                                    <TableCell>
                                        <div className="space-y-1">
                                            <div className="font-medium">{permission.display_name}</div>
                                            <div className="text-sm text-muted-foreground">
                                                {permission.name}
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-4 w-4 ml-1 inline-flex"
                                                    onClick={() => copyToClipboard(permission.name)}
                                                >
                                                    <Copy className="h-3 w-3" />
                                                </Button>
                                            </div>
                                            {permission.description && (
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    {permission.description}
                                                </p>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="bg-blue-50 text-blue-700">
                                            {permission.resource}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="secondary">
                                            {permission.action}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        {permission.is_system_permission ? (
                                            <Badge variant="outline" className="bg-purple-50 text-purple-700">
                                                System
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline" className="bg-green-50 text-green-700">
                                                Custom
                                            </Badge>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={permission.is_active ? "default" : "secondary"}
                                            className={permission.is_active
                                                ? "bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400"
                                                : ""
                                            }
                                        >
                                            {permission.is_active ? "Active" : "Inactive"}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        {formatDate(permission.created_at)}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon">
                                                    <MoreHorizontal size={16} />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                <DropdownMenuSeparator />

                                                <DropdownMenuItem onClick={() => copyToClipboard(permission.name)}>
                                                    <Copy className="mr-2 h-4 w-4" />
                                                    Copy Permission Name
                                                </DropdownMenuItem>

                                                <PermissionGuard permission={RolePermission.UPDATE_ROLE}>
                                                    <DropdownMenuItem asChild>
                                                        <Link href={`/admin/permissions/${permission.id}/edit`}>
                                                            <Edit className="mr-2 h-4 w-4" />
                                                            Edit
                                                        </Link>
                                                    </DropdownMenuItem>
                                                </PermissionGuard>

                                                <DropdownMenuItem asChild>
                                                    <Link href={`/admin/roles?permission=${permission.name}`}>
                                                        <Shield className="mr-2 h-4 w-4" />
                                                        View Assigned Roles
                                                    </Link>
                                                </DropdownMenuItem>

                                                {!permission.is_system_permission && (
                                                    <PermissionGuard permission={RolePermission.DELETE_ROLE}>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            className="text-destructive"
                                                            onClick={() => setDeleteDialog(permission.id)}
                                                        >
                                                            <Trash2 className="mr-2 h-4 w-4" />
                                                            Delete
                                                        </DropdownMenuItem>
                                                    </PermissionGuard>
                                                )}
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Pagination */}
            {total > 0 && (
                <div className="flex items-center justify-between mt-4">
                    <div className="text-sm text-muted-foreground">
                        Showing {((page - 1) * limit) + 1} to {Math.min(page * limit, filteredPermissions.length)} of {filteredPermissions.length} permissions
                    </div>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            disabled={page === 1}
                        >
                            Previous
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPage(p => p + 1)}
                            disabled={page * limit >= filteredPermissions.length}
                        >
                            Next
                        </Button>
                    </div>
                </div>
            )}

            {/* Delete Dialog */}
            <AlertDialog open={!!deleteDialog} onOpenChange={() => setDeleteDialog(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {permissions.find(p => p.id === deleteDialog)?.is_system_permission
                                ? "System permissions cannot be deleted. You can deactivate them instead."
                                : "This action cannot be undone. This will permanently delete the permission and remove it from all roles."
                            }
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        {!permissions.find(p => p.id === deleteDialog)?.is_system_permission && (
                            <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={handleDelete}
                                disabled={deletePermissionMutation.isPending}
                            >
                                {deletePermissionMutation.isPending ? "Deleting..." : "Delete"}
                            </AlertDialogAction>
                        )}
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}