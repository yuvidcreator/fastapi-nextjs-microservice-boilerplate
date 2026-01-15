// src/app/(admin)/layout.tsx 

"use client";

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
    User,
    ChevronLeft,
    ChevronRight,
    Bell,
    Search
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

// Define interfaces outside components
interface NavItem {
    title: string;
    href: string;
    icon: React.ReactNode;
    permission?: string;
    badge?: number;
}

// Safe user data interface
interface SafeUserData {
    username: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    avatarUrl?: string;
    roles: string[];
}

// Helper function to extract safe user data
function getSafeUserData(user: UserType | null): SafeUserData {
    if (!user) {
        return {
            username: 'Guest',
            roles: [],
        };
    }

    return {
        username: user.username || user.email || 'User',
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        avatarUrl: user.avatar_url,
        roles: user.roles || [],
    };
}

// MobileSidebarContent component (moved outside)
interface MobileSidebarContentProps {
    sidebarOpen: boolean;
    setSidebarOpen: (open: boolean) => void;
    filteredNavItems: NavItem[];
    pathname: string;
    userData: SafeUserData;
}

function MobileSidebarContent({
    sidebarOpen,
    setSidebarOpen,
    filteredNavItems,
    pathname,
    userData
}: MobileSidebarContentProps) {
    const { username, email, firstName, avatarUrl, roles } = userData;
    const displayName = firstName || username;
    const primaryRole = roles[0] || 'No role assigned';

    return (
        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <SheetContent side="left" className="w-64 p-0">
                <div className="flex h-full flex-col">
                    <div className="p-4 border-b">
                        <div className="flex items-center justify-between">
                            <h1 className="text-xl font-bold">Admin Panel</h1>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setSidebarOpen(false)}
                            >
                                <X className="h-5 w-5" />
                            </Button>
                        </div>
                    </div>
                    <nav className="flex-1 overflow-y-auto py-4">
                        {filteredNavItems.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex items-center px-4 py-3 text-sm font-medium ${pathname === item.href
                                    ? 'bg-primary/10 text-primary border-r-4 border-primary'
                                    : 'text-gray-700 hover:bg-gray-100'
                                    }`}
                                onClick={() => setSidebarOpen(false)}
                            >
                                {item.icon}
                                <span className="ml-3">{item.title}</span>
                                {item.badge && (
                                    <Badge className="ml-auto bg-primary text-white">
                                        {item.badge}
                                    </Badge>
                                )}
                            </Link>
                        ))}
                    </nav>
                    <div className="border-t p-4">
                        <div className="flex items-center space-x-3">
                            <Avatar>
                                <AvatarImage src={avatarUrl} alt={username} />
                                <AvatarFallback>
                                    {firstName?.[0] || email?.[0] || username?.[0] || 'U'}
                                </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">
                                    {displayName}
                                </p>
                                <p className="text-xs text-gray-500 truncate">
                                    {primaryRole}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    );
}

// DesktopSidebar component (moved outside)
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
    const { username, email, firstName, avatarUrl, roles } = userData;
    const displayName = firstName || username;

    return (
        <div
            className={`hidden md:flex flex-col h-screen bg-white border-r transition-all duration-300 ${isCollapsed ? 'w-16' : 'w-64'
                }`}
        >
            <div className="p-4 border-b">
                <div className="flex items-center justify-between">
                    {!isCollapsed && <h1 className="text-xl font-bold">Admin Panel</h1>}
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsCollapsed(!isCollapsed)}
                        className="ml-auto"
                    >
                        {isCollapsed ? (
                            <ChevronRight className="h-4 w-4" />
                        ) : (
                            <ChevronLeft className="h-4 w-4" />
                        )}
                    </Button>
                </div>
            </div>

            <nav className="flex-1 overflow-y-auto py-4">
                {filteredNavItems.map((item) => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center ${isCollapsed ? 'justify-center px-3' : 'px-4'
                            } py-3 text-sm font-medium ${pathname === item.href
                                ? 'bg-primary/10 text-primary'
                                : 'text-gray-700 hover:bg-gray-100'
                            }`}
                        title={isCollapsed ? item.title : ''}
                    >
                        {item.icon}
                        {!isCollapsed && (
                            <>
                                <span className="ml-3">{item.title}</span>
                                {item.badge && (
                                    <Badge className="ml-auto bg-primary text-white">
                                        {item.badge}
                                    </Badge>
                                )}
                            </>
                        )}
                    </Link>
                ))}
            </nav>

            {!isCollapsed && (
                <div className="border-t p-4">
                    <div className="flex items-center space-x-3">
                        <Avatar>
                            <AvatarImage src={avatarUrl} alt={username} />
                            <AvatarFallback>
                                {firstName?.[0] || email?.[0] || username?.[0] || 'U'}
                            </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">
                                {displayName}
                            </p>
                            <p className="text-xs text-gray-500 truncate">{email}</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// Main AdminLayout component
export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const { user, logout } = useAuth();
    const { hasPermission } = usePermissions();
    const pathname = usePathname();

    // Get safe user data
    const userData = getSafeUserData(user);
    const { username, email, firstName, avatarUrl, roles } = userData;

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
            title: 'Permissions',
            href: '/permissions',
            icon: <Key className="h-5 w-5" />,
            permission: 'roles:view',
            badge: 156,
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
            title: 'Settings',
            href: '/settings',
            icon: <Settings className="h-5 w-5" />,
            permission: 'system:manage_config',
        },
    ];

    const filteredNavItems = navItems.filter((item) => {
        if (!item.permission) return true;
        return hasPermission(item.permission);
    });

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Mobile Header */}
            <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b bg-white px-4 md:hidden">
                <Sheet>
                    <SheetTrigger asChild>
                        <Button variant="ghost" size="icon" className="md:hidden">
                            <Menu className="h-5 w-5" />
                        </Button>
                    </SheetTrigger>
                    <MobileSidebarContent
                        sidebarOpen={sidebarOpen}
                        setSidebarOpen={setSidebarOpen}
                        filteredNavItems={filteredNavItems}
                        pathname={pathname}
                        userData={userData}
                    />
                </Sheet>

                <div className="flex-1">
                    <h1 className="text-lg font-semibold">Admin Panel</h1>
                </div>

                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon">
                        <Bell className="h-5 w-5" />
                    </Button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                                <Avatar className="h-8 w-8">
                                    <AvatarImage src={avatarUrl} alt={username} />
                                    <AvatarFallback>
                                        {firstName?.[0] || email?.[0] || username?.[0] || 'U'}
                                    </AvatarFallback>
                                </Avatar>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>My Account</DropdownMenuLabel>
                            <DropdownMenuItem asChild>
                                <Link href="/profile">
                                    <User className="mr-2 h-4 w-4" />
                                    Profile
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => logout()}>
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

                {/* Main Content */}
                <div className={`flex-1 ${!isMobile && isCollapsed ? 'md:pl-16' : 'md:pl-64'}`}>
                    {/* Desktop Header */}
                    <header className="hidden md:flex sticky top-0 z-30 h-16 items-center gap-4 border-b bg-white px-6">
                        <div className="flex-1">
                            <div className="relative max-w-md">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    type="search"
                                    placeholder="Search..."
                                    className="pl-9 w-full"
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-4">
                            <Button variant="ghost" size="icon" className="relative">
                                <Bell className="h-5 w-5" />
                                <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-red-500"></span>
                            </Button>

                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="h-8 gap-2 px-2">
                                        <Avatar className="h-8 w-8">
                                            <AvatarImage src={avatarUrl} alt={username} />
                                            <AvatarFallback>
                                                {firstName?.[0] || email?.[0] || username?.[0] || 'U'}
                                            </AvatarFallback>
                                        </Avatar>
                                        {!isCollapsed && (
                                            <div className="flex flex-col items-start">
                                                <span className="text-sm font-medium">
                                                    {firstName || username}
                                                </span>
                                                <span className="text-xs text-gray-500">
                                                    {roles[0] || 'No role'}
                                                </span>
                                            </div>
                                        )}
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>
                                        <div className="flex flex-col space-y-1">
                                            <p className="text-sm font-medium leading-none">
                                                {firstName || username}
                                            </p>
                                            <p className="text-xs leading-none text-muted-foreground">
                                                {email}
                                            </p>
                                        </div>
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem asChild>
                                        <Link href="/profile">
                                            <User className="mr-2 h-4 w-4" />
                                            Profile
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild>
                                        <Link href="/settings">
                                            <Settings className="mr-2 h-4 w-4" />
                                            Settings
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => logout()}>
                                        <LogOut className="mr-2 h-4 w-4" />
                                        Logout
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </header>

                    {/* Main Content Area */}
                    <main className="p-4 md:p-6">
                        <div className="max-w-7xl mx-auto">
                            {children}
                        </div>
                    </main>
                </div>
            </div>
        </div>
    );
}