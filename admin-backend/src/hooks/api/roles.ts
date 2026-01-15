import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { roleService } from '@/services/roles-permissions/roles.service';
import { Role, RoleCreateDTO, RolePermissionUpdateType, RolesResponse, RoleUpdateDTO, UseRolesParams } from '@/types';
import { toast } from 'sonner';

// Role queries
// export const useRoles = (includeInactive = false) => {
//     return useQuery({
//         queryKey: ['roles', includeInactive],
//         queryFn: () => roleService.getRoles(includeInactive),
//     });
// };

export const useRoles = (params: UseRolesParams = {}) => {
    return useQuery({
        queryKey: ["roles", params],
        queryFn: async () => roleService.getRoles(params),
    });
};

export const useRolesList = (params: UseRolesParams = {}) => {
    return useQuery({
        queryKey: ["roles", params],
        queryFn: async () => roleService.getRolesList(params),
    });
};

// export const useRole = (id: string) => {
//     return useQuery({
//         queryKey: ['role', id],
//         queryFn: () => roleService.getRoleById(id),
//         enabled: !!id,
//     });
// };
export const useRole = (id: string) => {
    return useQuery({
        queryKey: ["role", id],
        queryFn: async () => roleService.getRoleById(id),
        enabled: !!id && id !== "new",
    });
};

export const useRolePermissions = (roleId: string) => {
    return useQuery({
        queryKey: ['role-permissions', roleId],
        queryFn: () => roleService.getRolePermissions(roleId),
        enabled: !!roleId,
    });
};

// Role mutations
export const useCreateRole = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: RoleCreateDTO) => roleService.createRole(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['roles'] });
            // toast.success('Role created successfully');
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || 'Failed to create role');
        },
    });
};

export const useUpdateRole = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: Partial<RoleUpdateDTO> }) =>
            roleService.updateRole(id, data),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['roles'] });
            queryClient.invalidateQueries({ queryKey: ['role', variables.id] });
            // toast.success('Role updated successfully');
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || 'Failed to update role');
        },
    });
};

export const useDeleteRole = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => roleService.deleteRole(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['roles'] });
            // toast.success('Role deleted successfully');
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || 'Failed to delete role');
        },
    });
};

// export const useAssignPermissionToRole = () => {
//     const queryClient = useQueryClient();

//     return useMutation({
//         mutationFn: ({ roleId, permissionId }: { roleId: string; permissionId: string }) =>
//             roleService.assignPermissionToRole(roleId, permissionId),
//         onSuccess: (_, variables) => {
//             queryClient.invalidateQueries({ queryKey: ['role-permissions', variables.roleId] });
//             queryClient.invalidateQueries({ queryKey: ['role', variables.roleId] });
//             toast.success('Permission assigned successfully');
//         },
//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         onError: (error: any) => {
//             toast.error(error.response?.data?.detail || 'Failed to assign permission');
//         },
//     });
// };

// export const useRemovePermissionFromRole = () => {
//     const queryClient = useQueryClient();

//     return useMutation({
//         mutationFn: ({ roleId, permissionId }: { roleId: string; permissionId: string }) =>
//             roleService.removePermissionFromRole(roleId, permissionId),
//         onSuccess: (_, variables) => {
//             queryClient.invalidateQueries({ queryKey: ['role-permissions', variables.roleId] });
//             queryClient.invalidateQueries({ queryKey: ['role', variables.roleId] });
//             toast.success('Permission removed successfully');
//         },
//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         onError: (error: any) => {
//             toast.error(error.response?.data?.detail || 'Failed to remove permission');
//         },
//     });
// };


export const useAssignPermissionToRole = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ roleId, permissionId }: { roleId: string; permissionId: string }) =>
            roleService.assignPermissionToRole(roleId, permissionId),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['role-permissions', variables.roleId] });
            queryClient.invalidateQueries({ queryKey: ['role', variables.roleId] });
            toast.success('Permission assigned successfully');
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || 'Failed to assign permission');
        },
    });
};

export const useUpdateRolePermissions = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            roleId,
            permissionIds,
        }: RolePermissionUpdateType) => roleService.updateRolePermissions(roleId, permissionIds),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({
                queryKey: ["role-permissions", variables.roleId]
            });
        },
    });
};

export const useRemovePermissionFromRole = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ roleId, permissionId }: { roleId: string; permissionId: string }) =>
            roleService.removePermissionFromRole(roleId, permissionId),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['role-permissions', variables.roleId] });
            queryClient.invalidateQueries({ queryKey: ['role', variables.roleId] });
            toast.success('Permission removed successfully');
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || 'Failed to remove permission');
        },
    });
};

export const useBulkAssignPermissions = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ roleId, permissionIds }: { roleId: string; permissionIds: string[] }) =>
            roleService.bulkAssignPermissions(roleId, permissionIds),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['role-permissions', variables.roleId] });
            queryClient.invalidateQueries({ queryKey: ['role', variables.roleId] });
            toast.success('Permissions assigned successfully');
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || 'Failed to assign permissions');
        },
    });
};