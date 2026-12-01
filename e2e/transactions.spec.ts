import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('auth-storage', JSON.stringify({ state: {
      user: { id: 'e2e-user', username: 'demo', email: 'demo@example.test', fullName: 'Người dùng thử', isAdmin: false },
      token: `e2e.${btoa(JSON.stringify({ exp: 4102444800 }))}.test`,
      refreshToken: 'e2e-only', isAuthenticated: true,
    }, version: 0 }));
  });
  let cancelled = false;
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    if (route.request().method() === 'DELETE' && url.pathname.endsWith('/Transactions/e2e-expense')) {
      cancelled = true;
      return route.fulfill({ json: true });
    }
    if (url.pathname.endsWith('/Transactions')) {
      const items = cancelled ? [] : [{
        id: 'e2e-expense', accountId: 'e2e-account', accountName: 'VB Bank',
        categoryName: 'Mua sắm', amount: 253500, type: 2,
        description: 'Shopee', transactionDate: '2026-11-29T12:00:00',
      }];
      return route.fulfill({ json: { items, total: items.length, page: 1, pageSize: 50 } });
    }
    // Never forward test requests to a real backend.
    await route.fulfill({ json: [] });
  });
  await page.goto('/transactions');
  await expect(page.getByRole('heading', { name: 'Lịch sử Giao dịch' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Shopee', exact: true })).toBeVisible();
});

test('captures list and cancellation dialog; keep leaves transaction intact', async ({ page }, testInfo) => {
  await testInfo.attach('transactions', {
    body: await page.screenshot({ path: testInfo.outputPath('transactions.png'), fullPage: true, animations: 'disabled' }),
    contentType: 'image/png',
  });
  await page.getByRole('button', { name: 'Hủy giao dịch Shopee' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('253.500');
  await testInfo.attach('cancel-dialog', {
    body: await page.screenshot({ path: testInfo.outputPath('cancel-dialog.png'), fullPage: true, animations: 'disabled' }),
    contentType: 'image/png',
  });
  await dialog.getByRole('button', { name: 'Giữ giao dịch' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('heading', { name: 'Shopee', exact: true })).toBeVisible();
});

test('confirmed cancellation removes the transaction', async ({ page }) => {
  await page.getByRole('button', { name: 'Hủy giao dịch Shopee' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Hủy giao dịch', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByRole('heading', { name: 'Shopee', exact: true })).not.toBeVisible();
  await expect(page.getByText('Đã hủy giao dịch và cập nhật số dư.')).toBeVisible();
});
