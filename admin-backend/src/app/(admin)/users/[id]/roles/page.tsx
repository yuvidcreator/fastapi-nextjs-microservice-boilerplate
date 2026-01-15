"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { PermissionGuard } from "@/components/shared/auth/permission-guard";
import { UserPermission } from "@/types";
import { ArrowLeft, Key, Save, Plus, Trash2, Clock } from "lucide-react";
import Link from "next/link";
import { useUser, useAssignUserRole, useRemoveUserRole } from "@/hooks/api/users";
import { useRoles } from "@/hooks/api/roles";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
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

export default function UserRolesPage() {
    const params = useParams();
    const router = useRouter();
    const userId = params.id as string;

    const { data: user, isLoading: userLoading } = useUser(userId);
    const { data: allRoles, isLoading: rolesLoading } = useRoles();

    const assignRole = useAssignUserRole();
    const removeRole = useRemoveUserRole();

    const [selectedRole, setSelectedRole] = useState<string>("");
    const [expirationDate, setExpirationDate] = useState<string>("");
    const [roleToRemove, setRoleToRemove] = useState<string | null>(null);

    const handleAssignRole = async () => {
        if (!selectedRole) {
            toast.error("Please select a role");
            return;
        }

        try {
            await assignRole.mutateAsync({
                userId,
                role: selectedRole,
                expiresAt: expirationDate || undefined,
            });
            setSelectedRole("");
            setExpirationDate("");
        } catch (error) {
            console.error("Failed to assign role:", error);
        }
    };

    const handleRemoveRole = async (role: string) => {
        try {
            await removeRole.mutateAsync({ userId, role });
            setRoleToRemove(null);
        } catch (error) {
            console.error("Failed to remove role:", error);
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    if (userLoading || rolesLoading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    if (!user) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <div className="text-center">
                    <h3 className="text-lg font-semibold">User not found</h3>
                    <Button
                        onClick={() => router.push("/admin/users")}
                        className="mt-4"
                        variant="outline"
                    >
                        Go back to users
                    </Button>
                </div>
            </div>
        );
    }

    const availableRoles = allRoles?.filter(role =>
        !user.roles?.includes(role.name) && role.is_active
    ) || [];

    return (
        <PermissionGuard permission={UserPermission.ASSIGN_ROLES}>
            <div className="container max-w-4xl mx-auto p-4 md:p-6">
                <div className="mb-6">
                    <Link
                        href={`/admin/users/${userId}`}
                        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to user profile
                    </Link>
                    <div className="flex justify-between items-start">
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight">Manage User Roles</h1>
                            <p className="text-muted-foreground">
                                {user.first_name && user.last_name
                                    ? `Managing roles for ${user.first_name} ${user.last_name}`
                                    : `Managing roles for ${user.email}`}
                            </p>
                        </div>
                        <Badge variant="outline">
                            {user.roles?.length || 0} roles assigned
                        </Badge>
                    </div>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                    {/* Current Roles */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Assigned Roles</CardTitle>
                            <CardDescription>
                                Current roles assigned to this user
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {user.roles && user.roles.length > 0 ? (
                                <div className="space-y-3">
                                    {user.roles.map((role) => {
                                        const roleInfo = allRoles?.find(r => r.name === role);
                                        return (
                                            <div
                                                key={role}
                                                className="flex items-center justify-between p-3 border rounded-lg"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                                                        <Key className="h-4 w-4 text-primary" />
                                                    </div>
                                                    <div>
                                                        <div className="font-medium">
                                                            {roleInfo?.display_name || role}
                                                        </div>
                                                        <div className="text-sm text-muted-foreground">
                                                            {role}
                                                            {roleInfo?.is_system_role && (
                                                                <Badge variant="outline" className="ml-2 text-xs">
                                                                    System
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setRoleToRemove(role)}
                                                    className="text-destructive hover:text-destructive/90"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="text-center py-8 text-muted-foreground">
                                    No roles assigned to this user
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Assign New Role */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Assign New Role</CardTitle>
                            <CardDescription>
                                Add a new role to this user
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Select Role</label>
                                <select
                                    className="w-full p-2 border rounded-md"
                                    value={selectedRole}
                                    onChange={(e) => setSelectedRole(e.target.value)}
                                >
                                    <option value="">Choose a role...</option>
                                    {availableRoles.map((role) => (
                                        <option key={role.id} value={role.name}>
                                            {role.display_name} ({role.name})
                                            {role.is_system_role && " [System]"}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    Expiration Date (Optional)
                                </label>
                                <Input
                                    type="datetime-local"
                                    value={expirationDate}
                                    onChange={(e) => setExpirationDate(e.target.value)}
                                    placeholder="Leave empty for permanent"
                                />
                                <p className="text-xs text-muted-foreground">
                                    Role will automatically expire at this date
                                </p>
                            </div>

                            <Button
                                onClick={handleAssignRole}
                                disabled={!selectedRole || assignRole.isPending}
                                className="w-full"
                            >
                                {assignRole.isPending ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Assigning...
                                    </>
                                ) : (
                                    <>
                                        <Plus className="mr-2 h-4 w-4" />
                                        Assign Role
                                    </>
                                )}
                            </Button>

                            {/* Role Permissions Preview */}
                            {selectedRole && (
                                <div className="pt-4 border-t">
                                    <h4 className="text-sm font-medium mb-2">Role Permissions:</h4>
                                    <div className="space-y-1">
                                        {allRoles
                                            ?.find(r => r.name === selectedRole)
                                            ?.permissions?.map(permission => (
                                                <div
                                                    key={permission}
                                                    className="text-xs px-2 py-1 bg-accent rounded"
                                                >
                                                    {permission}
                                                </div>
                                            ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Remove Role Dialog */}
                <AlertDialog open={!!roleToRemove} onOpenChange={() => setRoleToRemove(null)}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Remove Role</AlertDialogTitle>
                            <AlertDialogDescription>
                                Are you sure you want to remove the role &quot;{roleToRemove}&quot; from this user?
                                This action cannot be undone.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() => roleToRemove && handleRemoveRole(roleToRemove)}
                                disabled={removeRole.isPending}
                            >
                                {removeRole.isPending ? "Removing..." : "Remove Role"}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </PermissionGuard>
    );
}