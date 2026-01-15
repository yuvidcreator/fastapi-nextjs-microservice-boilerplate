/**
 * Authentication Slice
 * 
 * This file defines the authentication state and the actions that can modify it.
 * In Redux, a "slice" is a piece of your global state along with the logic to
 * update it. Think of it as a self-contained module that manages one domain
 * of your application.
 * 
 * The auth slice manages:
 * - Who is currently logged in (user object)
 * - Whether someone is authenticated (isAuthenticated boolean)
 * - What permissions they have (derived from their roles)
 * - Loading states during login/logout operations
 */

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { createSelector } from "reselect";

/**
 * User Type Definition
 * 
 * This represents a user as returned by your FastAPI backend. It should match
 * the UserResponse schema from your backend's Pydantic models.
 * 
 * Notice we're defining types inline for now. Later, you'd move these to
 * a separate types file and potentially generate them from your OpenAPI schema.
 */
export interface User {
    id: number;
    email: string;
    username: string;
    full_name: string | null;
    avatar_url: string | null;
    is_active: boolean;
    is_verified: boolean;
    roles: string[];
    permissions: string[];
    created_at: string;
    last_login_at: string | null;
}

/**
 * Authentication State Interface
 * 
 * This defines the shape of the auth slice of your Redux state.
 * TypeScript will ensure you never try to access properties that don't exist.
 */
export interface AuthState {
    /**
     * The currently logged-in user
     * null means no one is logged in
     */
    user: User | null;

    /**
     * Whether someone is authenticated
     * 
     * This is technically redundant with checking if user is null, but having
     * an explicit flag makes the code more readable and makes the intent clear.
     */
    isAuthenticated: boolean;

    /**
     * Loading state for async operations
     * 
     * When we're logging in or registering, we set this to true so the UI
     * can show loading spinners and disable submit buttons to prevent
     * double-submissions.
     */
    isLoading: boolean;

    /**
     * Error message from failed operations
     * 
     * If login or registration fails, we store the error message here so
     * we can display it to the user. null means no error.
     */
    error: string | null;
}

/**
 * Initial State
 * 
 * This is the default state when the application first loads. No one is logged
 * in, nothing is loading, and there are no errors.
 * 
 * Important: This state is reset every time the page refreshes! If you want
 * authentication to persist across page reloads, you need to either:
 * 1. Check the auth cookie on page load and restore the user
 * 2. Use Redux Persist to save state to localStorage (but be careful with security)
 * 
 * We'll implement option 1 by checking authentication status on app initialization.
 */
const initialState: AuthState = {
    user: null,
    isAuthenticated: false,
    isLoading: false,
    error: null,
};

/**
 * Create the Auth Slice
 * 
 * createSlice is a Redux Toolkit function that generates a slice of your state
 * along with action creators and action types. Before Redux Toolkit, you had to
 * write action creators, action types, and reducers separately. Now it's all in
 * one place, making the code much more maintainable.
 */
const authSlice = createSlice({
    /**
     * Slice name
     * 
     * This becomes the prefix for all generated action types. For example,
     * the loginStart action will have type "auth/loginStart".
     */
    name: 'auth',

    /**
     * Initial state
     */
    initialState,

    /**
     * Reducers
     * 
     * Each reducer is a function that takes the current state and an action,
     * and returns the new state. Redux Toolkit uses Immer under the hood, which
     * lets you write code that looks like you're mutating state directly, but
     * actually produces an immutable update.
     * 
     * For example, you can write:
     *   state.isLoading = true;
     * 
     * And Immer will convert this to:
     *   return { ...state, isLoading: true };
     * 
     * This makes reducers much easier to read and write.
     */
    reducers: {
        /**
         * Start loading (login or register initiated)
         * 
         * This action is dispatched when a login or register operation begins.
         * We set isLoading to true and clear any previous errors.
         * 
         * The UI uses isLoading to show loading spinners and disable buttons.
         */
        loginStart: (state) => {
            state.isLoading = true;
            state.error = null;
        },

        /**
         * Login/Register successful
         * 
         * This action is dispatched when authentication succeeds. We receive the
         * user object from the backend and store it in state.
         * 
         * PayloadAction<User> means this action must include a User object as
         * its payload. TypeScript will ensure you can't dispatch this action
         * without providing a valid user object.
         */
        loginSuccess: (state, action: PayloadAction<User>) => {
            state.user = action.payload;
            state.isAuthenticated = true;
            state.isLoading = false;
            state.error = null;
        },

        /**
         * Login/Register failed
         * 
         * This action is dispatched when authentication fails. We receive an error
         * message to display to the user.
         * 
         * The error might be "Invalid credentials", "Email already exists", etc.
         */
        loginFailure: (state, action: PayloadAction<string>) => {
            state.user = null;
            state.isAuthenticated = false;
            state.isLoading = false;
            state.error = action.payload;
        },

        /**
         * Logout
         * 
         * This action clears all authentication state and returns to initial state.
         * We don't need to make an API call here because the backend uses httpOnly
         * cookies. When the user clicks logout, we'll call the backend's logout
         * endpoint which will clear the cookie, and then dispatch this action to
         * clear the Redux state.
         */
        logout: (state) => {
            state.user = null;
            state.isAuthenticated = false;
            state.isLoading = false;
            state.error = null;
        },

        /**
         * Clear error
         * 
         * This action clears the error message. Useful when closing error alerts
         * or when starting a new operation.
         */
        clearError: (state) => {
            state.error = null;
        },

        /**
         * Update user profile
         * 
         * This action updates the user object in state. Used after the user updates
         * their profile information. Instead of re-fetching the entire user object,
         * we just update what changed.
         * 
         * Partial<User> means we can provide any subset of User fields. TypeScript
         * will ensure the fields we do provide are valid User properties.
         */
        updateUserProfile: (state, action: PayloadAction<Partial<User>>) => {
            if (state.user) {
                /**
                 * Merge the updates into the existing user object
                 * 
                 * This preserves fields that weren't updated while changing the ones
                 * that were. For example, if we only update the username, the email,
                 * roles, permissions, etc. all stay the same.
                 */
                state.user = {
                    ...state.user,
                    ...action.payload,
                };
            }
        },
    },
});

/**
 * Export Actions
 * 
 * These are the action creators that components will dispatch. Each action
 * creator is a function that creates an action object.
 * 
 * Usage in a component:
 *   dispatch(loginStart());
 *   dispatch(loginSuccess(user));
 *   dispatch(loginFailure("Invalid password"));
 * 
 * Redux Toolkit automatically generates these from your reducers. Before Redux
 * Toolkit, you had to write these manually, which was tedious and error-prone.
 */
export const {
    loginStart,
    loginSuccess,
    loginFailure,
    logout,
    clearError,
    updateUserProfile,
} = authSlice.actions;

/**
 * Export Selectors
 * 
 * Selectors are functions that extract specific pieces of state. They're like
 * queries into your Redux state. Using selectors instead of accessing state
 * directly makes your components more maintainable.
 * 
 * Why use selectors?
 * 1. DRY: Write the state access logic once, reuse it everywhere
 * 2. Testability: Easy to test selectors in isolation
 * 3. Memoization: Can use reselect library to memoize expensive computations
 * 4. Refactoring: If you change state structure, update selectors only
 * 
 * Usage in a component:
 *   const user = useSelector(selectUser);
 *   const isAuthenticated = useSelector(selectIsAuthenticated);
 */

/**
 * Select the entire auth state
 */
export const selectAuth = (state: { auth: AuthState }) => state.auth;

/**
 * Select the current user
 */
export const selectUser = (state: { auth: AuthState }) => state.auth.user;

/**
 * Select authentication status
 */
export const selectIsAuthenticated = (state: { auth: AuthState }) =>
    state.auth.isAuthenticated;

/**
 * Select loading state
 */
export const selectAuthLoading = (state: { auth: AuthState }) =>
    state.auth.isLoading;

/**
 * Select error message
 */
export const selectAuthError = (state: { auth: AuthState }) =>
    state.auth.error;

/**
 * Select user permissions
 * 
 * This is a derived selector - it computes a value based on state.
 * It returns an array of permission strings that the current user has.
 * If no user is logged in, it returns an empty array.
 */
// export const selectUserPermissions = (state: { auth: AuthState }) =>
//     state.auth.user?.permissions || [];

export const selectUserPermissions = createSelector(
    [selectAuth],
    (auth) => auth.user?.permissions ?? []
);

/**
 * Select user roles
 * 
 * Returns an array of role strings that the current user has.
 */
// export const selectUserRoles = (state: { auth: AuthState }) =>
//     state.auth.user?.roles || [];

export const selectUserRoles = createSelector(
    [selectAuth],
    (auth) => auth.user?.roles ?? []
);

/**
 * Selector: Check if user has a specific permission
 * 
 * This is a selector factory - it returns a selector that checks for a
 * specific permission. We'll use this in components to show/hide features
 * based on permissions.
 * 
 * Usage:
 *   const canCreateUsers = useSelector(selectHasPermission('users:create'));
 *   
 *   {canCreateUsers && (
 *     <Button onClick={createUser}>Create User</Button>
 *   )}
 */
export const selectHasPermission = (permission: string) =>
    (state: { auth: AuthState }) => {
        const permissions = state.auth.user?.permissions || [];
        return permissions.includes(permission);
    };

/**
 * Selector: Check if user has a specific role
 * 
 * Similar to selectHasPermission, but for roles.
 * 
 * Usage:
 *   const isAdmin = useSelector(selectHasRole('admin'));
 */
export const selectHasRole = (role: string) =>
    (state: { auth: AuthState }) => {
        const roles = state.auth.user?.roles || [];
        return roles.includes(role);
    };

/**
 * Export the reducer
 * 
 * This is the default export that gets registered in the store configuration.
 * The reducer is the function that actually updates state based on actions.
 */
export default authSlice.reducer;