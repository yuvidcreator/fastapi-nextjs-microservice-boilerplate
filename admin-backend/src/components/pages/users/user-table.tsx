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
    UserCheck,
    UserX,
    Eye,
    Key,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { Role, User, UserRoles } from "@/types";

import { usePermissions } from "@/hooks/use-permissions";
import { UserPermission } from "@/types";
import { useUsers, useDeleteUser, useUpdateUser } from "@/hooks/api/users";
import { useDebounce } from "@/hooks/use-debounce";
import { PermissionGuard } from "@/components/shared/auth/permission-guard";

interface UsersTableProps {
    search: string;
    roleFilter?: string;
    statusFilter?: boolean;
}

export function UsersTable({ search, roleFilter, statusFilter }: UsersTableProps) {
    const [deleteDialog, setDeleteDialog] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [limit] = useState(10);

    const debouncedSearch = useDebounce(search, 300);

    const { data: usersData, isLoading, error } = useUsers({
        page,
        limit,
        search: debouncedSearch,
        role: roleFilter,
        is_active: statusFilter,
    });

    const deleteUserMutation = useDeleteUser();
    const updateUserMutation = useUpdateUser();

    const {
        canUpdateUsers,
        canDeleteUsers,
        canAssignRoles,
        canDeactivateUser
    } = usePermissions();

    const users = usersData?.items || [];
    const total = usersData?.total || 0;

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    const handleToggleStatus = async (user: User) => {
        try {
            await updateUserMutation.mutateAsync({
                id: user.id,
                data: { is_active: !user.is_active }
            });
        } catch (error) {
            console.error("Failed to toggle user status:", error);
        }
    };

    const handleDelete = async () => {
        if (deleteDialog) {
            try {
                await deleteUserMutation.mutateAsync(deleteDialog);
            } catch (error) {
                console.error("Failed to delete user:", error);
            }
            setDeleteDialog(null);
        }
    };

    if (error) {
        return (
            <div className="rounded-lg border p-8 text-center">
                <p className="text-destructive">Failed to load users</p>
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
                <p className="mt-2 text-sm text-muted-foreground">Loading users...</p>
            </div>
        );
    }

    // console.log(usersData);

    return (
        <>
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>User</TableHead>
                            <TableHead className="hidden sm:table-cell">Status</TableHead>
                            <TableHead className="hidden lg:table-cell">Roles</TableHead>
                            <TableHead className="hidden md:table-cell">Created</TableHead>
                            <TableHead className="hidden md:table-cell">Last Login</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {users.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center py-8">
                                    <div className="text-muted-foreground">No users found</div>
                                </TableCell>
                            </TableRow>
                        ) : (
                            users.map((user: User) => (
                                <TableRow key={user.id}>
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <Avatar className="h-9 w-9">
                                                <AvatarFallback>
                                                    {user.first_name?.[0]?.toUpperCase() ||
                                                        user.last_name?.[0]?.toUpperCase() ||
                                                        user.email[0].toUpperCase()}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="space-y-1">
                                                <p className="font-medium">
                                                    {user.first_name && user.last_name
                                                        ? `${user.first_name} ${user.last_name}`
                                                        : user.email}
                                                </p>
                                                <p className="text-sm text-muted-foreground">{user.email}</p>
                                                <div className="flex gap-2 sm:hidden">
                                                    <Badge
                                                        variant={user.is_active ? "default" : "secondary"}
                                                        className={user.is_active
                                                            ? "bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400"
                                                            : ""
                                                        }
                                                    >
                                                        {user.is_active ? "Active" : "Inactive"}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="hidden sm:table-cell">
                                        <Badge
                                            variant={user.is_active ? "default" : "secondary"}
                                            className={user.is_active
                                                ? "bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400"
                                                : ""
                                            }
                                        >
                                            {user.is_active ? "Active" : "Inactive"}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="hidden lg:table-cell">
                                        <div className="flex flex-wrap gap-1">
                                            {/* {user.roles?.map((role) => (
                                                <Badge key={role} variant="outline" className="text-xs">
                                                    {role}
                                                </Badge>
                                            ))} */}
                                            {
                                                user.user_roles?.map((role: UserRoles) => (
                                                    <Badge key={role.role_id} variant="outline" className="text-xs">
                                                        {role.role_obj.display_name}
                                                    </Badge>
                                                ))
                                            }
                                        </div>
                                    </TableCell>
                                    <TableCell className="hidden md:table-cell">
                                        {formatDate(user.created_at)}
                                    </TableCell>
                                    <TableCell className="hidden md:table-cell">
                                        {user.last_login_at ? formatDate(user.last_login_at) : "Never"}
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
                                                <DropdownMenuItem asChild>
                                                    <Link href={`/users/${user.id}`}>
                                                        <Eye className="mr-2 h-4 w-4" />
                                                        View
                                                    </Link>
                                                </DropdownMenuItem>

                                                <PermissionGuard permission={UserPermission.UPDATE_USER}>
                                                    <DropdownMenuItem asChild>
                                                        <Link href={`/users/${user.id}/edit`}>
                                                            <Edit className="mr-2 h-4 w-4" />
                                                            Edit
                                                        </Link>
                                                    </DropdownMenuItem>
                                                </PermissionGuard>

                                                {canAssignRoles && (
                                                    <DropdownMenuItem asChild>
                                                        <Link href={`/users/${user.id}/roles`}>
                                                            <Key className="mr-2 h-4 w-4" />
                                                            Manage Roles
                                                        </Link>
                                                    </DropdownMenuItem>
                                                )}

                                                {canDeactivateUser && (
                                                    <DropdownMenuItem
                                                        onClick={() => handleToggleStatus(user)}
                                                        disabled={updateUserMutation.isPending}
                                                    >
                                                        {user.is_active ? (
                                                            <>
                                                                <UserX className="mr-2 h-4 w-4" />
                                                                Deactivate
                                                            </>
                                                        ) : (
                                                            <>
                                                                <UserCheck className="mr-2 h-4 w-4" />
                                                                Activate
                                                            </>
                                                        )}
                                                    </DropdownMenuItem>
                                                )}

                                                <PermissionGuard permission={UserPermission.DELETE_USER}>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem
                                                        className="text-destructive"
                                                        onClick={() => setDeleteDialog(user.id)}
                                                        disabled={user.id === "current-user-id"} // Prevent deleting self
                                                    >
                                                        <Trash2 className="mr-2 h-4 w-4" />
                                                        Delete
                                                    </DropdownMenuItem>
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

            {/* Pagination */}
            {total > 0 && (
                <div className="flex items-center justify-between mt-4">
                    <div className="text-sm text-muted-foreground">
                        Showing {((page - 1) * limit) + 1} to {Math.min(page * limit, total)} of {total} users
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
                            disabled={page * limit >= total}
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
                            This action cannot be undone. This will permanently delete the user
                            account and remove all associated data.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={handleDelete}
                            disabled={deleteUserMutation.isPending}
                        >
                            {deleteUserMutation.isPending ? "Deleting..." : "Delete"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}