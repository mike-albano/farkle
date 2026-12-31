import { useEffect } from 'react';
import type { ThemeMode } from '../types';

export function useTheme(theme: ThemeMode, onExternalChange?: (next: ThemeMode) => void): void {
  useEffect(() => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute('content', theme === 'system' ? 'light dark' : theme);
    }

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
      themeColorMeta.setAttribute('content', isDark ? '#0d2219' : '#f4efe4');
    }
  }, [theme]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMedia = () => {
      if (theme !== 'system') return;
      const themeColorMeta = document.querySelector('meta[name="theme-color"]');
      if (themeColorMeta) {
        themeColorMeta.setAttribute('content', mq.matches ? '#0d2219' : '#f4efe4');
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key !== 'farkle-theme' || !onExternalChange) return;
      if (e.newValue === 'light' || e.newValue === 'dark') {
        onExternalChange(e.newValue);
      } else {
        onExternalChange('system');
      }
    };
    mq.addEventListener('change', handleMedia);
    window.addEventListener('storage', handleStorage);
    return () => {
      mq.removeEventListener('change', handleMedia);
      window.removeEventListener('storage', handleStorage);
    };
  }, [theme, onExternalChange]);
}
