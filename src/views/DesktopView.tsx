import { useEffect, useRef, useState } from 'react';
import { Button } from '../components/ui/button';
import { HowItWorks } from '../components/HowItWorks';
import { LocalOnlyNote } from '../components/LocalOnly';
import { PaymentLine } from '../components/PaymentSummary';
import { QrCode } from '../components/QrCode';
import { Screen, ScreenTitle } from '../components/Screen';
import { BILL_FILE_ACCEPT, isBillFile } from '../session/bill-file';
import { resolveRevolutLink } from '../session/revolut';
import { currentPayment, resetPayments, useAppState } from '../session/store';
import { useBillUpload } from '../session/useBillUpload';
import { useT } from '../session/useT';
import type { TranslationKey } from '../i18n';
import revolutScannerPay from '../assets/guide/revolut-scanner-pay.webp';

const STEPS = ['step.bill', 'step.pay'] as const satisfies readonly TranslationKey[];

/** Strip the `?device=` override so the phone opens the page cleanly. */
function appUrl(): string {
  const url = new URL(window.location.href);
  url.searchParams.delete('device');
  return url.toString();
}

/** First image or PDF in a list of files, or undefined. */
function firstBillFile(files: Iterable<File>): File | undefined {
  return Array.from(files).find(isBillFile);
}

/** The bill is on paper or on the phone: hand off to the phone, which can do the whole flow. */
function HandOffScreen({ onBack }: { onBack: () => void }) {
  const t = useT();
  const url = appUrl();
  return (
    <Screen steps={STEPS} activeIndex={0}>
      <ScreenTitle hint={t('desktop.handoffHint')}>{t('desktop.handoffTitle')}</ScreenTitle>
      <QrCode value={url} size={200} label={t('desktop.handoffTitle')} className="w-60" />
      <p className="text-body-sm text-muted break-all text-center">{url.replace(/^https?:\/\//, '')}</p>
      <Button variant="soft" onClick={onBack}>
        {t('common.back')}
      </Button>
    </Screen>
  );
}

function DesktopView() {
  const state = useAppState();
  const t = useT();
  const sent = currentPayment(state);
  const { busy, error, upload } = useBillUpload();
  const [handOff, setHandOff] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Pasting a copied UPN QR is the fastest desktop path, so listen for an image
  // (or a copied PDF file) paste anywhere while the input screen is showing.
  useEffect(() => {
    if (sent || handOff) return;
    function onPaste(event: ClipboardEvent): void {
      const files = Array.from(event.clipboardData?.items ?? []).flatMap((item) => {
        const file = item.kind === 'file' ? item.getAsFile() : null;
        return file ? [file] : [];
      });
      const file = firstBillFile(files);
      if (file) void upload(file);
    }
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [sent, handOff, upload]);

  if (sent) {
    const revolutLink = resolveRevolutLink(import.meta.env.VITE_REVOLUT_DEEPLINK);
    return (
      <Screen steps={STEPS} activeIndex={1}>
        <ScreenTitle>{t('desktop.payTitle')}</ScreenTitle>
        <PaymentLine payment={sent.payment} />
        <div className="flex flex-col items-center gap-10 sm:flex-row sm:items-start">
          <QrCode value={sent.epc} size={260} label={t('desktop.epcQrLabel')} className="w-72 sm:sticky sm:top-8" />
          <ol className="flex w-full max-w-xs flex-col">
            <li className="border-line flex flex-col gap-3 border-t py-4 first:border-t-0 first:pt-0">
              <p>
                <span className="text-faint mr-2 font-medium tabular-nums">1</span>
                {t('desktop.pay1')}
              </p>
              {/* Kept small and boxed off so Revolut's scanner, pointed at the
                  big EPC code in step 3, doesn't pick this one up instead.
                  The R mark and caption tell the two codes apart at a glance. */}
              <figure className="flex w-36 flex-col items-center gap-2">
                <QrCode
                  value={revolutLink}
                  size={120}
                  mark="R"
                  label={t('desktop.revolutQrLabel')}
                  className="w-full p-2"
                />
                <figcaption className="text-body-sm text-muted">{t('desktop.revolutQrCaption')}</figcaption>
              </figure>
            </li>
            <li className="border-line flex flex-col gap-3 border-t py-4">
              <p>
                <span className="text-faint mr-2 font-medium tabular-nums">2</span>
                {t('desktop.pay2')}
              </p>
              <img
                src={revolutScannerPay}
                alt=""
                className="rounded-field w-full bg-black"
                loading="lazy"
              />
            </li>
            <li className="border-line border-t py-4">
              <span className="text-faint mr-2 font-medium tabular-nums">3</span>
              {t('desktop.pay3')}
            </li>
          </ol>
        </div>
        <Button variant="outline" onClick={resetPayments}>
          {t('desktop.convertAnother')}
        </Button>
      </Screen>
    );
  }

  if (handOff) return <HandOffScreen onBack={() => setHandOff(false)} />;

  return (
    <Screen steps={STEPS} activeIndex={0}>
      <ScreenTitle hint={t('desktop.uploadInstruction')}>{t('desktop.uploadTitle')}</ScreenTitle>
      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const file = firstBillFile(event.dataTransfer.files);
          if (file) void upload(file);
        }}
        className="rounded-card border-line bg-surface flex w-[min(88vw,30rem)] flex-col items-center gap-4 border border-dashed p-10"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={BILL_FILE_ACCEPT}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
            event.target.value = '';
          }}
        />
        <Button size="lg" onClick={() => fileInputRef.current?.click()} disabled={busy}>
          {t('desktop.uploadButton')}
        </Button>
        <p className="text-body-sm text-center text-muted">
          {busy ? t('desktop.decoding') : t('desktop.uploadHint')}
        </p>
        {error && <p className="text-body-sm text-center text-danger">{t(error)}</p>}
      </div>
      <p className="text-body-md text-muted text-center">
        {t('desktop.paperBill')}{' '}
        <button
          type="button"
          onClick={() => setHandOff(true)}
          className="text-ink cursor-pointer font-semibold underline underline-offset-4"
        >
          {t('desktop.usePhone')}
        </button>
      </p>
      <LocalOnlyNote />
      <HowItWorks device="desktop" className="mt-8 max-w-3xl" />
    </Screen>
  );
}

export { DesktopView };
