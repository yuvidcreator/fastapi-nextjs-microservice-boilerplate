// src/app/(admin)/users/create/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
// import { userSchema, UserFormValues } from "@/schemas/validations/user";
import * as z from 'zod';
import { toast } from 'sonner';
import { usePermissions } from '@/hooks/use-permissions';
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
import { userService } from '@/services/users/user.service';
import { User, UserRoleEnum } from '@/types';
import { PermissionGuard } from '@/components/shared/auth/permission-guard';

const userCreateSchema = z.object({
    email: z.email('Please enter a valid email address'),
    username: z.string().min(3, 'Username must be at least 3 characters'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
    mobile_number: z.string().optional().nullable(),
    first_name: z.string().optional().nullable(),
    last_name: z.string().optional().nullable(),
    bio: z.string().max(500, 'Bio must be less than 500 characters').optional().nullable(),
    roles: z.array(z.string()).default([]).optional(),
    is_active: z.boolean().default(true),
    is_verified: z.boolean().default(false),
}).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
});

type UserCreateFormData = z.infer<typeof userCreateSchema>;

export default function CreateUserPage() {
    const router = useRouter();
    const { canCreateUsers } = usePermissions();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<UserCreateFormData>({
        // resolver: zodResolver(userCreateSchema),
        resolver: undefined,
        defaultValues: {
            email: '',
            username: '',
            password: '',
            confirmPassword: '',
            mobile_number: null,
            first_name: null,
            last_name: null,
            bio: null,
            roles: [],
            is_active: true,
            is_verified: false,
        },
    });

    const onSubmit = async (data: UserCreateFormData) => {
        if (!canCreateUsers) {
            toast.error('You do not have permission to create users');
            return;
        }

        setIsSubmitting(true);
        try {
            // Prepare data for API
            // const userData = {
            //     email: data.email,
            //     username: data.username,
            //     password: data.password,
            //     confirm_password: data.confirmPassword,
            //     mobile_number: data.mobile_number || null,
            //     first_name: data.first_name || null,
            //     last_name: data.last_name || null,
            //     bio: data.bio || null,
            //     is_active: data.is_active,
            //     is_verified: data.is_verified,
            // };

            const userData: Partial<User> = {
                ...data,
                mobile_number: data.mobile_number || undefined,
                first_name: data.first_name || undefined,
                last_name: data.last_name || undefined,
                bio: data.bio || undefined,
            };

            await userService.createUser(userData);

            // Assign roles if any selected
            if (data.roles?.length as number > 0) {
                // In a real implementation, you would make separate API calls to assign roles
                // For now, we'll just show success
                toast.success('User created successfully! Roles will be assigned separately.');
            } else {
                toast.success('User created successfully!');
            }

            router.push('/users');
            router.refresh();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            console.error('Create user error:', error);
            toast.error(error.detail || 'Failed to create user');
        } finally {
            setIsSubmitting(false);
        }
    };

    const availableRoles = Object.values(UserRoleEnum);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Create New User</h1>
                    <p className="text-muted-foreground">
                        Add a new user to the system
                    </p>
                </div>
                <Button variant="outline" onClick={() => router.back()}>
                    Cancel
                </Button>
            </div>

            <PermissionGuard permission="users:create" fallback={
                <Card>
                    <CardContent className="pt-6">
                        <div className="text-center py-8">
                            <h3 className="text-lg font-semibold mb-2">Access Denied</h3>
                            <p className="text-muted-foreground">
                                You don&apos;t have permission to create users.
                            </p>
                        </div>
                    </CardContent>
                </Card>
            }>
                <Card>
                    <CardHeader>
                        <CardTitle>User Information</CardTitle>
                        <CardDescription>
                            Enter the user&apos;s details below. All fields marked with * are required.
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
                                        name="password"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Password *</FormLabel>
                                                <FormControl>
                                                    <Input type="password" placeholder="********" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="confirmPassword"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Confirm Password *</FormLabel>
                                                <FormControl>
                                                    <Input type="password" placeholder="********" {...field} />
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
                                                    {/* <Input placeholder="John" {...field} /> */}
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
                                                    {/* <Input placeholder="Doe" {...field} /> */}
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
                                        name="roles"
                                        render={() => (
                                            <FormItem>
                                                <div className="mb-4">
                                                    <FormLabel>Roles</FormLabel>
                                                    <FormDescription>
                                                        Select the roles to assign to this user
                                                    </FormDescription>
                                                </div>
                                                <div className="space-y-2">
                                                    {availableRoles.map((role) => (
                                                        <FormField
                                                            key={role}
                                                            control={form.control}
                                                            name="roles"
                                                            render={({ field }) => {
                                                                return (
                                                                    <FormItem
                                                                        key={role}
                                                                        className="flex flex-row items-start space-x-3 space-y-0"
                                                                    >
                                                                        <FormControl>
                                                                            <Checkbox
                                                                                checked={field.value?.includes(role)}
                                                                                onCheckedChange={(checked) => {
                                                                                    const updatedRoles = checked
                                                                                        ? [{...form.register("roles")}, role]
                                                                                        : field.value?.filter((value) => value !== role);
                                                                                    field.onChange(updatedRoles);
                                                                                }}
                                                                            />
                                                                        </FormControl>
                                                                        <FormLabel className="font-normal">
                                                                            {role.charAt(0).toUpperCase() + role.slice(1)}
                                                                        </FormLabel>
                                                                    </FormItem>
                                                                );
                                                            }}
                                                        />
                                                    ))}
                                                </div>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <div className="space-y-4">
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
                                </div>

                                <div className="flex justify-end space-x-4">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => router.back()}
                                        disabled={isSubmitting}
                                    >
                                        Cancel
                                    </Button>
                                    <Button type="submit" disabled={isSubmitting}>
                                        {isSubmitting ? 'Creating...' : 'Create User'}
                                    </Button>
                                </div>
                            </form>
                        </Form>
                    </CardContent>
                </Card>
            </PermissionGuard>
        </div>
    );
}