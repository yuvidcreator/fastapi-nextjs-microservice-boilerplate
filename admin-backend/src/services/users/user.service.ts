// src/services/user.service.ts
import axiosInstance from '@/lib/axios';
import { User, UserUpdateDTO, PaginatedResponse, ApiError } from '@/types';

class UserService {
    // Get all users
    async getUsers(params?: {
        page?: number;
        limit?: number;
        search?: string;
        role?: string;
        is_active?: boolean;
    }): Promise<PaginatedResponse<User>> {
        const response = await axiosInstance.get('/users', { params });
        return response.data;
    }

    // Get user by ID
    async getUserById(id: string): Promise<User> {
        const response = await axiosInstance.get(`/users/${id}`);
        return response.data;
    }

    // Create user
    async createUser(data: Partial<User> & { roles?: string[] }): Promise<User> {
        const response = await axiosInstance.post('/users', data);
        return response.data;
    }

    // Update user
    async updateUser(id: string, data: UserUpdateDTO & { roles?: string[] }): Promise<User> {
        const response = await axiosInstance.put(`/users/${id}`, data);
        return response.data;
    }

    // Delete user
    async deleteUser(id: string): Promise<void> {
        await axiosInstance.delete(`/users/${id}`);
    }

    // Assign role to user
    async assignUserRole(userId: string, role: string, expiresAt?: string): Promise<User> {
        const response = await axiosInstance.post(`/users/${userId}/roles`, {
            role,
            expires_at: expiresAt
        });
        return response.data;
    }

    // Remove role from user
    async removeUserRole(userId: string, role: string): Promise<User> {
        const response = await axiosInstance.delete(`/users/${userId}/roles/${role}`);
        return response.data;
    }

    // Get user roles
    async getUserRoles(userId: string): Promise<string[]> {
        const response = await axiosInstance.get(`/users/${userId}/roles`);
        return response.data.roles;
    }

    // Get user permissions
    async getUserPermissions(userId: string): Promise<string[]> {
        const response = await axiosInstance.get(`/users/${userId}/permissions`);
        return response.data.permissions;
    }
}

export const userService = new UserService();