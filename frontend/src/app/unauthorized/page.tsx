'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ShieldX } from 'lucide-react';

export default function UnauthorizedPage() {
    const router = useRouter();
    
    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
            <div className="text-center">
                <ShieldX className="w-24 h-24 text-red-500 mx-auto mb-6" />
                <h1 className="text-4xl font-bold mb-4">Access Denied</h1>
                <p className="text-gray-600 dark:text-gray-400 mb-8">
                    You don&apos;t have permission to access this resource.
                </p>
                <Button onClick={() => router.back()}>
                    Go Back
                </Button>
            </div>
        </div>
    );
}