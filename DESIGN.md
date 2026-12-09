# CODECRAFT design direction

Reading this as: desktop QR and barcode studio for shop owners and creators, in a minimal solid-pictogram print-machine language, dial ENERGY 3 / RHYTHM 3 / MOTION 3.

## Identity

- Motif: bold filled pictograms in the style of a printed icon sheet (house, gear, stacked books, map pin, handset, envelope, calendar, person). Every icon in the app is one solid silhouette in the current text color, so the set reads as one manufactured family and stays legible at 16 to 26 px.
- Type: Vazirmatn carries every heading and label because Persian is the primary audience and one family keeps Persian and English coherent. JetBrains Mono is kept only for real codes, sizes and file values, where monospace carries information.
- Palette: slate ink surfaces on warm paper (light) or deep slate (dark), with one accent at a time. Neutrals do not count toward the core palette. Accent choices: coral (default), teal, amber, sky. The accent marks the current destination, the primary action, and focus only. Icons never carry their own color.

## Decisions and reasons (R-31)

- Left rail navigation with solid pictograms: primary destinations stay reachable in one large target, and filled silhouettes are recognized faster than thin line icons at small sizes.
- One icon set for the whole app, drawn in `src/components/icons.tsx`: a single fill weight and corner logic keeps buttons, chips, settings rows and dialogs visually related, and removes an external icon dependency.
- Chunky primary buttons with a hard bottom edge: the main action of each screen should feel pressable, like a physical key on the workbench.
- Boxed inputs instead of underline-only fields: a box shows the editable area before hover, which matters for touch and for first-time users.
- Stage plate tilts toward the pointer with a moving glare (toggleable, off under reduced motion): previews are the product, and showing the printed plate as a physical object confirms it will be exported as a flat image, not a warped one. The transform is visual only and never affects export.
- Print sweep and save stamp on the plate: the sweep is the print head passing over fresh output, and the stamp marks a saved code the way a workshop stamps finished work. Both play once per save, never on a loop.
- Page entries slide like a sheet fed from the reading side (direction-aware), and studio panels step in sequence, because a machine starts its stations in order, not all at once.
- Scanner beam and batch belt stripes move only while their machine is running, with the existing stop and cancel controls as the pause controls.
- Library cards rest at a slight alternating angle like sheets on a desk and straighten on hover, because the library is an archive of physical sheets.
- Command palette (Ctrl+K): frequent destinations and toggles in one keyboard-first surface, because the studio is used with both hands on the keyboard.
- Accent themes in Settings: personalization that recolors the accent layer only, so both themes keep working instead of multiplying palettes.

## Hard limits kept

- No statistics, testimonials, or trust claims are shown without real data.
- Every control navigates, toggles, submits, or copies something real. No dead buttons.
- Both dark and light themes are shipped and verified, with WCAG AA text contrast in each.
- Motion stops under prefers-reduced-motion, and the 3D preview tilt has an explicit off switch.
