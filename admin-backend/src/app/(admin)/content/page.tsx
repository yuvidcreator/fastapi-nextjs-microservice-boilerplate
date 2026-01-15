// src/app/(admin)/content/page.tsx
'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/hooks/use-permissions';
import { PermissionGuard } from '@/components/shared/auth/permission-guard';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
    MoreHorizontal,
    Plus,
    Search,
    Filter,
    Edit,
    Trash2,
    FileText,
    Eye,
    Calendar,
    User,
    CheckCircle,
    XCircle,
    Globe,
    Lock,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { format } from 'date-fns';
import Link from 'next/link';

// Mock data for content (replace with actual API calls)
const mockContent = [
    {
        id: '1',
        title: 'Getting Started with RBAC',
        type: 'article',
        author: 'Admin User',
        status: 'published',
        views: 1250,
        createdAt: '2024-01-15T10:30:00Z',
        updatedAt: '2024-01-20T14:45:00Z',
    },
    {
        id: '2',
        title: 'User Management Best Practices',
        type: 'guide',
        author: 'System Admin',
        status: 'draft',
        views: 0,
        createdAt: '2024-01-18T09:15:00Z',
        updatedAt: '2024-01-18T09:15:00Z',
    },
    {
        id: '3',
        title: 'API Documentation v2.0',
        type: 'documentation',
        author: 'Tech Writer',
        status: 'published',
        views: 3456,
        createdAt: '2024-01-10T16:20:00Z',
        updatedAt: '2024-01-12T11:10:00Z',
    },
    {
        id: '4',
        title: 'Security Guidelines',
        type: 'policy',
        author: 'Security Team',
        status: 'review',
        views: 0,
        createdAt: '2024-01-22T13:45:00Z',
        updatedAt: '2024-01-22T13:45:00Z',
    },
    {
        id: '5',
        title: 'Monthly Newsletter - January',
        type: 'newsletter',
        author: 'Marketing',
        status: 'published',
        views: 890,
        createdAt: '2024-01-05T08:00:00Z',
        updatedAt: '2024-01-05T08:00:00Z',
    },
];

export default function ContentPage() {
    const queryClient = useQueryClient();
    const { canCreateContent, canUpdateContent, canDeleteContent, canPublishContent } = usePermissions();

    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState<string>('all');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [publishDialogOpen, setPublishDialogOpen] = useState(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [selectedContent, setSelectedContent] = useState<any>(null);

    const contentTypes = ['article', 'guide', 'documentation', 'policy', 'newsletter'];
    const statusTypes = ['draft', 'review', 'published', 'archived'];

    const filteredContent = mockContent.filter((content) => {
        const matchesSearch =
            content.title.toLowerCase().includes(search.toLowerCase()) ||
            content.author.toLowerCase().includes(search.toLowerCase());
        const matchesType = typeFilter === 'all' || content.type === typeFilter;
        const matchesStatus = statusFilter === 'all' || content.status === statusFilter;

        return matchesSearch && matchesType && matchesStatus;
    });

    const handleDelete = () => {
        // Implement delete logic here
        toast.success('Content deleted successfully');
        setDeleteDialogOpen(false);
    };

    const handlePublish = () => {
        // Implement publish logic here
        toast.success('Content published successfully');
        setPublishDialogOpen(false);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Content Management</h1>
                    <p className="text-muted-foreground">
                        Create and manage content across the platform
                    </p>
                </div>
                <PermissionGuard permission="content:create">
                    <Button asChild>
                        <Link href="/content/create">
                            <Plus className="mr-2 h-4 w-4" />
                            Create Content
                        </Link>
                    </Button>
                </PermissionGuard>
            </div>

            {/* Filters */}
            <Card>
                <CardContent className="pt-6">
                    <div className="grid gap-4 md:grid-cols-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search content..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9"
                            />
                        </div>
                        <Select value={typeFilter} onValueChange={setTypeFilter}>
                            <SelectTrigger>
                                <SelectValue placeholder="Filter by type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Types</SelectItem>
                                {contentTypes.map((type) => (
                                    <SelectItem key={type} value={type}>
                                        {type.charAt(0).toUpperCase() + type.slice(1)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger>
                                <SelectValue placeholder="Filter by status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                {statusTypes.map((status) => (
                                    <SelectItem key={status} value={status}>
                                        {status.charAt(0).toUpperCase() + status.slice(1)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button variant="outline" className="justify-start">
                            <Filter className="mr-2 h-4 w-4" />
                            More Filters
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Stats */}
            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Total Content</p>
                                <p className="text-2xl font-bold">{filteredContent.length}</p>
                            </div>
                            <FileText className="h-8 w-8 text-blue-500" />
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Published</p>
                                <p className="text-2xl font-bold">
                                    {filteredContent.filter(c => c.status === 'published').length}
                                </p>
                            </div>
                            <Globe className="h-8 w-8 text-green-500" />
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Drafts</p>
                                <p className="text-2xl font-bold">
                                    {filteredContent.filter(c => c.status === 'draft').length}
                                </p>
                            </div>
                            <Lock className="h-8 w-8 text-yellow-500" />
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Total Views</p>
                                <p className="text-2xl font-bold">
                                    {filteredContent.reduce((sum, c) => sum + c.views, 0)}
                                </p>
                            </div>
                            <Eye className="h-8 w-8 text-purple-500" />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Content Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Content Items</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Title</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Author</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Views</TableHead>
                                <TableHead>Last Updated</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredContent.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8">
                                        No content found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredContent.map((content) => (
                                    <TableRow key={content.id}>
                                        <TableCell>
                                            <div className="flex items-center space-x-3">
                                                <FileText className="h-5 w-5 text-gray-400" />
                                                <div>
                                                    <p className="font-medium">{content.title}</p>
                                                    <p className="text-sm text-muted-foreground">
                                                        ID: {content.id}
                                                    </p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline">
                                                {content.type}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center">
                                                <User className="h-4 w-4 text-gray-400 mr-2" />
                                                {content.author}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center">
                                                {content.status === 'published' ? (
                                                    <>
                                                        <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                                                        <Badge variant="default">Published</Badge>
                                                    </>
                                                ) : content.status === 'draft' ? (
                                                    <>
                                                        <FileText className="h-4 w-4 text-yellow-500 mr-2" />
                                                        <Badge variant="outline">Draft</Badge>
                                                    </>
                                                ) : content.status === 'review' ? (
                                                    <>
                                                        <Eye className="h-4 w-4 text-blue-500 mr-2" />
                                                        <Badge variant="secondary">In Review</Badge>
                                                    </>
                                                ) : (
                                                    <>
                                                        <XCircle className="h-4 w-4 text-gray-500 mr-2" />
                                                        <Badge variant="outline">Archived</Badge>
                                                    </>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center">
                                                <Eye className="h-4 w-4 text-gray-400 mr-2" />
                                                {content.views.toLocaleString()}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center">
                                                <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                                                {format(new Date(content.updatedAt), 'MMM d, yyyy')}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon">
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                    <DropdownMenuItem asChild>
                                                        <Link href={`/content/${content.id}`}>
                                                            <Eye className="mr-2 h-4 w-4" />
                                                            View
                                                        </Link>
                                                    </DropdownMenuItem>
                                                    <PermissionGuard permission="content:update">
                                                        <DropdownMenuItem asChild>
                                                            <Link href={`/content/${content.id}/edit`}>
                                                                <Edit className="mr-2 h-4 w-4" />
                                                                Edit
                                                            </Link>
                                                        </DropdownMenuItem>
                                                    </PermissionGuard>
                                                    {content.status !== 'published' && (
                                                        <PermissionGuard permission="content:publish">
                                                            <DropdownMenuItem
                                                                onClick={() => {
                                                                    setSelectedContent(content);
                                                                    setPublishDialogOpen(true);
                                                                }}
                                                            >
                                                                <Globe className="mr-2 h-4 w-4" />
                                                                Publish
                                                            </DropdownMenuItem>
                                                        </PermissionGuard>
                                                    )}
                                                    <PermissionGuard permission="content:delete">
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            className="text-red-600"
                                                            onClick={() => {
                                                                setSelectedContent(content);
                                                                setDeleteDialogOpen(true);
                                                            }}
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
                </CardContent>
            </Card>

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the content
                            item and all associated data.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Publish Confirmation Dialog */}
            <AlertDialog open={publishDialogOpen} onOpenChange={setPublishDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Publish Content</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to publish &quot;{selectedContent?.title}&quot;? This will
                            make it visible to all users.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handlePublish}>
                            Publish
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}