// components/sidebar/NavItems.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    Users,
    Shield,
    FileText,
    BarChart,
    Settings,
    Home,
    UserCog,
    LayoutDashboard,
    FolderOpen,
    MessageSquare,
    Bell,
    Database
} from "lucide-react";
import { cn } from "@/lib/utils";
import { UserPermission, ContentPermission, SystemPermission, RolePermission, AnalyticsPermission } from "@/types";
import { usePermissions } from "@/hooks/use-permissions";

interface NavItemProps {
    href: string;
    icon: React.ReactNode;
    label: string;
    requiredPermission?: string;
    subItems?: SubNavItem[];
    onClick?: () => void;
}

interface SubNavItem {
    href: string;
    label: string;
    requiredPermission?: string;
}

const NAV_ITEMS: NavItemProps[] = [
    {
        href: "/dashboard",
        icon: <LayoutDashboard className="h-4 w-4" />,
        label: "Dashboard",
        requiredPermission: SystemPermission.VIEW_SYSTEM_HEALTH,
    },
    {
        href: "/users",
        icon: <Users className="h-4 w-4" />,
        label: "User Management",
        requiredPermission: UserPermission.VIEW_USERS,
        subItems: [
            {
                href: "/users",
                label: "All Users",
                requiredPermission: UserPermission.VIEW_USERS,
            },
            {
                href: "/users/create",
                label: "Create User",
                requiredPermission: UserPermission.CREATE_USER,
            },
            {
                href: "/users/roles",
                label: "User Roles",
                requiredPermission: RolePermission.VIEW_ROLES,
            },
        ],
    },
    {
        href: "/roles",
        icon: <Shield className="h-4 w-4" />,
        label: "Role Management",
        requiredPermission: RolePermission.VIEW_ROLES,
        subItems: [
            {
                href: "/roles",
                label: "All Roles",
                requiredPermission: RolePermission.VIEW_ROLES,
            },
            {
                href: "/roles/create",
                label: "Create Role",
                requiredPermission: RolePermission.CREATE_ROLE,
            },
            {
                href: "/roles/permissions",
                label: "Permissions",
                requiredPermission: RolePermission.ASSIGN_PERMISSIONS,
            },
        ],
    },
    {
        href: "/content",
        icon: <FileText className="h-4 w-4" />,
        label: "Content",
        requiredPermission: ContentPermission.VIEW_CONTENT,
        subItems: [
            {
                href: "/content/posts",
                label: "Posts",
                requiredPermission: ContentPermission.VIEW_CONTENT,
            },
            {
                href: "/content/create",
                label: "Create Post",
                requiredPermission: ContentPermission.CREATE_CONTENT,
            },
            {
                href: "/content/comments",
                label: "Comments",
                requiredPermission: ContentPermission.VIEW_COMMENTS,
            },
            {
                href: "/content/categories",
                label: "Categories",
                requiredPermission: ContentPermission.VIEW_CONTENT,
            },
        ],
    },
    {
        href: "/analytics",
        icon: <BarChart className="h-4 w-4" />,
        label: "Analytics",
        requiredPermission: AnalyticsPermission.VIEW_BASIC_ANALYTICS,
        subItems: [
            {
                href: "/analytics/overview",
                label: "Overview",
                requiredPermission: AnalyticsPermission.VIEW_BASIC_ANALYTICS,
            },
            {
                href: "/analytics/users",
                label: "User Analytics",
                requiredPermission: AnalyticsPermission.VIEW_USER_ANALYTICS,
            },
            {
                href: "/analytics/reports",
                label: "Reports",
                requiredPermission: AnalyticsPermission.EXPORT_ANALYTICS,
            },
        ],
    },
    {
        href: "/system",
        icon: <Settings className="h-4 w-4" />,
        label: "System",
        requiredPermission: SystemPermission.VIEW_SYSTEM_HEALTH,
        subItems: [
            {
                href: "/system/health",
                label: "System Health",
                requiredPermission: SystemPermission.VIEW_SYSTEM_HEALTH,
            },
            {
                href: "/system/logs",
                label: "Logs",
                requiredPermission: SystemPermission.VIEW_SYSTEM_LOGS,
            },
            {
                href: "/system/backup",
                label: "Backup & Restore",
                requiredPermission: SystemPermission.PERFORM_SYSTEM_BACKUP,
            },
            {
                href: "/system/config",
                label: "Configuration",
                requiredPermission: SystemPermission.MANAGE_SYSTEM_CONFIG,
            },
        ],
    },
];

interface NavItemsProps {
    onItemClick?: () => void;
    collapsed?: boolean;
}

export function NavItems({ onItemClick, collapsed = false }: NavItemsProps) {
    const pathname = usePathname();
    const { hasPermission } = usePermissions();

    const filteredItems = NAV_ITEMS.filter(
        (item) => !item.requiredPermission || hasPermission(item.requiredPermission)
    );

    return (
        <nav className="flex flex-col space-y-1">
            {filteredItems.map((item) => {
                const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);
                const filteredSubItems = item.subItems?.filter(
                    (subItem) => !subItem.requiredPermission || hasPermission(subItem.requiredPermission)
                );

                const hasVisibleSubItems = filteredSubItems && filteredSubItems.length > 0;

                return (
                    <div key={item.href} className="space-y-1">
                        <Link
                            href={item.href}
                            onClick={onItemClick}
                            className={cn(
                                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                                isActive
                                    ? "bg-primary text-primary-foreground font-medium"
                                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                                collapsed && "justify-center"
                            )}
                        >
                            {item.icon}
                            {!collapsed && <span>{item.label}</span>}
                        </Link>

                        {hasVisibleSubItems && !collapsed && (
                            <div className="ml-6 space-y-1 border-l pl-3">
                                {filteredSubItems.map((subItem) => {
                                    const isSubActive = pathname === subItem.href;
                                    return (
                                        <Link
                                            key={subItem.href}
                                            href={subItem.href}
                                            onClick={onItemClick}
                                            className={cn(
                                                "block rounded-lg px-3 py-2 text-sm transition-colors",
                                                isSubActive
                                                    ? "text-primary font-medium"
                                                    : "text-muted-foreground hover:text-foreground"
                                            )}
                                        >
                                            {subItem.label}
                                        </Link>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                );
            })}
        </nav>
    );
}