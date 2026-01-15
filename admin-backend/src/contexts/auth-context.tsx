// src/contexts/auth-context.tsx - 

'use client';

import { createContext, useContext, useEffect, useState, ReactNode, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { User } from '@/types';
import { authService } from '@/services/auth/auth.service';
import { userService } from '@/services/users/user.service'; // Change this import


interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    login: (email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
    children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();
    const pathname = usePathname();
    const isMounted = useRef(false); // Prevent multiple runs

    // Public routes that don't require authentication
    const publicRoutes = ['/login', '/register', '/forgot-password', '/reset-password'];
    const isPublicRoute = publicRoutes.some(route => pathname?.startsWith(route));

    useEffect(() => {
        // Prevent multiple calls in development (React strict mode)
        if (isMounted.current) return;
        isMounted.current = true;

        checkAuth();
    }, []);

    // useEffect(() => {
    //     if (!isLoading && !user && !isPublicRoute) {
    //         router.push('/login');
    //     }
    // }, [user, isLoading, pathname, router, isPublicRoute]);

    const checkAuth = async () => {
        try {
            const userData = await authService.getCurrentUser();
            setUser(userData);

            // If user is logged in and on login page, redirect to dashboard
            if (isPublicRoute && pathname?.startsWith('/login')) {
                router.push('/dashboard');
            }
        } catch (error) {
            setUser(null);
            console.log(error);

            // If not on public route and no user, redirect to login
            if (!isPublicRoute && pathname !== '/login') {
                router.push('/login');
            }
        } finally {
            setIsLoading(false);
        }
    };

    const login = async (email: string, password: string) => {
        try {
            const response = await authService.login({
                email_or_username: email,
                password,
            });
            setIsLoading(true);
            setUser(response.user);
            router.push('/dashboard');
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    const logout = async () => {
        await authService.logout();
        setUser(null);
        router.push('/login');
    };

    const refreshUser = async () => {
        try {
            const userData = await authService.getCurrentUser();
            setUser(userData);
        } catch (error) {
            setUser(null);
            console.log(error);
        }
    };

    return (
        <AuthContext.Provider value={{ user, isLoading, login, logout, refreshUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}