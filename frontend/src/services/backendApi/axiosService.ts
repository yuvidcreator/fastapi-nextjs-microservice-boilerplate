/**
 * API Client - Centralized Axios Configuration
 * 
 * This file creates a configured Axios instance that all API calls use.
 * Think of it as a customized HTTP client that automatically handles:
 * - Base URL configuration
 * - Authentication headers
 * - Cookie credentials
 * - Error handling
 * - Request/Response transformation
 * 
 * Why a single instance?
 * - Consistency: All API calls use the same configuration
 * - Maintainability: Change base URL or headers in one place
 * - Testability: Easy to mock in tests
 */

import axios, { AxiosInstance, AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { toast } from 'sonner';

/**
 * Base API URL
 * 
 * In development, this points to your local FastAPI backend.
 * In production, you'd set NEXT_PUBLIC_API_URL environment variable.
 * 
 * Next.js exposes environment variables starting with NEXT_PUBLIC_ to the browser.
 * Variables without this prefix are only available server-side.
 */
// const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const BACKEND_AUTH_SERVICE_API = `${process.env.NEXT_PUBLIC_API_URL}/auth-service` || "http://localhost:8080/auth-service"

/**
 * Create the Axios instance
 * 
 * This is the base configuration that applies to all requests.
 */
const apiClient: AxiosInstance = axios.create({
    baseURL: `${BACKEND_AUTH_SERVICE_API}/api/v1`,

    /**
     * withCredentials: true is CRITICAL for cookie-based auth
     * 
     * This tells the browser to include cookies in cross-origin requests.
     * Without this, your httpOnly authentication cookies won't be sent
     * to your backend, and all API calls will be unauthenticated.
     * 
     * How it works:
     * 1. Backend sets httpOnly cookie in login response
     * 2. Browser stores the cookie
     * 3. Browser automatically includes cookie in subsequent requests
     * 4. Backend reads cookie to identify the user
     * 
     * This is more secure than localStorage because JavaScript can't access
     * httpOnly cookies, protecting against XSS attacks.
     */
    withCredentials: true,

    /**
     * Headers that apply to all requests
     */
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    },

    /**
     * Timeout after 30 seconds
     * 
     * If the backend doesn't respond within 30 seconds, the request fails.
     * This prevents requests from hanging indefinitely if the backend is down.
     */
    timeout: 30000,
});

/**
 * Request Interceptor
 * 
 * This function runs before EVERY request is sent to the server.
 * It's perfect for adding authentication headers, logging, or modifying requests.
 * 
 * Think of it like a security checkpoint that every request passes through
 * before being sent to the backend. You can inspect the request, modify it,
 * add headers, or even cancel it.
 */
apiClient.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
        /**
         * Here we could add a Bearer token to headers if we were using
         * token-based auth instead of cookies:
         * 
         * const token = localStorage.getItem('access_token');
         * if (token) {
         *   config.headers.Authorization = `Bearer ${token}`;
         * }
         * 
         * But since we're using httpOnly cookies, the browser automatically
         * includes them with every request thanks to withCredentials: true.
         * We don't need to manually add any authentication headers!
         */

        /**
         * Log request details in development
         * 
         * This is helpful for debugging API calls during development.
         * You can see exactly what requests are being made and what data is being sent.
         */
        if (process.env.NODE_ENV === 'development') {
            console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`, {
                data: config.data,
                params: config.params,
            });
        }

        return config;
    },
    (error) => {
        /**
         * This runs if the request configuration itself fails.
         * This is rare, but can happen if there's a problem creating the request.
         */
        console.error('[API] Request configuration error:', error);
        return Promise.reject(error);
    }
);

/**
 * Response Interceptor
 * 
 * This function runs after EVERY response is received from the server.
 * It's perfect for:
 * - Transforming response data
 * - Handling errors globally
 * - Logging
 * - Token refresh logic
 * 
 * Think of it like a mail room that inspects every package coming into your
 * office. It can log what arrived, check for damage (errors), and even
 * repackage things before delivering them to the intended recipient.
 */
apiClient.interceptors.response.use(
    (response: AxiosResponse) => {
        /**
         * Success response handler
         * 
         * This runs for all 2xx status codes (200, 201, 204, etc.)
         * We simply return the response as-is, but you could transform
         * the data here if needed.
         */

        /**
         * Log successful responses in development
         */
        if (process.env.NODE_ENV === 'development') {
            console.log(`[API] Response from ${response.config.url}:`, response.data);
        }

        return response;
    },
    async (error: AxiosError) => {
        /**
         * Error response handler
         * 
         * This runs for all non-2xx status codes (400, 401, 403, 404, 500, etc.)
         * and also for network errors (backend is down, no internet connection).
         * 
         * We handle errors globally here so individual API calls don't need
         * to repeat the same error handling logic.
         */

        const status = error.response?.status;
        const originalRequest = error.config;

        /**
         * Handle different HTTP status codes
         */
        switch (status) {
            case 401:
                /**
                 * 401 Unauthorized
                 * 
                 * This means the user's authentication is invalid or expired.
                 * 
                 * There are two scenarios:
                 * 1. Access token expired but refresh token is still valid
                 *    → Try to refresh the token
                 * 2. Both tokens expired or invalid
                 *    → Redirect to login
                 * 
                 * For now, we'll implement the simple version and just redirect
                 * to login. Later, you can add automatic token refresh.
                 */
                console.error('[API] Authentication failed. Redirecting to login...');

                /**
                 * Show a toast notification to the user
                 * 
                 * Sonner provides beautiful toast notifications that appear
                 * in the corner of the screen and auto-dismiss.
                 */
                toast.error('Session expired', {
                    description: 'Please log in again to continue.',
                });

                /**
                 * Only redirect if we're in the browser (not during SSR)
                 * 
                 * typeof window !== 'undefined' checks if we're client-side.
                 * We can't redirect during server-side rendering.
                 */
                if (typeof window !== 'undefined') {
                    /**
                     * Store the current URL so we can redirect back after login
                     * 
                     * If a user was viewing /dashboard/profile when their session expired,
                     * we save that URL so we can redirect them back there after they log in again.
                     */
                    const returnUrl = window.location.pathname;
                    window.location.href = `/login?returnUrl=${encodeURIComponent(returnUrl)}`;
                }
                break;

            case 403:
                /**
                 * 403 Forbidden
                 * 
                 * The user is authenticated but doesn't have permission to access
                 * this resource. For example, a regular user trying to access admin routes.
                 */
                console.error('[API] Access denied. Insufficient permissions.');
                toast.error('Access Denied', {
                    description: 'You don\'t have permission to perform this action.',
                });
                break;

            case 404:
                /**
                 * 404 Not Found
                 * 
                 * The requested resource doesn't exist.
                 */
                console.error('[API] Resource not found:', originalRequest?.url);
                toast.error('Not Found', {
                    description: 'The requested resource could not be found.',
                });
                break;

            case 422:
                /**
                 * 422 Unprocessable Entity
                 * 
                 * This is a validation error from the backend.
                 * Pydantic returns 422 when request data doesn't match the schema.
                 * 
                 * The error response contains detailed field-level errors which we
                 * can display to the user. For forms, we'll handle this in the
                 * form component itself, so we just log it here.
                 */
                console.error('[API] Validation error:', error.response?.data);

                /**
                 * Extract validation errors if they exist
                 * 
                 * FastAPI/Pydantic returns errors in a specific format:
                 * {
                 *   "detail": [
                 *     {
                 *       "loc": ["body", "email"],
                 *       "msg": "value is not a valid email address",
                 *       "type": "value_error.email"
                 *     }
                 *   ]
                 * }
                 */
                const validationErrors = error.response?.data;
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                if (validationErrors && Array.isArray((validationErrors as any).detail)) {
                    /**
                     * For form validation, we'll handle errors in the component.
                     * Here we just show a general message.
                     */
                    toast.error('Validation Error', {
                        description: 'Please check your input and try again.',
                    });
                }
                break;

            case 429:
                /**
                 * 429 Too Many Requests
                 * 
                 * Rate limit exceeded. The backend is telling us to slow down.
                 */
                console.error('[API] Rate limit exceeded');
                toast.error('Too Many Requests', {
                    description: 'Please wait a moment before trying again.',
                });
                break;

            case 500:
            case 502:
            case 503:
            case 504:
                /**
                 * 5xx Server Errors
                 * 
                 * Something went wrong on the backend.
                 * These are usually unexpected errors that we can't recover from.
                 */
                console.error('[API] Server error:', error.response?.data);
                toast.error('Server Error', {
                    description: 'Something went wrong. Please try again later.',
                });
                break;

            default:
                /**
                 * Network errors or other unexpected errors
                 * 
                 * This catches cases like:
                 * - No internet connection
                 * - Backend is completely down
                 * - CORS errors
                 * - DNS resolution failures
                 */
                if (!error.response) {
                    console.error('[API] Network error - backend may be down');
                    toast.error('Connection Error', {
                        description: 'Unable to connect to the server. Please check your internet connection.',
                    });
                } else {
                    /**
                     * Some other HTTP error we didn't explicitly handle
                     */
                    console.error('[API] Unexpected error:', error);
                    toast.error('Error', {
                        description: 'An unexpected error occurred. Please try again.',
                    });
                }
        }

        /**
         * Always reject the promise so the calling code knows the request failed
         * 
         * Even though we've shown a toast notification here, the component that
         * made the API call might want to do additional error handling, like
         * resetting a form or changing UI state.
         */
        return Promise.reject(error);
    }
);

/**
 * Export the configured Axios instance
 * 
 * This is the default export that all your services will import and use.
 */
export default apiClient;

/**
 * Utility type for API error responses
 * 
 * FastAPI returns errors in a consistent format. This type helps us
 * work with those errors in a type-safe way.
 */
export interface APIError {
    detail: string | Array<{
        loc: string[];
        msg: string;
        type: string;
    }>;
}

/**
 * Helper function to extract error message
 * 
 * Given an Axios error, this extracts a user-friendly error message.
 * Useful when you want to show errors in forms or components.
 * 
 * Usage:
 *   try {
 *     await apiClient.post('/auth/login', data);
 *   } catch (error) {
 *     const message = getErrorMessage(error);
 *     console.error(message);
 *   }
 */
export function getErrorMessage(error: unknown): string {
    if (axios.isAxiosError(error)) {
        const apiError = error.response?.data as APIError;

        // Handle validation errors
        if (Array.isArray(apiError?.detail)) {
            const messages = apiError.detail.map(err => err.msg);
            return messages.join(', ');
        }

        // Handle simple error messages
        if (typeof apiError?.detail === 'string') {
            return apiError.detail;
        }

        // Fallback to status text
        return error.response?.statusText || 'An error occurred';
    }

    // Handle non-Axios errors
    if (error instanceof Error) {
        return error.message;
    }

    return 'An unknown error occurred';
}