import { useEffect, useRef, useState } from 'react';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { AppHeader } from '../components/AppHeader';
import { HowItWorks } from '../components/HowItWorks';
import { LocalOnlyNote, LocalOnlyFooter } from '../components/LocalOnly';
import { PaymentSummary } from '../components/PaymentSummary';
import { QrCode } from '../components/QrCode';
import { StepStatus } from '../components/StepStatus';
import { cn } from '../lib/cn';
import { BILL_FILE_ACCEPT, isBillFile } from '../session/bill-file';
import { resolveRevolutLink } from '../session/revolut';
import { currentPayment, resetPayments, useAppState } from '../session/store';
import { useBillUpload } from '../session/useBillUpload';
import { useT } from '../session/useT';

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

function DesktopView() {
  const state = useAppState();
  const t = useT();
  const sent = currentPayment(state);
  const { busy, error, upload } = useBillUpload();
  const [showLaunchQr, setShowLaunchQr] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Pasting a copied UPN QR is the fastest desktop path, so listen for an image
  // (or a copied PDF file) paste anywhere while the input screen is showing.
  useEffect(() => {
    if (sent) return;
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
  }, [sent, upload]);

  if (sent) {
    const revolutLink = resolveRevolutLink(
      window.location.search,
      import.meta.env.VITE_REVOLUT_DEEPLINK,
    );
    return (
      <div className="bg-canvas flex min-h-dvh flex-col">
        <AppHeader />
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-6 px-5 pb-16 sm:px-8">
          <Badge>{t('phone.ready')}</Badge>
          <QrCode value={sent.epc} size={240} label={t('desktop.epcQrLabel')} />
          <p className="font-display text-heading-md max-w-sm text-center font-medium text-balance">
            {t('desktop.resultInstruction')}
          </p>
          <div className="flex max-w-sm flex-col items-center gap-3">
            <Button
              variant="soft"
              size="sm"
              aria-expanded={showLaunchQr}
              aria-controls="revolut-launch-qr"
              onClick={() => setShowLaunchQr((open) => !open)}
            >
              {t('desktop.revolutHelpToggle')}
              <svg
                aria-hidden
                viewBox="0 0 16 16"
                className={cn('transition-transform', showLaunchQr && 'rotate-180')}
              >
                <path
                  d="m4 6 4 4 4-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Button>
            {showLaunchQr && (
              <div id="revolut-launch-qr" className="flex flex-col items-center gap-3">
                <QrCode value={revolutLink} size={150} label={t('desktop.revolutQrLabel')} />
                <p className="text-body-sm text-center text-muted">{t('desktop.revolutHelpCaption')}</p>
              </div>
            )}
          </div>
          <Card className="w-full max-w-sm">
            <CardContent>
              <PaymentSummary payment={sent.payment} />
            </CardContent>
          </Card>
          <Button
            variant="outline"
            onClick={() => {
              setShowLaunchQr(false);
              resetPayments();
            }}
          >
            {t('desktop.convertAnother')}
          </Button>
        </main>
        <footer className="flex flex-col items-center gap-3 px-5 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-8">
          <StepStatus activeIndex={1} />
          <LocalOnlyFooter />
        </footer>
      </div>
    );
  }

  return (
    <div className="bg-canvas flex min-h-dvh flex-col">
      <AppHeader />
      <main className="mx-auto grid w-full max-w-5xl flex-1 gap-12 px-5 pb-16 sm:px-8 lg:grid-cols-2 lg:items-center content-center">
        <section className="flex flex-col items-center gap-5 text-center lg:items-start lg:text-left">
          <h1 className="font-display text-display-md lg:text-display-lg font-medium text-balance">
            {t('desktop.uploadTitle')}
          </h1>
          <p className="text-body-lg max-w-md text-muted">{t('desktop.uploadInstruction')}</p>
          <div
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const file = firstBillFile(event.dataTransfer.files);
              if (file) void upload(file);
            }}
            className="rounded-card border-line bg-surface flex w-[min(88vw,26rem)] flex-col items-center gap-4 border border-dashed p-8"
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
          <LocalOnlyNote className="lg:items-start" />
        </section>
        <aside className="flex flex-col items-center gap-3">
          <p className="text-body-sm text-muted">{t('desktop.orPhoneTitle')}</p>
          <QrCode value={appUrl()} size={150} label={t('desktop.qrLabel')} />
          <p className="text-body-sm max-w-sm text-center text-muted">{t('desktop.qrHint')}</p>
        </aside>
        <HowItWorks device="desktop" className="lg:col-span-2" />
      </main>
      <footer className="flex flex-col items-center gap-3 px-5 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-8">
        <StepStatus activeIndex={0} />
        <LocalOnlyFooter />
      </footer>
    </div>
  );
}

export { DesktopView };
