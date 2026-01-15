// src/app/(admin)/users/[id]/edit/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/hooks/use-permissions';
import { PermissionGuard } from '@/components/shared/auth/permission-guard';
import { Button } from '@/components/ui/button';
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { userService } from '@/services/users/user.service';
import { roleService } from '@/services/roles-permissions/roles.service';
import { User } from '@/types';


const userEditSchema = z.object({
    email: z.email('Please enter a valid email address'),
    username: z.string().min(3, 'Username must be at least 3 characters'),
    mobile_number: z.string().optional().nullable(),
    first_name: z.string().optional().nullable(),
    last_name: z.string().optional().nullable(),
    bio: z.string().max(500, 'Bio must be less than 500 characters').optional().nullable(),
    roles: z.array(z.string()).default([]).optional(),
    is_active: z.boolean().default(true),
    is_verified: z.boolean().default(false),
});

type UserEditFormData = z.infer<typeof userEditSchema>;

export default function EditUserPage() {
    const router = useRouter();
    const params = useParams();
    const userId = params.id as string;
    const queryClient = useQueryClient();
    const { canUpdateUsers } = usePermissions();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [userRoles, setUserRoles] = useState<string[]>([]);

    // Fetch user data
    const { data: user, isLoading: isLoadingUser } = useQuery({
        queryKey: ['user', userId],
        queryFn: () => userService.getUserById(userId),
        enabled: !!userId,
    });

    // Fetch available roles
    const { data: availableRoles } = useQuery({
        queryKey: ['roles'],
        queryFn: () => roleService.getRoles(),
    });

    // Fetch user roles
    useEffect(() => {
        if (userId) {
            userService.getUserRoles(userId).then(setUserRoles);
        }
    }, [userId]);

    const form = useForm<UserEditFormData>({
        // resolver: zodResolver(userEditSchema),
        resolver: undefined,
        defaultValues: {
            email: user?.email || "",
            username: user?.username || "",
            mobile_number: user?.mobile_number || null,
            first_name: user?.first_name || null,
            last_name: user?.last_name || null,
            bio: user?.bio || null,
            roles: user?.roles || [],
            is_active: user?.is_active || true,
            is_verified: user?.is_verified || false,
        },
    });

    // Update form when user data loads
    useEffect(() => {
        if (user) {
            form.reset({
                email: user?.email || "",
                username: user?.username || "",
                mobile_number: user?.mobile_number || null,
                first_name: user?.first_name || null,
                last_name: user?.last_name || null,
                bio: user?.bio || null,
                roles: user?.roles || [],
                is_active: user?.is_active || true,
                is_verified: user?.is_verified || false,
            });
        }
    }, [user, form]);

    const updateMutation = useMutation({
        mutationFn: (data: UserEditFormData) =>
            userService.updateUser(userId, data as User ),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['user', userId] });
            queryClient.invalidateQueries({ queryKey: ['users'] });
            toast.success('User updated successfully!');
            router.push(`/users/${userId}`);
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any) => {
            toast.error(error.detail || 'Failed to update user');
        },
    });

    const assignRoleMutation = useMutation({
        mutationFn: (role: string) =>
            userService.assignUserRole(userId, role),
        onSuccess: () => {
            toast.success('Role assigned successfully!');
            userService.getUserRoles(userId).then(setUserRoles);
            queryClient.invalidateQueries({ queryKey: ['user', userId] });
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any) => {
            toast.error(error.detail || 'Failed to assign role');
        },
    });

    const removeRoleMutation = useMutation({
        mutationFn: (role: string) =>
            userService.removeUserRole(userId, role),
        onSuccess: () => {
            toast.success('Role removed successfully!');
            userService.getUserRoles(userId).then(setUserRoles);
            queryClient.invalidateQueries({ queryKey: ['user', userId] });
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any) => {
            toast.error(error.detail || 'Failed to remove role');
        },
    });

    const onSubmit = async (data: UserEditFormData) => {
        if (!canUpdateUsers) {
            toast.error('You do not have permission to update users');
            return;
        }

        setIsSubmitting(true);

        try {
            updateMutation.mutate(data);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            console.error('Update user error:', error);
            toast.error(error.detail || 'Failed to update user');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleAssignRole = (role: string) => {
        assignRoleMutation.mutate(role);
    };

    const handleRemoveRole = (role: string) => {
        removeRoleMutation.mutate(role);
    };

    if (isLoadingUser) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-center">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
                    <p className="mt-2 text-sm text-gray-500">Loading user data...</p>
                </div>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-center">
                    <h3 className="text-lg font-semibold">User not found</h3>
                    <p className="text-muted-foreground mt-2">
                        The user you&apos;re trying to edit doesn&apos;t exist.
                    </p>
                    <Button className="mt-4" onClick={() => router.push('/users')}>
                        Back to Users
                    </Button>
                </div>
            </div>
        );
    }

    const unassignedRoles = availableRoles?.filter(
        (role) => !userRoles.includes(role.name)
    );

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Edit User</h1>
                    <p className="text-muted-foreground">
                        Update user information and permissions
                    </p>
                </div>
                <Button variant="outline" onClick={() => router.push(`/users/${userId}`)}>
                    View User
                </Button>
            </div>

            <PermissionGuard permission="users:update" fallback={
                <Card>
                    <CardContent className="pt-6">
                        <div className="text-center py-8">
                            <h3 className="text-lg font-semibold mb-2">Access Denied</h3>
                            <p className="text-muted-foreground">
                                You don&apos;t have permission to update users.
                            </p>
                        </div>
                    </CardContent>
                </Card>
            }>
                <div className="grid gap-6 md:grid-cols-3">
                    <Card className="md:col-span-2">
                        <CardHeader>
                            <CardTitle>User Information</CardTitle>
                            <CardDescription>
                                Update the user&apos;s personal information
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Form {...form}>
                                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                                    <div className="grid gap-6 md:grid-cols-2">
                                        <FormField
                                            control={form.control}
                                            name="email"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Email *</FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="user@example.com" {...field} />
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
                                                    <FormLabel>Username *</FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="johndoe" {...field} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name="first_name"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>First Name</FormLabel>
                                                    <FormControl>
                                                        {/* <Input placeholder="Your Fisrt Name" {...field} /> */}
                                                        <Input {...form.register("first_name")} />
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
                                                        {/* <Input placeholder="Your Last Name" {...field} /> */}
                                                        <Input {...form.register("last_name")} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name="mobile_number"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Mobile Number</FormLabel>
                                                    <FormControl>
                                                        {/* <Input placeholder="+1 (555) 123-4567" {...field} /> */}
                                                        <Input {...form.register("mobile_number")} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </div>

                                    <FormField
                                        control={form.control}
                                        name="bio"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Bio</FormLabel>
                                                <FormControl>
                                                    <Textarea
                                                        placeholder="Tell us a little about this user..."
                                                        className="resize-none"
                                                        // {...field}
                                                        {...form.register("bio")}
                                                    />
                                                </FormControl>
                                                <FormDescription>
                                                    Maximum 500 characters
                                                </FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <div className="grid gap-6 md:grid-cols-2">
                                        <FormField
                                            control={form.control}
                                            name="is_active"
                                            render={({ field }) => (
                                                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                                    <FormControl>
                                                        <Checkbox
                                                            checked={field.value}
                                                            onCheckedChange={field.onChange}
                                                        />
                                                    </FormControl>
                                                    <div className="space-y-1 leading-none">
                                                        <FormLabel>Active Account</FormLabel>
                                                        <FormDescription>
                                                            User can log in if active
                                                        </FormDescription>
                                                    </div>
                                                </FormItem>
                                            )}
                                        />

                                        <FormField
                                            control={form.control}
                                            name="is_verified"
                                            render={({ field }) => (
                                                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                                    <FormControl>
                                                        <Checkbox
                                                            checked={field.value}
                                                            onCheckedChange={field.onChange}
                                                        />
                                                    </FormControl>
                                                    <div className="space-y-1 leading-none">
                                                        <FormLabel>Email Verified</FormLabel>
                                                        <FormDescription>
                                                            User&apos;s email is verified
                                                        </FormDescription>
                                                    </div>
                                                </FormItem>
                                            )}
                                        />
                                    </div>

                                    <div className="flex justify-end space-x-4">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => router.push('/users')}
                                            disabled={isSubmitting}
                                        >
                                            Cancel
                                        </Button>
                                        <Button type="submit" disabled={isSubmitting}>
                                            {isSubmitting ? 'Saving...' : 'Save Changes'}
                                        </Button>
                                    </div>
                                </form>
                            </Form>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>User Roles</CardTitle>
                            <CardDescription>
                                Manage user&apos;s role assignments
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <PermissionGuard permission="users:assign_roles">
                                <div className="space-y-2">
                                    <h4 className="text-sm font-medium">Current Roles</h4>
                                    <div className="space-y-2">
                                        {userRoles.length > 0 ? (
                                            userRoles.map((role) => (
                                                <div
                                                    key={role}
                                                    className="flex items-center justify-between rounded-md border p-3"
                                                >
                                                    <Badge variant="secondary">{role}</Badge>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleRemoveRole(role)}
                                                        disabled={removeRoleMutation.isPending}
                                                    >
                                                        Remove
                                                    </Button>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-sm text-muted-foreground">
                                                No roles assigned
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {unassignedRoles && unassignedRoles.length > 0 && (
                                    <div className="space-y-2">
                                        <h4 className="text-sm font-medium">Available Roles</h4>
                                        <div className="space-y-2">
                                            {unassignedRoles.map((role) => (
                                                <div
                                                    key={role.id}
                                                    className="flex items-center justify-between rounded-md border p-3"
                                                >
                                                    <span className="text-sm">{role.display_name}</span>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleAssignRole(role.name)}
                                                        disabled={assignRoleMutation.isPending}
                                                    >
                                                        Assign
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </PermissionGuard>

                            <PermissionGuard permission="users:assign_roles">
                                (
                                    fallback={
                                        <div className="text-center py-4">
                                            <p className="text-sm text-muted-foreground">
                                                You don&apos;t have permission to manage roles
                                            </p>
                                        </div>
                                    }
                                    children={undefined} 
                                )
                            </PermissionGuard>
                        </CardContent>
                    </Card>
                </div>
            </PermissionGuard>
        </div>
    );
}