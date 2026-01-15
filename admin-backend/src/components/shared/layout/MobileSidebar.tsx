// components/sidebar/MobileSidebar.tsx
"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { NavItems } from "./NavItems";

export function MobileSidebar() {
    const [open, setOpen] = useState(false);

    return (
        <>
            <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setOpen(true)}
            >
                <Menu className="h-5 w-5" />
            </Button>

            {open && (
                <div className="fixed inset-0 z-50 md:hidden">
                    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm" />
                    <div className="fixed inset-y-0 left-0 flex w-full max-w-xs">
                        <div className="relative flex w-full flex-col bg-background">
                            <div className="flex items-center justify-between p-4 border-b">
                                <span className="text-lg font-semibold">Admin Panel</span>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setOpen(false)}
                                >
                                    <X className="h-5 w-5" />
                                </Button>
                            </div>
                            <ScrollArea className="flex-1 p-4">
                                <NavItems onItemClick={() => setOpen(false)} />
                            </ScrollArea>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

