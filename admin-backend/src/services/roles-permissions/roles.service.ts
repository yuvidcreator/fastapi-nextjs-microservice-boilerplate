// src/services/role.service.ts
import axiosInstance from '@/lib/axios';
import { Role, RoleCreateDTO, RoleUpdateDTO, Permission, UseRolesParams, RolesResponse } from '@/types';

class RoleService {
    // Get all roles
    // async getRoles(includeInactive = false): Promise<Role[]> {
    //     const response = await axiosInstance.get('/roles', {
    //         params: { include_inactive: includeInactive }
    //     });
    //     return response.data;
    // }

    async getRoles(params: UseRolesParams = {}): Promise<Role[]> {
        const response = await axiosInstance.get("/roles", {
            params: {
                page: params.page || 1,
                limit: params.limit || 10,
                search: params.search,
            },
        });
        return response.data;
    }

    async getRolesList(params: UseRolesParams = {}): Promise<Role[]> {
        const response = await axiosInstance.get("/roles/roles_list", {
            params: {
                page: params.page || 1,
                limit: params.limit || 10,
                search: params.search,
            },
        });
        return response.data;
    }

    // Get role by ID
    // async getRoleById(id: string): Promise<Role> {
    //     const response = await axiosInstance.get(`/roles/${id}`);
    //     return response.data;
    // }

    async getRoleById(id: string): Promise<Role> {
        const response = await axiosInstance.get<{ role: Role }>(`/roles/${id}`);
        return response.data.role;
    }

    // Create role
    async createRole(data: RoleCreateDTO): Promise<Role> {
        const response = await axiosInstance.post('/roles', data);
        return response.data;
    }

    // Update role
    async updateRole(id: string, data: Partial<RoleUpdateDTO>): Promise<Role> {
        const response = await axiosInstance.put(`/roles/${id}`, data);
        return response.data;
    }

    // Delete role
    async deleteRole(id: string): Promise<void> {
        await axiosInstance.delete(`/roles/${id}`);
    }

    // Get role permissions
    async getRolePermissions(roleId: string): Promise<Permission[]> {
        const response = await axiosInstance.get(`/roles/${roleId}/permissions`);
        return response.data.permissions;
    }

    // Assign permission to role
    async assignPermissionToRole(roleId: string, permissionId: string): Promise<Role> {
        const response = await axiosInstance.post(`/roles/${roleId}/permissions`, {
            permission_id: permissionId
        });
        return response.data;
    }

    // update permission to role
    async updateRolePermissions(roleId: string, permissionIds: string[]): Promise<void> {
        const response = await axiosInstance.put(
            `/roles/${roleId}/permissions`,
            { permission_ids: permissionIds }
        );
        return response.data;
    }

    // Remove permission from role
    async removePermissionFromRole(roleId: string, permissionId: string): Promise<Role> {
        const response = await axiosInstance.delete(
            `/roles/${roleId}/permissions/${permissionId}`
        );
        return response.data;
    }

    // Bulk assign permissions
    async bulkAssignPermissions(roleId: string, permissionIds: string[]): Promise<Role> {
        const response = await axiosInstance.post(
            `/roles/${roleId}/permissions/bulk`,
            permissionIds
        );
        return response.data;
    }
}

export const roleService = new RoleService();