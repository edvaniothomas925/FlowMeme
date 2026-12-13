'use client';

import { useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>('light');

  useEffect(() => {
    const stored = window.localStorage.getItem('flowmeme-theme') as ThemeMode | null;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initial: ThemeMode = stored === 'dark' || stored === 'light'
      ? stored
      : prefersDark
      ? 'dark'
      : 'light';

    document.documentElement.classList.toggle('dark', initial === 'dark');
    queueMicrotask(() => {
      setTheme(initial);
    });
  }, []);

  const toggleTheme = () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    window.localStorage.setItem('flowmeme-theme', next);
    document.documentElement.classList.toggle('dark', next === 'dark');
  };

  return { theme, toggleTheme };
}
