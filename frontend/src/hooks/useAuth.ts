import apiClient from '@/services/backendApi/axiosService';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

export const useAuth = () => {
    const router = useRouter();
    const queryClient = useQueryClient();

    const loginMutation = useMutation({
        mutationFn: (credentials: { email: string; password: string }) =>
            apiClient.post('/auth/login', credentials),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['user'] });
            router.push('/dashboard');
        },
    });

    const { data: user, isLoading, isError } = useQuery({
        queryKey: ['user'],
        queryFn: () => apiClient.get('/auth/me', { withCredentials: true }).then(res => res.data),
        retry: false,
    });

    const logout = async () => {
        await apiClient.post('/auth/logout');
        queryClient.setQueryData(['user'], null);
        router.push('/login');
    };

    return { user, login: loginMutation, isLoading, isError, logout, isAuthenticated: !!user };
};