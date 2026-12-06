# upn2revolut

Revolut can scan EPC (SEPA) QR codes but not Slovenian UPN QR codes. This phone tool bridges
the gap: scan the UPN QR on a paper bill, it converts it to EPC, and you save the EPC QR as
an image to import into Revolut.

**https://upn2revolut.jakas.si/**

## How it works

1. Open the site on your phone. Point the camera at the UPN QR on your bill — or tap
   "Upload a photo or PDF" for an e-bill you received by email or a photo you already took.
   If the camera can zoom, the scanner starts at 2× (the telephoto lens on phones that have
   one), so you can hold the phone back far enough to focus; tap 2× to switch back to 1×.
2. The app builds the EPC QR and offers a Save/Share button — the QR itself is always
   visible too, so you can long-press it and save it to your photos directly.
3. Open Revolut and import the saved image from your gallery.

One scan, zero typing.

## On a computer

On a computer you can convert without a phone camera: upload, paste, or drag in a photo,
screenshot, or PDF of the bill. It doesn't need to be cropped to the QR: the app searches the
whole page (the first 20 pages of a PDF) for the UPN code, skipping any other QR codes. The app decodes it, builds the EPC QR, and shows it on screen — scan
that with Revolut on your phone. If Revolut isn't open yet, a "Revolut not open yet?" toggle
reveals a smaller `revolut://` QR to scan with your phone to launch Revolut straight on its
scanner. The old "continue on your phone" hand-off QR
stays available as a second option.

## Privacy

Nothing leaves your device. The app has no backend: once the page has loaded it makes no
network requests. QR decoding, EPC generation and PNG encoding all run in your browser, and
bill images and payment details are never uploaded, stored, or sent anywhere. It is a static
GitHub Pages site with no account, analytics, or tracking. The site says this on the scan
screen and in the footer too.

## Design

There is no server and no networking. QR generation and PNG encoding are fully client-side
via the `qrcode` library, so the whole app deploys as a static site on GitHub Pages.

Amounts are integer cents throughout. `RF` (ISO 11649) references go in the EPC structured
reference field; Slovenian `SI`-model references go in the unstructured field, ahead of the
payment purpose, so a long purpose text can never truncate the reference the creditor
reconciles on.

## Development

```bash
pnpm install
pnpm dev        # http://localhost:5173/
pnpm test       # vitest
pnpm typecheck
pnpm build
```

The camera needs a secure context. `localhost` counts as one, so desktop development works
without certificates. To test the phone side against a dev server on your LAN, generate a
self-signed cert once with `pnpm certs` — `vite.config.ts` picks it up automatically and
serves dev over HTTPS (the phone browser will show an untrusted-cert warning to click
through). Re-run `pnpm certs --force` if your LAN IP changes.

### Onboarding screenshots

The "How it works" steps on the landing screen show a screenshot per step when one exists in
`src/assets/screenshots/` (any of png/jpg/webp/avif/gif), matched by file name:
`scan-phone`, `upload-desktop`, `result`, `import-revolut`. A missing file just leaves the
step as text. Use sample or redacted bills only.

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_REVOLUT_DEEPLINK` | `revolut://app/payments-qr-scan` | Deep link the "Open Revolut" button follows |

The deep link opens Revolut straight on its QR scanner. It is undocumented, so the button
is still best-effort: it detects whether the app actually launched and, if not, falls back
to a link to revolut.com plus the written "open it manually and tap Scan" instruction.
`?revolut=` on the phone URL overrides it per session.

## License

MIT
