import { useId, useState } from 'react';
import { cn } from '../lib/cn';
import { useT } from '../session/useT';
import type { TranslationKey } from '../i18n';

const POINTS: TranslationKey[] = [
  'local.noBackend',
  'local.clientSide',
  'local.neverUploaded',
  'local.noTracking',
];

/**
 * "Nothing leaves your device" statement. The line carries the claim at a
 * glance; tapping it reveals the specifics.
 */
function LocalOnlyNote({ className }: { className?: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className={cn('flex max-w-sm flex-col items-center gap-3', className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="text-body-sm text-ink decoration-faint hover:decoration-ink min-h-11 cursor-pointer font-semibold underline underline-offset-4 sm:min-h-0"
      >
        {t('local.badge')}
      </button>
      {open && (
        <ul id={panelId} className="text-body-sm text-muted flex list-disc flex-col gap-1 pl-5 text-left">
          {POINTS.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** One-line local-only statement for the page footer. */
function LocalOnlyFooter() {
  const t = useT();
  return (
    <p className="text-caption text-muted max-w-md text-center text-balance">
      {t('local.footer')}{' '}
      <a
        href="https://github.com/jakaskerjanc/upn2revolut"
        target="_blank"
        rel="noreferrer"
        className="underline underline-offset-2"
      >
        {t('local.source')}
      </a>
    </p>
  );
}

export { LocalOnlyNote, LocalOnlyFooter };
