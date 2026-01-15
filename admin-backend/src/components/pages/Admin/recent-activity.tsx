import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, ShoppingCart, Package, AlertCircle } from "lucide-react";

const activities = [
    {
        id: 1,
        user: "John Doe",
        action: "placed a new order",
        time: "2 minutes ago",
        icon: ShoppingCart,
        color: "text-green-600",
    },
    {
        id: 2,
        user: "Alice Smith",
        action: "registered as a new user",
        time: "10 minutes ago",
        icon: Users,
        color: "text-blue-600",
    },
    {
        id: 3,
        user: "Warehouse",
        action: "low stock alert for Product X",
        time: "1 hour ago",
        icon: AlertCircle,
        color: "text-orange-600",
    },
    {
        id: 4,
        user: "System",
        action: "scheduled backup completed",
        time: "2 hours ago",
        icon: Package,
        color: "text-purple-600",
    },
    {
        id: 5,
        user: "Robert Johnson",
        action: "updated profile information",
        time: "3 hours ago",
        icon: Users,
        color: "text-blue-600",
    },
];

export default function RecentActivity() {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-lg">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {activities.map((activity) => {
                        const Icon = activity.icon;
                        return (
                            <div key={activity.id} className="flex items-start gap-3">
                                <div className="mt-1">
                                    <Icon className={`h-4 w-4 ${activity.color}`} />
                                </div>
                                <div className="flex-1 space-y-1">
                                    <p className="text-sm">
                                        <span className="font-medium">{activity.user}</span> {activity.action}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {activity.time}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
}