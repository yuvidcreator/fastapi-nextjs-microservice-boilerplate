// src/app/(admin)/analytics/page.tsx

'use client';

import { useState } from 'react';
import { usePermissions } from '@/hooks/use-permissions';
import { PermissionGuard } from '@/components/shared/auth/permission-guard';
import {
    BarChart3,
    Users,
    Eye,
    FileText,
    Download,
    Calendar,
    TrendingUp,
    TrendingDown,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    LineChart,
    Line,
} from 'recharts';

// Mock data for analytics
const userGrowthData = [
    { month: 'Jan', users: 400, newUsers: 120 },
    { month: 'Feb', users: 520, newUsers: 150 },
    { month: 'Mar', users: 680, newUsers: 180 },
    { month: 'Apr', users: 820, newUsers: 200 },
    { month: 'May', users: 950, newUsers: 180 },
    { month: 'Jun', users: 1100, newUsers: 220 },
    { month: 'Jul', users: 1250, newUsers: 200 },
];

const roleDistributionData = [
    { name: 'Admin', value: 12, color: '#3b82f6' },
    { name: 'Editor', value: 45, color: '#10b981' },
    { name: 'Moderator', value: 28, color: '#f59e0b' },
    { name: 'User', value: 895, color: '#8b5cf6' },
    { name: 'Guest', value: 1500, color: '#6b7280' },
];

const contentPerformanceData = [
    { name: 'Articles', views: 4500, engagement: 78 },
    { name: 'Guides', views: 3200, engagement: 82 },
    { name: 'Docs', views: 5800, engagement: 65 },
    { name: 'Policies', views: 1200, engagement: 45 },
    { name: 'News', views: 2800, engagement: 72 },
];

const activityTimeline = [
    { time: '10:30 AM', user: 'John Doe', action: 'Created new article', type: 'content' },
    { time: '09:15 AM', user: 'Admin User', action: 'Assigned role to user', type: 'user' },
    { time: 'Yesterday', user: 'System Bot', action: 'Performed system backup', type: 'system' },
    { time: '2 days ago', user: 'Editor Team', action: 'Published 5 articles', type: 'content' },
    { time: '3 days ago', user: 'Security Team', action: 'Updated permissions', type: 'security' },
];

export default function AnalyticsPage() {
    // const { canViewBasicAnalytics, canViewDetailedAnalytics, canExportAnalytics } = usePermissions();
    // const [timeRange, setTimeRange] = useState('30d');
    const { canViewBasicAnalytics, canViewDetailedAnalytics, canExportAnalytics } = usePermissions();
    const [timeRange, setTimeRange] = useState('30d');

    if (!canViewBasicAnalytics) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <div className="text-center">
                    <BarChart3 className="h-12 w-12 mx-auto text-gray-400" />
                    <h3 className="mt-4 text-lg font-semibold">Access Denied</h3>
                    <p className="text-muted-foreground">
                        You don&apos;t have permission to view analytics.
                    </p>
                </div>
            </div>
        );
    }

    if (!canViewBasicAnalytics) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <div className="text-center">
                    <BarChart3 className="h-12 w-12 mx-auto text-gray-400" />
                    <h3 className="mt-4 text-lg font-semibold">Access Denied</h3>
                    <p className="text-muted-foreground">
                        You don&apos;t have permission to view analytics.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Analytics Dashboard</h1>
                    <p className="text-muted-foreground">
                        Insights and metrics about your platform
                    </p>
                </div>
                <div className="flex items-center space-x-2">
                    <Select value={timeRange} onValueChange={setTimeRange}>
                        <SelectTrigger className="w-[180px]">
                            <Calendar className="mr-2 h-4 w-4" />
                            <SelectValue placeholder="Select time range" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="7d">Last 7 days</SelectItem>
                            <SelectItem value="30d">Last 30 days</SelectItem>
                            <SelectItem value="90d">Last 90 days</SelectItem>
                            <SelectItem value="1y">Last year</SelectItem>
                        </SelectContent>
                    </Select>
                    <PermissionGuard permission="analytics:export">
                        <Button variant="outline">
                            <Download className="mr-2 h-4 w-4" />
                            Export
                        </Button>
                    </PermissionGuard>
                </div>
            </div>

            {/* Key Metrics */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">1,234</div>
                        <div className="flex items-center text-xs text-green-600">
                            <TrendingUp className="mr-1 h-3 w-3" />
                            +12.5% from last month
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
                        <Eye className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">245</div>
                        <div className="flex items-center text-xs text-green-600">
                            <TrendingUp className="mr-1 h-3 w-3" />
                            +8.2% from last week
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Content Items</CardTitle>
                        <FileText className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">5,678</div>
                        <div className="flex items-center text-xs text-red-600">
                            <TrendingDown className="mr-1 h-3 w-3" />
                            -3.2% from last month
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Avg. Engagement</CardTitle>
                        <BarChart3 className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">72%</div>
                        <div className="flex items-center text-xs text-green-600">
                            <TrendingUp className="mr-1 h-3 w-3" />
                            +5.1% from last month
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Charts */}
            <Tabs defaultValue="users" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="users">User Growth</TabsTrigger>
                    <TabsTrigger value="roles">Role Distribution</TabsTrigger>
                    <TabsTrigger value="content">Content Performance</TabsTrigger>
                    <PermissionGuard permission="analytics:view_detailed">
                        <TabsTrigger value="activity">User Activity</TabsTrigger>
                    </PermissionGuard>
                </TabsList>

                <TabsContent value="users" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>User Growth Over Time</CardTitle>
                        </CardHeader>
                        <CardContent className="pl-2">
                            <div className="h-[300px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={userGrowthData}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="month" />
                                        <YAxis />
                                        <Tooltip />
                                        <Legend />
                                        <Line
                                            type="monotone"
                                            dataKey="users"
                                            stroke="#3b82f6"
                                            strokeWidth={2}
                                            name="Total Users"
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey="newUsers"
                                            stroke="#10b981"
                                            strokeWidth={2}
                                            name="New Users"
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="roles" className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                        <Card>
                            <CardHeader>
                                <CardTitle>Role Distribution</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="h-[300px]">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={roleDistributionData}
                                                cx="50%"
                                                cy="50%"
                                                labelLine={false}
                                                // label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                                label={({ name, percent }) => `${name}: ${(percent ? (percent * 100).toFixed(0) : 0)}%`}
                                                outerRadius={80}
                                                fill="#8884d8"
                                                dataKey="value"
                                            >
                                                {roleDistributionData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader>
                                <CardTitle>Role Details</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {roleDistributionData.map((role) => (
                                        <div key={role.name} className="flex items-center justify-between">
                                            <div className="flex items-center">
                                                <div
                                                    className="h-3 w-3 rounded-full mr-2"
                                                    style={{ backgroundColor: role.color }}
                                                />
                                                <span className="font-medium">{role.name}</span>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <span className="font-semibold">{role.value}</span>
                                                <Badge variant="outline">
                                                    {((role.value / roleDistributionData.reduce((a, b) => a + b.value, 0)) * 100).toFixed(1)}%
                                                </Badge>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                <TabsContent value="content" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Content Performance</CardTitle>
                        </CardHeader>
                        <CardContent className="pl-2">
                            <div className="h-[300px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={contentPerformanceData}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="name" />
                                        <YAxis yAxisId="left" />
                                        <YAxis yAxisId="right" orientation="right" />
                                        <Tooltip />
                                        <Legend />
                                        <Bar yAxisId="left" dataKey="views" fill="#3b82f6" name="Views" />
                                        <Bar yAxisId="right" dataKey="engagement" fill="#10b981" name="Engagement %" />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <PermissionGuard permission="analytics:view_detailed">
                    <TabsContent value="activity" className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Recent Activity Timeline</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {activityTimeline.map((activity, index) => (
                                        <div key={index} className="flex items-start space-x-4">
                                            <div className="flex-shrink-0">
                                                <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center">
                                                    {activity.type === 'content' ? (
                                                        <FileText className="h-4 w-4 text-blue-500" />
                                                    ) : activity.type === 'user' ? (
                                                        <Users className="h-4 w-4 text-green-500" />
                                                    ) : activity.type === 'system' ? (
                                                        <BarChart3 className="h-4 w-4 text-purple-500" />
                                                    ) : (
                                                        <Eye className="h-4 w-4 text-red-500" />
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex-1 space-y-1">
                                                <div className="flex items-center justify-between">
                                                    <p className="font-medium">{activity.user}</p>
                                                    <span className="text-sm text-muted-foreground">
                                                        {activity.time}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-muted-foreground">
                                                    {activity.action}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </PermissionGuard>
            </Tabs>

            {/* System Metrics (for admins only) */}
            <PermissionGuard permission="system:view_metrics">
                <Card>
                    <CardHeader>
                        <CardTitle>System Metrics</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-4 md:grid-cols-3">
                            <div className="space-y-2">
                                <p className="text-sm font-medium">API Response Time</p>
                                <div className="flex items-center">
                                    <Badge variant="default">45ms</Badge>
                                    <span className="ml-2 text-xs text-green-600">Healthy</span>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <p className="text-sm font-medium">Database Load</p>
                                <div className="flex items-center">
                                    <Badge variant="default">32%</Badge>
                                    <span className="ml-2 text-xs text-green-600">Normal</span>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <p className="text-sm font-medium">Memory Usage</p>
                                <div className="flex items-center">
                                    <Badge variant="default">68%</Badge>
                                    <span className="ml-2 text-xs text-yellow-600">Moderate</span>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </PermissionGuard>
        </div>
    );
}