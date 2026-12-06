export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'upn2revolut.theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

/** The user's explicit choice, or null to follow the system. */
export function loadThemeChoice(): Theme | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Private mode or blocked storage: follow the system.
  }
  return null;
}

export function saveThemeChoice(theme: Theme): void {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Persisting the choice is a convenience, not a requirement.
  }
}

/** A saved choice wins; otherwise follow the system. Mirrored by the inline script in index.html. */
export function resolveTheme(choice: Theme | null, systemDark: boolean): Theme {
  return choice ?? (systemDark ? 'dark' : 'light');
}

export function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(DARK_QUERY).matches;
}

/** Follow system changes, but only while the user hasn't picked a theme. */
export function watchSystemTheme(onChange: (theme: Theme) => void): () => void {
  const query = window.matchMedia(DARK_QUERY);
  const listener = (event: MediaQueryListEvent): void => {
    if (loadThemeChoice() === null) onChange(event.matches ? 'dark' : 'light');
  };
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
}
