import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { HowItWorks } from '../components/HowItWorks';
import { LocalOnlyNote } from '../components/LocalOnly';
import { PaymentLine } from '../components/PaymentSummary';
import { QrCode } from '../components/QrCode';
import { Screen, ScreenTitle } from '../components/Screen';
import { StepItem, StepList } from '../components/StepList';
import { cn } from '../lib/cn';
import { dataUrlToBlob, qrFileName, qrPngDataUrl } from '../core/qr-image';
import { BILL_FILE_ACCEPT } from '../session/bill-file';
import { attachScanner, scanAnother, toggleZoom } from '../session/phone-session';
import { saveQrImage } from '../session/save';
import { openRevolut, REVOLUT_LINK } from '../session/revolut';
import { currentPayment, setNotice, useAppState, type CameraError, type SentPayment } from '../session/store';
import { useBillUpload, type BillUpload } from '../session/useBillUpload';
import { useT } from '../session/useT';
import type { TranslationKey } from '../i18n';
import revolutScanner from '../assets/guide/revolut-scanner.webp';
import revolutGallery from '../assets/guide/revolut-gallery.webp';

const STEPS = ['step.bill', 'step.save', 'step.pay'] as const satisfies readonly TranslationKey[];

const CAMERA_ERROR_KEYS: Record<CameraError, TranslationKey> = {
  denied: 'phone.cameraDenied',
  'not-found': 'phone.cameraNotFound',
  'insecure-context': 'phone.cameraInsecure',
  unknown: 'phone.cameraDenied',
};

/**
 * A hidden file input plus a way to open it. No `capture` attribute: that
 * would force the camera and hide Files/Photos, which is where an e-bill is.
 */
function useFilePicker(bill: BillUpload) {
  const inputRef = useRef<HTMLInputElement>(null);
  const input = (
    <input
      ref={inputRef}
      type="file"
      accept={BILL_FILE_ACCEPT}
      className="hidden"
      onChange={(event) => {
        const file = event.target.files?.[0];
        if (file) void bill.upload(file);
        event.target.value = '';
      }}
    />
  );
  return { input, open: () => inputRef.current?.click() };
}

function UploadError({ bill }: { bill: BillUpload }) {
  const t = useT();
  if (!bill.error) return null;
  return <p role="alert" className="text-body-sm max-w-sm text-center text-danger">{t(bill.error)}</p>;
}

/** Step 1, before choosing: where is the bill? */
function StartScreen({ onScan, bill }: { onScan: () => void; bill: BillUpload }) {
  const t = useT();
  const picker = useFilePicker(bill);
  return (
    <Screen steps={STEPS} activeIndex={0}>
      <ScreenTitle hint={t('phone.startHint')}>{t('phone.startTitle')}</ScreenTitle>
      <div className="flex w-full max-w-sm flex-col gap-3">
        {picker.input}
        <Button size="lg" onClick={onScan}>
          {t('phone.paperBill')}
        </Button>
        <Button size="lg" variant="outline" onClick={picker.open} disabled={bill.busy}>
          {bill.busy ? t('desktop.decoding') : t('phone.fileBill')}
        </Button>
        <p className="text-body-sm text-muted text-center">{t('phone.fileBillHint')}</p>
      </div>
      <UploadError bill={bill} />
      <LocalOnlyNote />
      <HowItWorks device="phone" className="mt-6 max-w-sm" />
    </Screen>
  );
}

/** Step 1, camera chosen. */
function CameraScreen({ onBack, bill }: { onBack: () => void; bill: BillUpload }) {
  const state = useAppState();
  const t = useT();
  const picker = useFilePicker(bill);
  const videoRef = useCallback((element: HTMLVideoElement | null) => {
    attachScanner(element);
  }, []);

  if (state.cameraError) {
    return (
      <Screen steps={STEPS} activeIndex={0}>
        <ScreenTitle hint={t('phone.cameraDeniedHelp')}>
          {t(CAMERA_ERROR_KEYS[state.cameraError])}
        </ScreenTitle>
        <div className="flex w-full max-w-sm flex-col gap-3">
          {picker.input}
          <Button size="lg" onClick={() => window.location.reload()}>
            {t('phone.cameraRetry')}
          </Button>
          <Button size="lg" variant="outline" onClick={picker.open} disabled={bill.busy}>
            {bill.busy ? t('desktop.decoding') : t('phone.fileBill')}
          </Button>
        </div>
        <UploadError bill={bill} />
        <Button variant="soft" onClick={onBack}>
          {t('common.back')}
        </Button>
      </Screen>
    );
  }

  return (
    <Screen steps={STEPS} activeIndex={0}>
      <ScreenTitle hint={t('phone.scanHint')}>{t('phone.scanTitle')}</ScreenTitle>
      <div className="relative">
        <video
          ref={videoRef}
          playsInline
          muted
          aria-label={t('phone.scanTitle')}
          className="rounded-card block w-[min(88vw,26rem)] bg-black object-cover"
        />
        {state.cameraZoom !== 'unavailable' && (
          // Fixed light-on-dark like a camera app: it sits on the live feed, not the page.
          <button
            type="button"
            onClick={toggleZoom}
            aria-pressed={state.cameraZoom === 'on'}
            aria-label={t('phone.zoomLabel')}
            className={cn(
              'text-body-sm absolute bottom-3 left-1/2 flex size-11 -translate-x-1/2 items-center justify-center rounded-full font-medium backdrop-blur transition-colors',
              state.cameraZoom === 'on' ? 'bg-white text-black' : 'bg-black/55 text-white',
            )}
          >
            2×
          </button>
        )}
      </div>
      <Button variant="soft" onClick={onBack}>
        {t('common.back')}
      </Button>
    </Screen>
  );
}

/** Step 2: get the converted code into the photo gallery. */
function SaveScreen({
  sent,
  onSaved,
  onAnother,
}: {
  sent: SentPayment;
  onSaved: () => void;
  onAnother: () => void;
}) {
  const t = useT();

  const onSave = useCallback(async () => {
    try {
      // Must run straight off the tap: iOS blocks share()/download otherwise.
      const blob = dataUrlToBlob(await qrPngDataUrl(sent.epc));
      await saveQrImage(blob, qrFileName(sent.payment));
      onSaved();
    } catch (error) {
      // A cancelled share sheet is not a failure; anything else is.
      if ((error as { name?: string })?.name === 'AbortError') return;
      setNotice('error.saveFailed');
    }
  }, [sent, onSaved]);

  return (
    <Screen steps={STEPS} activeIndex={1}>
      <ScreenTitle hint={t('phone.saveHint')}>{t('phone.saveTitle')}</ScreenTitle>
      <PaymentLine payment={sent.payment} />
      <QrCode value={sent.epc} size={200} label={t('phone.saveTitle')} className="w-[min(60vw,15rem)]" />
      <div className="flex w-full max-w-sm flex-col gap-3">
        <Button size="lg" onClick={onSave}>
          {t('phone.saveButton')}
        </Button>
        <Button variant="soft" onClick={onSaved}>
          {t('phone.alreadySaved')}
        </Button>
      </div>
      <p className="text-body-sm max-w-sm text-center text-muted">{t('phone.saveHelp')}</p>
      <button type="button" onClick={onAnother} className="text-body-sm text-muted cursor-pointer underline underline-offset-4">
        {t('common.startOver')}
      </button>
    </Screen>
  );
}

/** Step 3: walk through Revolut's scanner → Upload → Gallery. */
function PayScreen({ onBack, onAnother }: { onBack: () => void; onAnother: () => void }) {
  const t = useT();
  const [revolutFailed, setRevolutFailed] = useState(false);

  const onOpenRevolut = useCallback(() => {
    setRevolutFailed(false);
    openRevolut(REVOLUT_LINK, () => setRevolutFailed(true));
  }, []);

  const guide: Array<{ text: TranslationKey; image?: { src: string; width: number; height: number } }> = [
    { text: 'phone.pay1' },
    { text: 'phone.pay2', image: { src: revolutScanner, width: 560, height: 360 } },
    { text: 'phone.pay3', image: { src: revolutGallery, width: 560, height: 429 } },
  ];

  return (
    <Screen steps={STEPS} activeIndex={2}>
      <ScreenTitle>{t('phone.payTitle')}</ScreenTitle>
      <StepList className="max-w-sm">
        {guide.map(({ text, image }, index) => (
          <StepItem
            key={text}
            number={index + 1}
            title={t(text)}
            body={index === 0 && revolutFailed ? t('phone.revolutFailed') : undefined}
          >
            {index === 0 && !revolutFailed && (
              <Button size="lg" onClick={onOpenRevolut}>
                {t('phone.openRevolut')}
              </Button>
            )}
            {image && (
              // Sized up front so the lazy load doesn't shove the list down.
              <img
                src={image.src}
                width={image.width}
                height={image.height}
                alt=""
                className="rounded-field h-auto w-full bg-black"
                loading="lazy"
              />
            )}
          </StepItem>
        ))}
      </StepList>
      {/* Side by side while both labels fit on one line; each takes a full row once they wrap. */}
      <div className="flex w-full max-w-sm flex-wrap gap-3 [&>*]:grow [&>*]:whitespace-nowrap">
        <Button variant="soft" onClick={onBack}>
          {t('common.back')}
        </Button>
        <Button variant="outline" onClick={onAnother}>
          {t('phone.scanAnother')}
        </Button>
      </div>
    </Screen>
  );
}

function PhoneView() {
  const state = useAppState();
  const t = useT();
  const sent = currentPayment(state);
  const bill = useBillUpload();
  const [camera, setCamera] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!state.notice) return;
    toast.error(t(state.notice));
    setNotice(null);
  }, [state.notice, t]);

  // Every screen change starts at the top: the next instruction is the title.
  const screen = !sent ? (camera ? 'camera' : 'start') : saved ? 'pay' : 'save';
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);

  const markSaved = useCallback(() => setSaved(true), []);

  const startOver = useCallback(() => {
    setSaved(false);
    setCamera(false);
    scanAnother();
  }, []);

  if (sent && saved) return <PayScreen onBack={() => setSaved(false)} onAnother={startOver} />;
  if (sent) return <SaveScreen sent={sent} onSaved={markSaved} onAnother={startOver} />;
  if (camera) return <CameraScreen onBack={() => setCamera(false)} bill={bill} />;
  return <StartScreen onScan={() => setCamera(true)} bill={bill} />;
}

export { PhoneView };
