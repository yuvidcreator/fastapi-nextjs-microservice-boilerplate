// src/lib/server-auth.ts - For server components
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

// Server-side function to get current user
export async function getServerUser() {
    try {
        const cookieStore = await cookies();
        const accessToken = cookieStore.get('access_token')?.value;

        if (!accessToken) {
            return null;
        }

        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/me`, {
            method: 'GET',
            headers: {
                'Cookie': `access_token=${accessToken}`,
            },
            credentials: 'include',
        });

        if (!response.ok) {
            return null;
        }

        return await response.json();
    } catch (error) {
        return null;
    }
}

// Server-side function to check permissions
export async function hasServerPermission(permission: string) {
    const user = await getServerUser();

    if (!user) return false;
    if (user.is_superuser) return true;

    return user.permissions?.includes(permission) || false;
}

// Server-side function to protect routes
export async function requireAuth(redirectTo: string = '/login') {
    const user = await getServerUser();

    if (!user) {
        redirect(redirectTo);
    }

    return user;
}

// Server-side function to protect routes with permissions
export async function requirePermission(
    permission: string,
    redirectTo: string = '/unauthorized'
) {
    const user = await requireAuth('/login');

    if (!user.is_superuser && !user.permissions?.includes(permission)) {
        redirect(redirectTo);
    }

    return user;
}