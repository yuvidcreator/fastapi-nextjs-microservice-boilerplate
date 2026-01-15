/**
 * Authentication Validation Schemas
 * 
 * This file defines Zod schemas for validating authentication forms. Zod is a
 * TypeScript-first validation library that provides both runtime validation
 * and compile-time type inference.
 * 
 * Why Zod?
 * 1. Runtime safety: Validates actual data, not just types
 * 2. Type inference: Generate TypeScript types from schemas
 * 3. Error messages: Provides detailed, customizable error messages
 * 4. Integration: Works seamlessly with React Hook Form
 * 
 * The flow:
 * User fills form → Zod validates → If valid, send to backend → If invalid, show errors
 */

import { z } from 'zod';

/**
 * Login Schema
 * 
 * Validates the login form. Users can log in with either email or username,
 * so we accept any non-empty string for the identifier field.
 * 
 * For the password field, we require at least one character. We don't validate
 * password complexity here because the user is trying to log in with their
 * existing password—they've already created it, so we just need to check it's
 * not empty.
 */
export const loginSchema = z.object({
    /**
     * Email or Username field
     * 
     * We call it email_or_username to match the backend API.
     * 
     * Validation rules:
     * - Must be a string
     * - Cannot be empty
     * - Must have at least one character (after trimming whitespace)
     */
    email_or_username: z
        .string()
        .min(1, 'Email or username is required')
        .trim(),

    /**
     * Password field
     * 
     * For login, we only check that something was entered. We don't validate
     * password complexity because the user is entering their existing password.
     */
    password: z
        .string()
        .min(1, 'Password is required'),
});

/**
 * Type inference from schema
 * 
 * z.infer<typeof loginSchema> generates a TypeScript type from the Zod schema.
 * This type will be: { email_or_username: string; password: string; }
 * 
 * The beauty of this is you define your validation rules once (in the Zod schema)
 * and automatically get TypeScript types from it. No duplication!
 */
export type LoginFormData = z.infer<typeof loginSchema>;

/**
 * Registration Schema
 * 
 * Validates the registration form. This is more complex because we need to
 * validate email format, username format, password complexity, and ensure
 * passwords match.
 */
export const registerSchema = z
    .object({
        /**
         * Email field
         * 
         * Validation rules:
         * - Must be a valid email format (user@domain.com)
         * - Cannot be empty
         * - Automatically trims whitespace
         * 
         * Zod's .email() validator checks for proper email format using a regex.
         */
        email: z
            .string()
            .min(1, 'Email is required')
            .email('Please enter a valid email address')
            .trim()
            .toLowerCase(), // Convert to lowercase for consistency

        /**
         * Username field
         * 
         * Validation rules:
         * - Minimum 3 characters
         * - Maximum 50 characters
         * - Only alphanumeric, underscore, and hyphen allowed
         * - No spaces or special characters
         * 
         * This matches your backend's validation rules.
         */
        username: z
            .string()
            .min(3, 'Username must be at least 3 characters')
            .max(50, 'Username must be less than 50 characters')
            .regex(
                /^[a-zA-Z0-9_-]+$/,
                'Username can only contain letters, numbers, underscores, and hyphens'
            )
            .trim(),

        /**
         * Password field
         * 
         * Validation rules:
         * - Minimum 8 characters
         * - At least one uppercase letter
         * - At least one lowercase letter
         * - At least one digit
         * 
         * These rules match your backend's password requirements.
         * 
         * The .regex() validators use lookahead assertions:
         * - (?=.*[A-Z]) means "must contain at least one uppercase letter"
         * - (?=.*[a-z]) means "must contain at least one lowercase letter"
         * - (?=.*\d) means "must contain at least one digit"
         */
        password: z
            .string()
            .min(8, 'Password must be at least 8 characters')
            .regex(
                /^(?=.*[a-z])/,
                'Password must contain at least one lowercase letter'
            )
            .regex(
                /^(?=.*[A-Z])/,
                'Password must contain at least one uppercase letter'
            )
            .regex(
                /^(?=.*\d)/,
                'Password must contain at least one number'
            ),

        /**
         * Password confirmation field
         * 
         * This is validated separately in the .refine() method below to ensure
         * it matches the password field.
         */
        confirm_password: z
            .string()
            .min(1, 'Please confirm your password'),

        /**
         * Optional fields
         */
        full_name: z
            .string()
            .max(255, 'Full name must be less than 255 characters')
            .optional()
            .or(z.literal('')), // Allow empty string

        bio: z
            .string()
            .max(500, 'Bio must be less than 500 characters')
            .optional()
            .or(z.literal('')), // Allow empty string
    })
    /**
     * Custom validation: Password confirmation must match
     * 
     * The .refine() method adds custom validation logic. It receives the entire
     * form data object and returns true if validation passes, false otherwise.
     * 
     * This runs AFTER all field validations pass. So if the password field
     * doesn't meet complexity requirements, this won't even run.
     */
    .refine(
        (data) => data.password === data.confirm_password,
        {
            message: 'Passwords do not match',
            path: ['confirm_password'], // Show error on confirm_password field
        }
    );

/**
 * Registration form data type
 */
export type RegisterFormData = z.infer<typeof registerSchema>;

/**
 * Password Change Schema
 * 
 * Validates the password change form. This requires the current password for
 * security (to prove the user owns the account), plus the new password and
 * confirmation.
 */
export const changePasswordSchema = z
    .object({
        current_password: z
            .string()
            .min(1, 'Current password is required'),

        new_password: z
            .string()
            .min(8, 'Password must be at least 8 characters')
            .regex(
                /^(?=.*[a-z])/,
                'Password must contain at least one lowercase letter'
            )
            .regex(
                /^(?=.*[A-Z])/,
                'Password must contain at least one uppercase letter'
            )
            .regex(
                /^(?=.*\d)/,
                'Password must contain at least one number'
            ),

        confirm_new_password: z
            .string()
            .min(1, 'Please confirm your new password'),
    })
    .refine(
        (data) => data.new_password === data.confirm_new_password,
        {
            message: 'New passwords do not match',
            path: ['confirm_new_password'],
        }
    )
    /**
     * Additional validation: New password must be different from current
     * 
     * This prevents users from "changing" their password to the same password.
     */
    .refine(
        (data) => data.current_password !== data.new_password,
        {
            message: 'New password must be different from current password',
            path: ['new_password'],
        }
    );

/**
 * Password change form data type
 */
export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

/**
 * Email Verification Request Schema
 * 
 * Simple schema for requesting email verification. Just validates the email format.
 */
export const emailVerificationRequestSchema = z.object({
    email: z
        .string()
        .min(1, 'Email is required')
        .email('Please enter a valid email address')
        .trim()
        .toLowerCase(),
});

export type EmailVerificationRequestData = z.infer<typeof emailVerificationRequestSchema>;

/**
 * Password Reset Request Schema
 * 
 * Similar to email verification - just validates the email format.
 */
export const passwordResetRequestSchema = z.object({
    email: z
        .string()
        .min(1, 'Email is required')
        .email('Please enter a valid email address')
        .trim()
        .toLowerCase(),
});

export type PasswordResetRequestData = z.infer<typeof passwordResetRequestSchema>;

/**
 * Password Reset Confirm Schema
 * 
 * Validates the form where users set a new password using the reset token.
 * The token comes from the URL, not the form, so it's not in this schema.
 */
export const passwordResetConfirmSchema = z
    .object({
        new_password: z
            .string()
            .min(8, 'Password must be at least 8 characters')
            .regex(
                /^(?=.*[a-z])/,
                'Password must contain at least one lowercase letter'
            )
            .regex(
                /^(?=.*[A-Z])/,
                'Password must contain at least one uppercase letter'
            )
            .regex(
                /^(?=.*\d)/,
                'Password must contain at least one number'
            ),

        confirm_password: z
            .string()
            .min(1, 'Please confirm your password'),
    })
    .refine(
        (data) => data.new_password === data.confirm_password,
        {
            message: 'Passwords do not match',
            path: ['confirm_password'],
        }
    );

export type PasswordResetConfirmData = z.infer<typeof passwordResetConfirmSchema>;

/**
 * Usage Example in a Component:
 * 
 * import { useForm } from 'react-hook-form';
 * import { zodResolver } from '@hookform/resolvers/zod';
 * import { loginSchema, LoginFormData } from '@/schemas/auth.schemas';
 * 
 * const LoginForm = () => {
 *   const form = useForm<LoginFormData>({
 *     resolver: zodResolver(loginSchema),
 *     defaultValues: {
 *       email_or_username: '',
 *       password: '',
 *     },
 *   });
 * 
 *   const onSubmit = async (data: LoginFormData) => {
 *     // data is guaranteed to be valid here
 *     // Zod has validated it before this function runs
 *     await authService.login(data);
 *   };
 * 
 *   return (
 *     <form onSubmit={form.handleSubmit(onSubmit)}>
 *       // Form fields here
 *     </form>
 *   );
 * };
 * 
 * The zodResolver connects Zod to React Hook Form. When the form is submitted,
 * React Hook Form runs the Zod schema validation. If validation fails, it
 * doesn't call onSubmit—instead, it sets error messages on the form fields.
 * If validation passes, onSubmit is called with the validated data.
 */