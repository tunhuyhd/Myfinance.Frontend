This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## UI tests and screenshots

Playwright tests run on desktop and mobile using Chromium.

```bash
npm run test:e2e:install
npm run test:e2e
npm run test:e2e:report
# Interactive test runner:
npm run test:e2e:ui
```

The runner starts Next.js on port 3100. If a development server is already running,
set `PLAYWRIGHT_BASE_URL` to its URL to reuse it without starting/stopping a server.
For PowerShell: `$env:PLAYWRIGHT_BASE_URL='http://localhost:3000'`.
Tests use a synthetic local session and
intercept API calls; no backend, credentials, or real transactions are required.
They cover login/retry, dashboard error recovery, repeated transaction entry,
transfer payloads, account/budget/savings forms, report drill-down links,
mobile navigation, filtering, pagination and cancellation. Captures include the
dashboard, reports, accounts, budgets, savings and transaction dialogs.
PNG files are saved under `test-results/` and attached to the HTML report
in `playwright-report/`. Failures retain screenshots and traces.
These captures document the current UI; pixel comparison baselines are not yet approved.

The shared native `Modal` component contains keyboard focus, restores focus on
close, and supports Escape. Forms ask before discarding unsaved edits and block
closing during a save. Transaction entry remembers the last saved account per
user on this device. Savings contributions are tracked independently and do not
debit an account. Report links open transactions with the selected month/type;
budget links also apply the category filter.

The visual direction is a modern personal finance journal: warm ivory, pine green
and a citron balance cover, with Lora headings and Inter tabular financial data.
The dashboard pairs a prominent balance with a compact cash-flow sheet, then a
chart and monthly brief. Other routes share `PageHeading`, `MetricCard` and dialog
tokens in `app/globals.css`. Page transitions respect reduced-motion settings.
Public product UI references: [Copilot Money](https://www.copilot.money/dispatch),
[Lunch Money](https://lunchmoney.app/) and [Monarch](https://www.monarch.com/).
The implementation uses original components and branding; reference screenshots
are research artifacts under the ignored test-results directory.
`e2e/theme.spec.ts` captures all authenticated routes (including admin/profile),
login, registration and the missing-page state at desktop and mobile sizes.

All visible dropdowns use `components/ui/Select.tsx` (Radix Select), including
React Hook Form fields through `Controller`. Dropdown portals stay inside their
native dialog so they remain interactive in the top layer. Escape closes an open
listbox first. `e2e/select.spec.ts` checks keyboard navigation, dialog containment,
selection and reduced-motion behavior. Shared easing and surface styles live in
`app/globals.css`.

## Learn More

The header and authentication pages offer Sáng / Tối / Theo hệ thống through
`ThemeSwitcher`. `next-themes` stores the choice in `myfinance-theme` and applies
it before hydration. System mode follows operating-system color changes.
Paired CSS palette tokens cover surfaces, forms, charts, dialogs and toasts.
`e2e/color-mode.spec.ts` verifies persistence, system changes and dark screenshots.
All generated captures stay under the gitignored `test-results/` directory.

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
