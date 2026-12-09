import { ChevronDown } from 'lucide-react';
import { formatEuros, type Payment } from '../core/payment';
import { useT } from '../session/useT';
import type { TranslationKey } from '../i18n';

interface PaymentSummaryProps {
  payment: Payment;
}

function initial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?';
}

/** Revolut transaction-detail rows: avatar + recipient, then label/value pairs. */
function PaymentSummary({ payment }: PaymentSummaryProps) {
  const t = useT();

  const rows: Array<[TranslationKey, string]> = [
    ['payment.iban', payment.iban],
    ['payment.amount', `EUR ${formatEuros(payment.amountCents)}`],
    ['payment.reference', payment.reference],
    ['payment.remittance', payment.remittance],
    ['payment.purpose', payment.purposeCode],
  ];

  return (
    <div className="flex flex-col gap-4">
      {payment.name.trim().length > 0 && (
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="bg-surface-soft font-caps flex size-11 shrink-0 items-center justify-center rounded-full text-heading-sm font-medium"
          >
            {initial(payment.name)}
          </span>
          <p className="font-display text-heading-sm font-medium">{payment.name}</p>
        </div>
      )}
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[auto_1fr]">
        {rows
          .filter(([, value]) => value.trim().length > 0)
          .map(([key, value]) => (
            <div key={key} className="contents">
              <dt className="text-body-sm text-muted">{t(key)}</dt>
              <dd className="text-body-sm tabular-nums break-words">{value}</dd>
            </div>
          ))}
      </dl>
    </div>
  );
}

/**
 * Recipient and amount on one line: enough to confirm it is the right bill
 * without a wall of fields. The full summary sits behind "Details".
 */
function PaymentLine({ payment }: PaymentSummaryProps) {
  const t = useT();
  return (
    <details className="group w-full max-w-sm text-center">
      <summary className="text-body-md cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <span className="font-semibold">{payment.name.trim() || payment.iban}</span>
        {/* The separator travels with the amount so a wrap never strands it. */}
        <span className="whitespace-nowrap">
          <span className="text-muted"> · </span>
          <span className="tabular-nums">EUR {formatEuros(payment.amountCents)}</span>
        </span>
        <span className="text-body-sm text-muted group-hover:text-ink ml-2 inline-flex items-center gap-0.5 whitespace-nowrap transition-colors">
          <span className="underline underline-offset-4">{t('payment.details')}</span>
          <ChevronDown aria-hidden className="size-4 transition-transform duration-200 group-open:rotate-180" />
        </span>
      </summary>
      <div className="rounded-card border-card-line bg-surface mt-4 border p-5 text-left sm:p-6">
        <PaymentSummary payment={payment} />
      </div>
    </details>
  );
}

export { PaymentLine, PaymentSummary };
