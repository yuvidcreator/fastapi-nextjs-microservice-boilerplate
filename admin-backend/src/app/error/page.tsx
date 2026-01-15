// src/app/error/page.tsx

'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, Home, RefreshCw, Shield } from 'lucide-react';

export default function ErrorPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const message = searchParams.get('message') || 'An error occurred';

    useEffect(() => {
        console.error('Error page loaded with message:', message);
    }, [message]);

    const handleGoHome = () => {
        router.push('/');
    };

    const handleRefresh = () => {
        window.location.reload();
    };

    const handleGoBack = () => {
        router.back();
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
            <Card className="w-full max-w-md">
                <CardHeader className="text-center">
                    <div className="mx-auto h-12 w-12 rounded-full bg-red-100 flex items-center justify-center mb-4">
                        <AlertCircle className="h-6 w-6 text-red-600" />
                    </div>
                    <CardTitle className="text-2xl">Oops! Something went wrong</CardTitle>
                    <CardDescription>
                        We encountered an error while processing your request
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="rounded-lg bg-gray-100 p-4">
                        <p className="text-sm font-medium">Error details:</p>
                        <p className="text-sm text-gray-600 mt-1">{message}</p>
                    </div>

                    <div className="space-y-4">
                        <Button onClick={handleGoBack} variant="outline" className="w-full">
                            Go Back
                        </Button>
                        <Button onClick={handleRefresh} variant="outline" className="w-full">
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Try Again
                        </Button>
                        <Button onClick={handleGoHome} className="w-full">
                            <Home className="mr-2 h-4 w-4" />
                            Go to Dashboard
                        </Button>
                    </div>

                    <div className="pt-4 border-t">
                        <p className="text-xs text-gray-500 text-center">
                            If the problem persists, please contact support or check your network connection.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}