// src/app/debug/page.tsx
'use client';

import { useState } from 'react';
import axiosInstance from '@/lib/axios';

export default function DebugPage() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [response, setResponse] = useState<any>(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [error, setError] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [endpoint, setEndpoint] = useState('/users/me');

    const testEndpoint = async () => {
        setLoading(true);
        setError(null);
        setResponse(null);

        try {
            const result = await axiosInstance.get(endpoint);
            setResponse(result.data);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (err: any) {
            setError({
                message: err.message,
                status: err.response?.status,
                data: err.response?.data,
                headers: err.response?.headers
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen p-8">
            <h1 className="text-2xl font-bold mb-6">API Debug Page</h1>

            <div className="mb-6">
                <label className="block mb-2 font-medium">Endpoint:</label>
                <input
                    type="text"
                    value={endpoint}
                    onChange={(e) => setEndpoint(e.target.value)}
                    className="w-full p-2 border rounded"
                    placeholder="Enter endpoint (e.g., /users/me)"
                />
            </div>

            <button
                onClick={testEndpoint}
                disabled={loading}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
            >
                {loading ? 'Testing...' : 'Test Endpoint'}
            </button>

            {response && (
                <div className="mt-8">
                    <h2 className="text-lg font-semibold mb-2">Success Response:</h2>
                    <pre className="bg-green-50 p-4 rounded-lg overflow-auto">
                        {JSON.stringify(response, null, 2)}
                    </pre>
                </div>
            )}

            {error && (
                <div className="mt-8">
                    <h2 className="text-lg font-semibold mb-2 text-red-600">Error:</h2>
                    <div className="bg-red-50 p-4 rounded-lg">
                        <p><strong>Message:</strong> {error.message}</p>
                        <p><strong>Status:</strong> {error.status}</p>
                        {error.data && (
                            <>
                                <p><strong>Data:</strong></p>
                                <pre className="mt-2 overflow-auto">
                                    {JSON.stringify(error.data, null, 2)}
                                </pre>
                            </>
                        )}
                        {error.headers && (
                            <>
                                <p className="mt-4"><strong>Headers:</strong></p>
                                <pre className="mt-2 overflow-auto">
                                    {JSON.stringify(error.headers, null, 2)}
                                </pre>
                            </>
                        )}
                    </div>
                </div>
            )}

            <div className="mt-8">
                <h3 className="font-semibold mb-2">Available Endpoints:</h3>
                <ul className="list-disc pl-5 space-y-1">
                    <li><button onClick={() => setEndpoint('/users/me')} className="text-blue-500 hover:underline">/users/me</button> - Get current user</li>
                    <li><button onClick={() => setEndpoint('/users')} className="text-blue-500 hover:underline">/users</button> - List all users</li>
                    <li><button onClick={() => setEndpoint('/roles')} className="text-blue-500 hover:underline">/roles</button> - List all roles</li>
                    <li><button onClick={() => setEndpoint('/permissions')} className="text-blue-500 hover:underline">/permissions</button> - List all permissions</li>
                    <li><button onClick={() => setEndpoint('/test-cors')} className="text-blue-500 hover:underline">/test-cors</button> - Test CORS endpoint</li>
                </ul>
            </div>
        </div>
    );
}