// src/app/(admin)/roles/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
    PlusCircle,
    Search,
    Edit,
    Trash2,
    Shield,
    Users,
    Loader2,
    RefreshCw
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { useRoles, useRolesList } from "@/hooks/api/roles";
import { useAuth } from "@/contexts/auth-context";
import { Role } from "@/types";


// interface Role {
//     id: string;
//     name: string;
//     display_name: string;
//     description?: string;
//     is_active: boolean;
//     user_count?: number;
//     permission_count?: number;
// }

export default function RolesPage() {
    const router = useRouter();
    const { user } = useAuth();
    const [searchTerm, setSearchTerm] = useState(""); // for real-time search
    const [search, setSearch] = useState("");
    const [includeInactive, setIncludeInactive] = useState(false);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    const {
        data: rolesData,
        isLoading,
        error,
        refetch
    } = useRoles({
        page,
        limit,
        search: searchTerm || undefined
    });

    const {data: rolesListData} = useRolesList({
        page,
        limit,
        search: searchTerm || undefined
    });

    console.log(user);
    console.log(rolesListData);

    const handleDelete = async (roleId: string) => {
        if (!confirm("Are you sure you want to delete this role?")) return;

        try {
            // You'll need to add a delete mutation to your useRoles hook
            // For now, let's show a toast
            toast.info("Delete functionality needs to be implemented in the API hook");
        } catch (error) {
            console.log(error);
            toast.error("Failed to delete role");
        }
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        refetch();
    };

    const filteredRoles = rolesData?.filter(role =>
        role.name.toLowerCase().includes(search.toLowerCase()) ||
        role.display_name.toLowerCase().includes(search.toLowerCase())
    ) || [];

    return (
        <div className="container mx-auto py-6">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-3xl font-bold">Roles</h1>
                    <p className="text-gray-500">Manage user roles and permissions</p>
                </div>
                <Link href="/roles/new">
                    <Button>
                        <PlusCircle className="h-4 w-4 mr-2" />
                        Create New Role
                    </Button>
                </Link>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>All Roles</CardTitle>
                    <div className="flex items-center gap-4 mt-4">
                        <form onSubmit={handleSearch} className="flex-1">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                                <Input
                                    placeholder="Search roles..."
                                    // value={searchTerm}
                                    // onChange={(e) => setSearchTerm(e.target.value)}
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="pl-10"
                                />
                            </div>
                        </form>
                        <div>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    setSearch("");
                                    setIncludeInactive(false);
                                }}
                            >
                                <RefreshCw className="h-4 w-4" />
                            </Button>
                        </div>
                        <div className="text-sm text-gray-500">
                            {rolesData?.length || 0} roles found
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin" />
                        </div>
                    ) : error ? (
                        <div className="text-center py-12 text-red-500">
                            Error loading roles
                        </div>
                    ) : !rolesData?.length ? (
                        <div className="text-center py-12 text-gray-500">
                            No roles found
                        </div>
                    ) : (
                        <>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Name</TableHead>
                                        <TableHead>Display Name</TableHead>
                                        <TableHead>Description</TableHead>
                                        <TableHead>Users</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredRoles.map((role: Role) => (
                                        <TableRow key={role.id}>
                                            <TableCell className="font-mono">
                                                <code className="px-2 py-1 rounded text-sm">
                                                    {role.name}
                                                </code>
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {role.display_name}
                                            </TableCell>
                                            <TableCell>
                                                <div className="max-w-xs truncate">
                                                    {role.description || "-"}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <Users className="h-4 w-4" />
                                                    <span>{role?.user_count || 0}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={role.is_active ? "default" : "secondary"}>
                                                    {role.is_active ? "Active" : "Inactive"}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Link href={`/roles/${role.id}/permissions`}>
                                                        <Button variant="ghost" size="sm">
                                                            <Shield className="h-4 w-4 mr-1" />
                                                            Permissions
                                                        </Button>
                                                    </Link>
                                                    <Link href={`/roles/${role.id}/edit`}>
                                                        <Button variant="ghost" size="sm">
                                                            <Edit className="h-4 w-4" />
                                                        </Button>
                                                    </Link>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleDelete(role.id)}
                                                        disabled={role.name === 'super_admin' || role.name === 'admin'}
                                                        // disabled={role.name === 'super_admin'}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>

                            {/* Pagination */}
                            {rolesData?.length > limit && (
                                <div className="flex items-center justify-between mt-4">
                                    <div className="text-sm text-gray-500">
                                        Showing {(page - 1) * limit + 1} to {Math.min(page * limit, rolesData.length)} of {rolesData.length} roles
                                    </div>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setPage(p => Math.max(1, p - 1))}
                                            disabled={page === 1}
                                        >
                                            Previous
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setPage(p => p + 1)}
                                            disabled={page * limit >= rolesData.length}
                                        >
                                            Next
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}