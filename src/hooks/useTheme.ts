/**
 * Hook para controlar el modo claro/oscuro.
 *
 * - Persiste la preferencia en localStorage.
 * - Aplica/elimina la clase `dark` en <html>.
 * - Detecta la preferencia del sistema como valor inicial.
 */
import { useState, useEffect } from 'react';

type Theme = 'light' | 'dark';

const STORAGE_KEY = 'biblio-theme';

function getInitialTheme(): Theme {
  try {
    const saved =
      (localStorage.getItem(STORAGE_KEY) as Theme | null) ??
      (localStorage.getItem('lexis-theme') as Theme | null);
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {}
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  return { theme, toggleTheme, isDark: theme === 'dark' };
}
