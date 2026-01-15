// src/services/permission.service.ts

import axiosInstance from '@/lib/axios';
import { Permission, PermissionCreateDTO, PaginatedResponse } from '@/types';

interface SystemPermissionCategory {
    category: string;
    permissions: Array<{
        name: string;
        display_name: string;
        resource: string;
        action: string;
    }>;
}

class PermissionService {
    // Get all permissions
    async getPermissions(params?: {
        page?: number;
        limit?: number;
        search?: string;
        resource?: string;
        is_active?: boolean;
    }): Promise<PaginatedResponse<Permission>> {
        const response = await axiosInstance.get('/permissions', { params });
        return response.data;
    }

    // Get permission by ID
    async getPermissionById(id: string): Promise<Permission> {
        const response = await axiosInstance.get(`/permissions/${id}`);
        return response.data;
    }

    // Create permission
    async createPermission(data: PermissionCreateDTO): Promise<Permission> {
        const response = await axiosInstance.post('/permissions', data);
        return response.data;
    }

    // Update permission
    async updatePermission(id: string, data: Partial<Permission>): Promise<Permission> {
        const response = await axiosInstance.put(`/permissions/${id}`, data);
        return response.data;
    }

    // Delete permission
    async deletePermission(id: string): Promise<void> {
        await axiosInstance.delete(`/permissions/${id}`);
    }

    // Get system permissions
    async getSystemPermissions(): Promise<SystemPermissionCategory[]> {
        const response = await axiosInstance.get('/permissions/system/all');
        return response.data;
    }

    // Sync system permissions
    async syncSystemPermissions(): Promise<void> {
        await axiosInstance.post('/permissions/system/sync');
    }
}

export const permissionService = new PermissionService();