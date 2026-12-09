import { cn } from '../lib/cn';
import { useT } from '../session/useT';
import type { TranslationKey } from '../i18n';
import { StepItem } from './StepList';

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
          <StepItem
            key={title}
            number={index + 1}
            title={<span className="font-medium">{t(title)}</span>}
            body={t(body)}
          />
        ))}
      </ol>
    </section>
  );
}

export { HowItWorks };
