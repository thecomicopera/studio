
'use client';

import React, { createContext, useContext, useEffect, useState, useMemo, ReactNode } from 'react';
import { getLocalStorageItem, setLocalStorageItem } from '@/lib/safe-local-storage';
import { themes, type Theme } from '@/lib/themes';

type ThemeName = Theme['name'];

interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: ThemeName;
  storageKey?: string;
}

interface ThemeProviderState {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
}

const initialState: ThemeProviderState = {
  theme: 'future-forest',
  setTheme: () => null,
};

const ThemeProviderContext = createContext<ThemeProviderState>(initialState);

export function ThemeProvider({
  children,
  defaultTheme = 'future-forest',
  storageKey = 'vite-ui-theme',
  ...props
}: ThemeProviderProps) {
  const [theme, setTheme] = useState<ThemeName>(defaultTheme);

  useEffect(() => {
    const storedTheme = getLocalStorageItem(storageKey) as ThemeName | null;
    if (storedTheme) {
        setTheme(storedTheme);
    }
  }, [storageKey]);

  const themeConfig = useMemo(() => themes.find(t => t.name === theme), [theme]);

  useEffect(() => {
    const root = window.document.documentElement;
    
    // Remove all possible theme classes
    themes.forEach(t => root.classList.remove(t.name));
    
    if (theme) {
       root.classList.add(theme);
    }
  }, [theme]);

  const value = useMemo(() => ({
    theme,
    setTheme: (newTheme: ThemeName) => {
      setLocalStorageItem(storageKey, newTheme);
      setTheme(newTheme);
    },
  }), [theme, storageKey]);

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
       {themeConfig && (
         <style
          dangerouslySetInnerHTML={{
            __html: `
              :root {
                ${Object.entries(themeConfig.light)
                  .map(([key, value]) => `--${key}: ${value};`)
                  .join('\n')}
              }
              .dark {
                 ${Object.entries(themeConfig.dark)
                  .map(([key, value]) => `--${key}: ${value};`)
                  .join('\n')}
              }
            `,
          }}
        />
       )}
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
