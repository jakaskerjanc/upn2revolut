# upn2revolut

Revolut can scan EPC (SEPA) QR codes but not Slovenian UPN QR codes. This phone tool bridges
the gap: scan the UPN QR on a paper bill, it converts it to EPC, and you save the EPC QR as
an image to import into Revolut.

**https://upn2revolut.jakas.si/**

## How it works

Every screen shows one instruction and where you are in the flow. Pick the case that matches
where your bill is:

| Bill is… | Devices | Flow |
| --- | --- | --- |
| On paper | Phone | **Scan a paper bill** → save the code → Revolut |
| On the phone (PDF, email, screenshot) | Phone | **Choose a PDF or image** → save the code → Revolut |
| On the computer | Computer + phone | Drop, paste or choose the file → scan the on-screen code with Revolut |
| On paper or on the phone | Computer + phone | **Use your phone instead** shows a code that opens the app on the phone → phone flow |

On the phone:

1. **Bill.** Scan the UPN QR with the camera, or pick a photo, screenshot or PDF. If the
   camera can zoom, the scanner starts at 2× (the telephoto lens on phones that have one), so
   you can hold the phone back far enough to focus; tap 2× to switch back to 1×.
2. **Save.** The app builds the EPC QR. *Save image* opens the share sheet or downloads it,
   and pressing and holding the code works as well.
3. **Pay.** *Open Revolut* launches its scanner. Tap *Upload*, then *Choose from Gallery*, and
   pick the saved code. Screenshots of both Revolut screens are shown in the app.

On a computer, upload, paste, or drag in a photo, screenshot, or PDF of the bill. It doesn't
need to be cropped to the QR: the app searches the whole page (the first 20 pages of a PDF)
for the UPN code and skips any other QR codes. The EPC QR then shows on screen for Revolut on
your phone to scan. Beside it, a small QR holding the Revolut deep link opens Revolut's scanner
when scanned with the phone camera.

## Privacy

Nothing leaves your device. The app has no backend: once the page has loaded it makes no
network requests. QR decoding, EPC generation and PNG encoding all run in your browser, and
bill images and payment details are never uploaded, stored, or sent anywhere. It is a static
GitHub Pages site with no account, analytics, or tracking. The site says this on the start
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

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_REVOLUT_DEEPLINK` | `revolut://app/payments-qr-scan` | Deep link the "Open Revolut" button follows |

The deep link opens Revolut straight on its QR scanner. It is undocumented, so the button
is still best-effort: it detects whether the app actually launched and, if not, replaces the
button with a written "open it yourself and tap the scan icon" instruction.

The small launch QR on the desktop pay screen is a static image for the default link, made by
`pnpm qr:revolut` (`scripts/generate-revolut-qr.mjs`); re-run it if the link changes. A phone
camera may not offer to open a `revolut://` link from a QR, so that step also says how to open
the scanner by hand.

## License

MIT
