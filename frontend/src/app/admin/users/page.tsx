// src/app/admin/users/page.tsx
/**
 * User Management Dashboard with RBAC
 * 
 * Full-featured user management interface with:
 * - List all users with pagination
 * - Search users
 * - Create new users
 * - Edit user details
 * - Delete users
 * - Manage user roles
 * - Role-based UI rendering
 */

'use client';

import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CreateUserDialog, EditUserDialog, DeleteUserDialog } from '@/components/pages/admin/UserDialogs';
import { toast } from 'sonner';
import { 
    Users, 
    Plus, 
    Edit2, 
    Trash2, 
    Shield, 
    Search,
    UserPlus,
    Ban,
    CheckCircle,
    XCircle,
    Filter
} from 'lucide-react';

import { userService, UserCreateData, UserUpdateData } from '@/services/user.service';
import { User } from '@/store/slices/authSlice';
import { PermissionGuard } from '@/components/shared/PermissionGuard';
import { useHasPermission, useCurrentUser } from '@/hooks/usePermissions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
// import {
//     Dialog,
//     DialogContent,
//     DialogHeader,
//     DialogTitle,
//     DialogDescription,
// } from '@/components/ui/dialog';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

// Role colors for badges
const ROLE_COLORS: Record<string, string> = {
    super_admin: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
    admin: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
    editor: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    moderator: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    user: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
};

const ROLE_LABELS: Record<string, string> = {
    super_admin: 'Super Admin',
    admin: 'Admin',
    editor: 'Editor',
    moderator: 'Moderator',
    user: 'User',
    guest: 'Guest',
};

export default function UsersManagementPage() {
    const queryClient = useQueryClient();
    const currentUser = useCurrentUser();
    
    // Permissions
    const canViewUsers = useHasPermission('users:view');
    const canCreateUsers = useHasPermission('users:create');
    const canEditUsers = useHasPermission('users:update');
    const canDeleteUsers = useHasPermission('users:delete');
    const canAssignRoles = useHasPermission('users:assign_roles');

    // State
    const [page, setPage] = useState(1);
    const [pageSize] = useState(20);
    const [search, setSearch] = useState('');
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [showCreateDialog, setShowCreateDialog] = useState(false);
    const [showEditDialog, setShowEditDialog] = useState(false);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [roleFilter, setRoleFilter] = useState<string>('all');

    // Fetch users
    const { data: usersData, isLoading, error } = useQuery({
        queryKey: ['users', page, pageSize, search],
        queryFn: () => userService.getAllUsers((page - 1) * pageSize, pageSize, search),
        enabled: canViewUsers,
    });

    // Create user mutation
    const createUserMutation = useMutation({
        mutationFn: (data: UserCreateData) => userService.createUser(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            toast.success('User created successfully');
            setShowCreateDialog(false);
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || 'Failed to create user');
        },
    });

    // Update user mutation
    const updateUserMutation = useMutation({
        mutationFn: ({ userId, data }: { userId: number; data: UserUpdateData }) =>
            userService.updateUser(userId, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            toast.success('User updated successfully');
            setShowEditDialog(false);
            setSelectedUser(null);
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || 'Failed to update user');
        },
    });

    // Delete user mutation
    const deleteUserMutation = useMutation({
        mutationFn: (userId: number) => userService.deleteUser(userId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            toast.success('User deleted successfully');
            setShowDeleteDialog(false);
            setSelectedUser(null);
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || 'Failed to delete user');
        },
    });

    // Filter users by role
    const filteredUsers = usersData?.items.filter(user => {
        if (roleFilter === 'all') return true;
        return user.roles.includes(roleFilter);
    }) || [];

    const totalPages = Math.ceil((usersData?.total || 0) / pageSize);

    if (!canViewUsers) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Card className="w-full max-w-md">
                    <CardHeader>
                        <CardTitle className="text-red-600">Access Denied</CardTitle>
                        <CardDescription>
                            You don&apos;t have permission to view users.
                        </CardDescription>
                    </CardHeader>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                        <Shield className="w-8 h-8 text-primary" />
                        User Management
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-2">
                        Manage users, roles, and permissions
                    </p>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                Total Users
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold">{usersData?.total || 0}</div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                Active Users
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold text-green-600">
                                {usersData?.items.filter(u => u.is_active).length || 0}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                Verified Users
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold text-blue-600">
                                {usersData?.items.filter(u => u.is_verified).length || 0}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                Your Role
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-lg font-semibold">
                                {ROLE_LABELS[currentUser?.roles[0] || 'user']}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Filters and Actions */}
                <Card className="mb-6">
                    <CardContent className="pt-6">
                        <div className="flex flex-col sm:flex-row gap-4 justify-between">
                            {/* Search */}
                            <div className="flex-1 max-w-md">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                                    <Input
                                        placeholder="Search by email, username..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="pl-10"
                                    />
                                </div>
                            </div>

                            {/* Role Filter */}
                            <div className="flex gap-3">
                                <Select value={roleFilter} onValueChange={setRoleFilter}>
                                    <SelectTrigger className="w-[180px]">
                                        <Filter className="w-4 h-4 mr-2" />
                                        <SelectValue placeholder="Filter by role" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Roles</SelectItem>
                                        <SelectItem value="super_admin">Super Admin</SelectItem>
                                        <SelectItem value="admin">Admin</SelectItem>
                                        <SelectItem value="editor">Editor</SelectItem>
                                        <SelectItem value="moderator">Moderator</SelectItem>
                                        <SelectItem value="user">User</SelectItem>
                                    </SelectContent>
                                </Select>

                                {/* Create User Button */}
                                <PermissionGuard permission="users:create">
                                    <Button
                                        onClick={() => setShowCreateDialog(true)}
                                        className="flex items-center gap-2"
                                    >
                                        <UserPlus className="w-4 h-4" />
                                        Create User
                                    </Button>
                                </PermissionGuard>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Users Table */}
                <Card>
                    <CardContent className="pt-6">
                        {isLoading ? (
                            <div className="text-center py-12">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
                                <p className="mt-4 text-gray-600 dark:text-gray-400">Loading users...</p>
                            </div>
                        ) : error ? (
                            <div className="text-center py-12 text-red-600">
                                Failed to load users. Please try again.
                            </div>
                        ) : filteredUsers.length === 0 ? (
                            <div className="text-center py-12">
                                <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                                <p className="text-gray-600 dark:text-gray-400">No users found</p>
                            </div>
                        ) : (
                            <>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>User</TableHead>
                                            <TableHead>Roles</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Joined</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredUsers.map((user) => (
                                            <TableRow key={user.id}>
                                                <TableCell>
                                                    <div>
                                                        <div className="font-medium">{user.username}</div>
                                                        <div className="text-sm text-gray-600 dark:text-gray-400">
                                                            {user.email}
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-wrap gap-1">
                                                        {user.roles.map((role) => (
                                                            <Badge
                                                                key={role}
                                                                className={ROLE_COLORS[role] || ''}
                                                                variant="secondary"
                                                            >
                                                                {ROLE_LABELS[role] || role}
                                                            </Badge>
                                                        ))}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex gap-2">
                                                        {user.is_active ? (
                                                            <Badge variant="outline" className="border-green-500 text-green-700">
                                                                <CheckCircle className="w-3 h-3 mr-1" />
                                                                Active
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="outline" className="border-red-500 text-red-700">
                                                                <XCircle className="w-3 h-3 mr-1" />
                                                                Inactive
                                                            </Badge>
                                                        )}
                                                        {user.is_verified && (
                                                            <Badge variant="outline" className="border-blue-500 text-blue-700">
                                                                Verified
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-sm text-gray-600 dark:text-gray-400">
                                                    {new Date(user.created_at).toLocaleDateString()}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex justify-end gap-2">
                                                        <PermissionGuard permission="users:update">
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() => {
                                                                    setSelectedUser(user);
                                                                    setShowEditDialog(true);
                                                                }}
                                                            >
                                                                <Edit2 className="w-4 h-4" />
                                                            </Button>
                                                        </PermissionGuard>

                                                        <PermissionGuard permission="users:delete">
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                                                onClick={() => {
                                                                    setSelectedUser(user);
                                                                    setShowDeleteDialog(true);
                                                                }}
                                                                disabled={user.id === currentUser?.id}
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </Button>
                                                        </PermissionGuard>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="flex items-center justify-between mt-4 pt-4 border-t">
                                        <div className="text-sm text-gray-600 dark:text-gray-400">
                                            Showing {(page - 1) * pageSize + 1} to{' '}
                                            {Math.min(page * pageSize, usersData?.total || 0)} of{' '}
                                            {usersData?.total || 0} users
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
                                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                                disabled={page === totalPages}
                                            >
                                                Next
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Dialogs would go here - CreateUserDialog, EditUserDialog, DeleteUserDialog */}
            <CreateUserDialog
                open={showCreateDialog}
                onOpenChange={setShowCreateDialog}
                onSubmit={async (data) => {
                    await createUserMutation.mutateAsync(data);
                }}
                isLoading={createUserMutation.isPending}
            />
            
            <EditUserDialog
                open={showEditDialog}
                onOpenChange={setShowEditDialog}
                user={selectedUser}
                onSubmit={async (userId, data) => {
                    await updateUserMutation.mutateAsync({ userId, data });
                }}
                isLoading={updateUserMutation.isPending}
            />
            
            <DeleteUserDialog
                open={showDeleteDialog}
                onOpenChange={setShowDeleteDialog}
                user={selectedUser}
                onConfirm={async (userId) => {
                    await deleteUserMutation.mutateAsync(userId);
                }}
                isLoading={deleteUserMutation.isPending}
            />
        </div>
    );
}