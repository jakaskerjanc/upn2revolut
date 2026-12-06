import { LanguageToggle } from './LanguageToggle';
import { ThemeToggle } from './ThemeToggle';
import { useT } from '../session/useT';

/** Wordmark, theme and language controls — shared by both views. */
function AppHeader() {
  const t = useT();
  return (
    <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
      <span className="font-display text-heading-sm font-medium">{t('app.title')}</span>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <LanguageToggle />
      </div>
    </header>
  );
}

export { AppHeader };
