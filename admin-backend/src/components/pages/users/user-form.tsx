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
import { Loader2, Key, Shield } from "lucide-react";
import { User, Role } from "@/types";
import { useCreateUser, useUpdateUser } from "@/hooks/api/users";
import { useRoles } from "@/hooks/api/roles";
import { usePermissions } from "@/hooks/use-permissions";
import { toast } from "sonner";

// Enhanced user form schema
const userFormSchema = z.object({
    email: z.string().email("Please enter a valid email address"),
    username: z.string().min(3, "Username must be at least 3 characters").optional().or(z.literal("")),
    first_name: z.string().min(1, "First name is required").optional().or(z.literal("")),
    last_name: z.string().min(1, "Last name is required").optional().or(z.literal("")),
    mobile_number: z.string().optional(),
    bio: z.string().optional(),
    password: z.string().min(8, "Password must be at least 8 characters").optional(),
    confirm_password: z.string().optional(),
    roles: z.array(z.string()).default(["user"]),
    is_active: z.boolean().default(true),
    is_verified: z.boolean().default(true),
    is_superuser: z.boolean().default(false),
}).refine(data => {
    // Only require password for new users, not for edits
    if (!data.password) return true;
    return data.password === data.confirm_password;
}, {
    message: "Passwords do not match",
    path: ["confirm_password"],
});

type UserFormData = z.infer<typeof userFormSchema>;

interface UserFormProps {
    user?: User;
    isEdit?: boolean;
}

export function UserForm({ user, isEdit = false }: UserFormProps) {
    const router = useRouter();
    const createUser = useCreateUser();
    const updateUser = useUpdateUser();
    const [isLoading, setIsLoading] = useState(false);
    const [availableRoles, setAvailableRoles] = useState<Role[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const { data: rolesData } = useRoles();
    const { isSuperAdmin } = usePermissions();

    // Watch the roles field
    const watchRoles = useForm<UserFormData>().watch("roles");

    useEffect(() => {
        if (rolesData) {
            setAvailableRoles(rolesData);
        }
    }, [rolesData]);

    const form = useForm<UserFormData>({
        // resolver: zodResolver(userFormSchema),
        resolver: undefined,
        defaultValues: user ? {
            email: user.email || "",
            username: user.username || "",
            first_name: user.first_name || "",
            last_name: user.last_name || "",
            mobile_number: user.mobile_number || "",
            bio: user.bio || "",
            password: "", // Empty for edit
            confirm_password: "", // Empty for edit
            roles: user.roles || [],
            is_active: user.is_active ?? true,
            is_verified: user.is_verified ?? true,
            is_superuser: user.is_superuser ?? false,
        } : {
            email: "",
            username: "",
            first_name: "",
            last_name: "",
            mobile_number: "",
            bio: "",
            password: "",
            confirm_password: "",
            roles: [],
            is_active: true,
            is_verified: true,
            is_superuser: false,
        },
    });

    const onSubmit = async (data: UserFormData) => {
        setIsSubmitting(true);
        setIsLoading(true);
        try {
            // Prepare user data
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const userData: any = {
                email: data.email,
                username: data.username || undefined,
                first_name: data.first_name || undefined,
                last_name: data.last_name || undefined,
                mobile_number: data.mobile_number || undefined,
                bio: data.bio || undefined,
                roles: data.roles,
                is_verified: data.is_verified,
                is_active: data.is_active,
            };

            // Only include password for new users or if changed
            if (!isEdit || data.password) {
                userData.password = data.password;
                userData.confirm_password = data.confirm_password;
            }

            // Only super admins can create/update superusers
            if (isSuperAdmin && data.is_superuser) {
                userData.is_superuser = data.is_superuser;
            }

            if (isEdit && user) {
                await updateUser.mutateAsync({
                    id: user.id,
                    data: userData,
                });
            } else {
                await createUser.mutateAsync(userData);
            }

            toast.success(isEdit ? "User updated successfully" : "User created successfully");
            router.push("/users");
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            toast.error(error.response?.data?.detail || "Failed to save user");
            console.error("Failed to save user:", error);
        } finally {
            setIsLoading(false);
            setIsSubmitting(false);
        }
    };

    // Handle role selection with proper state management
    const handleRoleChange = useCallback((roleName: string, checked: boolean | "indeterminate") => {
        const currentRoles = form.getValues("roles") || [];
        
        if (checked === true) {
            // Add role if not already present
            if (!currentRoles.includes(roleName)) {
                form.setValue("roles", [...currentRoles, roleName]);
            }
        } else {
            // Remove role
            form.setValue("roles", currentRoles.filter(r => r !== roleName));
        }
    }, [form]);

    // Remove the div onClick handler and let only the checkbox handle changes
    // Also ensure the checkbox component doesn't cause infinite loops

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                {/* Basic Information Card */}
                <Card>
                    <CardHeader>
                        <CardTitle>Basic Information</CardTitle>
                        <CardDescription>
                            User&apos;s personal details and account information
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField
                                control={form.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Email *</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder="user@example.com"
                                                {...field}
                                                disabled={isLoading}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="username"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Username</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder="johndoe"
                                                {...field}
                                                disabled={isLoading}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField
                                control={form.control}
                                name="first_name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>First Name</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder="John"
                                                {...field}
                                                disabled={isLoading}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="last_name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Last Name</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder="Doe"
                                                {...field}
                                                disabled={isLoading}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="mobile_number"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Mobile Number</FormLabel>
                                    <FormControl>
                                        <Input
                                            placeholder="+1234567890"
                                            {...field}
                                            disabled={isLoading}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="bio"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Bio</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Tell us about yourself..."
                                            className="min-h-[100px]"
                                            {...field}
                                            disabled={isLoading}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {!isEdit && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <FormField
                                    control={form.control}
                                    name="password"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Password *</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="password"
                                                    placeholder="••••••••"
                                                    {...field}
                                                    disabled={isLoading}
                                                />
                                            </FormControl>
                                            <FormDescription>
                                                Set initial password for the user
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="confirm_password"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Confirm Password *</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="password"
                                                    placeholder="••••••••"
                                                    {...field}
                                                    disabled={isLoading}
                                                />
                                            </FormControl>
                                            <FormDescription>
                                                Re-enter the password
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Role Assignment Card */}
                <Card>
                    <CardHeader>
                        <CardTitle>Role Assignment</CardTitle>
                        <CardDescription>
                            Assign roles to control user permissions and access levels
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                {availableRoles
                                    .filter(role => role.is_active)
                                    .map((role) => {
                                        const currentRoles = form.watch("roles") || [];
                                        const isSelected = currentRoles.includes(role.name);
                                        
                                        return (
                                            <div
                                                key={role.id}
                                                className={`flex items-start space-x-3 p-3 border rounded-lg transition-colors ${isSelected
                                                        ? "bg-primary/10 border-primary"
                                                        : "hover:bg-accent"
                                                    }`}
                                            >
                                                <Checkbox
                                                    checked={isSelected}
                                                    onCheckedChange={(checked) => 
                                                        handleRoleChange(role.name, checked)
                                                    }
                                                    id={`role-${role.id}`}
                                                    aria-label={`Select ${role.display_name}`}
                                                />
                                                <label
                                                    htmlFor={`role-${role.id}`}
                                                    className="flex-1 cursor-pointer space-y-1"
                                                    onClick={(e) => {
                                                        // Prevent default to avoid double handling
                                                        e.preventDefault();
                                                        handleRoleChange(role.name, !isSelected);
                                                    }}
                                                >
                                                    <div className="font-medium">{role.display_name}</div>
                                                    <div className="text-sm text-muted-foreground">
                                                        {role.name}
                                                        {role.is_system_role && (
                                                            <Badge variant="outline" className="ml-2 text-xs">
                                                                System
                                                            </Badge>
                                                        )}
                                                    </div>
                                                    {role.description && (
                                                        <p className="text-xs text-muted-foreground">
                                                            {role.description}
                                                        </p>
                                                    )}
                                                </label>
                                            </div>
                                        );
                                    })}
                            </div>

                            {form.watch("roles") && form.watch("roles").length > 0 && (
                                <div className="pt-4 border-t">
                                    <h4 className="text-sm font-medium mb-2">Selected Roles:</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {form.watch("roles").map(roleName => {
                                            const role = availableRoles.find(r => r.name === roleName);
                                            return (
                                                <Badge key={roleName} variant="secondary" className="gap-1">
                                                    <Key className="h-3 w-3" />
                                                    {role?.display_name || roleName}
                                                </Badge>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Account Status Card */}
                <Card>
                    <CardHeader>
                        <CardTitle>Account Status</CardTitle>
                        <CardDescription>
                            Configure user account access and verification
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField
                                control={form.control}
                                name="is_active"
                                render={({ field }) => (
                                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                        <div className="space-y-0.5">
                                            <FormLabel className="text-base">Active Status</FormLabel>
                                            <FormDescription>
                                                User can login if active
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

                            <FormField
                                control={form.control}
                                name="is_verified"
                                render={({ field }) => (
                                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                        <div className="space-y-0.5">
                                            <FormLabel className="text-base">Email Verified</FormLabel>
                                            <FormDescription>
                                                Mark email as verified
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

                            {isSuperAdmin && (
                                <FormField
                                    control={form.control}
                                    name="is_superuser"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 md:col-span-2">
                                            <div className="space-y-0.5">
                                                <FormLabel className="text-base">Super Admin</FormLabel>
                                                <FormDescription>
                                                    Grant super admin privileges (full system access)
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
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Action Buttons */}
                <div className="flex justify-between pt-4">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => router.back()}
                        disabled={isLoading || isSubmitting}
                    >
                        Cancel
                    </Button>
                    <div className="flex gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                form.reset();
                            }}
                            disabled={isLoading || isSubmitting}
                        >
                            Reset
                        </Button>
                        <Button 
                            type="submit" 
                            disabled={isLoading || isSubmitting}
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Saving...
                                </>
                            ) : isEdit ? (
                                "Update User"
                            ) : (
                                "Create User"
                            )}
                        </Button>
                    </div>
                </div>
            </form>
        </Form>
    );
}