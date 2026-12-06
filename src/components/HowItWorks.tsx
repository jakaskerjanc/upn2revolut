import { cn } from '../lib/cn';
import { useT } from '../session/useT';
import type { TranslationKey } from '../i18n';

const STEPS: Record<'phone' | 'desktop', Array<[TranslationKey, TranslationKey]>> = {
  phone: [
    ['how.phone1Title', 'how.phone1Body'],
    ['how.phone2Title', 'how.phone2Body'],
    ['how.phone3Title', 'how.phone3Body'],
  ],
  desktop: [
    ['how.desktop1Title', 'how.desktop1Body'],
    ['how.desktop2Title', 'how.desktop2Body'],
    ['how.desktop3Title', 'how.desktop3Body'],
  ],
};

interface HowItWorksProps {
  device: 'phone' | 'desktop';
  className?: string;
}

/** The whole flow at a glance, set as a plain numbered list. Start screens only. */
function HowItWorks({ device, className }: HowItWorksProps) {
  const t = useT();

  return (
    <section aria-labelledby="how-it-works" className={cn('flex w-full flex-col gap-4 text-left', className)}>
      <h2 id="how-it-works" className="font-display text-heading-sm font-medium">
        {t('how.title')}
      </h2>
      <ol className="grid gap-x-8 sm:grid-cols-3">
        {STEPS[device].map(([title, body], index) => (
          <li key={title} className="border-line flex flex-col gap-1 border-t py-4">
            <p className="font-medium">
              <span className="text-faint mr-2 tabular-nums">{index + 1}</span>
              {t(title)}
            </p>
            <p className="text-body-sm text-muted">{t(body)}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export { HowItWorks };
