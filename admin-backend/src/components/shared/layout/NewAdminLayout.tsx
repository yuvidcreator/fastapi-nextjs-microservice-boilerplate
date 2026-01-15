// src/app/(admin)/layout.tsx - MODERN ENHANCED VERSION
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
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
    Home,
    Calendar,
    Folder,
    MessageSquare,
    Database,
    Cloud,
    HelpCircle,
    Moon,
    Sun,
    Activity,
    TrendingUp,
    ShieldCheck,
    Eye,
    MoreVertical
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
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { User as UserType } from '@/types';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';

// Define interfaces outside components
interface NavItem {
    title: string;
    href: string;
    icon: React.ReactNode;
    permission?: string;
    badge?: number;
    isActive?: boolean;
    children?: NavItem[];
}

// Safe user data interface
interface SafeUserData {
    username: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    avatarUrl?: string;
    roles: string[];
    isSuperuser?: boolean;
}

// Helper function to extract safe user data
function getSafeUserData(user: UserType | null): SafeUserData {
    if (!user) {
        return {
            username: 'Guest',
            roles: [],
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
        isSuperuser: user.is_superuser,
    };
}

// MobileSidebarContent component
interface MobileSidebarContentProps {
    filteredNavItems: NavItem[];
    pathname: string;
    userData: SafeUserData;
    onClose: () => void;
}

function MobileSidebarContent({
    filteredNavItems,
    pathname,
    userData,
    onClose
}: MobileSidebarContentProps) {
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
                            <ShieldCheck className="h-6 w-6" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">Admin Panel</h1>
                            <p className="text-sm text-gray-400">Role-Based Access Control</p>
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
                                    Super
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

                {/* Quick Stats Section */}
                <div className="mt-8 px-4">
                    <h3 className="text-xs uppercase text-gray-500 font-semibold tracking-wider mb-3">
                        System Stats
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                        <div className="bg-gray-800/50 rounded-lg p-3">
                            <div className="flex items-center">
                                <Activity className="h-4 w-4 text-green-400 mr-2" />
                                <span className="text-xs text-gray-400">Uptime</span>
                            </div>
                            <p className="text-sm font-semibold mt-1">99.9%</p>
                        </div>
                        <div className="bg-gray-800/50 rounded-lg p-3">
                            <div className="flex items-center">
                                <Database className="h-4 w-4 text-blue-400 mr-2" />
                                <span className="text-xs text-gray-400">Database</span>
                            </div>
                            <p className="text-sm font-semibold mt-1">Healthy</p>
                        </div>
                    </div>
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
                    <HelpCircle className="mr-3 h-4 w-4" />
                    Help & Support
                </Button>
            </div>
        </div>
    );
}

// DesktopSidebar component
interface DesktopSidebarProps {
    isCollapsed: boolean;
    setIsCollapsed: (collapsed: boolean) => void;
    filteredNavItems: NavItem[];
    pathname: string;
    userData: SafeUserData;
}

function DesktopSidebar({
    isCollapsed,
    setIsCollapsed,
    filteredNavItems,
    pathname,
    userData
}: DesktopSidebarProps) {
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
                {/* Logo/Header Section */}
                <div className={cn("p-6 border-b border-gray-700", isCollapsed && "px-4")}>
                    <div className={cn("flex items-center justify-between", isCollapsed && "justify-center")}>
                        {!isCollapsed ? (
                            <div className="flex items-center space-x-3">
                                <div className="h-10 w-10 rounded-lg bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
                                    <ShieldCheck className="h-6 w-6" />
                                </div>
                                <div>
                                    <h1 className="text-xl font-bold">Admin Panel</h1>
                                    <p className="text-sm text-gray-400">RBAC System</p>
                                </div>
                            </div>
                        ) : (
                            <div className="h-10 w-10 rounded-lg bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
                                <ShieldCheck className="h-6 w-6" />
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
                                {isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                            </TooltipContent>
                        </Tooltip>
                    </div>
                </div>

                {/* User Profile Section */}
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

                {/* Navigation Section */}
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

                    {/* Quick Stats - Only when expanded */}
                    {!isCollapsed && (
                        <div className="mt-8">
                            <h3 className="text-xs uppercase text-gray-500 font-semibold tracking-wider mb-3 px-2">
                                System Status
                            </h3>
                            <div className="space-y-2 px-2">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-gray-400">CPU Usage</span>
                                    <span className="font-semibold text-green-400">24%</span>
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-gray-400">Memory</span>
                                    <span className="font-semibold text-blue-400">3.2/8 GB</span>
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-gray-400">Active Users</span>
                                    <span className="font-semibold text-purple-400">142</span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Section */}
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
                                <HelpCircle className="mr-3 h-4 w-4" />
                                Help & Support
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
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white hover:bg-gray-800">
                                        <HelpCircle className="h-5 w-5" />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent side="right">Help</TooltipContent>
                            </Tooltip>
                        </div>
                    )}
                </div>
            </div>
        </TooltipProvider>
    );
}

// Main AdminLayout component
export default function NewAdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const { user, logout } = useAuth();
    const { hasPermission } = usePermissions();
    const pathname = usePathname();

    // Get safe user data
    const userData = getSafeUserData(user);
    const { username, email, firstName, avatarUrl, roles, isSuperuser } = userData;

    // Check if mobile
    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
        };

        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const navItems: NavItem[] = [
        {
            title: 'Dashboard',
            href: '/dashboard',
            icon: <LayoutDashboard className="h-5 w-5" />,
            badge: 5,
        },
        {
            title: 'Users',
            href: '/users',
            icon: <Users className="h-5 w-5" />,
            permission: 'users:view',
            badge: 1254,
        },
        {
            title: 'Roles',
            href: '/roles',
            icon: <Shield className="h-5 w-5" />,
            permission: 'roles:view',
            badge: 12,
        },
        {
            title: 'Content',
            href: '/content',
            icon: <FileText className="h-5 w-5" />,
            permission: 'content:view',
            badge: 5678,
        },
        {
            title: 'Analytics',
            href: '/analytics',
            icon: <BarChart className="h-5 w-5" />,
            permission: 'analytics:view_basic',
        },
        {
            title: 'System',
            href: '/system',
            icon: <Settings className="h-5 w-5" />,
            permission: 'system:manage_config',
        },
    ];

    const filteredNavItems = navItems.filter((item) => {
        if (!item.permission) return true;
        return hasPermission(item.permission);
    });

    const fallbackInitial = (firstName?.[0] || email?.[0] || username?.[0] || 'U').toUpperCase();

    return (
        <div className={cn(
            "min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800",
            isDarkMode && "dark"
        )}>
            {/* Mobile Header */}
            <header className="sticky top-0 z-50 flex h-16 items-center gap-4 border-b border-gray-200 bg-white/80 backdrop-blur-md px-4 md:hidden dark:bg-gray-900/80 dark:border-gray-800">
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
                            <ShieldCheck className="h-5 w-5 text-white" />
                        </div>
                        <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                            Admin Panel
                        </h1>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" className="relative hover:bg-gray-100 dark:hover:bg-gray-800">
                        <Bell className="h-5 w-5" />
                        <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-red-500"></span>
                    </Button>
                    
                    <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => setIsDarkMode(!isDarkMode)}
                        className="hover:bg-gray-100 dark:hover:bg-gray-800"
                    >
                        {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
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
                            <DropdownMenuItem asChild>
                                <Link href="/settings" className="cursor-pointer">
                                    <Settings className="mr-2 h-4 w-4" />
                                    Settings
                                </Link>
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
                    <header className="hidden md:sticky md:top-0 z-40 h-16 items-center gap-4 border-b border-gray-200 bg-white/80 backdrop-blur-md px-6 dark:bg-gray-900/80 dark:border-gray-800">
                        <div className="flex items-center justify-between h-full">
                            <div className="flex items-center flex-1 max-w-2xl">
                                <div className="relative w-full">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                    <Input
                                        type="search"
                                        placeholder="Search users, roles, content..."
                                        className="pl-9 w-full border-gray-300 focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center gap-3 ml-4">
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

                                <div className="flex items-center space-x-2">
                                    <div className="text-right hidden lg:block">
                                        <p className="text-sm font-medium">{firstName || username}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">{roles[0] || 'User'}</p>
                                    </div>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" className="h-9 w-9 p-0 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
                                                <Avatar className="h-9 w-9 border-2 border-blue-500/20">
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
                                                    <div className="flex items-center gap-1 mt-1">
                                                        {roles.map((role, index) => (
                                                            <Badge key={index} variant="secondary" className="text-xs">
                                                                {role}
                                                            </Badge>
                                                        ))}
                                                    </div>
                                                </div>
                                            </DropdownMenuLabel>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem asChild>
                                                <Link href="/profile" className="cursor-pointer">
                                                    <UserIcon className="mr-2 h-4 w-4" />
                                                    Profile
                                                </Link>
                                            </DropdownMenuItem>
                                            <DropdownMenuItem asChild>
                                                <Link href="/settings" className="cursor-pointer">
                                                    <Settings className="mr-2 h-4 w-4" />
                                                    Settings
                                                </Link>
                                            </DropdownMenuItem>
                                            <DropdownMenuItem asChild>
                                                <Link href="/help" className="cursor-pointer">
                                                    <HelpCircle className="mr-2 h-4 w-4" />
                                                    Help Center
                                                </Link>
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
                        </div>
                    </header>

                    {/* Breadcrumb (Optional) */}
                    <div className="hidden md:block px-6 py-3 border-b border-gray-200 dark:border-gray-800 bg-white/50 dark:bg-gray-900/50">
                        <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                            <Link href="/dashboard" className="hover:text-blue-600 dark:hover:text-blue-400">
                                Home
                            </Link>
                            <ChevronRight className="h-4 w-4 mx-2" />
                            <span className="font-medium text-gray-800 dark:text-gray-200">
                                {pathname.split('/').pop()?.replace('-', ' ') || 'Dashboard'}
                            </span>
                        </div>
                    </div>

                    {/* Main Content Area */}
                    <main className="p-4 md:p-6 min-h-[calc(100vh-64px)]">
                        <div className="max-w-7xl mx-auto">
                            <div className="rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900/50 p-4 md:p-6">
                                {children}
                            </div>
                            
                            {/* Footer */}
                            <footer className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
                                <p>Admin Panel v1.0 • © {new Date().getFullYear()} Your Company • Role-Based Access Control System</p>
                                <p className="mt-1 text-xs">
                                    Server Status: <span className="text-green-500">●</span> Online • 
                                    Uptime: 99.9% • 
                                    <span className="ml-2">Last sync: Just now</span>
                                </p>
                            </footer>
                        </div>
                    </main>
                </div>
            </div>
        </div>
    );
}