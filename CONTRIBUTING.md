# Contributing

Thanks for taking the time to improve CODECRAFT.

## Development setup

```powershell
git clone <your-fork-url> codecraft
cd codecraft
npm install
npm run dev      # renderer on http://localhost:5178
npm start        # desktop shell against the last build
```

Requirements: Node.js 20+, npm 10+, Windows 10/11 for the desktop shell.

## Before opening a pull request

1. `npm run typecheck` passes.
2. `npm run build` passes.
3. The app still starts with `npm start` and the touched screen works.
4. No new network calls are introduced — CODECRAFT is offline by design.

## Project rules

- Keep generation, validation, storage and export logic in `src/lib`, independent from React
  components. Pages must not re-implement engine logic.
- Every user-facing string goes through `src/i18n.ts` in **both** languages.
- Do not add a control that has no real behaviour just to match a mock-up.
- Keep IPC handlers in `electron/main.cjs` explicit and validated; never expose Node to the renderer.
- Prefer small, focused modules over growing an existing file past a few hundred lines.

## Commit messages

Conventional commits are appreciated:

```
feat(barcode): add MSI Plessey symbology
fix(scanner): keep camera stream alive after a failed decode
docs(readme): document the batch naming tokens
```

## Reporting bugs

Open an issue with: version, Windows build, steps to reproduce, expected vs actual behaviour and, if
possible, a screenshot. Please do not attach personal QR payloads — redact them.
