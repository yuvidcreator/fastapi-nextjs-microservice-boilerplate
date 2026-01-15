

// components/sidebar/DesktopSidebar.tsx
"use client";

import { ScrollArea } from "@/components/ui/scroll-area";
import { NavItems } from "./NavItems";

export function DesktopSidebar() {
    return (
        <div className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0">
            <div className="flex flex-col flex-1 border-r bg-background">
                <div className="p-6 border-b">
                    <h1 className="text-xl font-bold">Admin Panel</h1>
                    <p className="text-sm text-muted-foreground">Role-Based Access Control</p>
                </div>
                <ScrollArea className="flex-1 p-4">
                    <NavItems />
                </ScrollArea>
                <div className="p-4 border-t">
                    <div className="text-sm text-muted-foreground">
                        {/* User info or logout */}
                    </div>
                </div>
            </div>
        </div>
    );
}