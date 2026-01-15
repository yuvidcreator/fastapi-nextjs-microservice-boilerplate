// src/app/(admin)/roles/[id]/permissions/page.tsx
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Save, ArrowLeft } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import Link from "next/link";
import { toast } from "sonner";

interface Permission {
    id: number;
    name: string;
    description: string;
    module: string;
}

export default function RolePermissionsPage() {
    const params = useParams();
    const router = useRouter();
    const roleId = params.id as string;

    const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
    const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    // Group permissions by module
    const groupedPermissions = useMemo(() => {
        return allPermissions.reduce((acc, permission) => {
            if (!acc[permission.module]) {
                acc[permission.module] = [];
            }
            acc[permission.module].push(permission);
            return acc;
        }, {} as Record<string, Permission[]>);
    }, [allPermissions]);

    // Fetch all available permissions and current role's permissions
    useEffect(() => {
        const fetchData = async () => {
            try {
                setIsLoading(true);

                // Fetch all permissions
                const permsResponse = await fetch('/api/admin/permissions');
                if (!permsResponse.ok) throw new Error('Failed to fetch permissions');
                const permsData = await permsResponse.json();
                setAllPermissions(permsData.permissions || []);

                // If editing existing role, fetch current permissions
                if (roleId !== 'new') {
                    const rolePermsResponse = await fetch(`/api/admin/roles/${roleId}/permissions`);
                    if (rolePermsResponse.ok) {
                        const rolePermsData = await rolePermsResponse.json();
                        setSelectedPermissions(rolePermsData.permissions?.map((p: Permission) => p.id) || []);
                    }
                }
            } catch (error) {
                console.error('Error fetching data:', error);
                toast.error("Failed to load permissions");
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [roleId]);

    // Handle individual permission toggle
    const handlePermissionToggle = useCallback((permissionId: number) => {
        setSelectedPermissions(prev => {
            if (prev.includes(permissionId)) {
                return prev.filter(id => id !== permissionId);
            } else {
                return [...prev, permissionId];
            }
        });
    }, []);

    // Handle select all in a module
    const handleModuleSelectAll = useCallback((moduleName: string) => {
        const modulePermissions = groupedPermissions[moduleName] || [];
        const modulePermissionIds = modulePermissions.map(p => p.id);

        setSelectedPermissions(prev => {
            // Check if all permissions in this module are already selected
            const allSelected = modulePermissionIds.every(id => prev.includes(id));

            if (allSelected) {
                // Deselect all permissions in this module
                return prev.filter(id => !modulePermissionIds.includes(id));
            } else {
                // Select all permissions in this module
                const newSelection = [...prev];
                modulePermissionIds.forEach(id => {
                    if (!newSelection.includes(id)) {
                        newSelection.push(id);
                    }
                });
                return newSelection;
            }
        });
    }, [groupedPermissions]);

    // Handle select all permissions
    const handleSelectAll = useCallback(() => {
        const allPermissionIds = allPermissions.map(p => p.id);

        setSelectedPermissions(prev => {
            if (prev.length === allPermissionIds.length) {
                // Deselect all
                return [];
            } else {
                // Select all
                return [...allPermissionIds];
            }
        });
    }, [allPermissions]);

    // Save permissions
    const handleSave = async () => {
        try {
            setIsSaving(true);

            const method = roleId === 'new' ? 'POST' : 'PUT';
            const url = roleId === 'new'
                ? '/api/admin/roles'
                : `/api/admin/roles/${roleId}/permissions`;

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    permission_ids: selectedPermissions,
                    // For new role, you might need to pass role name as well
                    ...(roleId === 'new' && { name: 'New Role' }) // You should get this from form state
                }),
            });

            if (!response.ok) throw new Error('Failed to save permissions');

            toast.success("Permissions saved successfully");

            if (roleId === 'new') {
                const data = await response.json();
                router.push(`/admin/roles/${data.role.id}/permissions`);
            }
        } catch (error) {
            console.error('Error saving permissions:', error);
            toast.error("Failed to save permissions");
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    return (
        <div className="container mx-auto py-6">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                    <Link href="/admin/roles">
                        <Button variant="outline" size="icon">
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                    </Link>
                    <h1 className="text-3xl font-bold">
                        {roleId === 'new' ? 'Create Role Permissions' : 'Edit Role Permissions'}
                    </h1>
                </div>

                <Button onClick={handleSave} disabled={isSaving}>
                    {isSaving ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                        <Save className="h-4 w-4 mr-2" />
                    )}
                    Save Permissions
                </Button>
            </div>

            <div className="mb-6">
                <Button variant="outline" onClick={handleSelectAll}>
                    {selectedPermissions.length === allPermissions.length ? 'Deselect All' : 'Select All'}
                </Button>
                <span className="ml-4 text-sm text-gray-500">
                    {selectedPermissions.length} of {allPermissions.length} permissions selected
                </span>
            </div>

            <div className="grid gap-6">
                {Object.entries(groupedPermissions).map(([moduleName, permissions]) => (
                    <Card key={moduleName}>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardTitle className="capitalize">{moduleName}</CardTitle>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleModuleSelectAll(moduleName)}
                                >
                                    {permissions.every(p => selectedPermissions.includes(p.id))
                                        ? 'Deselect All'
                                        : 'Select All'} in module
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {permissions.map((permission) => (
                                    <div
                                        key={permission.id}
                                        className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-gray-50"
                                    >
                                        <Checkbox
                                            id={`perm-${permission.id}`}
                                            checked={selectedPermissions.includes(permission.id)}
                                            onCheckedChange={() => handlePermissionToggle(permission.id)}
                                        />
                                        <div className="grid gap-1.5">
                                            <label
                                                htmlFor={`perm-${permission.id}`}
                                                className="text-sm font-medium leading-none cursor-pointer"
                                            >
                                                {permission.name}
                                            </label>
                                            <p className="text-sm text-gray-500">
                                                {permission.description}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}