// src/app/(admin)/users/[id]/page.tsx
'use client';

import { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { usePermissions } from '@/hooks/use-permissions';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
    Users,
    Shield,
    Calendar,
    Mail,
    Phone,
    Globe,
    Edit,
    Trash2,
    ArrowLeft,
    CheckCircle,
    XCircle,
    User as UserIcon,
} from 'lucide-react';
import { userService } from '@/services/users/user.service';
import { PermissionGuard } from '@/components/shared/auth/permission-guard';

export default function UserDetailPage() {
    const router = useRouter();
    const params = useParams();
    const userId = params.id as string;
    const queryClient = useQueryClient();
    const { canUpdateUsers, canDeleteUsers } = usePermissions();
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

    // Fetch user data
    const { data: user, isLoading } = useQuery({
        queryKey: ['user', userId],
        queryFn: () => userService.getUserById(userId),
        enabled: !!userId,
    });

    // Fetch user permissions
    const { data: userPermissions } = useQuery({
        queryKey: ['user-permissions', userId],
        queryFn: () => userService.getUserPermissions(userId),
        enabled: !!userId,
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: () => userService.deleteUser(userId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            toast.success('User deleted successfully');
            router.push('/users');
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any) => {
            toast.error(error.detail || 'Failed to delete user');
        },
    });

    const handleDelete = () => {
        deleteMutation.mutate();
    };

    if (isLoading) {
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
                        The user you&apos;re looking for doesn&apos;t exist.
                    </p>
                    <Button className="mt-4" onClick={() => router.push('/users')}>
                        Back to Users
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={() => router.push('/users')}
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">User Details</h1>
                        <p className="text-muted-foreground">
                            View and manage user information
                        </p>
                    </div>
                </div>

                <div className="flex items-center space-x-2">
                    <PermissionGuard permission="users:update">
                        <Button onClick={() => router.push(`/users/${userId}/edit`)}>
                            <Edit className="mr-2 h-4 w-4" />
                            Edit User
                        </Button>
                    </PermissionGuard>

                    <PermissionGuard permission="users:delete">
                        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive">
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete
                                </Button>
                            </AlertDialogTrigger>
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
                                        onClick={handleDelete}
                                        className="bg-red-600 hover:bg-red-700"
                                        disabled={deleteMutation.isPending}
                                    >
                                        {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </PermissionGuard>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
                {/* User Profile Card */}
                <Card className="md:col-span-2">
                    <CardHeader>
                        <CardTitle>Profile Information</CardTitle>
                        <CardDescription>
                            Personal details and account information
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-6">
                            <div className="flex items-start space-x-4">
                                <div className="h-20 w-20 rounded-full bg-gray-200 flex items-center justify-center">
                                    {user.avatar_url ? (
                                        <img
                                            src={user.avatar_url}
                                            alt={user.username}
                                            className="h-full w-full rounded-full object-cover"
                                        />
                                    ) : (
                                        <UserIcon className="h-10 w-10 text-gray-400" />
                                    )}
                                </div>
                                <div className="flex-1">
                                    <h2 className="text-xl font-semibold">
                                        {user.first_name && user.last_name
                                            ? `${user.first_name} ${user.last_name}`
                                            : user.username}
                                    </h2>
                                    <div className="flex items-center space-x-2 mt-1">
                                        <Badge variant={user.is_active ? "default" : "secondary"}>
                                            {user.is_active ? 'Active' : 'Inactive'}
                                        </Badge>
                                        <Badge variant={user.is_verified ? "default" : "outline"}>
                                            {user.is_verified ? 'Verified' : 'Unverified'}
                                        </Badge>
                                        {user.is_superuser && (
                                            <Badge variant="destructive">Super Admin</Badge>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            <div className="grid gap-4 md:grid-cols-2">
                                <div className="space-y-2">
                                    <div className="flex items-center text-sm">
                                        <Mail className="mr-2 h-4 w-4 text-gray-400" />
                                        <span className="font-medium">Email:</span>
                                        <span className="ml-2">{user.email}</span>
                                    </div>
                                    <div className="flex items-center text-sm">
                                        <UserIcon className="mr-2 h-4 w-4 text-gray-400" />
                                        <span className="font-medium">Username:</span>
                                        <span className="ml-2">{user.username}</span>
                                    </div>
                                    {user.mobile_number && (
                                        <div className="flex items-center text-sm">
                                            <Phone className="mr-2 h-4 w-4 text-gray-400" />
                                            <span className="font-medium">Mobile:</span>
                                            <span className="ml-2">{user.mobile_number}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center text-sm">
                                        <Calendar className="mr-2 h-4 w-4 text-gray-400" />
                                        <span className="font-medium">Joined:</span>
                                        <span className="ml-2">
                                            {format(new Date(user.created_at), 'PPP')}
                                        </span>
                                    </div>
                                    {user.last_login_at && (
                                        <div className="flex items-center text-sm">
                                            <Globe className="mr-2 h-4 w-4 text-gray-400" />
                                            <span className="font-medium">Last Login:</span>
                                            <span className="ml-2">
                                                {format(new Date(user.last_login_at), 'PPPp')}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {user.bio && (
                                <>
                                    <Separator />
                                    <div>
                                        <h3 className="text-sm font-medium mb-2">Bio</h3>
                                        <p className="text-sm text-gray-600">{user.bio}</p>
                                    </div>
                                </>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Roles & Permissions Card */}
                <Card>
                    <CardHeader>
                        <CardTitle>Roles & Permissions</CardTitle>
                        <CardDescription>
                            User&apos;s assigned roles and permissions
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div>
                            <h3 className="text-sm font-medium mb-3">Assigned Roles</h3>
                            <div className="space-y-2">
                                {user.roles && user.roles.length > 0 ? (
                                    user.roles.map((role) => (
                                        <div
                                            key={role}
                                            className="flex items-center justify-between rounded-md border p-3"
                                        >
                                            <div className="flex items-center">
                                                <Shield className="mr-2 h-4 w-4 text-gray-400" />
                                                <span className="text-sm font-medium">{role}</span>
                                            </div>
                                            <Badge variant="outline">Role</Badge>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-sm text-muted-foreground">
                                        No roles assigned
                                    </p>
                                )}
                            </div>
                        </div>

                        <Separator />

                        <div>
                            <h3 className="text-sm font-medium mb-3">Permissions</h3>
                            <div className="space-y-2">
                                {userPermissions && userPermissions.length > 0 ? (
                                    <>
                                        <div className="flex flex-wrap gap-2">
                                            {userPermissions.slice(0, 8).map((permission) => (
                                                <Badge key={permission} variant="secondary">
                                                    {permission}
                                                </Badge>
                                            ))}
                                        </div>
                                        {userPermissions.length > 8 && (
                                            <p className="text-xs text-muted-foreground">
                                                +{userPermissions.length - 8} more permissions
                                            </p>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-sm text-muted-foreground">
                                        No permissions assigned
                                    </p>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Account Status Card */}
            <Card>
                <CardHeader>
                    <CardTitle>Account Status</CardTitle>
                    <CardDescription>
                        Current account status and security information
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <div className="rounded-lg border p-4">
                            <div className="flex items-center">
                                {user.is_active ? (
                                    <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
                                ) : (
                                    <XCircle className="h-5 w-5 text-red-500 mr-2" />
                                )}
                                <div>
                                    <p className="text-sm font-medium">Account Status</p>
                                    <p className={`text-sm ${user.is_active ? 'text-green-600' : 'text-red-600'}`}>
                                        {user.is_active ? 'Active' : 'Inactive'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-lg border p-4">
                            <div className="flex items-center">
                                {user.is_verified ? (
                                    <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
                                ) : (
                                    <XCircle className="h-5 w-5 text-yellow-500 mr-2" />
                                )}
                                <div>
                                    <p className="text-sm font-medium">Email Verification</p>
                                    <p className={`text-sm ${user.is_verified ? 'text-green-600' : 'text-yellow-600'}`}>
                                        {user.is_verified ? 'Verified' : 'Pending'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-lg border p-4">
                            <div className="flex items-center">
                                <Users className="h-5 w-5 text-blue-500 mr-2" />
                                <div>
                                    <p className="text-sm font-medium">Account Type</p>
                                    <p className="text-sm text-gray-600">
                                        {user.is_superuser ? 'Super Admin' : 'Standard User'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-lg border p-4">
                            <div className="flex items-center">
                                <Calendar className="h-5 w-5 text-purple-500 mr-2" />
                                <div>
                                    <p className="text-sm font-medium">Member Since</p>
                                    <p className="text-sm text-gray-600">
                                        {format(new Date(user.created_at), 'MMM yyyy')}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}