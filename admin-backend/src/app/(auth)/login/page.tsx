// src/app/(auth)/login/page.tsx - 

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';

const loginSchema = z.object({
    email_or_username: z.string().min(1, 'Email or username is required'),
    password: z.string().min(1, 'Password is required'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginPage() {
    const router = useRouter();
    const { login, isLoading } = useAuth();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email_or_username: '',
            password: '',
        },
    });

    const onSubmit = async (data: LoginFormData) => {
        setIsSubmitting(true);
        try {
            await login(data.email_or_username, data.password);
            toast.success('Logged in successfully');
            // Cookies are set by FastAPI automatically
            // User is redirected by AuthContext
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            console.error('Login error:', error);

            if (error.response?.status === 401) {
                toast.error('Invalid credentials');
            } else if (error.response?.status === 403) {
                if (error.response.data?.detail?.includes('locked')) {
                    toast.error('Account is locked. Please try again later.');
                } else if (error.response.data?.detail?.includes('inactive')) {
                    toast.error('Account is inactive. Please contact support.');
                } else {
                    toast.error('Access denied');
                }
            } else {
                toast.error(error.response?.data?.detail || 'Login failed. Please try again.');
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    // console.log(isLoading);

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <Card className="w-full max-w-md">
                <CardHeader className="space-y-1">
                    <CardTitle className="text-2xl font-bold text-center">
                        Sign in to Admin Panel
                    </CardTitle>
                    <CardDescription className="text-center">
                        Enter your credentials to access the dashboard
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            <FormField
                                control={form.control}
                                name="email_or_username"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Email or Username</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder="Enter email or username"
                                                {...field}
                                                disabled={isSubmitting || isLoading}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="password"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Password</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="password"
                                                placeholder="Enter password"
                                                {...field}
                                                disabled={isSubmitting || isLoading}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <Button
                                type="submit"
                                className="w-full"
                                disabled={isSubmitting || isLoading}
                                // disabled={isSubmitting}
                            >
                                {(isSubmitting || isLoading) ? 'Signing in...' : 'Sign in'}
                                {/* {'Sign in'} */}
                            </Button>
                        </form>
                    </Form>
                    <div className="mt-4 text-center text-sm">
                        <Link
                            href="/forgot-password"
                            className="text-blue-600 hover:text-blue-800 hover:underline"
                        >
                            Forgot your password?
                        </Link>
                    </div>
                </CardContent>
                <CardFooter className="flex flex-col space-y-4">
                    <div className="text-center text-sm text-gray-600">
                        Don&apos;t have an account?{' '}
                        <Link
                            href="/register"
                            className="text-blue-600 hover:text-blue-800 hover:underline"
                        >
                            Request access
                        </Link>
                    </div>
                    <div className="text-xs text-gray-500 text-center">
                        <p>Authentication uses secure httpOnly cookies</p>
                        <p>Tokens are not stored in browser storage</p>
                    </div>
                </CardFooter>
            </Card>
        </div>
    );
}