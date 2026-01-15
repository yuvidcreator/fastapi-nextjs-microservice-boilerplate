/**
 * Redux Store Configuration
 * 
 * This file creates and configures the Redux store, which is the single source
 * of truth for your application's global state. Think of Redux as a centralized
 * database that lives in the browser's memory. Any component can read from it
 * or write to it, ensuring consistent state across your entire application.
 * 
 * Why Redux Toolkit?
 * Redux Toolkit is the official, opinionated way to write Redux. It includes
 * utilities that simplify common Redux patterns and prevent common mistakes.
 * Without Redux Toolkit, setting up Redux requires a lot of boilerplate code.
 */

import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';

/**
 * Create the Redux store
 * 
 * configureStore() is a Redux Toolkit function that sets up the store with
 * good default configuration. It automatically includes:
 * - Redux DevTools integration (so you can inspect state in your browser)
 * - Middleware that checks for common mistakes (like mutating state directly)
 * - Ability to use Immer for immutable updates (write code that looks mutable)
 */
export const store = configureStore({
    /**
     * Reducer configuration
     * 
     * A reducer is a function that takes the current state and an action, and
     * returns the new state. Each slice of your state has its own reducer.
     * 
     * Right now we only have the auth slice, but as your app grows, you'd add
     * more reducers here. For example:
     * 
     * reducer: {
     *   auth: authReducer,
     *   ui: uiReducer,
     *   notifications: notificationsReducer,
     * }
     * 
     * Each reducer manages its own slice of the state tree. The auth reducer
     * manages authentication state, a UI reducer would manage UI preferences,
     * a notifications reducer would manage notification state, etc.
     */
    reducer: {
        auth: authReducer,
    },

    /**
     * Middleware configuration
     * 
     * Middleware sits between dispatching an action and the reducer receiving it.
     * It's perfect for side effects like logging, crash reporting, or async operations.
     * 
     * Redux Toolkit includes good default middleware. We're using the defaults here,
     * but if you wanted to add custom middleware, you'd do it like this:
     * 
     * middleware: (getDefaultMiddleware) => 
     *   getDefaultMiddleware().concat(customMiddleware),
     */
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({
            /**
             * Serializable check
             * 
             * Redux expects all state to be serializable (convertible to JSON).
             * This helps with debugging and time-travel debugging in Redux DevTools.
             * 
             * We keep this check enabled to catch mistakes like storing functions,
             * Promises, or other non-serializable values in state.
             */
            serializableCheck: true,
        }),

    /**
     * DevTools configuration
     * 
     * Enable Redux DevTools only in development. In production, we disable it
     * to prevent users from inspecting and potentially manipulating your state.
     */
    devTools: process.env.NODE_ENV !== 'production',
});

/**
 * TypeScript Type Helpers
 * 
 * These types are derived from your actual store configuration. This means
 * TypeScript knows exactly what shape your state has and what actions are valid.
 * 
 * When you use these types, you get full autocomplete and type checking, making
 * it nearly impossible to make mistakes like accessing non-existent state properties.
 */

/**
 * RootState type
 * 
 * This represents the entire Redux state tree. It's inferred from the store itself,
 * so it automatically updates when you add new reducers.
 * 
 * Usage in components:
 *   const user = useSelector((state: RootState) => state.auth.user);
 * 
 * TypeScript will now know that state.auth.user exists and what type it is.
 */
export type RootState = ReturnType<typeof store.getState>;

/**
 * AppDispatch type
 * 
 * This is the type of the store's dispatch function. It includes any custom
 * middleware you've added. We export this so we can create a typed useDispatch hook.
 * 
 * Why is this important?
 * If you create async thunks (actions that do async work), the dispatch function
 * needs to know about them. By typing dispatch correctly, you get autocomplete
 * for all your actions and thunks.
 */
export type AppDispatch = typeof store.dispatch;