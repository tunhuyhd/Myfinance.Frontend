import { test, expect } from '@playwright/test';
import { mockApp, capture } from './app-fixture';
import { pick } from './select-helper';

test.setTimeout(90_000);

test('three color modes follow system and persist explicit choices', async ({ page }, info) => {
  await mockApp(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  const root = page.locator('html');
  const switcher = page.getByRole('combobox', { name: 'Chế độ giao diện' });
  await expect(root).toHaveClass(/dark/);
  await pick(page, switcher, 'light');
  await expect(root).toHaveClass(/light/);
  await page.reload();
  await expect(root).toHaveClass(/light/);
  await pick(page, switcher, 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(root).toHaveClass(/dark/);
  await page.goto('/accounts');
  await expect(root).toHaveClass(/dark/);
  await capture(page, info, 'dark-accounts');
  await page.getByRole('button', { name: 'Thêm tài khoản', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await capture(page, info, 'dark-account-dialog');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await pick(page, switcher, 'system');
  await expect(root).toHaveClass(/light/);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(root).toHaveClass(/dark/);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('myfinance-theme'))).toBe('system');
});

test('dark surfaces cover pages, authentication and custom dropdowns', async ({ page }, info) => {
  test.setTimeout(120_000);
  await mockApp(page, true, true);
  await page.emulateMedia({ colorScheme: 'dark' });
  for (const route of ['/', '/accounts', '/transactions', '/categories', '/budgets', '/savings', '/reports', '/profile', '/admin/users', '/missing-ui-page']) {
    await page.goto(route);
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(page.getByRole('heading').first()).toBeVisible();
    await capture(page, info, `dark-${route.replaceAll('/', '-') || 'dashboard'}`);
  }
  await page.getByRole('combobox', { name: 'Chế độ giao diện' }).click();
  await expect(page.getByRole('option', { name: 'Theo hệ thống' })).toBeVisible();
  await capture(page, info, 'dark-theme-menu');
});

test('authentication pages expose theme choice before signing in', async ({ page }, info) => {
  await mockApp(page, false);
  await page.emulateMedia({ colorScheme: 'dark' });
  for (const route of ['/auth/login', '/auth/register']) {
    await page.goto(route);
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(page.getByRole('combobox', { name: 'Chế độ giao diện' })).toBeVisible();
    await capture(page, info, `dark-${route.split('/').at(-1)}`);
  }
});
