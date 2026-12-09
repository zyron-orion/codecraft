<div dir="rtl">

# CODECRAFT — استودیوی QR و بارکد

![نسخه](https://img.shields.io/badge/version-1.1.0-d6a84f)
![پلتفرم](https://img.shields.io/badge/platform-Windows%2010%2F11%20x64-0b0b0c)
![مجوز](https://img.shields.io/badge/license-MIT-d6a84f)
![آفلاین](https://img.shields.io/badge/offline-100%25-6cbf8b)
![Electron](https://img.shields.io/badge/Electron-33-19191b)

نرم‌افزار دسکتاپ آفلاین برای ساخت، طراحی، اسکن و مدیریت QR Code و بارکد، با رابط «کارگاه سه‌بعدی»
شامل آیکون‌های توپر مینیمال، پیش‌نمایش سه‌بعدی چرخان و پالت فرمان با کلیدهای میانبر.

<img src="docs/screenshots/studio-dark.png" alt="CODECRAFT Studio" width="100%">

</div>

---

## Download

Grab the latest build from the [Releases](../../releases) page:

| File | What it is |
| --- | --- |
| `CODECRAFT-Setup-<version>.exe` | NSIS installer (per-user, desktop shortcut, uninstaller) |
| `CODECRAFT-Portable-<version>.exe` | Portable build — run from anywhere, no installation |
| `SHA256SUMS.txt` | Checksums for every released binary |

Windows 10/11 x64. Nothing else is required: no Node.js, no Rust, no runtime installs.
The current builds are **not code-signed**, so SmartScreen may show a warning on first launch
(More info → Run anyway).

---

## Features

**QR studio** — 11 content types with dedicated forms and live validation: website link, plain text,
Wi-Fi (SSID / password / encryption / hidden), phone, SMS, email, vCard contact card, geo location,
calendar event, social profiles (8 networks) and Telegram.

**Barcode studio** — EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, ITF-14, Codabar, PDF417 and
Data Matrix, with GS1 mod-10 check digit calculation and verification, optional caption and a usage
hint per symbology.

**Design editor** — foreground/background colours, linear or radial gradients, six dot shapes, three
corner shapes, two corner-dot shapes, centre logo with size and margin, quiet zone, error-correction
level and output size up to 2048 px. The preview updates as you type.

**Templates** — 10 ready styles (Classic Black, Champagne Gold, Cream Minimal, Business, Elegant,
Wi-Fi Card, Product Label, Social Media, Contact Card, Modern Monochrome) plus your own saved
templates you can name, apply and delete.

**Export** — PNG, true vector SVG, JPEG and PDF (with paper size and physical dimensions), transparent
background, clipboard copy and direct printing.

**Batch generator** — import CSV/TSV/XLSX as data only (no macros are executed), map the data and name
columns, choose code type, image format, size and a naming pattern (`{index}`, `{name}`, `{value}`,
`{format}`), validate every row with row numbers and reasons, then export a ZIP of images or a
multi-page label sheet (columns, rows, label size, gaps). Progress, success/fail counters and
cancellation included.

**Scanner** — scan with a webcam (device picker, permission prompt) or from an image file; detects QR,
Data Matrix, PDF417, Aztec, Code 128/39, EAN-13/8, UPC-A/E, ITF and Codabar. Copy the result, save it to
history, reopen it in the studio, and open links only after an explicit confirmation.

**Library** — everything is stored in a local SQLite database with thumbnails: search by name, content
or tags, filter by type, mark favourites, sort, rename, duplicate, re-export, reopen in the studio and
delete with confirmation.

**Settings** — persistent dark/light theme, four accent colors (coral, teal, amber, sky) applied to
both themes, Persian RTL and English LTR, Jalali/Gregorian dates, default output folder/size/format,
scanner options, database size, `.ccbackup` backup and restore.

**Command palette & shortcuts** — `Ctrl+K` opens a keyboard-first palette to jump between sections,
search the library, open history and flip theme or language. `Ctrl+1` to `Ctrl+5` jump between
sections and `Ctrl+S` saves the current studio code.

**3D preview** — the studio plate tilts toward the pointer so the code reads as a physical printed
object. It has an on-screen toggle, turns off under reduced-motion settings, and never affects the
exported file.

---

## Screenshots

| Studio (dark) | Studio (light) |
| --- | --- |
| ![](docs/screenshots/studio-dark.png) | ![](docs/screenshots/studio-light.png) |

| Scanner | Batch generator |
| --- | --- |
| ![](docs/screenshots/scanner.png) | ![](docs/screenshots/batch.png) |

| Settings |
| --- |
| ![](docs/screenshots/settings.png) |

---

## Privacy & security

- Everything runs locally. There is no telemetry, no account, no update ping and no remote API.
- Data lives in `%APPDATA%\CODECRAFT\codecraft-data\codecraft.db` (SQLite).
- The renderer runs with `contextIsolation`, no `nodeIntegration` and a strict production CSP; the IPC
  surface is a fixed whitelist.
- Camera access is limited to `media` on the app's own origin; scanned links never open by themselves.
- CSV/XLSX files are parsed as data only — formulas, macros and HTML are never executed.

Details in [SECURITY.md](SECURITY.md).

---

## Build from source

```powershell
git clone <repository-url> codecraft
cd codecraft
npm install
npm run dev        # renderer on http://localhost:5178
npm run build      # production bundle in dist/
npm start          # run the desktop shell against dist/
npm run dist       # installer + portable exe in release/
```

Requirements: Node.js 20+, npm 10+, Windows 10/11 (x64) for the desktop shell.

### Project layout

```
electron/            desktop shell: frameless window, secure IPC, dialogs, printing, clipboard
src/lib/payloads.ts  build + validate the 11 QR payload types
src/lib/barcode.ts   symbologies, GS1 check digits, validation
src/lib/render.ts    QR engine (qr-code-styling) and barcode engine (bwip-js)
src/lib/export.ts    PNG/SVG/JPEG/PDF, label sheets, printing, ZIP
src/lib/scanner.ts   zxing decoding for camera and image files
src/lib/db.ts        SQLite layer (sql.js) and data model
src/lib/templates.ts built-in styles and design defaults
src/pages/           studio, scanner, library, batch, settings, about
src/components/      design system (buttons, fields, modal, export dialog, solid pictogram icons)
src/styles.css       slate and paper palette with user accent themes, dark and light
DESIGN.md            design direction, dials and decision reasons
```

### Releases

Push a tag and CI builds, brands and publishes everything:

```powershell
git tag v1.0.0
git push origin v1.0.0
```

`.github/workflows/release.yml` runs `npm ci`, type-checks, builds the bundle, produces the NSIS
installer and the portable exe on `windows-latest`, writes `SHA256SUMS.txt` and attaches all files to
a GitHub release with generated notes.

Step-by-step instructions (creating the repository, pushing, publishing and signing) are in
[docs/PUBLISHING.md](docs/PUBLISHING.md).

---

## Known limitations

| Item | Detail |
| --- | --- |
| UPC-E scanning | UPC-E is generated correctly, but the bundled zxing decoder cannot read it back. Other formats are generated and decoded successfully. |
| PDF417 / Data Matrix | Generated and decoded in tests; low-quality or rotated captures may still fail. |
| Code signing | Builds are unsigned; Windows SmartScreen may warn until an EV certificate is added. |
| Camera | Needs user permission; image-file scanning is the fallback when no webcam is available. |

---

## FAQ

**A generated code will not scan.** Keep contrast between foreground and background, use error
correction Q or H when a logo is large, and do not shrink the quiet zone.

**Where is my data?** `%APPDATA%\CODECRAFT\codecraft-data`. Use Settings → open folder, or create a
`.ccbackup` file from the same screen.

**Does it phone home?** No. The production build blocks all remote connections with CSP.

---

<div dir="rtl">

## مشارکت

- [CONTRIBUTING.md](CONTRIBUTING.md) — راهنمای توسعه، قواعد کد و پیام کامیت
- [CHANGELOG.md](CHANGELOG.md) — تاریخچه نسخه‌ها
- [docs/PUBLISHING.md](docs/PUBLISHING.md) — انتشار روی گیت‌هاب، ساخت ریلیز و امضای کد
- [docs/USER-GUIDE.md](docs/USER-GUIDE.md) — راهنمای کاربر نهایی (فارسی)
- [docs/TECHNICAL.md](docs/TECHNICAL.md) — معماری، سطح IPC، مدل داده و تست‌ها

## مجوز

MIT — [LICENSE](LICENSE). کتابخانه‌های استفاده‌شده و مجوز هرکدام در
[docs/TECHNICAL.md](docs/TECHNICAL.md) و در صفحه «درباره» برنامه فهرست شده‌اند.

</div>

---

<div dir="ltr">

**CODECRAFT** is a fully offline Windows desktop studio for QR codes and barcodes: eleven QR content
types, ten barcode symbologies with GS1 check digits, a live design editor with templates and logos,
PNG/SVG/JPEG/PDF export, CSV/XLSX batch generation, a scanner for camera and images, and a local SQLite
library — with Persian RTL and English LTR interfaces in dark and cream themes.

Built with Electron 33, React 18, TypeScript 5, Vite 5, `qr-code-styling`, `bwip-js`, `@zxing/browser`,
`sql.js` and `jsPDF`. Licensed under MIT.

</div>
