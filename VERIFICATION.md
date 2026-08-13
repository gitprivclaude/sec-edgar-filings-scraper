# Verification

Verified from a clean dependency installation on Windows with Node.js 24 on
6 August 2026.

```powershell
npm ci
npm run format:check
npm run lint
npm run build
npm test
npm audit
npx -y apify-cli validate-schema
```

Results:

- TypeScript build: passed
- ESLint: passed
- Prettier check: passed
- Vitest: 26 of 26 tests passed
- npm audit: 0 known vulnerabilities
- Apify input, dataset, and output schemas: valid

The tested files are the same files included in this repository package.
