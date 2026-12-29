# Contributing to DirençLab

Contributions are welcome!

## Workflow

1. Fork the repository and create a feature branch.
2. Keep pure calculation logic inside `src/core/` with zero React dependencies.
3. Add or update Vitest unit tests under `src/test/` for any mathematical or algorithmic change.
4. Run all checks before opening a pull request:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Coding Notes

- Prefer strict TypeScript types and explicit validation for zero, negative, or non-finite values.
- Keep both Turkish (`src/i18n/tr.ts`) and English (`src/i18n/en.ts`) translation files in sync.
- Avoid introducing mandatory backend services or paid APIs.
