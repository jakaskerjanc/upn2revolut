import { cn } from '../lib/cn';
import { useT } from '../session/useT';
import type { TranslationKey } from '../i18n';
import { screenshotUrl, type ScreenshotName } from './screenshots';

interface Step {
  title: TranslationKey;
  body: TranslationKey;
  screenshot: ScreenshotName;
}

const FIRST_STEP: Record<'phone' | 'desktop', Step> = {
  phone: { title: 'how.scanTitle', body: 'how.scanBody', screenshot: 'scan-phone' },
  desktop: { title: 'how.uploadTitle', body: 'how.uploadBody', screenshot: 'upload-desktop' },
};

const REST: Step[] = [
  { title: 'how.convertTitle', body: 'how.convertBody', screenshot: 'result' },
  { title: 'how.importTitle', body: 'how.importBody', screenshot: 'import-revolut' },
];

interface HowItWorksProps {
  /** Which first step to lead with: camera scan or image upload. */
  device: 'phone' | 'desktop';
  className?: string;
}

/** The scan → convert → import flow, set as a plain numbered list. */
function HowItWorks({ device, className }: HowItWorksProps) {
  const t = useT();
  const steps = [FIRST_STEP[device], ...REST];

  return (
    <section aria-labelledby="how-it-works" className={cn('flex w-full flex-col gap-6 text-left', className)}>
      <h2 id="how-it-works" className="font-display text-heading-md font-medium">
        {t('how.title')}
      </h2>
      <ol className="grid gap-x-8 sm:grid-cols-3">
        {steps.map((step, index) => {
          const src = screenshotUrl(step.screenshot);
          return (
            <li key={step.title} className="border-line flex flex-col gap-2 border-t py-5">
              {src && (
                <img
                  src={src}
                  alt={t(step.title)}
                  loading="lazy"
                  className="rounded-field bg-surface-soft mb-3 aspect-[3/4] w-full object-cover object-top"
                />
              )}
              <p className="font-display text-heading-sm font-medium">
                <span className="text-faint mr-2 tabular-nums">{index + 1}</span>
                {t(step.title)}
              </p>
              <p className="text-body-sm text-muted">{t(step.body)}</p>
            </li>
          );
        })}
      </ol>
      <p className="text-body-sm text-muted">
        {t(device === 'phone' ? 'how.extrasPhone' : 'how.extrasDesktop')}
      </p>
    </section>
  );
}

export { HowItWorks };
