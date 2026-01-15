import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { permissionService } from '@/services/roles-permissions/permission-service';
import { Permission, PermissionCreateDTO } from '@/types';
import { toast } from 'sonner';

// Permission queries
export const usePermissions = (params?: {
    page?: number;
    limit?: number;
    search?: string;
    resource?: string;
    is_active?: boolean;
}) => {
    return useQuery({
        queryKey: ['permissions', params],
        queryFn: () => permissionService.getPermissions(params),
    });
};

export const usePermission = (id: string) => {
    return useQuery({
        queryKey: ['permission', id],
        queryFn: () => permissionService.getPermissionById(id),
        enabled: !!id,
    });
};

export const useSystemPermissions = () => {
    return useQuery({
        queryKey: ['system-permissions'],
        queryFn: () => permissionService.getSystemPermissions(),
    });
};

// Permission mutations
export const useCreatePermission = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: PermissionCreateDTO) => permissionService.createPermission(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['permissions'] });
            toast.success('Permission created successfully');
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || 'Failed to create permission');
        },
    });
};

export const useUpdatePermission = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: Partial<Permission> }) =>
            permissionService.updatePermission(id, data),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['permissions'] });
            queryClient.invalidateQueries({ queryKey: ['permission', variables.id] });
            toast.success('Permission updated successfully');
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || 'Failed to update permission');
        },
    });
};

export const useDeletePermission = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => permissionService.deletePermission(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['permissions'] });
            toast.success('Permission deleted successfully');
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || 'Failed to delete permission');
        },
    });
};

export const useSyncSystemPermissions = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => permissionService.syncSystemPermissions(),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['permissions'] });
            queryClient.invalidateQueries({ queryKey: ['system-permissions'] });
            toast.success('System permissions synced successfully');
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || 'Failed to sync system permissions');
        },
    });
};