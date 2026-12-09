import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

/**
 * A numbered instruction list. Each item hangs its text off the number so a
 * wrapped line lines up under the words, not under the digit.
 */
function StepList({ children, className }: { children: ReactNode; className?: string }) {
  return <ol className={cn('flex w-full flex-col', className)}>{children}</ol>;
}

interface StepItemProps {
  number: number;
  /** The instruction itself, set beside the number. */
  title: ReactNode;
  /** Supporting copy under the title, inside the same hanging indent. */
  body?: ReactNode;
  /** Buttons or pictures below the text, spanning the full column. */
  children?: ReactNode;
  /** Keep `children` inside the hanging indent instead of full width. */
  indentChildren?: boolean;
  className?: string;
}

function StepItem({ number, title, body, children, indentChildren = false, className }: StepItemProps) {
  return (
    <li className={cn('border-line grid grid-cols-[1.25rem_1fr] gap-x-2 gap-y-3 border-t py-4', className)}>
      <span className="text-muted font-medium tabular-nums">{number}</span>
      <div className="flex flex-col gap-1">
        <div>{title}</div>
        {body && <p className="text-body-sm text-muted">{body}</p>}
      </div>
      {children && (
        <div className={cn('flex flex-col gap-3', indentChildren ? 'col-start-2' : 'col-span-2')}>{children}</div>
      )}
    </li>
  );
}

export { StepItem, StepList };
