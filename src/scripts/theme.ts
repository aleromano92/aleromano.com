export type Theme = 'light' | 'dark';

export const THEME_KEY = 'theme';
export const THEME_CHANGE_EVENT = 'themechange';

export function resolveTheme(attribute: string | null, prefersDark: boolean): Theme {
  if (attribute === 'dark' || attribute === 'light') return attribute;
  return prefersDark ? 'dark' : 'light';
}

export function otherTheme(theme: Theme): Theme {
  return theme === 'dark' ? 'light' : 'dark';
}

export function currentTheme(): Theme {
  return resolveTheme(
    document.documentElement.getAttribute('data-theme'),
    window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
}

export function onThemeChange(listener: () => void): void {
  document.addEventListener(THEME_CHANGE_EVENT, listener);
}
