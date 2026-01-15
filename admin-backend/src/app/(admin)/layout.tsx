// // src/app/(admin)/layout.tsx - FIXED VERSION WITH NULL SAFETY
'use client';

import NewAdminLayout from "@/components/shared/layout/new-admin-layout";
// import AdminLayout from "@/components/shared/layout/admin-layout";
import React from "react";


export default function AdmnLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <NewAdminLayout>
            {children}
        </NewAdminLayout>
    )
}
