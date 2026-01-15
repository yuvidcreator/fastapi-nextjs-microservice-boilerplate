// schemas/validations/user.ts
import { z } from "zod";

export const userSchema = z.object({
    email: z.string().email("Invalid email address"),
    username: z.string().min(3, "Username must be at least 3 characters"),
    password: z.string().min(8, "Password must be at least 8 characters").optional(),
    confirm_password: z.string().optional(),
    mobile_number: z.string().nullable().optional().transform(val => val || undefined),
    first_name: z.string().nullable().optional().transform(val => val || undefined),
    last_name: z.string().nullable().optional().transform(val => val || undefined),
    bio: z.string().nullable().optional().transform(val => val || undefined),
    roles: z.array(z.string()).optional().default([]),
    is_active: z.boolean().default(true),
    is_verified: z.boolean().default(false),
})
    .refine((data) => {
        // Only validate password matching if password is provided
        if (!data.password) return true;
        return data.password === data.confirm_password;
    }, {
        message: "Passwords don't match",
        path: ["confirm_password"],
    });

export type UserFormValues = z.infer<typeof userSchema>;