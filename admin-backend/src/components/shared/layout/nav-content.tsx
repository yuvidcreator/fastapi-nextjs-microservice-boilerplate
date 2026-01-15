"use client";

import Link from "next/link";
import {
    Home,
    Users,
    Settings,
    FileText,
    BarChart3,
    ShoppingCart,
    Package,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const navItems = [
    { name: "Dashboard", href: "/admin", icon: Home },
    { name: "Users", href: "/admin/users", icon: Users },
    { name: "Products", href: "/admin/products", icon: Package },
    { name: "Orders", href: "/admin/orders", icon: ShoppingCart },
    { name: "Analytics", href: "/admin/analytics", icon: BarChart3 },
    { name: "Content", href: "/admin/content", icon: FileText },
    { name: "Settings", href: "/admin/settings", icon: Settings },
];

interface NavContentProps {
    isMobile?: boolean;
    sidebarCollapsed: boolean;
    pathname: string;
    setMobileOpen?: (open: boolean) => void;
    setSidebarCollapsed: (collapsed: boolean) => void;
}

export function NavContent({
    isMobile = false,
    sidebarCollapsed,
    pathname,
    setMobileOpen,
    setSidebarCollapsed,
}: NavContentProps) {
    return (
        <div className="flex flex-col h-full">
            {/* Logo */}
            <div className={`flex items-center ${sidebarCollapsed && !isMobile ? "justify-center" : "justify-between"} h-16 px-4 border-b`}>
                {(!sidebarCollapsed || isMobile) && (
                    <Link href="/admin" className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                            <span className="text-white font-bold">A</span>
                        </div>
                        <span className="text-xl font-bold">AdminPanel</span>
                    </Link>
                )}
                {sidebarCollapsed && !isMobile && (
                    <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center mx-auto">
                        <span className="text-white font-bold">A</span>
                    </div>
                )}
                {!isMobile && (
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                        className="h-8 w-8"
                    >
                        {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                    </Button>
                )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-1">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href || pathname?.startsWith(item.href + "/");

                    return (
                        <Link
                            key={item.name}
                            href={item.href}
                            onClick={() => isMobile && setMobileOpen && setMobileOpen(false)}
                            className={`
                                flex items-center gap-3 px-3 py-2 rounded-lg transition-colors
                                ${isActive
                                    ? "bg-primary/10 text-primary border-l-4 border-primary"
                                    : "hover:bg-accent text-muted-foreground hover:text-foreground"
                                }
                                ${sidebarCollapsed && !isMobile ? "justify-center px-2" : ""}
                            `}
                        >
                            <Icon size={20} />
                            {(!sidebarCollapsed || isMobile) && (
                                <span className="font-medium">{item.name}</span>
                            )}
                        </Link>
                    );
                })}
            </nav>

            {/* User Profile */}
            <div className="p-4 border-t">
                <div className={`flex items-center gap-3 ${sidebarCollapsed && !isMobile ? "justify-center" : ""}`}>
                    <Avatar className="h-8 w-8">
                        <AvatarImage src="/avatar.png" />
                        <AvatarFallback>AD</AvatarFallback>
                    </Avatar>
                    {(!sidebarCollapsed || isMobile) && (
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">Admin User</p>
                            <p className="text-xs text-muted-foreground truncate">admin@example.com</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}