"use client";

import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PermissionGuard } from "@/components/shared/auth/permission-guard";
import { UserPermission } from "@/types";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useUser } from "@/hooks/api/users";
import { Loader2 } from "lucide-react";
import { UserForm } from "@/components/pages/users/user-form";
import { Button } from "@/components/ui/button";

export default function EditUserPage() {
    const params = useParams();
    const router = useRouter();
    const userId = params.id as string;

    const { data: user, isLoading, error } = useUser(userId);

    if (isLoading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    if (error || !user) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <div className="text-center">
                    <h3 className="text-lg font-semibold">User not found</h3>
                    <p className="text-muted-foreground mt-2">
                        The user you&apos;re looking for doesn&apos;t exist.
                    </p>
                    <Button
                        onClick={() => router.push("/admin/users")}
                        className="mt-4"
                        variant="outline"
                    >
                        Go back to users
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <PermissionGuard permission={UserPermission.UPDATE_USER}>
            <div className="container max-w-2xl mx-auto p-4 md:p-6">
                <div className="mb-6">
                    <Link
                        href="/admin/users"
                        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to users
                    </Link>
                    <h1 className="text-3xl font-bold tracking-tight">Edit User</h1>
                    <p className="text-muted-foreground">
                        Update user information
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>User Information</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <UserForm user={user} isEdit />
                    </CardContent>
                </Card>
            </div>
        </PermissionGuard>
    );
}