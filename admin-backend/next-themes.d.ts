declare module "next-themes" {
    import React from "react";

    export interface ThemeProviderProps {
        children: React.ReactNode;
        attribute?: string;
        defaultTheme?: string;
        enableSystem?: boolean;
        disableTransitionOnChange?: boolean;
        storageKey?: string;
        themes?: string[];
    }

    export const ThemeProvider: React.FC<ThemeProviderProps>;
    export function useTheme(): {
        theme?: string;
        setTheme: (theme: string) => void;
        themes: string[];
    };
}