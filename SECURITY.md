# Security policy

CODECRAFT is a fully offline desktop application: it has no telemetry, no update pings and no remote
API calls. All data stays in the local SQLite database inside the user profile.

## Supported versions

| Version | Supported |
| --- | --- |
| 1.x | yes |

## Reporting a vulnerability

Please **do not** open a public issue for a security problem. Send a private report to the maintainer
listed on the repository profile with:

- affected version and Windows build,
- a short description and impact,
- reproduction steps or a proof of concept,
- any suggested fix.

You can expect an acknowledgement within a few days. Confirmed issues are fixed in a patch release
and credited in `CHANGELOG.md` unless you prefer to stay anonymous.

## Hardening already in place

- Renderer runs with `contextIsolation`, no `nodeIntegration` and a strict Content-Security-Policy.
- IPC surface is a fixed whitelist; file writes require absolute paths.
- Navigation away from the bundled app is blocked; external links open in the system browser.
- Camera permission is granted only for `media` on the app's own origin.
- CSV/XLSX files are parsed as data only — formulas, macros and HTML are never executed.
- Scanned links never open automatically and always require confirmation.
- Database writes are atomic (`tmp` file + rename).
