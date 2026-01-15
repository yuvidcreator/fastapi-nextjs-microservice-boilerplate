// /src/components/pages/roles/role-fom.tsx
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useRouter } from "next/navigation";
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Loader2, Shield, Search } from "lucide-react";
import { Role, Permission } from "@/types";
import { useCreateRole, useUpdateRole } from "@/hooks/api/roles";
import { usePermissions as usePermissionsApi } from "@/hooks/api/permissions";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import axiosInstance from "@/lib/axios";

// Role form schema
const roleFormSchema = z.object({
    name: z.string()
        .min(3, "Role name must be at least 3 characters")
        .regex(/^[a-z_]+$/, "Role name must contain only lowercase letters and underscores"),
    display_name: z.string()
        .min(3, "Display name must be at least 3 characters")
        .max(50, "Display name must be at most 50 characters"),
    description: z.string().optional(),
    is_active: z.boolean().default(true),
});

type RoleFormData = z.infer<typeof roleFormSchema>;

interface RoleFormProps {
    role?: Role;
    isEdit?: boolean;
}

export function RoleForm({ role, isEdit = false }: RoleFormProps) {
    const router = useRouter();
    const createRole = useCreateRole();
    const updateRole = useUpdateRole();
    const [isLoading, setIsLoading] = useState(false);
    const [availablePermissions, setAvailablePermissions] = useState<Permission[]>([]);
    const [selectedPermissions, setSelectedPermissions] = useState<Set<string>>(new Set());
    const [searchTerm, setSearchTerm] = useState("");
    const [activeTab, setActiveTab] = useState("basic");

    const { data: permissionsData } = usePermissionsApi({ limit: 100 });

    useEffect(() => {
        if (permissionsData?.items) {
            setAvailablePermissions(permissionsData.items);
        }
    }, [permissionsData]);

    useEffect(() => {
        if (role?.permissions) {
            setSelectedPermissions(new Set(role.permissions));
        }
    }, [role]);

    const form = useForm<RoleFormData>({
        // resolver: zodResolver(roleFormSchema),
        resolver: undefined,
        defaultValues: role ? {
            name: role.name || "",
            display_name: role.display_name || "",
            description: role.description || "",
            is_active: role.is_active ?? true,
        } : {
            name: "",
            display_name: "",
            description: "",
            is_active: true,
        },
    });

    // Filter permissions by search term
    const filteredPermissions = useMemo(() =>
        availablePermissions.filter(permission =>
            permission.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            permission.display_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            permission.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            permission.resource.toLowerCase().includes(searchTerm.toLowerCase())
        ),
        [availablePermissions, searchTerm]
    );

    // Group permissions by resource
    const groupedPermissions = useMemo(() =>
        filteredPermissions.reduce((acc, permission) => {
            if (!acc[permission.resource]) {
                acc[permission.resource] = [];
            }
            acc[permission.resource].push(permission);
            return acc;
        }, {} as Record<string, Permission[]>),
        [filteredPermissions]
    );

    // old one
    // const onSubmit = async (data: RoleFormData) => {
    //     setIsLoading(true);
    //     try {
    //         if (isEdit && role) {
    //             await updateRole.mutateAsync({
    //                 id: role.id,
    //                 data: {
    //                     display_name: data.display_name,
    //                     description: data.description,
    //                     is_active: data.is_active,
    //                 },
    //             });
    //         } else {
    //             await createRole.mutateAsync(data);
    //         }

    //         toast.success(isEdit ? "Role updated successfully" : "Role created successfully");
    //         router.push("/roles");
    //         // eslint-disable-next-line @typescript-eslint/no-explicit-any
    //     } catch (error: any) {
    //         toast.error(error.response?.data?.detail || "Failed to save role");
    //         console.error("Failed to save role:", error);
    //     } finally {
    //         setIsLoading(false);
    //     }
    // };

    // Update your onSubmit function to handle conflicts:
    const onSubmit = async (data: RoleFormData) => {
        setIsLoading(true);
        try {
            if (isEdit && role) {
                await updateRole.mutateAsync({
                    id: role.id,
                    data: {
                        display_name: data.display_name,
                        description: data.description,
                        is_active: data.is_active,
                    },
                });
                toast.success("Role updated successfully");
                router.push("/roles");
            } else {
                // Check if role exists before creating
                // const existingRoles = await axiosInstance.get(`/roles?search=${data.name}`);
                // if (existingRoles.status === 200) {
                //     const roleExists = existingRoles.data.items.some(
                //         (r: Role) => r.name.toLowerCase() === data.name.toLowerCase()
                //     );
                //     if (roleExists) {
                //         toast.error(`Role "${data.name}" already exists`);
                //         setIsLoading(false);
                //         return;
                //     }
                // }


                await createRole.mutateAsync(data);
                toast.success("Role created successfully");
                router.push("/roles");
            }
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            console.error("Failed to save role:", error);

            if (error.response?.status === 409 || error.response?.status === 400) {
                toast.error("Role with this name already exists");
            } else {
                toast.error(error.response?.data?.detail || "Failed to save role");
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handlePermissionChange = useCallback((permissionName: string, checked: boolean | "indeterminate") => {
        setSelectedPermissions(prev => {
            const newSet = new Set(prev);
            if (checked === true) {
                newSet.add(permissionName);
            } else {
                newSet.delete(permissionName);
            }
            return newSet;
        });
    }, []);

    const handleSelectAllInResource = useCallback((resource: string, permissions: Permission[]) => {
        const permissionNames = permissions.map(p => p.name);

        setSelectedPermissions(prev => {
            const newSet = new Set(prev);
            const allSelected = permissionNames.every(name => newSet.has(name));

            if (allSelected) {
                // Deselect all
                permissionNames.forEach(name => newSet.delete(name));
            } else {
                // Select all
                permissionNames.forEach(name => newSet.add(name));
            }
            return newSet;
        });
    }, []);

    const handleSelectAll = useCallback(() => {
        const allPermissionNames = availablePermissions.map(p => p.name);

        setSelectedPermissions(prev => {
            if (prev.size === allPermissionNames.length) {
                // Deselect all
                return new Set();
            } else {
                // Select all
                return new Set(allPermissionNames);
            }
        });
    }, [availablePermissions]);

    // Convert Set to array for display
    const selectedPermissionsArray = useMemo(() =>
        Array.from(selectedPermissions),
        [selectedPermissions]
    );

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="basic">Basic Information</TabsTrigger>
                        <TabsTrigger value="permissions">
                            Permissions
                            {selectedPermissions.size > 0 && (
                                <Badge variant="secondary" className="ml-2">
                                    {selectedPermissions.size}
                                </Badge>
                            )}
                        </TabsTrigger>
                    </TabsList>

                    {/* Basic Information Tab */}
                    <TabsContent value="basic" className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Role Details</CardTitle>
                                <CardDescription>
                                    Define the basic information for this role
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                {!isEdit && (
                                    <FormField
                                        control={form.control}
                                        name="name"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Role Identifier *</FormLabel>
                                                <FormControl>
                                                    <Input
                                                        placeholder="e.g., content_manager"
                                                        {...field}
                                                        disabled={isLoading || isEdit}
                                                    />
                                                </FormControl>
                                                <FormDescription>
                                                    Used internally. Lowercase letters and underscores only.
                                                </FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                )}

                                <FormField
                                    control={form.control}
                                    name="display_name"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Display Name *</FormLabel>
                                            <FormControl>
                                                <Input
                                                    placeholder="e.g., Content Manager"
                                                    {...field}
                                                    disabled={isLoading}
                                                />
                                            </FormControl>
                                            <FormDescription>
                                                The name shown to users
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="description"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Description</FormLabel>
                                            <FormControl>
                                                <Textarea
                                                    placeholder="Describe the purpose of this role..."
                                                    className="min-h-[100px]"
                                                    {...field}
                                                    disabled={isLoading}
                                                />
                                            </FormControl>
                                            <FormDescription>
                                                Optional description of what this role is for
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="is_active"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                            <div className="space-y-0.5">
                                                <FormLabel className="text-base">Active Status</FormLabel>
                                                <FormDescription>
                                                    Role can be assigned to users if active
                                                </FormDescription>
                                            </div>
                                            <FormControl>
                                                <Switch
                                                    checked={field.value}
                                                    onCheckedChange={field.onChange}
                                                    disabled={isLoading}
                                                />
                                            </FormControl>
                                        </FormItem>
                                    )}
                                />
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Permissions Tab */}
                    <TabsContent value="permissions" className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Role Permissions</CardTitle>
                                <CardDescription>
                                    Select permissions to grant to users with this role
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                {/* Search Bar */}
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                                    <Input
                                        placeholder="Search permissions..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="pl-10"
                                    />
                                </div>

                                {/* Select All Button */}
                                <div className="flex items-center justify-between">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleSelectAll}
                                        size="sm"
                                    >
                                        {selectedPermissions.size === availablePermissions.length
                                            ? "Deselect All"
                                            : "Select All"}
                                    </Button>
                                    <div className="text-sm text-muted-foreground">
                                        {selectedPermissions.size} of {availablePermissions.length} permissions selected
                                    </div>
                                </div>

                                {/* Selected Permissions Summary */}
                                {selectedPermissions.size > 0 && (
                                    <div className="rounded-lg border p-4 bg-muted/50">
                                        <div className="flex items-center justify-between mb-2">
                                            <h4 className="text-sm font-medium">Selected Permissions</h4>
                                            <Badge variant="secondary">
                                                {selectedPermissions.size} selected
                                            </Badge>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            {selectedPermissionsArray.slice(0, 5).map(permissionName => {
                                                const permission = availablePermissions.find(p => p.name === permissionName);
                                                return (
                                                    <Badge key={permissionName} variant="default" className="gap-1">
                                                        <Shield className="h-3 w-3" />
                                                        {permission?.display_name || permissionName}
                                                    </Badge>
                                                );
                                            })}
                                            {selectedPermissions.size > 5 && (
                                                <Badge variant="outline">
                                                    +{selectedPermissions.size - 5} more
                                                </Badge>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Permissions by Resource */}
                                <div className="space-y-6">
                                    {Object.entries(groupedPermissions).map(([resource, permissions]) => (
                                        <div key={resource} className="border rounded-lg overflow-hidden">
                                            <div className="flex items-center justify-between bg-muted/50 p-4 border-b">
                                                <div>
                                                    <h4 className="font-medium capitalize">
                                                        {resource.replace(/_/g, ' ')}
                                                    </h4>
                                                    <p className="text-sm text-muted-foreground">
                                                        {permissions.length} permissions
                                                    </p>
                                                </div>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => handleSelectAllInResource(resource, permissions)}
                                                >
                                                    {permissions.every(p => selectedPermissions.has(p.name))
                                                        ? "Deselect All"
                                                        : "Select All"}
                                                </Button>
                                            </div>
                                            <div className="p-4 space-y-3">
                                                {permissions.map((permission) => (
                                                    <div
                                                        key={permission.id}
                                                        className={`flex items-start space-x-3 p-3 border rounded-lg transition-colors ${selectedPermissions.has(permission.name)
                                                            ? "bg-primary/10 border-primary"
                                                            : "hover:bg-accent"
                                                            }`}
                                                    >
                                                        <Checkbox
                                                            checked={selectedPermissions.has(permission.name)}
                                                            onCheckedChange={(checked) =>
                                                                handlePermissionChange(permission.name, checked)
                                                            }
                                                            id={`permission-${permission.id}`}
                                                            aria-label={`Select ${permission.display_name}`}
                                                        />
                                                        <label
                                                            htmlFor={`permission-${permission.id}`}
                                                            className="flex-1 cursor-pointer space-y-1"
                                                        >
                                                            <div className="font-medium">
                                                                {permission.display_name}
                                                            </div>
                                                            <div className="text-sm text-muted-foreground">
                                                                {permission.name}
                                                                <Badge variant="outline" className="ml-2 text-xs">
                                                                    {permission.action}
                                                                </Badge>
                                                            </div>
                                                            {permission.description && (
                                                                <p className="text-sm text-muted-foreground">
                                                                    {permission.description}
                                                                </p>
                                                            )}
                                                        </label>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {filteredPermissions.length === 0 && (
                                    <div className="text-center py-8 text-muted-foreground">
                                        No permissions found matching your search
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>

                {/* Action Buttons */}
                <div className="flex justify-between pt-4">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => router.back()}
                        disabled={isLoading}
                    >
                        Cancel
                    </Button>
                    <div className="flex gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                form.reset();
                                setSelectedPermissions(new Set());
                            }}
                            disabled={isLoading}
                        >
                            Reset
                        </Button>
                        <Button
                            type="submit"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Saving...
                                </>
                            ) : isEdit ? (
                                "Update Role"
                            ) : (
                                "Create Role"
                            )}
                        </Button>
                    </div>
                </div>
            </form>
        </Form>
    );
}