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

The runner starts Next.js on port 3100. Tests use a synthetic local session and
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

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
