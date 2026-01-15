
import axios from 'axios';

const BACKEND_AUTH_SERVICE_API = `${process.env.NEXT_PUBLIC_API_URL}/auth-service/api/v1` || "http://localhost:8080/auth-service/api/v1"

const apiClient = axios.create({
    baseURL: BACKEND_AUTH_SERVICE_API,
    withCredentials: true, // Crucial for sending HttpOnly cookies
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add response interceptor for global error handling
apiClient.interceptors.response.use(
    response => response,
    async error => {
        const originalRequest = error.config;
        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;
            try {
                // Try to refresh token
                await apiClient.post('/auth/refresh');
                return apiClient(originalRequest);
            } catch (refreshError) {
                // Redirect to login if refresh fails
                window.location.href = '/login';
                return Promise.reject(refreshError);
            }
        }
        return Promise.reject(error);
    }
);

export default apiClient;