"use client";

import { useEffect, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { authService } from '@/services/auth/auth.service';

export function BackendHealthCheck() {
    const [isHealthy, setIsHealthy] = useState<boolean | null>(null);
    const [isChecking, setIsChecking] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const checkHealth = async () => {
        setIsChecking(true);
        setError(null);
        try {
            const healthy = await authService.checkBackendHealth();
            // setIsHealthy(healthy);
            // if (!healthy) {
            //     setError('Backend server is not responding');
            // }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (err: any) {
            setIsHealthy(false);
            setError(err.message || 'Cannot connect to backend');
        } finally {
            setIsChecking(false);
        }
    };

    useEffect(() => {
        checkHealth();
    }, []);

    if (isHealthy === null) {
        return null; // Don't show anything while checking
    }

    if (isHealthy) {
        return (
            <Alert className="mb-4 bg-green-50 border-green-200">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertTitle className="text-green-800">Backend Connected</AlertTitle>
                <AlertDescription className="text-green-700">
                    Successfully connected to FastAPI backend
                </AlertDescription>
            </Alert>
        );
    }

    return (
        <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Backend Connection Failed</AlertTitle>
            <AlertDescription className="space-y-2">
                <p>Cannot connect to FastAPI backend. Please ensure:</p>
                <ul className="list-disc pl-5 text-sm space-y-1">
                    <li>FastAPI server is running on port 8000</li>
                    <li>CORS is properly configured in FastAPI</li>
                    <li>No firewall blocking the connection</li>
                </ul>
                <div className="flex items-center gap-2 mt-2">
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={checkHealth}
                        disabled={isChecking}
                    >
                        <RefreshCw className={`h-3 w-3 mr-1 ${isChecking ? 'animate-spin' : ''}`} />
                        Retry Connection
                    </Button>
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => window.open('http://localhost:8080/auth-service/docs', '_blank')}
                    >
                        Open FastAPI Docs
                    </Button>
                </div>
                {error && (
                    <p className="text-xs mt-2 font-mono bg-black/10 p-2 rounded">
                        Error: {error}
                    </p>
                )}
            </AlertDescription>
        </Alert>
    );
}