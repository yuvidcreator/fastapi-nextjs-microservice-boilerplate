/**
 * Typed Redux Hooks
 * 
 * This file exports typed versions of the standard Redux hooks (useDispatch
 * and useSelector). By typing these hooks with your store's specific types,
 * you get full TypeScript autocomplete and type checking throughout your app.
 * 
 * Why create typed hooks instead of using the default ones?
 * 
 * The default hooks from react-redux are generic and don't know anything about
 * your specific store structure. When you use useSelector, TypeScript doesn't
 * know what properties exist on your state. When you use useDispatch, TypeScript
 * doesn't know what actions are valid.
 * 
 * By creating typed versions, every time you use these hooks, TypeScript will:
 * - Autocomplete available state properties
 * - Show you available actions and their required payloads
 * - Catch typos and mistakes at compile time instead of runtime
 * 
 * This is one of the key benefits of using TypeScript with Redux.
 */

import { useDispatch, useSelector, TypedUseSelectorHook } from 'react-redux';
import type { RootState, AppDispatch } from '@/store';

/**
 * Typed useDispatch hook
 * 
 * This hook returns a dispatch function that knows about all your actions.
 * When you call dispatch with an action, TypeScript will ensure:
 * - The action exists
 * - You've provided the correct payload (if the action requires one)
 * - The payload has the correct type
 * 
 * Usage in components:
 *   const dispatch = useAppDispatch();
 *   dispatch(loginSuccess(user)); // TypeScript knows what user should look like
 *   dispatch(loginFailure("error")); // TypeScript knows this needs a string
 * 
 * If you try to dispatch an action that doesn't exist, or with the wrong payload
 * type, you'll get a TypeScript error before you even run the code.
 */
export const useAppDispatch = () => useDispatch<AppDispatch>();

/**
 * Typed useSelector hook
 * 
 * This hook lets you select slices of state with full TypeScript support.
 * TypeScript will know exactly what shape your state has and what properties
 * are available.
 * 
 * Usage in components:
 *   const user = useAppSelector((state) => state.auth.user);
 *   const isLoading = useAppSelector((state) => state.auth.isLoading);
 * 
 * As you type "state.", TypeScript will show you all available slices (auth, etc.)
 * As you type "state.auth.", TypeScript will show you all properties in AuthState
 * 
 * If you try to access a property that doesn't exist, like state.auth.userr (typo),
 * TypeScript will error immediately.
 * 
 * TypedUseSelectorHook<RootState> is a type that tells TypeScript "this is a
 * useSelector hook that works with our specific RootState type". The type system
 * then infers everything else from your store configuration.
 */
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

/**
 * Why export these with "App" prefix?
 * 
 * In your components, you'll write:
 *   import { useAppDispatch, useAppSelector } from '@/store/hooks';
 * 
 * The "App" prefix makes it clear these are your application's specific hooks,
 * not the generic Redux hooks. It also prevents naming conflicts if you ever
 * need to use the untyped versions for some reason.
 * 
 * This naming convention is recommended by the Redux team and is widely adopted
 * in the TypeScript + Redux community.
 */

/**
 * Best Practices for Using These Hooks
 * 
 * 1. Always use these typed hooks instead of the default ones
 *    ✅ import { useAppSelector } from '@/store/hooks';
 *    ❌ import { useSelector } from 'react-redux';
 * 
 * 2. Prefer using selectors over inline selections
 *    ✅ const user = useAppSelector(selectUser);
 *    ⚠️  const user = useAppSelector((state) => state.auth.user);
 *    
 *    Both work, but using named selectors is more maintainable. If you change
 *    your state structure, you only update the selector, not every component.
 * 
 * 3. Dispatch actions directly, don't create wrapper functions unless needed
 *    ✅ dispatch(loginSuccess(user));
 *    ⚠️  const handleLoginSuccess = (user) => dispatch(loginSuccess(user));
 *    
 *    The second version adds unnecessary indirection. Dispatch directly unless
 *    you need to do additional logic before or after dispatching.
 */