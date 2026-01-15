// src/app/(admin)/roles/[id]/edit/page.tsx
"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useRole } from "@/hooks/api/roles";
import { RoleForm } from "@/components/pages/Roles/role-form";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function EditRolePage() {
    const params = useParams();
    const router = useRouter();
    const roleId = params.id as string;

    const { data: role, isLoading, error } = useRole(roleId);

    useEffect(() => {
        if (error) {
            console.error("Error loading role:", error);
            // You might want to redirect or show an error
        }
    }, [error]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    if (!role && !isLoading) {
        return (
            <div className="container mx-auto py-12 text-center">
                <h2 className="text-2xl font-bold mb-4">Role not found</h2>
                <p className="text-gray-500 mb-6">The role you are trying to edit does not exist.</p>
                <Link href="/roles">
                    <Button>Back to Roles</Button>
                </Link>
            </div>
        );
    }

    return (
        <div className="container mx-auto py-6">
            <div className="mb-6">
                <Link href="/roles">
                    <Button variant="outline" className="mb-4">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Roles
                    </Button>
                </Link>
                <h1 className="text-3xl font-bold">Edit Role: {role?.display_name}</h1>
                <p className="text-gray-500">Update role details and permissions</p>
            </div>

            <RoleForm role={role} isEdit />
        </div>
    );
}