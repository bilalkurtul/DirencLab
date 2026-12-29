# DirençLab

Open-source resistor calculation, circuit analysis and component optimization toolkit.

DirençLab runs completely in the browser with no backend, no account requirement, and no external paid APIs. It is designed for electronics engineers, students, and hobbyists who need more than a basic color-band lookup—especially when building target resistances from the actual parts sitting on their bench.

[Türkçe Dokümantasyon (README.tr.md)](./README.tr.md)

## Features

- **Smart Resistor Optimizer**: Synthesizes series, parallel, and mixed resistor networks directly from your personal inventory while respecting exact component counts, tolerance limits, power derating, and honest exhaustiveness reporting.
- **Resistor Color Code (IEC 60062)**: Bidirectional 3, 4, 5, and 6-band calculator with interactive axial SVG rendering, tolerance range, and temperature coefficient (TCR).
- **Series, Parallel & Mixed Circuits**: Recursive circuit builder with live equivalent resistance, branch currents, node voltages, power share breakdown, short-circuit handling, and parametric SVG schematics.
- **Standard E-Series (IEC 60063)**: Verified E6, E12, E24, E48, E96, and E192 lookup tables with lower, closest, and upper alternatives across decades.
- **Voltage Divider Designer**: Searches E-series resistor pairs with load resistance sag, output impedance ($R_{th}$), quiescent current, worst-case tolerance bounds, and explicit design caveats.
- **LED Current-Limiting Calculator**: Series/parallel LED configurations with editable forward voltage presets, standard resistance suggestions, efficiency, and power rating safety margin.
- **Tolerance & Power Analysis**: Worst-case resistance/current/power bounds, power reserve verification, and optional seeded Monte Carlo simulation (uniform, normal, triangular).
- **Resistor Stock Manager**: IndexedDB/LocalStorage inventory with CSV import and export, directly feeding the optimizer.
- **Extra Tools**: Ohm's law & power solver, pull-up/pull-down sizing, RC time constant & -3 dB filter cutoff, and current shunt calculations.
- **Exports & Offline PWA**: Export to CSV, JSON project backup, SVG schematic, PNG image, and printable HTML report. Installable offline-capable Progressive Web App.
- **UI**: Turkish & English, light & dark themes, responsive across desktop, tablet, and mobile.

## Screenshots

| Dark Dashboard | Light Dashboard |
| --- | --- |
| ![Dashboard Dark](./screenshots/dashboard-dark.png) | ![Dashboard Light](./screenshots/dashboard-light.png) |

| Smart Optimizer | Color Code |
| --- | --- |
| ![Optimizer](./screenshots/optimizer.png) | ![Color Code](./screenshots/color-code.png) |

| Series / Parallel | Mobile View |
| --- | --- |
| ![Series Parallel](./screenshots/series-parallel.png) | ![Mobile](./screenshots/mobile.png) |

## Getting Started

```bash
npm install
npm run dev
```

On Windows, you can double-click `Kur.cmd`, `Baslat.cmd`, and `Test.cmd`.

## Scripts

- `npm run dev` — Start Vite development server
- `npm run typecheck` — TypeScript strict check
- `npm run lint` — ESLint check
- `npm test` — Run Vitest unit test suite
- `npm run test:e2e` — Run Playwright end-to-end checks
- `npm run build` — Production build to `dist/`

## License

MIT © 2026 [Bilal Kurtul](./LICENSE)
