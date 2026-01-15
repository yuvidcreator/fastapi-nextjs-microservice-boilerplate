// src/app/(admin)/layout.tsx - COMPLETE ENHANCED VERSION
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { usePermissions } from '@/hooks/use-permissions';
import {
    LayoutDashboard,
    Users,
    Shield,
    Key,
    FileText,
    BarChart,
    Settings,
    Menu,
    X,
    LogOut,
    User as UserIcon,
    ChevronLeft,
    ChevronRight,
    Bell,
    Search,
    Plus,
    Filter,
    Download,
    // Upload,
    // MoreVertical,
    Eye,
    Edit,
    Trash2,
    CheckCircle,
    // AlertCircle,
    TrendingUp,
    TrendingDown,
    Clock,
    Calendar,
    Database,
    Server,
    Globe,
    // Lock,
    // Unlock,
    RefreshCw,
    ExternalLink,
    // Home,
    // Grid,
    // List,
    Zap,
    ShieldCheck,
    Activity,
    Users as UsersIcon,
    FilePlus,
    FolderPlus,
    Image as ImageIcon,
    Video,
    Music,
    Archive,
    Tag,
    // Category,
    Hash,
    BookOpen,
    Newspaper,
    MessageSquare,
    Sun,
    Moon,
    // PenTool,
    // EyeOff
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
    // DropdownMenuGroup,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { User as UserType } from '@/types';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';
// import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
// import { Switch } from '@/components/ui/switch';
// import { Label } from '@/components/ui/label';
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';

// Define interfaces
interface NavItem {
    title: string;
    href: string;
    icon: React.ReactNode;
    permission?: string;
    badge?: number | string;
    children?: NavItem[];
    isSection?: boolean;
}

interface SafeUserData {
    username: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    avatarUrl?: string;
    roles: string[];
    isSuperuser?: boolean;
    permissions?: string[];
}

// Helper function to extract safe user data
function getSafeUserData(user: UserType | null): SafeUserData {
    if (!user) {
        return {
            username: 'Guest',
            roles: [],
            permissions: [],
            isSuperuser: false,
        };
    }

    return {
        username: user.username || user.email || 'User',
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        avatarUrl: user.avatar_url,
        roles: user.roles || [],
        permissions: user.permissions || [],
        isSuperuser: user.is_superuser,
    };
}

// Dashboard Stats Component
function DashboardStats({ userData }: { userData: SafeUserData }) {
    const stats = [
        { label: 'Total Users', value: '1,254', change: '+12.5%', trend: 'up', icon: Users, color: 'text-blue-500', bgColor: 'bg-blue-500/10' },
        { label: 'Active Content', value: '3,456', change: '+8.2%', trend: 'up', icon: FileText, color: 'text-green-500', bgColor: 'bg-green-500/10' },
        { label: 'Comments', value: '12,489', change: '-3.1%', trend: 'down', icon: MessageSquare, color: 'text-purple-500', bgColor: 'bg-purple-500/10' },
        { label: 'Storage Used', value: '78%', change: '+5.4%', trend: 'up', icon: Database, color: 'text-orange-500', bgColor: 'bg-orange-500/10' },
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((stat, index) => (
                <Card key={index} className="border border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 transition-colors">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{stat.label}</p>
                                <h3 className="text-2xl font-bold mt-2">{stat.value}</h3>
                                <div className="flex items-center mt-2">
                                    {stat.trend === 'up' ? (
                                        <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                                    ) : (
                                        <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
                                    )}
                                    <span className={`text-sm font-medium ${stat.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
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
            ))}
        </div>
    );
}

// Quick Actions Component
function QuickActions({ permissions }: { permissions: string[] }) {
    const actions = [
        { label: 'New Post', icon: FilePlus, href: '/content/create', permission: 'content:create' },
        { label: 'Add User', icon: UserIcon, href: '/users/create', permission: 'users:create' },
        { label: 'Create Role', icon: Shield, href: '/roles/create', permission: 'roles:create' },
        { label: 'View Analytics', icon: BarChart, href: '/analytics', permission: 'analytics:view_basic' },
        { label: 'System Settings', icon: Settings, href: '/system', permission: 'system:manage_config' },
        { label: 'Backup Data', icon: Database, href: '/system/backup', permission: 'system:backup' },
    ];

    const filteredActions = actions.filter(action => 
        !action.permission || permissions.includes(action.permission)
    );

    return (
        <Card className="border border-gray-200 dark:border-gray-800">
            <CardHeader className="pb-3">
                <CardTitle className="text-lg">Quick Actions</CardTitle>
                <CardDescription>Frequently used actions</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {filteredActions.map((action, index) => (
                        <Tooltip key={index}>
                            <TooltipTrigger asChild>
                                <Link href={action.href}>
                                    <Button
                                        variant="outline"
                                        className="flex flex-col items-center justify-center h-24 w-full hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors"
                                    >
                                        <action.icon className="h-6 w-6 mb-2 text-gray-600 dark:text-gray-400" />
                                        <span className="text-xs font-medium text-center">{action.label}</span>
                                    </Button>
                                </Link>
                            </TooltipTrigger>
                            <TooltipContent>
                                {action.label}
                            </TooltipContent>
                        </Tooltip>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

// Recent Activity Component
function RecentActivity() {
    const activities = [
        { user: 'John Doe', action: 'created a new post', time: '2 minutes ago', icon: FilePlus, color: 'text-blue-500' },
        { user: 'Jane Smith', action: 'updated user permissions', time: '15 minutes ago', icon: Shield, color: 'text-green-500' },
        { user: 'Admin', action: 'published scheduled content', time: '1 hour ago', icon: Calendar, color: 'text-purple-500' },
        { user: 'System', action: 'performed automatic backup', time: '2 hours ago', icon: Database, color: 'text-orange-500' },
        { user: 'Moderator', action: 'approved 5 comments', time: '3 hours ago', icon: CheckCircle, color: 'text-teal-500' },
    ];

    return (
        <Card className="border border-gray-200 dark:border-gray-800">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="text-lg">Recent Activity</CardTitle>
                        <CardDescription>Latest system activities</CardDescription>
                    </div>
                    <Button variant="ghost" size="sm">
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Refresh
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {activities.map((activity, index) => (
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
                            <Button variant="ghost" size="sm">
                                <Eye className="h-4 w-4" />
                            </Button>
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
    );
}

// System Status Component
function SystemStatus() {
    const statusItems = [
        { label: 'Web Server', status: 'operational', icon: Server, color: 'text-green-500' },
        { label: 'Database', status: 'healthy', icon: Database, color: 'text-green-500' },
        { label: 'API Service', status: 'operational', icon: Zap, color: 'text-green-500' },
        { label: 'Cache', status: 'running', icon: Activity, color: 'text-blue-500' },
        { label: 'Storage', status: '78% used', icon: Archive, color: 'text-orange-500' },
        { label: 'Security', status: 'protected', icon: ShieldCheck, color: 'text-green-500' },
    ];

    return (
        <Card className="border border-gray-200 dark:border-gray-800">
            <CardHeader className="pb-3">
                <CardTitle className="text-lg">System Status</CardTitle>
                <CardDescription>Current system health</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 gap-3">
                    {statusItems.map((item, index) => (
                        <div key={index} className="flex items-center space-x-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-900/50">
                            <div className={`p-2 rounded-full ${item.color.replace('text-', 'bg-')}/10`}>
                                <item.icon className={`h-5 w-5 ${item.color}`} />
                            </div>
                            <div className="flex-1">
                                <p className="text-sm font-medium">{item.label}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{item.status}</p>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="mt-4 space-y-2">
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
            </CardContent>
        </Card>
    );
}

// Content Management Preview Component
function ContentManagementPreview() {
    const contentTypes = [
        { type: 'Posts', count: '1,234', icon: Newspaper, color: 'text-blue-500', change: '+12%' },
        { type: 'Pages', count: '56', icon: FileText, color: 'text-green-500', change: '+5%' },
        { type: 'Media', count: '4,567', icon: ImageIcon, color: 'text-purple-500', change: '+23%' },
        { type: 'Categories', count: '34', icon: FilePlus, color: 'text-orange-500', change: '+2%' },
    ];

    return (
        <Card className="border border-gray-200 dark:border-gray-800">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="text-lg">Content Overview</CardTitle>
                        <CardDescription>Manage your CMS content</CardDescription>
                    </div>
                    <Button size="sm" asChild>
                        <Link href="/content">
                            <Eye className="h-4 w-4 mr-2" />
                            Manage
                        </Link>
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 gap-4">
                    {contentTypes.map((item, index) => (
                        <div key={index} className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 transition-colors">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">{item.type}</p>
                                    <h3 className="text-2xl font-bold mt-1">{item.count}</h3>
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
    );
}

// MobileSidebarContent Component
function MobileSidebarContent({
    filteredNavItems,
    pathname,
    userData,
    onClose
}: {
    filteredNavItems: NavItem[];
    pathname: string;
    userData: SafeUserData;
    onClose: () => void;
}) {
    const { username, email, firstName, avatarUrl, roles, isSuperuser } = userData;
    const displayName = firstName || username;
    const primaryRole = roles[0] || 'No role assigned';
    const fallbackInitial = (firstName?.[0] || email?.[0] || username?.[0] || 'U').toUpperCase();

    return (
        <div className="flex h-full flex-col bg-gradient-to-b from-gray-900 to-gray-800 text-white">
            {/* Header */}
            <div className="p-6 border-b border-gray-700">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                        <div className="h-10 w-10 rounded-lg bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
                            <BookOpen className="h-6 w-6" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">CMS Admin</h1>
                            <p className="text-sm text-gray-400">Content Management System</p>
                        </div>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onClose}
                        className="text-gray-400 hover:text-white hover:bg-gray-800"
                    >
                        <X className="h-5 w-5" />
                    </Button>
                </div>
                
                {/* User info */}
                <div className="flex items-center space-x-3 pt-4 border-t border-gray-700">
                    <Avatar className="h-10 w-10 border-2 border-blue-500">
                        <AvatarImage src={avatarUrl} alt={username} />
                        <AvatarFallback className="bg-gradient-to-r from-blue-600 to-purple-600">
                            {fallbackInitial}
                        </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                            {displayName}
                        </p>
                        <p className="text-xs text-gray-400 truncate">
                            {primaryRole}
                            {isSuperuser && (
                                <Badge variant="outline" className="ml-2 text-xs border-blue-500 text-blue-400">
                                    Super Admin
                                </Badge>
                            )}
                        </p>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto py-4 px-2">
                <div className="space-y-1">
                    {filteredNavItems.map((item) => {
                        const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={onClose}
                                className={cn(
                                    "flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200",
                                    isActive
                                        ? "bg-gradient-to-r from-blue-500/20 to-purple-500/20 text-white border-l-4 border-blue-500"
                                        : "text-gray-300 hover:bg-gray-800 hover:text-white"
                                )}
                            >
                                <div className={cn(
                                    "mr-3 transition-colors",
                                    isActive ? "text-blue-400" : "text-gray-400"
                                )}>
                                    {item.icon}
                                </div>
                                <span className="flex-1">{item.title}</span>
                                {item.badge && (
                                    <Badge className="ml-2 bg-gradient-to-r from-blue-600 to-purple-600">
                                        {item.badge}
                                    </Badge>
                                )}
                            </Link>
                        );
                    })}
                </div>
            </nav>

            {/* Footer */}
            <div className="border-t border-gray-700 p-4">
                <Button 
                    variant="ghost" 
                    className="w-full justify-start text-gray-300 hover:text-white hover:bg-gray-800"
                    onClick={onClose}
                >
                    <Settings className="mr-3 h-4 w-4" />
                    Settings
                </Button>
                <Button 
                    variant="ghost" 
                    className="w-full justify-start text-gray-300 hover:text-white hover:bg-gray-800 mt-2"
                    onClick={onClose}
                >
                    <LogOut className="mr-3 h-4 w-4" />
                    Logout
                </Button>
            </div>
        </div>
    );
}

// DesktopSidebar Component
function DesktopSidebar({
    isCollapsed,
    setIsCollapsed,
    filteredNavItems,
    pathname,
    userData
}: {
    isCollapsed: boolean;
    setIsCollapsed: (collapsed: boolean) => void;
    filteredNavItems: NavItem[];
    pathname: string;
    userData: SafeUserData;
}) {
    const { username, email, firstName, avatarUrl, roles, isSuperuser } = userData;
    const displayName = firstName || username;
    const fallbackInitial = (firstName?.[0] || email?.[0] || username?.[0] || 'U').toUpperCase();

    return (
        <TooltipProvider delayDuration={100}>
            <div
                className={cn(
                    "hidden md:flex flex-col h-screen bg-gradient-to-b from-gray-900 to-gray-800 text-white transition-all duration-300 border-r border-gray-700",
                    isCollapsed ? "w-20" : "w-64"
                )}
            >
                {/* Logo/Header */}
                <div className={cn("p-6 border-b border-gray-700", isCollapsed && "px-4")}>
                    <div className={cn("flex items-center justify-between", isCollapsed && "justify-center")}>
                        {!isCollapsed ? (
                            <div className="flex items-center space-x-3">
                                <div className="h-10 w-10 rounded-lg bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
                                    <BookOpen className="h-6 w-6" />
                                </div>
                                <div>
                                    <h1 className="text-xl font-bold">CMS Admin</h1>
                                    <p className="text-sm text-gray-400">Content System</p>
                                </div>
                            </div>
                        ) : (
                            <div className="h-10 w-10 rounded-lg bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
                                <BookOpen className="h-6 w-6" />
                            </div>
                        )}
                        
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setIsCollapsed(!isCollapsed)}
                                    className="text-gray-400 hover:text-white hover:bg-gray-800"
                                >
                                    {isCollapsed ? (
                                        <ChevronRight className="h-4 w-4" />
                                    ) : (
                                        <ChevronLeft className="h-4 w-4" />
                                    )}
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="right">
                                {isCollapsed ? "Expand" : "Collapse"}
                            </TooltipContent>
                        </Tooltip>
                    </div>
                </div>

                {/* User Profile */}
                {!isCollapsed ? (
                    <div className="p-4 border-b border-gray-700">
                        <div className="flex items-center space-x-3">
                            <Avatar className="h-10 w-10 border-2 border-blue-500">
                                <AvatarImage src={avatarUrl} alt={username} />
                                <AvatarFallback className="bg-gradient-to-r from-blue-600 to-purple-600">
                                    {fallbackInitial}
                                </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">
                                    {displayName}
                                </p>
                                <p className="text-xs text-gray-400 truncate">
                                    {email}
                                </p>
                                <div className="flex items-center mt-1">
                                    <Badge variant="secondary" className="text-xs bg-gray-800 text-gray-300">
                                        {roles[0] || 'User'}
                                    </Badge>
                                    {isSuperuser && (
                                        <Badge variant="outline" className="ml-2 text-xs border-blue-500 text-blue-400">
                                            Super
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="p-4 flex justify-center">
                        <Avatar className="h-10 w-10 border-2 border-blue-500">
                            <AvatarImage src={avatarUrl} alt={username} />
                            <AvatarFallback className="bg-gradient-to-r from-blue-600 to-purple-600">
                                {fallbackInitial}
                            </AvatarFallback>
                        </Avatar>
                    </div>
                )}

                {/* Navigation */}
                <div className="flex-1 overflow-y-auto py-4 px-2">
                    <nav className="space-y-1">
                        {filteredNavItems.map((item) => {
                            const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);
                            return (
                                <Tooltip key={item.href} disableHoverableContent={!isCollapsed}>
                                    <TooltipTrigger asChild>
                                        <Link
                                            href={item.href}
                                            className={cn(
                                                "flex items-center rounded-lg transition-all duration-200 group",
                                                isCollapsed ? "justify-center px-3 py-3" : "px-4 py-3",
                                                isActive
                                                    ? "bg-gradient-to-r from-blue-500/20 to-purple-500/20 text-white"
                                                    : "text-gray-300 hover:bg-gray-800 hover:text-white"
                                            )}
                                        >
                                            <div className={cn(
                                                "transition-colors",
                                                isCollapsed ? "" : "mr-3",
                                                isActive ? "text-blue-400" : "text-gray-400 group-hover:text-white"
                                            )}>
                                                {item.icon}
                                            </div>
                                            {!isCollapsed && (
                                                <>
                                                    <span className="flex-1 text-sm font-medium">{item.title}</span>
                                                    {item.badge && (
                                                        <Badge className="ml-2 bg-gradient-to-r from-blue-600 to-purple-600">
                                                            {item.badge}
                                                        </Badge>
                                                    )}
                                                </>
                                            )}
                                        </Link>
                                    </TooltipTrigger>
                                    {isCollapsed && (
                                        <TooltipContent side="right">
                                            {item.title}
                                            {item.badge && ` (${item.badge})`}
                                        </TooltipContent>
                                    )}
                                </Tooltip>
                            );
                        })}
                    </nav>
                </div>

                {/* Footer */}
                <div className="border-t border-gray-700 p-4">
                    {!isCollapsed ? (
                        <div className="space-y-2">
                            <Button 
                                variant="ghost" 
                                className="w-full justify-start text-gray-300 hover:text-white hover:bg-gray-800"
                            >
                                <Settings className="mr-3 h-4 w-4" />
                                Settings
                            </Button>
                            <Button 
                                variant="ghost" 
                                className="w-full justify-start text-gray-300 hover:text-white hover:bg-gray-800"
                            >
                                <LogOut className="mr-3 h-4 w-4" />
                                Logout
                            </Button>
                        </div>
                    ) : (
                        <div className="flex justify-center space-x-2">
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white hover:bg-gray-800">
                                        <Settings className="h-5 w-5" />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent side="right">Settings</TooltipContent>
                            </Tooltip>
                        </div>
                    )}
                </div>
            </div>
        </TooltipProvider>
    );
}

// Main AdminLayout Component
export default function AdmLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(true);
    const { user, logout } = useAuth();
    const { hasPermission } = usePermissions();
    const pathname = usePathname();
    const router = useRouter();

    // Get safe user data
    const userData = getSafeUserData(user);
    const { username, email, firstName, avatarUrl, roles, isSuperuser, permissions = [] } = userData;

    // Check if mobile
    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
        };

        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Navigation items for CMS
    const navItems: NavItem[] = [
        {
            title: 'Dashboard',
            href: '/dashboard',
            icon: <LayoutDashboard className="h-5 w-5" />,
            badge: 'New',
        },
        {
            title: 'Content',
            href: '/content',
            icon: <FileText className="h-5 w-5" />,
            permission: 'content:view',
            badge: 1254,
            children: [
                { title: 'All Posts', href: '/content/posts', icon: <Newspaper className="h-4 w-4" /> },
                { title: 'Create New', href: '/content/create', icon: <FilePlus className="h-4 w-4" /> },
                { title: 'Categories', href: '/content/categories', icon: <FilePlus className="h-4 w-4" /> },
                { title: 'Tags', href: '/content/tags', icon: <Hash className="h-4 w-4" /> },
                { title: 'Media Library', href: '/content/media', icon: <ImageIcon className="h-4 w-4" /> },
            ]
        },
        {
            title: 'Users',
            href: '/users',
            icon: <Users className="h-5 w-5" />,
            permission: 'users:view',
            badge: 45,
            children: [
                { title: 'All Users', href: '/users', icon: <UsersIcon className="h-4 w-4" /> },
                { title: 'Add User', href: '/users/create', icon: <UserIcon className="h-4 w-4" /> },
                { title: 'User Roles', href: '/users/roles', icon: <Shield className="h-4 w-4" /> },
                { title: 'Permissions', href: '/users/permissions', icon: <Key className="h-4 w-4" /> },
            ]
        },
        {
            title: 'Media',
            href: '/media',
            icon: <ImageIcon className="h-5 w-5" />,
            permission: 'content:view',
            badge: '4.5K',
        },
        {
            title: 'Comments',
            href: '/comments',
            icon: <MessageSquare className="h-5 w-5" />,
            permission: 'comments:view',
            badge: 12489,
        },
        {
            title: 'Analytics',
            href: '/analytics',
            icon: <BarChart className="h-5 w-5" />,
            permission: 'analytics:view_basic',
        },
        {
            title: 'SEO Tools',
            href: '/seo',
            icon: <Globe className="h-5 w-5" />,
            permission: 'system:manage_config',
            badge: 'Pro',
        },
        {
            title: 'System',
            href: '/system',
            icon: <Settings className="h-5 w-5" />,
            permission: 'system:manage_config',
            children: [
                { title: 'Settings', href: '/system/settings', icon: <Settings className="h-4 w-4" /> },
                { title: 'Backup', href: '/system/backup', icon: <Database className="h-4 w-4" /> },
                { title: 'Logs', href: '/system/logs', icon: <FileText className="h-4 w-4" /> },
                { title: 'Health', href: '/system/health', icon: <Activity className="h-4 w-4" /> },
            ]
        },
    ];

    const filteredNavItems = navItems.filter((item) => {
        if (!item.permission) return true;
        return hasPermission(item.permission);
    });

    // Generate breadcrumb from pathname
    const generateBreadcrumb = () => {
        const segments = pathname.split('/').filter(Boolean);
        const breadcrumb = [{ label: 'Dashboard', href: '/dashboard' }];
        
        let currentPath = '';
        segments.forEach(segment => {
            currentPath += `/${segment}`;
            const label = segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, ' ');
            breadcrumb.push({ label, href: currentPath });
        });
        
        return breadcrumb;
    };

    const breadcrumbItems = generateBreadcrumb();
    const fallbackInitial = (firstName?.[0] || email?.[0] || username?.[0] || 'U').toUpperCase();
    const isDashboard = pathname === '/dashboard';

    return (
        <div className={cn(
            "min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 transition-colors",
            isDarkMode && "dark"
        )}>
            {/* Mobile Header */}
            <header className="sticky top-0 z-50 flex h-16 items-center gap-4 border-b border-gray-200 bg-white/95 backdrop-blur-md px-4 md:hidden dark:bg-gray-900/95 dark:border-gray-800">
                <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
                    <SheetTrigger asChild>
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            className="md:hidden hover:bg-gray-100 dark:hover:bg-gray-800"
                        >
                            <Menu className="h-5 w-5" />
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="w-64 p-0 border-r border-gray-800">
                        <MobileSidebarContent
                            filteredNavItems={filteredNavItems}
                            pathname={pathname}
                            userData={userData}
                            onClose={() => setSidebarOpen(false)}
                        />
                    </SheetContent>
                </Sheet>

                <div className="flex-1">
                    <div className="flex items-center space-x-2">
                        <div className="h-8 w-8 rounded-lg bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
                            <BookOpen className="h-5 w-5 text-white" />
                        </div>
                        <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                            CMS Admin
                        </h1>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" className="relative hover:bg-gray-100 dark:hover:bg-gray-800">
                        <Bell className="h-5 w-5" />
                        <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-red-500"></span>
                    </Button>
                    
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="relative h-8 w-8 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
                                <Avatar className="h-8 w-8 border-2 border-blue-500/20">
                                    <AvatarImage src={avatarUrl} alt={username} />
                                    <AvatarFallback className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                                        {fallbackInitial}
                                    </AvatarFallback>
                                </Avatar>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel>
                                <div className="flex flex-col space-y-1">
                                    <p className="text-sm font-medium leading-none">
                                        {firstName || username}
                                    </p>
                                    <p className="text-xs leading-none text-muted-foreground">
                                        {email}
                                    </p>
                                    {isSuperuser && (
                                        <Badge variant="secondary" className="mt-1 w-fit">
                                            Super Admin
                                        </Badge>
                                    )}
                                </div>
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild>
                                <Link href="/profile" className="cursor-pointer">
                                    <UserIcon className="mr-2 h-4 w-4" />
                                    Profile
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setIsDarkMode(!isDarkMode)} className="cursor-pointer">
                                {isDarkMode ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
                                {isDarkMode ? 'Light Mode' : 'Dark Mode'}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => logout()} className="cursor-pointer text-red-600">
                                <LogOut className="mr-2 h-4 w-4" />
                                Logout
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </header>

            <div className="flex">
                {/* Desktop Sidebar */}
                <DesktopSidebar
                    isCollapsed={isCollapsed}
                    setIsCollapsed={setIsCollapsed}
                    filteredNavItems={filteredNavItems}
                    pathname={pathname}
                    userData={userData}
                />

                {/* Main Content Area */}
                <div className={`flex-1 transition-all duration-300 ${!isMobile && isCollapsed ? 'md:ml-20' : 'md:ml-64'}`}>
                    {/* Desktop Header */}
                    <header className="hidden md:sticky md:top-0 z-40 h-16 items-center gap-4 border-b border-gray-200 bg-white/95 backdrop-blur-md px-6 dark:bg-gray-900/95 dark:border-gray-800">
                        <div className="flex items-center justify-between h-full w-full">
                            {/* Breadcrumb */}
                            <div className="flex items-center space-x-4">
                                <Breadcrumb>
                                    <BreadcrumbList>
                                        {breadcrumbItems.map((item, index) => (
                                            <BreadcrumbItem key={index}>
                                                {index < breadcrumbItems.length - 1 ? (
                                                    <>
                                                        <BreadcrumbLink href={item.href} className="text-sm">
                                                            {item.label}
                                                        </BreadcrumbLink>
                                                        <BreadcrumbSeparator />
                                                    </>
                                                ) : (
                                                    <BreadcrumbPage className="text-sm font-semibold">
                                                        {item.label}
                                                    </BreadcrumbPage>
                                                )}
                                            </BreadcrumbItem>
                                        ))}
                                    </BreadcrumbList>
                                </Breadcrumb>
                            </div>

                            {/* Right side actions */}
                            <div className="flex items-center gap-3">
                                <div className="relative hidden lg:block">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                    <Input
                                        type="search"
                                        placeholder="Search content, users..."
                                        className="pl-9 w-64 border-gray-300 focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800"
                                    />
                                </div>

                                <Button 
                                    variant="ghost" 
                                    size="icon"
                                    onClick={() => setIsDarkMode(!isDarkMode)}
                                    className="hover:bg-gray-100 dark:hover:bg-gray-800"
                                >
                                    {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                                </Button>
                                
                                <Button variant="ghost" size="icon" className="relative hover:bg-gray-100 dark:hover:bg-gray-800">
                                    <Bell className="h-5 w-5" />
                                    <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-red-500"></span>
                                </Button>

                                <Separator orientation="vertical" className="h-6" />

                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" className="h-9 gap-2 px-2 hover:bg-gray-100 dark:hover:bg-gray-800">
                                            <Avatar className="h-8 w-8 border-2 border-blue-500/20">
                                                <AvatarImage src={avatarUrl} alt={username} />
                                                <AvatarFallback className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                                                    {fallbackInitial}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="text-left hidden lg:block">
                                                <p className="text-sm font-medium">{firstName || username}</p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400">{roles[0] || 'User'}</p>
                                            </div>
                                            <ChevronRight className="h-4 w-4 text-gray-500" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-56">
                                        <DropdownMenuLabel>
                                            <div className="flex flex-col space-y-1">
                                                <p className="text-sm font-medium leading-none">
                                                    {firstName || username}
                                                </p>
                                                <p className="text-xs leading-none text-muted-foreground">
                                                    {email}
                                                </p>
                                                <div className="flex items-center gap-1 mt-1">
                                                    {roles.slice(0, 2).map((role, index) => (
                                                        <Badge key={index} variant="secondary" className="text-xs">
                                                            {role}
                                                        </Badge>
                                                    ))}
                                                    {roles.length > 2 && (
                                                        <Badge variant="outline" className="text-xs">
                                                            +{roles.length - 2}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                        </DropdownMenuLabel>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem asChild>
                                            <Link href="/profile" className="cursor-pointer">
                                                <UserIcon className="mr-2 h-4 w-4" />
                                                Profile Settings
                                            </Link>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem asChild>
                                            <Link href="/settings" className="cursor-pointer">
                                                <Settings className="mr-2 h-4 w-4" />
                                                System Settings
                                            </Link>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => setIsDarkMode(!isDarkMode)} className="cursor-pointer">
                                            {isDarkMode ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
                                            {isDarkMode ? 'Switch to Light' : 'Switch to Dark'}
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onClick={() => logout()} className="cursor-pointer text-red-600 focus:text-red-600">
                                            <LogOut className="mr-2 h-4 w-4" />
                                            Logout
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        </div>
                    </header>

                    {/* Main Content */}
                    <main className="p-4 md:p-6 min-h-[calc(100vh-64px)]">
                        <div className="max-w-7xl mx-auto">
                            {/* Page Header */}
                            <div className="mb-6">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                    <div>
                                        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
                                            {isDashboard ? 'Dashboard' : breadcrumbItems[breadcrumbItems.length - 1]?.label}
                                        </h1>
                                        <p className="text-gray-500 dark:text-gray-400 mt-2">
                                            {isDashboard 
                                                ? 'Welcome to your CMS Admin Panel. Manage content, users, and system settings.'
                                                : `Manage ${breadcrumbItems[breadcrumbItems.length - 1]?.label.toLowerCase()} in your CMS.`
                                            }
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {!isDashboard && (
                                            <>
                                                <Button variant="outline" size="sm">
                                                    <Filter className="h-4 w-4 mr-2" />
                                                    Filter
                                                </Button>
                                                <Button variant="outline" size="sm">
                                                    <Download className="h-4 w-4 mr-2" />
                                                    Export
                                                </Button>
                                                <Button size="sm" asChild>
                                                    <Link href={`${pathname}/create`}>
                                                        <Plus className="h-4 w-4 mr-2" />
                                                        Create New
                                                    </Link>
                                                </Button>
                                            </>
                                        )}
                                        <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
                                            <RefreshCw className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </div>

                            {/* Dashboard Overview (only on dashboard) */}
                            {isDashboard && (
                                <>
                                    <DashboardStats userData={userData} />
                                    
                                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
                                        <div className="lg:col-span-2 space-y-6">
                                            <QuickActions permissions={permissions} />
                                            <ContentManagementPreview />
                                        </div>
                                        <div className="space-y-6">
                                            <RecentActivity />
                                            <SystemStatus />
                                        </div>
                                    </div>

                                    {/* Recent Content Table */}
                                    <Card className="mt-6 border border-gray-200 dark:border-gray-800">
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
                                                                        <span className="font-medium">Getting Started with Next.js {item}</span>
                                                                    </div>
                                                                </td>
                                                                <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                                                                    {firstName || username}
                                                                </td>
                                                                <td className="py-3 px-4">
                                                                    <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">
                                                                        Published
                                                                    </Badge>
                                                                </td>
                                                                <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                                                                    Today
                                                                </td>
                                                                <td className="py-3 px-4">
                                                                    <div className="flex items-center gap-2">
                                                                        <Button variant="ghost" size="sm">
                                                                            <Eye className="h-4 w-4" />
                                                                        </Button>
                                                                        <Button variant="ghost" size="sm">
                                                                            <Edit className="h-4 w-4" />
                                                                        </Button>
                                                                        <Button variant="ghost" size="sm">
                                                                            <Trash2 className="h-4 w-4 text-red-500" />
                                                                        </Button>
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
                                </>
                            )}

                            {/* Page Content Area */}
                            {!isDashboard && (
                                <div className="rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900/50 p-4 md:p-6">
                                    {children}
                                </div>
                            )}

                            {/* Footer */}
                            <footer className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-800">
                                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                                    <div>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                            CMS Admin Panel v2.0 • © {new Date().getFullYear()} • FastAPI + Next.js
                                        </p>
                                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                            Built for your Content Management System with Role-Based Access Control
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                                            <Server className="h-4 w-4 mr-2 text-green-500" />
                                            <span>API Status: </span>
                                            <span className="ml-1 font-medium text-green-600">Operational</span>
                                        </div>
                                        <Button variant="outline" size="sm" asChild>
                                            <Link href="https://your-frontend.com" target="_blank">
                                                <ExternalLink className="h-4 w-4 mr-2" />
                                                Visit Frontend
                                            </Link>
                                        </Button>
                                    </div>
                                </div>
                            </footer>
                        </div>
                    </main>
                </div>
            </div>
        </div>
    );
}