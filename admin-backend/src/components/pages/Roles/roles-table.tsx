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
    Key,
    Shield,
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
import { Role, UseRolesParams } from "@/types";
import { usePermissions } from "@/hooks/use-permissions";
import { RolePermission } from "@/types";
import { useRoles, useDeleteRole } from "@/hooks/api/roles";
import { PermissionGuard } from "@/components/shared/auth/permission-guard";

// interface RolesTableProps {
//     search: string;
//     includeInactive: boolean;
// }


// export function RolesTable({ search, includeInactive }: RolesTableProps) {
export function RolesTable({page, limit, search}: UseRolesParams) {
    const [deleteDialog, setDeleteDialog] = useState<string | null>(null);
    
    const { data: roles, isLoading, error } = useRoles({page, limit, search});
    const deleteRoleMutation = useDeleteRole();

    const {
        canUpdateRoles,
        canDeleteRoles,
        canAssignPermissions
    } = usePermissions();

    const filteredRoles = roles?.filter(role =>
        role.name.toLowerCase().includes(search ? search.toLocaleLowerCase() : "") ||
        role.display_name.toLowerCase().includes(search ? search.toLowerCase() : "")
    ) || [];

    const handleDelete = async () => {
        if (deleteDialog) {
            try {
                await deleteRoleMutation.mutateAsync(deleteDialog);
            } catch (error) {
                console.error("Failed to delete role:", error);
            }
            setDeleteDialog(null);
        }
    };

    if (error) {
        return (
            <div className="rounded-lg border p-8 text-center">
                <p className="text-destructive">Failed to load roles</p>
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
                <p className="mt-2 text-sm text-muted-foreground">Loading roles...</p>
            </div>
        );
    }

    return (
        <>
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Role</TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Permissions</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredRoles.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center py-8">
                                    <div className="text-muted-foreground">No roles found</div>
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredRoles.map((role: Role) => (
                                <TableRow key={role.id}>
                                    <TableCell>
                                        <div className="font-medium">{role.display_name}</div>
                                        <div className="text-sm text-muted-foreground">
                                            {role.name}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="max-w-[200px] truncate">
                                            {role.description || "No description"}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {role.is_system_role ? (
                                            <Badge variant="outline" className="bg-blue-50 text-blue-700">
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
                                            variant={role.is_active ? "default" : "secondary"}
                                            className={role.is_active
                                                ? "bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400"
                                                : ""
                                            }
                                        >
                                            {role.is_active ? "Active" : "Inactive"}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-wrap gap-1">
                                            {role.permissions?.slice(0, 3).map((permission) => (
                                                <Badge key={permission} variant="secondary" className="text-xs">
                                                    {permission.split(':')[1]}
                                                </Badge>
                                            ))}
                                            {role.permissions && role.permissions.length > 3 && (
                                                <Badge variant="outline" className="text-xs">
                                                    +{role.permissions.length - 3} more
                                                </Badge>
                                            )}
                                        </div>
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

                                                <PermissionGuard permission={RolePermission.UPDATE_ROLE}>
                                                    <DropdownMenuItem asChild>
                                                        <Link href={`/admin/roles/${role.id}/edit`}>
                                                            <Edit className="mr-2 h-4 w-4" />
                                                            Edit
                                                        </Link>
                                                    </DropdownMenuItem>
                                                </PermissionGuard>

                                                {canAssignPermissions && (
                                                    <DropdownMenuItem asChild>
                                                        <Link href={`/admin/roles/${role.id}/permissions`}>
                                                            <Shield className="mr-2 h-4 w-4" />
                                                            Manage Permissions
                                                        </Link>
                                                    </DropdownMenuItem>
                                                )}

                                                <PermissionGuard permission={RolePermission.DELETE_ROLE}>
                                                    {!role.is_system_role && (
                                                        <>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                className="text-destructive"
                                                                onClick={() => setDeleteDialog(role.id)}
                                                            >
                                                                <Trash2 className="mr-2 h-4 w-4" />
                                                                Delete
                                                            </DropdownMenuItem>
                                                        </>
                                                    )}
                                                </PermissionGuard>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Delete Dialog */}
            <AlertDialog open={!!deleteDialog} onOpenChange={() => setDeleteDialog(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the role
                            and remove all user assignments.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={handleDelete}
                            disabled={deleteRoleMutation.isPending}
                        >
                            {deleteRoleMutation.isPending ? "Deleting..." : "Delete"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}