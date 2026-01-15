/**
 * Authentication Service
 * 
 * This service handles all API calls related to authentication. It's a layer of
 * abstraction between your components and the API client. Components call these
 * service functions instead of making API calls directly.
 * 
 * Why use a service layer?
 * - Centralization: All auth API calls in one place
 * - Reusability: Multiple components can use the same functions
 * - Testability: Easy to mock for testing
 * - Maintainability: If API endpoints change, update them here only
 */

import { User } from '@/store/slices/authSlice';
import apiClient from '../backendApi/axiosService';

/**
 * Registration Data Interface
 * 
 * This matches your backend's UserCreate schema. TypeScript ensures you
 * send the correct data structure to the backend.
 */
export interface RegisterData {
    email: string;
    username: string;
    password: string;
    confirm_password: string;
    first_name?: string;
    last_name?: string;
    mobile_number?: string;
    bio?: string;
}

/**
 * Login Data Interface
 * 
 * This matches your backend's LoginRequest schema. Users can log in with
 * either their email or username.
 */
export interface LoginData {
    email_or_username: string;
    password: string;
}

/**
 * Auth Response Interface
 * 
 * This is what your backend returns after successful login or registration.
 * It includes the user object and the authentication tokens.
 * 
 * Note: The tokens are returned in the response AND set as httpOnly cookies.
 * We'll use the cookies for subsequent API calls (automatically included),
 * and we can optionally use the response tokens if needed.
 */
export interface AuthResponse {
    access_token: string;
    refresh_token: string;
    token_type: string;
    expires_in: number;
    user: User;
}

/**
 * Authentication Service Class
 * 
 * We could use plain functions, but using a class gives us organizational
 * benefits and makes it easy to add shared private methods if needed.
 */
class AuthService {
    /**
     * Register a new user account
     * 
     * This function sends registration data to your backend's /auth/register endpoint.
     * If successful, the backend creates the account, generates tokens, sets cookies,
     * and returns the user information.
     * 
     * @param data - Registration form data
     * @returns Promise containing the auth response
     * @throws AxiosError if registration fails (email exists, validation error, etc.)
     * 
     * Usage in a component:
     *   try {
     *     const response = await authService.register(formData);
     *     dispatch(loginSuccess(response.user));
     *     router.push('/dashboard');
     *   } catch (error) {
     *     // Error handling (already done by axios interceptor)
     *     // But you might want component-specific error handling
     *   }
     */
    async register(data: RegisterData): Promise<AuthResponse> {
        /**
         * Make POST request to register endpoint
         * 
         * apiClient.post() returns an AxiosResponse object. The actual data is in
         * response.data. We destructure it immediately to get just the data.
         * 
         * TypeScript knows response.data is AuthResponse because we specified the
         * type parameter: apiClient.post<AuthResponse>
         */
        const response = await apiClient.post<AuthResponse>('/auth/register', data);

        /**
         * Return the response data
         * 
         * This includes the user object and tokens. The calling code (usually a
         * component or custom hook) will dispatch Redux actions to store this data.
         */
        return response.data;
    }

    /**
     * Log in with email/username and password
     * 
     * This function authenticates a user with their credentials. If successful,
     * the backend verifies the password, generates tokens, sets httpOnly cookies,
     * and returns user information.
     * 
     * @param data - Login credentials
     * @returns Promise containing the auth response
     * @throws AxiosError if login fails (invalid credentials, account locked, etc.)
     * 
     * The backend performs several security checks:
     * - User exists
     * - Account is active (not deactivated)
     * - Account is not locked (from failed login attempts)
     * - Password is correct
     * 
     * If any check fails, the backend returns an appropriate error.
     */
    async login(data: LoginData): Promise<AuthResponse> {
        const response = await apiClient.post<AuthResponse>('/auth/login', data);
        return response.data;
    }

    /**
     * Log out the current user
     * 
     * This function calls the backend's logout endpoint, which clears the
     * authentication cookies. After this, subsequent API calls will be
     * unauthenticated until the user logs in again.
     * 
     * @returns Promise containing a success message
     * 
     * Note: After calling this, you should also dispatch the logout() action
     * to clear the Redux state. The typical flow is:
     * 
     * 1. Call authService.logout() to clear backend cookies
     * 2. Dispatch logout() action to clear Redux state
     * 3. Redirect user to login page
     */
    async logout(): Promise<{ message: string }> {
        const response = await apiClient.post<{ message: string }>('/auth/logout');
        return response.data;
    }

    /**
     * Get current user information
     * 
     * This function fetches the currently authenticated user's information from
     * the backend. It uses the authentication cookie (automatically included by
     * axios) to identify the user.
     * 
     * @returns Promise containing the user object
     * @throws AxiosError with 401 status if not authenticated
     * 
     * Use this to:
     * - Restore authentication state after page refresh
     * - Refresh user information after profile updates
     * - Verify the user is still authenticated
     * 
     * Usage pattern:
     *   try {
     *     const user = await authService.getCurrentUser();
     *     dispatch(loginSuccess(user));
     *   } catch (error) {
     *     // Not authenticated or session expired
     *     dispatch(logout());
     *   }
     */
    async getCurrentUser(): Promise<User> {
        const response = await apiClient.get<User>('/users/me');
        return response.data;
    }

    /**
     * Update current user's profile
     * 
     * This function updates the authenticated user's profile information.
     * Only the fields provided in the data object will be updated.
     * 
     * @param data - Partial user data to update
     * @returns Promise containing the updated user object
     * 
     * Example - updating just the username:
     *   await authService.updateProfile({ username: 'newusername' });
     * 
     * Example - updating multiple fields:
     *   await authService.updateProfile({
     *     username: 'newusername',
     *     full_name: 'New Name',
     *     bio: 'Updated bio'
     *   });
     */
    async updateProfile(data: Partial<User>): Promise<User> {
        const response = await apiClient.put<User>('/users/me', data);
        return response.data;
    }

    /**
     * Change current user's password
     * 
     * This function changes the authenticated user's password. For security,
     * the backend requires the current password to verify the user's identity.
     * 
     * @param currentPassword - Current password for verification
     * @param newPassword - New password to set
     * @param confirmPassword - Confirmation of new password
     * @returns Promise containing success message
     * 
     * Security considerations:
     * - Current password is required to prevent unauthorized password changes
     * - New password must meet complexity requirements (validated by backend)
     * - After password change, consider logging out all other sessions
     */
    async changePassword(
        currentPassword: string,
        newPassword: string,
        confirmPassword: string
    ): Promise<{ message: string }> {
        const response = await apiClient.put<{ message: string }>('/users/me/password', {
            current_password: currentPassword,
            new_password: newPassword,
            confirm_new_password: confirmPassword,
        });
        return response.data;
    }

    /**
     * Request email verification
     * 
     * This function requests a new email verification link. The backend will
     * send an email with a verification token to the user's email address.
     * 
     * @param email - Email address to verify
     * @returns Promise containing success message
     * 
     * Use cases:
     * - User didn't receive original verification email
     * - Verification link expired (24 hours)
     * - User changed email address and needs to verify new one
     */
    async requestEmailVerification(email: string): Promise<{ message: string }> {
        const response = await apiClient.post<{ message: string }>(
            '/auth/verify-email/request',
            { email }
        );
        return response.data;
    }

    /**
     * Confirm email verification
     * 
     * This function verifies the user's email using the token from the
     * verification email. After successful verification, the user's account
     * is marked as verified in the database.
     * 
     * @param token - Verification token from email link
     * @returns Promise containing success message
     * 
     * This is typically called from a route like:
     * /verify-email?token=abc123xyz...
     * 
     * The component extracts the token from the URL and calls this function.
     */
    async confirmEmailVerification(token: string): Promise<{ message: string }> {
        const response = await apiClient.post<{ message: string }>(
            '/auth/verify-email/confirm',
            { token }
        );
        return response.data;
    }

    /**
     * Request password reset
     * 
     * This function initiates the password reset flow. The backend will send
     * an email with a reset token to the user's email address.
     * 
     * @param email - Email address of account to reset
     * @returns Promise containing success message
     * 
     * Security note: The backend always returns success, even if the email
     * doesn't exist in the database. This prevents email enumeration attacks
     * (attackers can't use this to discover which emails have accounts).
     */
    async requestPasswordReset(email: string): Promise<{ message: string }> {
        const response = await apiClient.post<{ message: string }>(
            '/auth/forgot-password',
            { email }
        );
        return response.data;
    }

    /**
     * Confirm password reset
     * 
     * This function resets the user's password using the token from the
     * reset email. After successful reset, the user can log in with the
     * new password.
     * 
     * @param token - Reset token from email link
     * @param newPassword - New password to set
     * @param confirmPassword - Confirmation of new password
     * @returns Promise containing success message
     * 
     * This is typically called from a route like:
     * /reset-password?token=xyz789abc...
     * 
     * The component extracts the token from the URL, shows a form for the
     * new password, and calls this function when the form is submitted.
     */
    async confirmPasswordReset(
        token: string,
        newPassword: string,
        confirmPassword: string
    ): Promise<{ message: string }> {
        const response = await apiClient.post<{ message: string }>(
            '/auth/reset-password',
            {
                token,
                new_password: newPassword,
                confirm_password: confirmPassword,
            }
        );
        return response.data;
    }
}

/**
 * Export a singleton instance
 * 
 * We create one instance of AuthService and export it. This ensures all
 * parts of your application use the same instance, which can be helpful
 * for maintaining state or caching if needed in the future.
 * 
 * Usage in components:
 *   import { authService } from '@/services/auth.service';
 *   const response = await authService.login(data);
 */
export const authService = new AuthService();

/**
 * Also export the class itself
 * 
 * This allows creating custom instances if needed (rare) or extending
 * the class in tests.
 */
export default AuthService;