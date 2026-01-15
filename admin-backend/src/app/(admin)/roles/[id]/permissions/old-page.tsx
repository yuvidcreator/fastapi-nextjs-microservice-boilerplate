"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { PermissionGuard } from "@/components/shared/auth/permission-guard";
import { Permission, RolePermission } from "@/types";
import { ArrowLeft, Shield, Save, Search } from "lucide-react";
import Link from "next/link";
import { useRole, useRolePermissions, useAssignPermissionToRole, useRemovePermissionFromRole } from "@/hooks/api/roles";
import { usePermissions } from "@/hooks/api/permissions";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function RolePermissionsPage({ params }: { params: { id: string } }) {
    // const params = useParams();
    const router = useRouter();
    const roleId = params.id as string;

    const { data: role, isLoading: roleLoading } = useRole(roleId);
    const { data: currenRolePermissions } = useRolePermissions(roleId);
    const { data: allPermissions } = usePermissions({ limit: 100 });

    const assignPermission = useAssignPermissionToRole();
    const removePermission = useRemovePermissionFromRole();

    const [searchTerm, setSearchTerm] = useState("");
    const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
    const [currentPermissions, setCurrentPermissions] = useState<Permission[]>([]);

    // Fetch permissions on mount
    useEffect(() => {
        const fetchPermissions = async () => {
            try {
                const response = await fetch(`/api/roles/${params.id}/permissions`);
                const data = await response.json();
                setCurrentPermissions(data.permissions);
                setSelectedPermissions(data.permissions.map((p: { id: string; }) => p.id));
            } catch (error) {
                console.error('Error fetching permissions:', error);
            }
        };
        
        fetchPermissions();
    }, [params.id]);

    if (roleLoading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    if (!role) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <div className="text-center">
                    <h3 className="text-lg font-semibold">Role not found</h3>
                    <Button
                        onClick={() => router.push("/roles")}
                        className="mt-4"
                        variant="outline"
                    >
                        Go back to roles
                    </Button>
                </div>
            </div>
        );
    }

    const filteredPermissions = allPermissions?.items?.filter(permission =>
        permission.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        permission.display_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        permission.resource.toLowerCase().includes(searchTerm.toLowerCase())
    ) || [];

    // Group permissions by resource
    const groupedPermissions = filteredPermissions.reduce((acc, permission) => {
        if (!acc[permission.resource]) {
            acc[permission.resource] = [];
        }
        acc[permission.resource].push(permission);
        return acc;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }, {} as Record<string, any[]>);

    const handlePermissionToggle = async (permissionId: string, permissionName: string) => {
        const isCurrentlySelected = selectedPermissions.includes(permissionId);

        try {
            if (isCurrentlySelected) {
                await removePermission.mutateAsync({
                    roleId,
                    permissionId,
                });
                setSelectedPermissions(selectedPermissions.filter(id => id !== permissionId));
            } else {
                await assignPermission.mutateAsync({
                    roleId,
                    permissionId,
                });
                setSelectedPermissions([...selectedPermissions, permissionId]);
            }
        } catch (error) {
            console.error("Failed to toggle permission:", error);
        }
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const handleSelectAllInResource = async (resource: string, permissions: any[]) => {
        const permissionIds = permissions.map(p => p.id);
        const allSelected = permissionIds.every(id => selectedPermissions.includes(id));

        try {
            if (allSelected) {
                // Remove all permissions in this resource
                for (const permission of permissions) {
                    await removePermission.mutateAsync({
                        roleId,
                        permissionId: permission.id,
                    });
                }
                setSelectedPermissions(selectedPermissions.filter(id => !permissionIds.includes(id)));
            } else {
                // Add all permissions in this resource
                for (const permission of permissions) {
                    await assignPermission.mutateAsync({
                        roleId,
                        permissionId: permission.id,
                    });
                }
                const newSelected = [...selectedPermissions];
                permissionIds.forEach(id => {
                    if (!newSelected.includes(id)) {
                        newSelected.push(id);
                    }
                });
                setSelectedPermissions(newSelected);
            }
        } catch (error) {
            console.error("Failed to bulk update permissions:", error);
        }
    };

    const handleSaveAll = async () => {
        toast.info("Permissions are saved automatically when toggled");
    };

    return (
        <PermissionGuard permission={RolePermission.ASSIGN_PERMISSIONS}>
            <div className="container max-w-6xl mx-auto p-4 md:p-6">
                <div className="mb-6">
                    <Link
                        href="/admin/roles"
                        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to roles
                    </Link>
                    <div className="flex justify-between items-start">
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight">Manage Role Permissions</h1>
                            <p className="text-muted-foreground">
                                {role.display_name} ({role.name})
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            <Badge variant="outline">
                                {selectedPermissions.length} permissions
                            </Badge>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleSaveAll}
                                disabled={assignPermission.isPending || removePermission.isPending}
                            >
                                <Save className="mr-2 h-4 w-4" />
                                Save All
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="grid gap-6">
                    {/* Search and Stats */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Permission Management</CardTitle>
                            <CardDescription>
                                Select permissions to grant to users with the {role.display_name} role
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                                <Input
                                    placeholder="Search permissions..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-10"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="rounded-lg border p-4 text-center">
                                    <div className="text-2xl font-bold">{selectedPermissions.length}</div>
                                    <div className="text-sm text-muted-foreground">Selected</div>
                                </div>
                                <div className="rounded-lg border p-4 text-center">
                                    <div className="text-2xl font-bold">{filteredPermissions.length}</div>
                                    <div className="text-sm text-muted-foreground">Available</div>
                                </div>
                                <div className="rounded-lg border p-4 text-center">
                                    <div className="text-2xl font-bold">
                                        {allPermissions?.total || 0}
                                    </div>
                                    <div className="text-sm text-muted-foreground">Total</div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Permissions by Resource */}
                    <div className="space-y-6">
                        {Object.entries(groupedPermissions).map(([resource, permissions]) => (
                            <Card key={resource}>
                                <CardHeader>
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <CardTitle className="capitalize">
                                                {resource.replace(/_/g, ' ')}
                                            </CardTitle>
                                            <CardDescription>
                                                {permissions.length} permissions in this category
                                            </CardDescription>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleSelectAllInResource(resource, permissions)}
                                            disabled={assignPermission.isPending || removePermission.isPending}
                                        >
                                            {permissions.every(p => selectedPermissions.includes(p.id))
                                                ? "Deselect All"
                                                : "Select All"}
                                        </Button>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {permissions.map((permission) => (
                                            <div
                                                key={permission.id}
                                                className={`flex items-center space-x-3 p-3 border rounded-lg transition-colors ${selectedPermissions.includes(permission.id)
                                                        ? "bg-primary/10 border-primary"
                                                        : "hover:bg-accent"
                                                    }`}
                                                onClick={() => handlePermissionToggle(permission.id, permission.name)}
                                            >
                                                <Checkbox
                                                    checked={selectedPermissions.includes(permission.id)}
                                                    onCheckedChange={() => handlePermissionToggle(permission.id, permission.name)}
                                                    id={`permission-${permission.id}`}
                                                />
                                                <label
                                                    htmlFor={`permission-${permission.id}`}
                                                    className="flex-1 cursor-pointer"
                                                >
                                                    <div className="font-medium">
                                                        {permission.display_name}
                                                    </div>
                                                    <div className="text-sm text-muted-foreground">
                                                        {permission.name}
                                                    </div>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <Badge variant="outline" className="text-xs">
                                                            {permission.resource}
                                                        </Badge>
                                                        <Badge variant="secondary" className="text-xs">
                                                            {permission.action}
                                                        </Badge>
                                                        {permission.is_system_permission && (
                                                            <Badge variant="outline" className="text-xs">
                                                                System
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            </div>
        </PermissionGuard>
    );
}