import { Moon, Sun } from 'lucide-react';
import { setTheme, useAppState } from '../session/store';
import { useT } from '../session/useT';

/** Flips light/dark. Until it is used, the theme follows the system setting. */
function ThemeToggle() {
  const { theme } = useAppState();
  const t = useT();
  const next = theme === 'dark' ? 'light' : 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={t(next === 'dark' ? 'theme.toDark' : 'theme.toLight')}
      title={t(next === 'dark' ? 'theme.toDark' : 'theme.toLight')}
      className="bg-surface-soft text-ink hover:bg-line flex size-11 cursor-pointer items-center justify-center rounded-full transition-colors sm:size-9"
    >
      {theme === 'dark' ? <Sun aria-hidden className="size-4" /> : <Moon aria-hidden className="size-4" />}
    </button>
  );
}

export { ThemeToggle };
