# Changelog

All notable changes to CODECRAFT are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- **New interface.** The editorial masthead is replaced by a minimal workshop layout: a left rail
  with solid pictogram icons for every section, a top bar with a command palette trigger, chunky
  pressable primary buttons and boxed inputs. Direction is recorded in `DESIGN.md`.
- Every icon in the app now comes from one in-house solid pictogram set (`src/components/icons.tsx`)
  in a single filled silhouette style. The `lucide-react` dependency was removed.
- Palette rebuilt around slate ink and warm paper with one user-chosen accent (coral, teal, amber
  or sky) that drives both dark and light themes. Vazirmatn now carries headings as well as body
  text, and the Cormorant Garamond dependency was dropped from the bundle.

### Added

- Command palette (`Ctrl+K`): jump to any section, search the library, open history, or flip
  theme and language from the keyboard, with arrow-key navigation and an explicit empty state.
- Accent color picker in Settings, persisted with the other settings and applied to both themes.
- 3D preview tilt in the studio that follows the pointer over the plate, with an on-screen toggle
  and automatic disable under `prefers-reduced-motion`. The tilt is visual only and never changes
  exported files.
- Duplicate action in the library, next to edit and download.

## [1.1.0] — 2026-12-06

### Changed

- **New interface.** The sidebar dashboard was replaced with an editorial masthead, a tabbed
  inspector (content / design / output) and a single workbench card that holds the preview, a live
  spec panel and the template filmstrip.
- New type system: Vazirmatn for Persian UI, Cormorant Garamond for display numerals and wordmark,
  JetBrains Mono for micro labels and technical values.
- Refined palette: deeper charcoal, warmer champagne hairlines, paper grain, softer shadows and a
  plinth under the preview plate; the cream theme was rebuilt as warm ivory.
- Subtle motion on navigation, tabs and the preview plate; the inspector now scrolls internally so
  the gold “generate” action always stays visible.
- Screenshots, README and release assets refreshed for the new look.

### Added

- Output tab inside the inspector: format tiles (PNG / SVG / JPEG / PDF), size, name and the three
  export actions in one place.

## [1.0.0] — 2026-12-06

First public release.

### Added

- **QR studio** — 11 content types (URL, text, Wi-Fi, phone, SMS, email, vCard, geo, calendar event,
  social profiles, Telegram) with per-type forms and live validation.
- **Barcode studio** — EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, ITF-14, Codabar, PDF417 and
  Data Matrix, with GS1 mod-10 check digit calculation and verification.
- **Design editor** — foreground/background colours, linear and radial gradients, six dot shapes,
  three corner shapes, two corner-dot shapes, logo with size and margin, quiet zone, error-correction
  level and output size up to 2048 px.
- **Templates** — 10 built-in styles plus custom templates (create, name, apply, delete).
- **Export** — PNG, true vector SVG, JPEG and PDF; transparent background, clipboard copy, direct
  printing, label sheets.
- **Batch generator** — CSV/TSV/XLSX import (data only, no macros), column mapping, naming patterns,
  per-row validation with row numbers, ZIP of images or multi-page label PDF, progress, success/fail
  counters and cancellation.
- **Scanner** — webcam scanning with camera selection and permission prompt, image-file scanning,
  format detection, copy, history and link opening only after explicit confirmation.
- **Library** — local SQLite storage with thumbnails, search across name/content/tags, type filter,
  favourites, sorting, rename, re-export, reopen in studio and confirmed deletion.
- **Settings** — persistent dark/light theme, Persian RTL and English LTR, Jalali/Gregorian dates,
  default output folder/size/format, scanner options, database size, `.ccbackup` backup and restore.
- **Desktop shell** — frameless Electron window, strict production CSP, whitelisted IPC surface,
  atomic database writes and camera permission limited to the app origin.

### Known limitations

- UPC-E is generated correctly but the bundled zxing decoder cannot read it back.
- Builds are not code-signed yet, so Windows SmartScreen may warn on first launch.
