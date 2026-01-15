// src/app/(admin)/dashboard/page.tsx - UPDATED VERSION
'use client';

import { useAuth } from '@/contexts/auth-context';
import { usePermissions } from '@/hooks/use-permissions';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
    Users,
    Shield,
    Key,
    FileText,
    BarChart,
    UserPlus,
    PlusCircle,
    FilePlus,
    TrendingUp,
    TrendingDown,
    Clock,
    CheckCircle,
    AlertCircle,
    Activity,
    Server,
    Database,
    ShieldCheck,
    Eye,
    Edit,
    Trash2,
    MoreVertical,
    Calendar,
    MessageSquare,
    Image,
    FilePlusIcon,
    Hash,
    Globe,
    Zap,
    Archive
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Progress } from '@/components/ui/progress';

const stats = [
    {
        title: 'Total Users',
        value: '1,254',
        icon: Users,
        change: '+12.5%',
        trend: 'up',
        href: '/users',
        permission: 'users:view',
        color: 'text-blue-500',
        bgColor: 'bg-blue-500/10'
    },
    {
        title: 'Active Roles',
        value: '12',
        icon: Shield,
        change: '+2',
        trend: 'up',
        href: '/roles',
        permission: 'roles:view',
        color: 'text-green-500',
        bgColor: 'bg-green-500/10'
    },
    {
        title: 'Permissions',
        value: '156',
        icon: Key,
        change: 'System',
        trend: 'stable',
        href: '/permissions',
        permission: 'roles:view',
        color: 'text-purple-500',
        bgColor: 'bg-purple-500/10'
    },
    {
        title: 'Content Items',
        value: '5,678',
        icon: FileText,
        change: '+23%',
        trend: 'up',
        href: '/content',
        permission: 'content:view',
        color: 'text-orange-500',
        bgColor: 'bg-orange-500/10'
    },
    {
        title: 'Comments',
        value: '12,489',
        icon: MessageSquare,
        change: '-3.1%',
        trend: 'down',
        href: '/comments',
        permission: 'comments:view',
        color: 'text-teal-500',
        bgColor: 'bg-teal-500/10'
    },
    {
        title: 'Media Files',
        value: '4,567',
        icon: Image,
        change: '+45%',
        trend: 'up',
        href: '/media',
        permission: 'content:view',
        color: 'text-pink-500',
        bgColor: 'bg-pink-500/10'
    },
];

const quickActions = [
    {
        label: 'Add New User',
        icon: UserPlus,
        href: '/users/create',
        permission: 'users:create',
        description: 'Create a new user account'
    },
    {
        label: 'Create Role',
        icon: PlusCircle,
        href: '/roles/create',
        permission: 'roles:create',
        description: 'Define a new user role'
    },
    {
        label: 'New Post',
        icon: FilePlus,
        href: '/content/create',
        permission: 'content:create',
        description: 'Create a new blog post'
    },
    {
        label: 'View Analytics',
        icon: BarChart,
        href: '/analytics',
        permission: 'analytics:view_basic',
        description: 'View system analytics'
    },
];

const systemStatusItems = [
    { label: 'API Status', status: 'operational', icon: Server, color: 'text-green-500' },
    { label: 'Database', status: 'healthy', icon: Database, color: 'text-green-500' },
    { label: 'Cache', status: 'running', icon: Activity, color: 'text-blue-500' },
    { label: 'Storage', status: '78% used', icon: Archive, color: 'text-orange-500' },
    { label: 'Security', status: 'protected', icon: ShieldCheck, color: 'text-green-500' },
    { label: 'Uptime', status: '99.9%', icon: Zap, color: 'text-green-500' },
];

const recentActivities = [
    { user: 'John Doe', action: 'created a new post', time: '2 minutes ago', icon: FilePlus, color: 'text-blue-500' },
    { user: 'Jane Smith', action: 'updated user permissions', time: '15 minutes ago', icon: Shield, color: 'text-green-500' },
    { user: 'System', action: 'performed automatic backup', time: '1 hour ago', icon: Database, color: 'text-purple-500' },
    { user: 'Moderator', action: 'approved 5 comments', time: '2 hours ago', icon: CheckCircle, color: 'text-teal-500' },
    { user: 'Admin', action: 'published scheduled content', time: '3 hours ago', icon: Calendar, color: 'text-orange-500' },
];

const contentTypes = [
    { type: 'Posts', count: '1,234', icon: FileText, color: 'text-blue-500', change: '+12%' },
    { type: 'Pages', count: '56', icon: FileText, color: 'text-green-500', change: '+5%' },
    { type: 'Media', count: '4,567', icon: Image, color: 'text-purple-500', change: '+23%' },
    { type: 'Categories', count: '34', icon: FilePlusIcon, color: 'text-orange-500', change: '+2%' },
    { type: 'Tags', count: '289', icon: Hash, color: 'text-teal-500', change: '+8%' },
    { type: 'SEO Pages', count: '89', icon: Globe, color: 'text-pink-500', change: '+15%' },
];

export default function Dashboard() {
    const { user } = useAuth();
    const { hasPermission, permissions } = usePermissions();

    // Use safe default values
    const userPermissions = user?.permissions || [];
    const userRoles = user?.roles || [];
    const adminName = user?.first_name && user?.last_name 
        ? `${user.first_name} ${user.last_name}`
        : user?.username || user?.email || 'User';
    const primaryRole = user?.is_superuser 
        ? 'Super Admin' 
        : userRoles[0] || 'User';

    const filteredStats = stats.filter((stat) =>
        !stat.permission || hasPermission(stat.permission)
    );

    const filteredQuickActions = quickActions.filter((action) =>
        !action.permission || hasPermission(action.permission)
    );

    return (
        <div className="space-y-6">
            {/* Welcome Header */}
            <div className="rounded-xl border border-gray-200 bg-gradient-to-r from-blue-50 to-purple-50 p-6 dark:border-gray-800 dark:from-gray-900/50 dark:to-purple-900/20">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
                            Welcome back, {adminName}
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400 mt-2">
                            Here&apos;s what&apos;s happening with your CMS today.
                            {user?.last_login_at && (
                                <span className="block text-sm mt-1">
                                    Last login: {format(new Date(user.last_login_at), 'PPpp')}
                                </span>
                            )}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Badge variant={user?.is_superuser ? "default" : "secondary"} className="text-sm">
                            {primaryRole}
                        </Badge>
                        <Badge variant="outline" className="text-sm">
                            {permissions.length} Permissions
                        </Badge>
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                {filteredStats.map((stat, index) => (
                    <Link key={index} href={stat.href}>
                        <Card className="hover:border-gray-300 dark:hover:border-gray-700 transition-all duration-300 hover:shadow-md cursor-pointer border border-gray-200 dark:border-gray-800">
                            <CardContent className="p-5">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{stat.title}</p>
                                        <h3 className="text-2xl font-bold mt-2">{stat.value}</h3>
                                        <div className="flex items-center mt-2">
                                            {stat.trend === 'up' ? (
                                                <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                                            ) : stat.trend === 'down' ? (
                                                <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
                                            ) : (
                                                <div className="h-4 w-4 mr-1" />
                                            )}
                                            <span className={cn(
                                                "text-sm font-medium",
                                                stat.trend === 'up' ? 'text-green-600' : 
                                                stat.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                                            )}>
                                                {stat.change}
                                            </span>
                                            <span className="text-sm text-gray-500 ml-2">from last month</span>
                                        </div>
                                    </div>
                                    <div className={`p-3 rounded-full ${stat.bgColor}`}>
                                        <stat.icon className={`h-6 w-6 ${stat.color}`} />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </Link>
                ))}
            </div>

            {/* Main Content Area */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Quick Actions */}
                    <Card className="border border-gray-200 dark:border-gray-800">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-lg">Quick Actions</CardTitle>
                            <CardDescription>Frequently used actions in your CMS</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                {filteredQuickActions.map((action, index) => (
                                    <TooltipProvider key={index}>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Link href={action.href}>
                                                    <Button
                                                        variant="outline"
                                                        className="flex flex-col items-center justify-center h-24 w-full hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors border-gray-200 dark:border-gray-800"
                                                    >
                                                        <action.icon className="h-6 w-6 mb-2 text-gray-600 dark:text-gray-400" />
                                                        <span className="text-xs font-medium text-center">{action.label}</span>
                                                    </Button>
                                                </Link>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>{action.description}</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Content Overview */}
                    <Card className="border border-gray-200 dark:border-gray-800">
                        <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                                <div>
                                    <CardTitle className="text-lg">Content Overview</CardTitle>
                                    <CardDescription>Manage your CMS content types</CardDescription>
                                </div>
                                <Button size="sm" asChild>
                                    <Link href="/content">
                                        <Eye className="h-4 w-4 mr-2" />
                                        Manage All
                                    </Link>
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                                {contentTypes.map((item, index) => (
                                    <div key={index} className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 transition-colors">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">{item.type}</p>
                                                <h3 className="text-xl font-bold mt-1">{item.count}</h3>
                                            </div>
                                            <div className={`p-2 rounded-full ${item.color.replace('text-', 'bg-')}/10`}>
                                                <item.icon className={`h-5 w-5 ${item.color}`} />
                                            </div>
                                        </div>
                                        <div className="flex items-center mt-2">
                                            <span className={`text-xs font-medium ${parseInt(item.change) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                {item.change}
                                            </span>
                                            <span className="text-xs text-gray-500 ml-1">from last month</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Recent Content Table */}
                    <Card className="border border-gray-200 dark:border-gray-800">
                        <CardHeader>
                            <CardTitle>Recent Content</CardTitle>
                            <CardDescription>Latest posts and pages in your CMS</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-gray-200 dark:border-gray-800">
                                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">Title</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">Author</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">Status</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">Date</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {[1, 2, 3, 4, 5].map((item) => (
                                            <tr key={item} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900/50">
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center">
                                                        <FileText className="h-4 w-4 text-gray-400 mr-2" />
                                                        <span className="font-medium text-gray-900 dark:text-gray-100">Getting Started with Next.js {item}</span>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                                                    {adminName}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <Badge variant="outline" className="bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20">
                                                        Published
                                                    </Badge>
                                                </td>
                                                <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                                                    Today
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center gap-2">
                                                        <TooltipProvider>
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                                                        <Eye className="h-4 w-4" />
                                                                    </Button>
                                                                </TooltipTrigger>
                                                                <TooltipContent>View</TooltipContent>
                                                            </Tooltip>
                                                        </TooltipProvider>
                                                        <TooltipProvider>
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                                                        <Edit className="h-4 w-4" />
                                                                    </Button>
                                                                </TooltipTrigger>
                                                                <TooltipContent>Edit</TooltipContent>
                                                            </Tooltip>
                                                        </TooltipProvider>
                                                        <TooltipProvider>
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                                                        <Trash2 className="h-4 w-4 text-red-500" />
                                                                    </Button>
                                                                </TooltipTrigger>
                                                                <TooltipContent>Delete</TooltipContent>
                                                            </Tooltip>
                                                        </TooltipProvider>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button variant="outline" className="w-full" asChild>
                                <Link href="/content">
                                    View All Content
                                </Link>
                            </Button>
                        </CardFooter>
                    </Card>
                </div>

                {/* Right Column */}
                <div className="space-y-6">
                    {/* Recent Activity */}
                    <Card className="border border-gray-200 dark:border-gray-800">
                        <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                                <div>
                                    <CardTitle className="text-lg">Recent Activity</CardTitle>
                                    <CardDescription>Latest system activities</CardDescription>
                                </div>
                                <Button variant="ghost" size="sm">
                                    <Clock className="h-4 w-4 mr-2" />
                                    Now
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {recentActivities.map((activity, index) => (
                                    <div key={index} className="flex items-start space-x-3">
                                        <div className={`p-2 rounded-full ${activity.color.replace('text-', 'bg-')}/10`}>
                                            <activity.icon className={`h-4 w-4 ${activity.color}`} />
                                        </div>
                                        <div className="flex-1 space-y-1">
                                            <p className="text-sm font-medium">
                                                <span className="text-gray-900 dark:text-white">{activity.user}</span>
                                                <span className="text-gray-600 dark:text-gray-400"> {activity.action}</span>
                                            </p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center">
                                                <Clock className="h-3 w-3 mr-1" />
                                                {activity.time}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button variant="outline" className="w-full" asChild>
                                <Link href="/activity">
                                    View All Activity
                                </Link>
                            </Button>
                        </CardFooter>
                    </Card>

                    {/* System Status */}
                    <Card className="border border-gray-200 dark:border-gray-800">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-lg">System Status</CardTitle>
                            <CardDescription>Current system health</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {systemStatusItems.map((item, index) => (
                                    <div key={index} className="flex items-center justify-between">
                                        <div className="flex items-center space-x-3">
                                            <div className={`p-2 rounded-full ${item.color.replace('text-', 'bg-')}/10`}>
                                                <item.icon className={`h-4 w-4 ${item.color}`} />
                                            </div>
                                            <span className="text-sm font-medium">{item.label}</span>
                                        </div>
                                        <Badge variant="outline" className={
                                            item.status.includes('healthy') || item.status.includes('operational') || item.status.includes('running') || item.status.includes('protected') 
                                            ? "bg-green-500/10 text-green-600 border-green-500/20"
                                            : item.status.includes('used') 
                                            ? "bg-orange-500/10 text-orange-600 border-orange-500/20"
                                            : ""
                                        }>
                                            {item.status}
                                        </Badge>
                                    </div>
                                ))}
                                
                                <div className="pt-4 border-t border-gray-200 dark:border-gray-800 space-y-2">
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-gray-600 dark:text-gray-400">CPU Usage</span>
                                        <span className="font-medium">24%</span>
                                    </div>
                                    <Progress value={24} className="h-2" />
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-gray-600 dark:text-gray-400">Memory</span>
                                        <span className="font-medium">3.2/8 GB</span>
                                    </div>
                                    <Progress value={40} className="h-2" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Permissions Summary */}
                    <Card className="border border-gray-200 dark:border-gray-800">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-lg">Your Permissions</CardTitle>
                            <CardDescription>Access rights in the system</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto">
                                {permissions.slice(0, 15).map((permission) => (
                                    <Badge 
                                        key={permission} 
                                        variant="secondary"
                                        className="bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20"
                                    >
                                        {permission}
                                    </Badge>
                                ))}
                                {permissions.length > 15 && (
                                    <Badge variant="outline" className="text-xs">
                                        +{permissions.length - 15} more
                                    </Badge>
                                )}
                            </div>
                        </CardContent>
                        <CardFooter>
                            <div className="text-xs text-gray-500 dark:text-gray-400 w-full text-center">
                                You have {permissions.length} permission{permissions.length !== 1 ? 's' : ''}
                            </div>
                        </CardFooter>
                    </Card>
                </div>
            </div>
        </div>
    );
}