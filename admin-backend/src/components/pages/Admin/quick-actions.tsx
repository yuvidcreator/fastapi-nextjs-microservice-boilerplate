import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Users, Package, Settings } from "lucide-react";
import Link from "next/link";

const quickActions = [
    {
        name: "Add User",
        icon: Users,
        href: "/admin/users/new",
        color: "bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400",
    },
    {
        name: "Add Product",
        icon: Package,
        href: "/admin/products/new",
        color: "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400",
    },
    {
        name: "Settings",
        icon: Settings,
        href: "/admin/settings",
        color: "bg-purple-100 text-purple-700 dark:bg-purple-900/20 dark:text-purple-400",
    },
];

export default function QuickActions() {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-3">
                    {quickActions.map((action) => {
                        const Icon = action.icon;
                        return (
                            <Link key={action.name} href={action.href}>
                                <Button
                                    variant="outline"
                                    className="w-full justify-start gap-3 h-auto py-3"
                                >
                                    <div className={`p-2 rounded-lg ${action.color}`}>
                                        <Icon className="h-4 w-4" />
                                    </div>
                                    <span>{action.name}</span>
                                </Button>
                            </Link>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
}