
'use client';

import React, { createContext, useContext, useEffect, useState, useMemo, ReactNode } from 'react';
import { getLocalStorageItem, setLocalStorageItem } from '@/lib/safe-local-storage';

type Theme = 'dark' | 'light' | 'theme-ocean' | 'theme-forest' | 'theme-sunset' | 'theme-matrix' | 'theme-cyber' | 'theme-hot-lava' | 'theme-vintage-book';

interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
}

interface ThemeProviderState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const initialState: ThemeProviderState = {
  theme: 'dark',
  setTheme: () => null,
};

const ThemeProviderContext = createContext<ThemeProviderState>(initialState);

export function ThemeProvider({
  children,
  defaultTheme = 'dark',
  storageKey = 'vite-ui-theme',
  ...props
}: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(defaultTheme);

  useEffect(() => {
    // On mount, read the theme from storage and set it.
    // This effect runs only on the client, avoiding server/client mismatch.
    const storedTheme = getLocalStorageItem(storageKey) as Theme | null;
    if (storedTheme) {
        setTheme(storedTheme);
    }
  }, [storageKey]);

  useEffect(() => {
    const root = window.document.documentElement;
    
    // Clean up all possible theme classes
    root.classList.remove('light', 'dark', 'theme-ocean', 'theme-forest', 'theme-sunset', 'theme-matrix', 'theme-cyber', 'theme-hot-lava', 'theme-vintage-book');
    
    if (theme) {
       root.classList.add(theme);
    }
  }, [theme]);

  const value = useMemo(() => ({
    theme,
    setTheme: (newTheme: Theme) => {
      setLocalStorageItem(storageKey, newTheme);
      setTheme(newTheme);
    },
  }), [theme, storageKey]);

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
