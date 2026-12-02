import { test, expect } from '@playwright/test';
import { mockApp, capture } from './app-fixture';
import { pick } from './select-helper';

test('custom dropdown keyboard, Escape and selection work inside a dialog', async ({ page }, testInfo) => {
  await mockApp(page);
  await page.goto('/');
  const period = page.getByRole('combobox', { name: 'Chọn khoảng thời gian biểu đồ' });
  await period.focus();
  await period.press('ArrowDown');
  await expect(page.getByRole('listbox')).toBeVisible();
  await capture(page, testInfo, 'chart-dropdown');
  await expect(page.getByRole('option', { name: 'Tháng này', exact: true })).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.getByRole('option', { name: '12 tháng báo cáo', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(period).toHaveText('12 tháng báo cáo');
  await page.getByRole('button', { name: 'Thêm giao dịch', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Thêm giao dịch', exact: true });
  const account = dialog.getByRole('combobox', { name: 'Tài khoản', exact: true });
  await account.click();
  await expect(page.getByRole('listbox')).toBeVisible();
  const option = page.getByRole('option', { name: 'Tiền mặt', exact: true });
  const optionBox = await option.boundingBox();
  expect(optionBox).not.toBeNull();
  expect(optionBox!.x).toBeGreaterThanOrEqual(0);
  expect(optionBox!.y + optionBox!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  await capture(page, testInfo, 'account-dropdown');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).not.toBeVisible();
  await expect(dialog).toBeVisible();
  await expect(account).toBeFocused();
  await pick(page, account, 'cash');
  await expect(account).toHaveText('Tiền mặt');
  page.once('dialog', confirm => confirm.accept());
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
});

test('reduced motion preserves usability without long animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockApp(page);
  await page.goto('/reports');
  const month = page.getByRole('combobox', { name: 'Chọn tháng báo cáo' });
  await pick(page, month, '2026-11');
  await expect(month).toHaveText('Tháng 11/2026');
  await expect(page.getByRole('heading', { name: 'Điểm nổi bật tháng 11/2026' })).toBeVisible();
});
