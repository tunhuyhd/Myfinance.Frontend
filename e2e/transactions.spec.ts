import { pick } from './select-helper';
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
      let items = [{
        id: 'e2e-expense', accountId: 'e2e-account', accountName: 'VB Bank',
        categoryName: 'Mua sắm', amount: 253500, type: 2, toAccountName: 'Tiền mặt',
        description: 'Shopee', transactionDate: '2026-11-29T12:00:00',
      }];
      const base = items[0];
      items.push(...Array.from({ length: 22 }, (_, i) => ({ ...base,
        id: `e2e-${i}`, description: i === 0 ? 'Lương tháng 11' : `Giao dịch ${i + 1}`,
        amount: i === 0 ? 15000000 : 35000 + i * 1000,
        type: i === 0 ? 1 : i === 1 ? 3 : 2,
        categoryName: i === 0 ? 'Lương' : 'Ăn uống',
        transactionDate: i < 3 ? '2026-11-29T10:00:00' : '2026-11-28T10:00:00',
      })));
      if (cancelled) items = items.filter(item => item.id !== 'e2e-expense');
      const search = url.searchParams.get('search');
      const type = url.searchParams.get('type');
      const from = url.searchParams.get('from');
      const to = url.searchParams.get('to');
      if (search) items = items.filter(item => item.description.toLowerCase().includes(search.toLowerCase()));
      if (type) items = items.filter(item => item.type === Number(type));
      if (from) items = items.filter(item => item.transactionDate >= from);
      if (to) items = items.filter(item => item.transactionDate <= to);
      const total = items.length;
      const pageNumber = Number(url.searchParams.get('page') || 1);
      const size = Number(url.searchParams.get('pageSize') || 20);
      items = items.slice((pageNumber - 1) * size, pageNumber * size);
      return route.fulfill({ json: { items, total, page: pageNumber, pageSize: size } });
    }
    if (url.pathname.endsWith('/Accounts')) return route.fulfill({ json: [{ id: 'e2e-account', name: 'VB Bank' }] });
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
  await page.getByRole('button', { name: 'Thao tác cho Shopee' }).click();
  await page.getByRole('button', { name: 'Hủy giao dịch', exact: true }).click();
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
  await page.getByRole('button', { name: 'Thao tác cho Shopee' }).click();
  await page.getByRole('button', { name: 'Hủy giao dịch', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Hủy giao dịch', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByRole('heading', { name: 'Shopee', exact: true })).not.toBeVisible();
  await expect(page.getByText('Đã hủy giao dịch và cập nhật số dư.')).toBeVisible();
});

test('search, type filter, date filter and pagination work', async ({ page }) => {
  await page.getByRole('button', { name: 'Trang sau' }).click();
  await expect(page.getByText('21–23 / 23 giao dịch', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Trang trước' }).click();
  await expect(page.getByRole('heading', { name: 'Shopee', exact: true })).toBeVisible();
  await page.getByRole('textbox', { name: 'Tìm nội dung giao dịch' }).fill('Shopee');
  await expect(page.getByRole('status').filter({ hasText: '1 giao dịch phù hợp' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Trang sau' })).toBeDisabled();
  await page.getByRole('textbox', { name: 'Tìm nội dung giao dịch' }).fill('không có kết quả');
  await expect(page.getByRole('heading', { name: 'Không tìm thấy giao dịch phù hợp' })).toBeVisible();
  await page.getByRole('button', { name: 'Xóa bộ lọc', exact: true }).first().click();
  await page.getByRole('button', { name: 'Thu tiền', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Shopee', exact: true })).not.toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: '1 giao dịch phù hợp' })).toBeVisible();
  await page.getByRole('button', { name: 'Xóa bộ lọc', exact: true }).click();
  await page.getByRole('button', { name: 'Bộ lọc', exact: true }).click();
  await pick(page, page.getByLabel('Tài khoản', { exact: true }), 'e2e-account');
  await page.getByLabel('Từ ngày', { exact: true }).fill('2026-11-29');
  await page.getByLabel('Đến ngày', { exact: true }).fill('2026-11-29');
  await expect(page.getByRole('status').filter({ hasText: '4 giao dịch phù hợp' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Shopee', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
});
