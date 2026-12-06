import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import type { TranslationKey } from '../i18n';
import { AppHeader } from './AppHeader';
import { LocalOnlyFooter } from './LocalOnly';
import { StepStatus } from './StepStatus';

interface ScreenProps {
  steps: readonly TranslationKey[];
  activeIndex: number;
  children: ReactNode;
  className?: string;
}

/**
 * Every screen has the same frame: header, the step it is on, one centred
 * column of content, and the local-only footer line.
 */
function Screen({ steps, activeIndex, children, className }: ScreenProps) {
  return (
    <div className="bg-canvas flex min-h-dvh flex-col">
      <AppHeader />
      <div className="flex justify-center px-5 pt-2 sm:px-8">
        <StepStatus steps={steps} activeIndex={activeIndex} />
      </div>
      <main
        className={cn(
          'mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-6 px-5 py-10 sm:px-8',
          className,
        )}
      >
        {children}
      </main>
      <footer className="flex justify-center px-5 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-8">
        <LocalOnlyFooter />
      </footer>
    </div>
  );
}

/** The one instruction a screen is about. */
function ScreenTitle({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="flex max-w-md flex-col items-center gap-2 text-center">
      <h1 className="font-display text-heading-lg font-medium text-balance">{children}</h1>
      {hint && <p className="text-body-md text-muted text-balance">{hint}</p>}
    </div>
  );
}

export { Screen, ScreenTitle };
