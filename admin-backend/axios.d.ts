import 'axios';

declare module 'axios' {
    export interface InternalAxiosRequestConfig {
        _retry?: boolean; // Add your custom property here
        // You can add other custom properties if needed, e.g.,
        // retryCount?: number;
    }
}
