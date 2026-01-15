"use client";


import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PermissionGuard } from "@/components/shared/auth/permission-guard";
import { UserPermission } from "@/types";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { UserForm } from "@/components/pages/users/user-form";

export default function NewUserPage() {
    return (
        <PermissionGuard permission={UserPermission.CREATE_USER}>
            <div className="container max-w-2xl mx-auto p-4 md:p-6">
                <div className="mb-6">
                    <Link
                        href="/users"
                        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to users
                    </Link>
                    <h1 className="text-3xl font-bold tracking-tight">Create New User</h1>
                    <p className="text-muted-foreground">
                        Add a new user to the system
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>User Information</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <UserForm />
                    </CardContent>
                </Card>
            </div>
        </PermissionGuard>
    );
}