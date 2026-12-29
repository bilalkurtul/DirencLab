# Test Report — DirençLab v1.0.0

Date: 2026-12-29  
Author: Bilal Kurtul  
Runtime: Node.js v24.15.0 · npm 11.12.1 · Windows

## Summary

| Check | Command | Result |
| --- | --- | --- |
| TypeScript Strict Check | `npm run typecheck` | Pass (0 errors) |
| ESLint | `npm run lint` | Pass (0 errors, 4 fast-refresh warnings) |
| Unit Tests (Vitest) | `npm test` | Pass — 11 files, **86 / 86 tests passed** |
| Production Build + PWA | `npm run build` | Pass — 15 entries precached (453.71 KiB) |
| End-to-End (Playwright / Chrome) | `npm run test:e2e` | Pass — 1 suite covering all 11 screens, theme toggle, language switch, optimizer run, and mobile viewport |

## Unit Test Coverage Breakdown

| Test File | Tests | Focus |
| --- | --- | --- |
| `src/test/units.test.ts` | 8 | RKM shorthand (`4k7`, `2M2`, `R47`), Turkish decimals, SI parsing/formatting, invalid values |
| `src/test/colorCode.test.ts` | 11 | IEC 60062 3/4/5/6-band decode/encode, pink multiplier, TCR, round-trip checks |
| `src/test/eSeries.test.ts` | 8 | IEC 60063 E6/E12/E24/E48/E96/E192 lengths, monotonicity, subsets, exception `920`, nearest finder |
| `src/test/circuit.test.ts` | 7 | Series/parallel/mixed trees, KVL/power conservation, 0 Ω short circuit, validation |
| `src/test/optimizer.test.ts` | 8 | **Brute-force reference comparison** on mixed search spaces, stock qty limits, topology filters, power check, partial-search flag |
| `src/test/voltageDivider.test.ts` | 5 | Loaded/unloaded divider, worst-case tolerance bounds, Rth, E96 pair search |
| `src/test/led.test.ts` | 5 | Single/series/parallel LED sizing, power rating derating, parallel mismatch warning |
| `src/test/tolerance.test.ts` | 5 | Worst-case limits, voltage tolerance, seeded Monte Carlo (uniform/normal/triangular) |
| `src/test/extraTools.test.ts` | 4 | Ohm's law (all 6 input pairs), pull-up/down bounds, RC time/filter, shunt sizing & measurement |
| `src/test/stockAndExport.test.ts` | 4 | CSV export/import round-trip, quoted fields, invalid row skipping, HTML escaping |
| `src/test/mathMatrix.test.ts` | 21 | Standard 4-band matrix, IEC geometric formula checks, classic parallel pairs, KVL/efficiency checks |

## Visual & E2E Checks

Real Chromium screenshots captured in `screenshots/`:

- `dashboard-dark.png` (1440×900, dark theme)
- `dashboard-light.png` (1440×900, light theme)
- `optimizer.png` (1440×900, Smart Optimizer with `3.5 kΩ` exact match & SVG schematic)
- `color-code.png` (1440×900, interactive 4-band axial resistor)
- `series-parallel.png` (1440×900, mixed circuit schematic with per-resistor V/I/P)
- `mobile.png` (390×844, English mobile layout)
