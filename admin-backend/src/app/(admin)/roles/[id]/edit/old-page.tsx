"use client";

import { useParams, useRouter } from "next/navigation";
import { RoleForm } from "@/components/pages/Roles/role-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PermissionGuard } from "@/components/shared/auth/permission-guard";
import { RolePermission } from "@/types";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRole } from "@/hooks/api/roles";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function EditRolePage() {
    const params = useParams();
    const router = useRouter();
    const roleId = params.id as string;

    const { data: role, isLoading, error } = useRole(roleId);

    if (isLoading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    if (error || !role) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <div className="text-center">
                    <h3 className="text-lg font-semibold">Role not found</h3>
                    <p className="text-muted-foreground mt-2">
                        The role you&apos;re looking for doesn&apos;t exist.
                    </p>
                    <Button
                        onClick={() => router.push("/roles")}
                        className="mt-4"
                        variant="outline"
                    >
                        Go back to roles
                    </Button>
                </div>
            </div>
        );
    }

    if (role.is_system_role) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <div className="text-center">
                    <h3 className="text-lg font-semibold">Cannot Edit System Role</h3>
                    <p className="text-muted-foreground mt-2">
                        System roles cannot be modified.
                    </p>
                    <Button
                        onClick={() => router.push("/admin/roles")}
                        className="mt-4"
                        variant="outline"
                    >
                        Go back to roles
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <PermissionGuard permission={RolePermission.UPDATE_ROLE}>
            <div className="container max-w-2xl mx-auto p-4 md:p-6">
                <div className="mb-6">
                    <Link
                        href="/admin/roles"
                        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to roles
                    </Link>
                    <h1 className="text-3xl font-bold tracking-tight">Edit Role</h1>
                    <p className="text-muted-foreground">
                        Update role information and permissions
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Role Information</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <RoleForm role={role} isEdit />
                    </CardContent>
                </Card>
            </div>
        </PermissionGuard>
    );
}