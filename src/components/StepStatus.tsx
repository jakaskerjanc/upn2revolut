import { cn } from '../lib/cn';
import { useT } from '../session/useT';
import type { TranslationKey } from '../i18n';

interface StepStatusProps {
  steps: readonly TranslationKey[];
  activeIndex: number;
}

/** Where the user is in the flow: the phone's Bill → Save → Pay, desktop's Bill → Pay. */
function StepStatus({ steps, activeIndex }: StepStatusProps) {
  const t = useT();
  const labels = steps.map((key) => t(key));

  return (
    <ol aria-label={labels.join(' → ')} className="flex w-fit items-center gap-2">
      {labels.map((label, index) => {
        const active = index === activeIndex;
        const done = index < activeIndex;
        return (
          <li key={label} className="flex items-center gap-2">
            {index > 0 && <span aria-hidden className="bg-line h-px w-5" />}
            <span
              aria-hidden
              className={cn(
                'size-2 shrink-0 rounded-full',
                active || done ? 'bg-ink' : 'border-faint border',
              )}
            />
            <span
              aria-current={active ? 'step' : undefined}
              className={cn('text-caption', active ? 'text-ink font-semibold' : 'text-muted')}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export { StepStatus };
