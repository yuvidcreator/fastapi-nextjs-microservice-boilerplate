"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    Home,
    Users,
    Settings,
    FileText,
    BarChart3,
    ShoppingCart,
    Package,
    LogOut,
    Book,
    Key,
    Shield
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/auth-context";
// import { usePermissions } from "@/hooks/use-permissions";

const navItems = [
    { name: "Dashboard", href: "/dashboard", icon: Home },
    { name: "Contents", href: "/content", icon: Book },
    { name: "Posts", href: "/posts", icon: Book },
    { name: "Post Categories", href: "/posts/categories", icon: FileText },
    { name: "Post Tags", href: "/posts/tags", icon: FileText },
    { name: "Analytics", href: "/analytics", icon: BarChart3 },
    { name: "Users", href: "/users", icon: Users },
    { name: "Roles", href: "/roles", icon: Key },
    { name: "Permissions", href: "/permissions", icon: Shield },
    { name: "Settings", href: "/settings", icon: Settings },
];

interface SidebarContentProps {
    pathname: string | null;
    setSidebarOpen?: (open: boolean) => void;
}

export function SidebarContent({ pathname, setSidebarOpen }: SidebarContentProps) {
    const router = useRouter();
    const { user } = useAuth();
    // const { hasPermission, permissions } = usePermissions();

    // // Use safe default values
    // const userPermissions = user?.permissions || [];
    // const userRoles = user?.roles || [];
    // const adminName = user?.first_name && user?.last_name 
    //     ? `${user.first_name} ${user.last_name}`
    //     : user?.username || user?.email || 'User';
    // const primaryRole = user?.is_superuser 
    //     ? 'Super Admin' 
    //     : userRoles[0] || 'User';

    const handleLogout = async () => {
        try {
            // Add your logout logic here
            router.push("/login");
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    return (
        <div className="flex flex-col h-full">
            {/* Logo */}
            <div className="flex items-center justify-between h-16 px-4 border-b">
                <Link href="/dashboard" className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                        <span className="text-white dark:text-blue-900 font-bold">A</span>
                    </div>
                    <span className="text-xl font-bold hidden lg:block">Admin Panel</span>
                    <span className="text-xl font-bold lg:hidden">AP</span>
                </Link>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href || (pathname?.startsWith(item.href + "/") ?? false);

                    return (
                        <Link
                            key={item.name}
                            href={item.href}
                            className={`
                                flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors
                                ${isActive
                                    ? "bg-primary/10 text-primary border-l-4 border-primary"
                                    : "hover:bg-accent text-muted-foreground hover:text-foreground"
                                }
                            `}
                            onClick={() => setSidebarOpen && setSidebarOpen(false)}
                        >
                            <Icon size={20} />
                            <span className="font-medium">{item.name}</span>
                        </Link>
                    );
                })}
            </nav>

            {/* User Profile */}
            <div className="p-4 border-t">
                <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                        <AvatarImage src="/avatar.png" />
                        <AvatarFallback>AD</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0 hidden lg:block">
                        <p className="text-sm font-medium truncate">{user?.username}</p>
                        <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleLogout}
                        className="lg:hidden"
                    >
                        <LogOut size={16} />
                    </Button>
                </div>
            </div>
        </div>
    );
}