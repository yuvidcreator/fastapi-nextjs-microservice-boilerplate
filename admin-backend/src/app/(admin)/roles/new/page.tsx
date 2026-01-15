"use client";

import { RoleForm } from "@/components/pages/Roles/role-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PermissionGuard } from "@/components/shared/auth/permission-guard";
import { RolePermission } from "@/types";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function NewRolePage() {
    return (
        <PermissionGuard permission={RolePermission.CREATE_ROLE}>
            <div className="container max-w-2xl mx-auto p-4 md:p-6">
                <div className="mb-6">
                    <Link
                        href="/roles"
                        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to roles
                    </Link>
                    <h1 className="text-3xl font-bold tracking-tight">Create New Role</h1>
                    <p className="text-muted-foreground">
                        Define a new role with specific permissions
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Role Information</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <RoleForm />
                    </CardContent>
                </Card>
            </div>
        </PermissionGuard>
    );
}