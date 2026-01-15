// src/services/auth.service.ts - UPDATED WITH COOKIE HANDLING
import axiosInstance from '@/lib/axios';
import {
    LoginDTO,
    TokenResponse,
    User,
    UserCreateDTO,
    // UserUpdateDTO,
    // UserUpdatePasswordDTO,
    // ApiError
} from '@/types';

class AuthService {
    // Login - FastAPI will set httpOnly cookies
    async login(data: LoginDTO): Promise<TokenResponse> {
        const response = await axiosInstance.post('/auth/login', data, {
            withCredentials: true,
        });
        return response.data;
    }

    // Register - FastAPI will set httpOnly cookies
    async register(data: UserCreateDTO): Promise<TokenResponse> {
        const response = await axiosInstance.post('/auth/register', data, {
            withCredentials: true,
        });
        return response.data;
    }

    // Logout - FastAPI will clear cookies
    async logout(): Promise<void> {
        await axiosInstance.post('/auth/logout', {}, {
            withCredentials: true,
        });

        // Clear any client-side storage
        if (typeof window !== 'undefined') {
            localStorage.removeItem('user');
            sessionStorage.removeItem('user');
        }
    }

    // Get current user - uses access_token cookie
    async getCurrentUser(): Promise<User> {
        const response = await axiosInstance.get('/users/me', {
            withCredentials: true,
        });
        return response.data;
    }

    // Refresh token - uses refresh_token cookie
    async refreshToken(): Promise<TokenResponse> {
        const response = await axiosInstance.post('/auth/refresh', {}, {
            withCredentials: true,
        });
        return response.data;
    }

    // Verify email
    async verifyEmail(token: string): Promise<void> {
        await axiosInstance.post('/auth/verify-email/confirm', { token });
    }

    // Forgot password
    async forgotPassword(email: string): Promise<void> {
        await axiosInstance.post('/auth/forgot-password', { email });
    }

    // Reset password
    async resetPassword(token: string, newPassword: string): Promise<void> {
        await axiosInstance.post('/auth/reset-password', {
            token,
            new_password: newPassword,
            confirm_password: newPassword
        });
    }

    // Check if user is authenticated (server-side)
    async checkAuth(): Promise<boolean> {
        try {
            await this.getCurrentUser();
            return true;
        } catch (error) {
            console.log(error);
            return false;
        }
    }

    // check backend health
    async checkBackendHealth(): Promise<void> {
        await axiosInstance.post('/');
    }
}

export const authService = new AuthService();