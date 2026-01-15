// "use client";

import type { Metadata } from "next";
import "./globals.css";

// import { useEffect } from "react";
import { AppProviders } from "@/providers/RtkRQProvider";
import { Toaster } from "sonner";
// import { useAppDispatch, useAppSelector } from '@/store/hooks';
// import { loginSuccess, selectIsAuthenticated } from '@/store/slices/authSlice';
// import { authService } from '@/services/auth';


export const metadata: Metadata = {
  robots: 'noindex, nofollow', // Blocks indexing and link following[citation:6]
  // other metadata...
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <AppProviders>
          <Toaster position="top-right" richColors />
          {children}
        </AppProviders>
      </body>
    </html>
  );
}


// function AuthInitializer({ children }: { children: React.ReactNode }) {
//     const dispatch = useAppDispatch();
//     const isAuthenticated = useAppSelector(selectIsAuthenticated);

//     useEffect(() => {
//         // Check if user is authenticated on mount
//         const initAuth = async () => {
//             if (!isAuthenticated) {
//                 try {
//                     const user = await authService.getCurrentUser();
//                     dispatch(loginSuccess(user));
//                 } catch (error) {
//                     // User not authenticated, do nothing
//                     toast.error(`${error}` || "Not Authenticated")
//                     console.log('Not authenticated');
//                 }
//             }
//         };

//         initAuth();
//     }, [dispatch, isAuthenticated]);

//     return <>{children}</>;
// }


// export default function RootLayout({ children }: { children: React.ReactNode }) {
//     return (
//         <html lang="en">
//             <body>
//                 <AppProviders>
//                     <AuthInitializer>
//                       <Toaster position="top-right" richColors />
//                         {children}
//                     </AuthInitializer>
//                 </AppProviders>
//             </body>
//         </html>
//     );
// }

