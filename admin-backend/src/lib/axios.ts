// src/lib/axios.ts
import { API_CONFIG } from '@/config';
import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig, AxiosResponse } from 'axios';

const axiosInstance: AxiosInstance = axios.create({
    baseURL: API_CONFIG.BASE_URL + API_CONFIG.AUTH_SERVICE_PREFIX + API_CONFIG.API_PREFIX,
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json',
    },
    withCredentials: true, // Important for cookie-based auth
});

// Add request interceptor to prevent duplicate requests
let isRefreshing = false;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let failedQueue: any[] = [];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const processQueue = (error: any, token: string | null = null) => {
    failedQueue.forEach(prom => {
        if (error) {
            prom.reject(error);
        } else {
            prom.resolve(token);
        }
    });
    failedQueue = [];
};

// Request interceptor
axiosInstance.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
        // Add any custom headers here if needed
        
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

            // Add cache busting for development
            config.headers['Cache-Control'] = 'no-cache';
        }

        return config;
    },
    (error: AxiosError) => {
        /**
         * This runs if the request configuration itself fails.
         * This is rare, but can happen if there's a problem creating the request.
         */
        console.error('[API] Request configuration error:', error);

        return Promise.reject(error);
    }
);

// Response interceptor
axiosInstance.interceptors.response.use(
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
        // const status = error.response?.status;
        const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean });

        // Don't handle errors for public routes
        if (originalRequest?.url?.includes('/login') || 
            originalRequest?.url?.includes('/register') ||
            originalRequest?.url?.includes('/test-cors')) {
            return Promise.reject(error);
        }

        // Handle 429 Too Many Requests
        if (error.response?.status === 429) {
            // // Implement exponential backoff
            // const retryAfter = error.response.headers['retry-after'] || 1;
            // await new Promise(resolve => setTimeout(resolve, retryAfter * 1000));
            // return axiosInstance(originalRequest);

            console.warn('Rate limited. Please try again later.');
            return Promise.reject(error);
        }

        // Handle 401 Unauthorized - try refresh token
        // if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
        //     originalRequest._retry = true;

        //     try {
        //         await axiosInstance.post('/auth/refresh');
        //         return axiosInstance(originalRequest);
        //     } catch (refreshError) {
        //         console.log("Refresh Error : ", refreshError);

        //         // Refresh failed, redirect to login
        //         if (typeof window !== 'undefined') {
        //             // // Clear any local storage
        //             // localStorage.removeItem('user');
        //             // sessionStorage.removeItem('user');

        //             window.location.href = '/login';
        //         }
        //     }
        // }

        // Handle 401 Unauthorized
        if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
            if (isRefreshing) {
                // Queue the request while token is being refreshed
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject });
                })
                .then(token => {
                    originalRequest.headers['Authorization'] = 'Bearer ' + token;
                    return axiosInstance(originalRequest);
                })
                .catch(err => {
                    return Promise.reject(err);
                });
            }
            
            originalRequest._retry = true;
            isRefreshing = true;
            
            try {
                // Try to refresh token
                await axiosInstance.post('/auth/refresh');
                isRefreshing = false;
                processQueue(null, null);
                
                // Retry original request
                return axiosInstance(originalRequest);
            } catch (refreshError) {
                isRefreshing = false;
                processQueue(refreshError, null);
                
                // Clear user state and redirect to login
                if (typeof window !== 'undefined') {
                localStorage.removeItem('user');
                window.location.href = '/login';
                }
                
                return Promise.reject(refreshError);
            }
        }

        // Handle other errors
        if (error.response?.status === 403) {
            // Permission denied
            console.error('Permission denied:', error.response.data);
        }

        // Handle CORS errors
        if (error.message === 'Network Error' && !error.response) {
            console.error('CORS or Network Error. Check backend CORS configuration.');
            // if (typeof window !== 'undefined') {
            //     window.location.href = '/error?message=CORS Error';
            // }
        }

        return Promise.reject(error);
    }
);

export default axiosInstance;