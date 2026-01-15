// src/services/user.service.ts
/**
 * User Management Service
 * 
 * Handles all API calls related to user management and RBAC operations.
 * Integrates with your existing backend endpoints.
 */

import { User } from '@/store/slices/authSlice';
import apiClient from './backendApi/axiosService';

/**
 * User List Response from backend
 */
export interface UserListResponse {
    items: User[];
    total: number;
    page: number;
    page_size: number;
}

/**
 * User Update Data
 */
export interface UserUpdateData {
    email?: string;
    username?: string;
    first_name?: string;
    last_name?: string;
    mobile_number?: string;
    bio?: string;
    is_active?: boolean;
    is_verified?: boolean;
}

/**
 * User Create Data (for admin user creation)
 */
export interface UserCreateData {
    email: string;
    username: string;
    password: string;
    confirm_password: string;
    first_name?: string;
    last_name?: string;
    mobile_number?: string;
}

/**
 * Role Assignment Data
 */
export interface RoleAssignmentData {
    role: string;
    expires_at?: string | null;
}

/**
 * User Management Service Class
 */
class UserService {
    /**
     * Get paginated list of all users
     * Requires "users:view" permission
     */
    async getAllUsers(
        skip: number = 0,
        limit: number = 100,
        search?: string
    ): Promise<UserListResponse> {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const params: Record<string, any> = { skip, limit };
        if (search) {
            params.search = search;
        }

        const response = await apiClient.get<UserListResponse>('/users', { params });
        return response.data;
    }

    /**
     * Get specific user by ID
     * Requires "users:view_details" permission
     */
    async getUserById(userId: number): Promise<User> {
        const response = await apiClient.get<User>(`/users/${userId}`);
        return response.data;
    }

    /**
     * Create new user (admin operation)
     * Requires "users:create" permission
     */
    async createUser(data: UserCreateData): Promise<User> {
        const response = await apiClient.post<User>('/users', data);
        return response.data;
    }

    /**
     * Update user (admin operation)
     * Requires "users:update" permission
     */
    async updateUser(userId: number, data: UserUpdateData): Promise<User> {
        const response = await apiClient.put<User>(`/users/${userId}`, data);
        return response.data;
    }

    /**
     * Delete user (admin operation)
     * Requires "users:delete" permission
     */
    async deleteUser(userId: number): Promise<{ message: string }> {
        const response = await apiClient.delete<{ message: string }>(`/users/${userId}`);
        return response.data;
    }

    /**
     * Assign role to user
     * Requires "users:assign_roles" permission
     */
    async assignRole(userId: number, roleData: RoleAssignmentData): Promise<User> {
        const response = await apiClient.post<User>(
            `/users/${userId}/roles`,
            roleData
        );
        return response.data;
    }

    /**
     * Remove role from user
     * Requires "users:assign_roles" permission
     */
    async removeRole(userId: number, role: string): Promise<User> {
        const response = await apiClient.delete<User>(
            `/users/${userId}/roles/${role}`
        );
        return response.data;
    }

    /**
     * Get user's roles
     */
    async getUserRoles(userId: number): Promise<string[]> {
        const response = await apiClient.get<{ roles: string[] }>(
            `/users/${userId}/roles`
        );
        return response.data.roles;
    }

    /**
     * Get user's permissions
     */
    async getUserPermissions(userId: number): Promise<string[]> {
        const response = await apiClient.get<{ permissions: string[] }>(
            `/users/${userId}/permissions`
        );
        return response.data.permissions;
    }

    /**
     * Deactivate user account
     * Requires "users:deactivate" permission
     */
    async deactivateUser(userId: number): Promise<{ message: string }> {
        const response = await apiClient.post<{ message: string }>(
            `/users/${userId}/deactivate`
        );
        return response.data;
    }

    /**
     * Reactivate user account
     * Requires "users:update" permission
     */
    async reactivateUser(userId: number): Promise<User> {
        return this.updateUser(userId, { is_active: true });
    }
}

/**
 * Export singleton instance
 */
export const userService = new UserService();

export default UserService;