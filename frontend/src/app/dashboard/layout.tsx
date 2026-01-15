"use client";

import Loader from "@/components/shared/Loader";
import { useAppSelector } from "@/store/hooks";
import { useRouter } from "next/router";
import { redirect } from "next/navigation";
import { useEffect, useState } from "react";


export default function DashboardLaout() {
    // const router = useRouter();
    const user = useAppSelector((state) => state.auth.user);
    const isLoading = useAppSelector((state) => state.auth.isLoading);

    useEffect(() => {
        if (!user) {
            // router.push("/login");
            redirect("/login");
        }
    }, [user]);

    if (!user || isLoading) {
        return <Loader />;
    }

    return (
        <div>DashboardLaout</div>
    )
}
