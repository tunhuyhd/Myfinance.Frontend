import { pick } from './select-helper';
import { test, expect } from '@playwright/test';
import { mockApp, capture } from './app-fixture';

test.setTimeout(60_000);

test('main screens, insights and mobile navigation', async ({ page, isMobile }, testInfo) => {
  await mockApp(page);
  for (const [route, title] of [['/', 'Tổng quan tài chính'], ['/budgets', 'Ngân sách'], ['/savings', 'Tiết kiệm'], ['/reports', 'Báo cáo tài chính'], ['/accounts', 'Quản lý Tài khoản']]) {
    await page.goto(route);
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    if (route === '/') await expect(page.getByRole('heading', { name: 'Tháng này cần chú ý gì?' })).toBeVisible();
    if (route === '/budgets') await expect(page.getByText('Vượt 100.000', { exact: false })).toBeVisible();
    if (route === '/savings') await expect(page.getByRole('heading', { name: 'Chuyến đi Đà Lạt' })).toBeVisible();
    if (route === '/reports') await expect(page.getByText('so với tháng trước.', { exact: false })).toBeVisible();
    if (route === '/accounts') await expect(page.getByRole('heading', { name: '20.000.000', exact: false })).toBeVisible();
    await capture(page, testInfo, route === '/' ? 'dashboard' : route.slice(1));
  }
  if (isMobile) {
    const quickNav = page.getByRole('navigation', { name: 'Điều hướng nhanh' });
    await quickNav.getByRole('button', { name: 'Thêm giao dịch nhanh' }).click();
    await expect(page.getByRole('dialog', { name: 'Thêm giao dịch', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await page.getByRole('button', { name: 'Mở điều hướng' }).click();
    await expect(page.getByRole('dialog', { name: 'Điều hướng ứng dụng' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Mở điều hướng' })).toBeFocused();
  } else {
    await page.getByRole('textbox', { name: 'Tìm giao dịch trên toàn ứng dụng' }).fill('Ăn trưa');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await expect(page).toHaveURL(/\/transactions\?search=/, { timeout: 15_000 });
    await expect(page.getByRole('textbox', { name: 'Tìm nội dung giao dịch' })).toHaveValue('Ăn trưa');
  }
});

test('create transaction repeatedly, preserve draft and remember account', async ({ page }, testInfo) => {
  const { requests } = await mockApp(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Thêm giao dịch', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Thêm giao dịch', exact: true });
  await expect(dialog.getByRole('combobox', { name: 'Tài khoản', exact: true })).toHaveText('Tài khoản ngân hàng');
  await dialog.getByRole('spinbutton', { name: 'Số tiền', exact: false }).fill('35000');
  await pick(page, dialog.getByRole('combobox', { name: 'Tài khoản', exact: true }), 'cash');
  await pick(page, dialog.getByRole('combobox', { name: 'Danh mục', exact: true }), 'food');
  await dialog.getByRole('textbox', { name: 'Mô tả', exact: true }).fill('Cà phê sáng');
  await capture(page, testInfo, 'create-transaction');
  page.once('dialog', browserDialog => browserDialog.dismiss());
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'Mô tả', exact: true })).toHaveValue('Cà phê sáng');
  await dialog.getByRole('button', { name: 'Lưu và thêm tiếp' }).click();
  await expect(dialog.getByRole('textbox', { name: 'Mô tả', exact: true })).toHaveValue('');
  await expect(dialog.getByRole('combobox', { name: 'Tài khoản', exact: true })).toHaveText('Tiền mặt');
  expect(requests.filter(item => item.path === 'transactions')).toHaveLength(1);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await page.getByRole('button', { name: 'Thêm giao dịch', exact: true }).click();
  await expect(dialog.getByRole('combobox', { name: 'Tài khoản', exact: true })).toHaveText('Tiền mặt');
  await dialog.getByRole('spinbutton', { name: 'Số tiền', exact: false }).fill('60000');
  await pick(page, dialog.getByRole('combobox', { name: 'Danh mục', exact: true }), 'food');
  await dialog.getByRole('textbox', { name: 'Mô tả', exact: true }).fill('Ăn tối');
  await dialog.getByRole('button', { name: 'Lưu giao dịch', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  expect(requests.filter(item => item.path === 'transactions')).toHaveLength(2);
  expect(requests.filter(item => item.path === 'transactions')[0].body.transactionDate).toBe('2026-12-01T12:00:00');
});

test('network failure is explicit and retry recovers', async ({ page }, testInfo) => {
  await mockApp(page);
  let failing = true;
  await page.route('**/reports/dashboard', route => failing ? route.fulfill({ status: 500, json: { message: 'offline' } }) : route.fallback());
  await page.goto('/');
  await expect(page.getByRole('alert').filter({ hasText: 'Số dư chưa được xác nhận' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Tổng số dư', exact: false })).not.toBeVisible();
  await capture(page, testInfo, 'dashboard-error');
  failing = false;
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect(page.getByRole('link', { name: 'Tổng số dư', exact: false })).toBeVisible();
});

test('account, budget and savings forms save and reports drill into transactions', async ({ page }) => {
  const { requests } = await mockApp(page);
  await page.goto('/accounts');
  await page.getByRole('button', { name: 'Thêm tài khoản', exact: true }).click();
  let dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox', { name: 'Tên', exact: true }).fill('Ví dự phòng');
  await pick(page, dialog.getByRole('combobox', { name: 'Loại tài khoản' }), '3');
  await dialog.getByRole('spinbutton', { name: 'Số dư ban đầu' }).fill('500000');
  await dialog.getByRole('button', { name: 'Lưu tài khoản' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByText('Ví dự phòng', { exact: true })).toBeVisible();
  await page.goto('/budgets');
  await page.getByRole('button', { name: 'Tạo ngân sách', exact: true }).click();
  dialog = page.getByRole('dialog');
  await pick(page, dialog.getByRole('combobox', { name: 'Danh mục chi tiêu' }), 'food');
  await dialog.getByRole('spinbutton', { name: 'Giới hạn chi tiêu' }).fill('2000000');
  await dialog.getByRole('button', { name: 'Lưu ngân sách', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await page.getByRole('link', { name: 'Xem giao dịch', exact: false }).first().click();
  await expect(page).toHaveURL(/categoryId=food/);
  await expect(page.getByRole('combobox', { name: 'Danh mục', exact: true })).toHaveText('Ăn uống');
  await page.goto('/savings');
  await page.getByRole('button', { name: 'Tạo mục tiêu', exact: true }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox', { name: 'Tên', exact: true }).fill('Quỹ dự phòng');
  await dialog.getByRole('spinbutton', { name: 'Số tiền mục tiêu' }).fill('10000000');
  await dialog.getByRole('button', { name: 'Tạo mục tiêu', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('heading', { name: 'Quỹ dự phòng' })).toBeVisible();
  await page.getByRole('button', { name: 'Ghi nhận tích lũy', exact: true }).first().click();
  dialog = page.getByRole('dialog');
  await dialog.getByRole('spinbutton', { name: 'Số tiền', exact: true }).fill('500000');
  await dialog.getByRole('button', { name: 'Gửi ngay', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await page.goto('/reports');
  await page.getByRole('link', { name: 'Chi tiêu', exact: false }).first().click();
  await expect(page).toHaveURL(/type=2/);
  await expect(page.getByLabel('Từ ngày', { exact: true })).toHaveValue('2026-12-01');
  expect(requests.some(item => item.path === 'accounts')).toBeTruthy();
  expect(requests.some(item => item.path === 'budgets')).toBeTruthy();
  expect(requests.some(item => item.path === 'savingsgoals')).toBeTruthy();
});

test('login failure preserves input then login succeeds', async ({ page }, testInfo) => {
  await mockApp(page, false);
  let fail = true;
  await page.route('**/Auth/login', route => fail ? route.fulfill({ status: 400, json: { message: 'Thông tin đăng nhập chưa đúng.' } }) : route.fallback());
  await page.goto('/auth/login');
  await page.getByRole('textbox', { name: 'Tên đăng nhập' }).fill('demo');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('password123');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Thông tin đăng nhập chưa đúng' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Tên đăng nhập' })).toHaveValue('demo');
  await capture(page, testInfo, 'login-error');
  fail = false;
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tổng quan tài chính' })).toBeVisible();
});

test('failed save keeps input and transfer saves without a category', async ({ page }) => {
  const { requests } = await mockApp(page);
  let failing = true;
  await page.route('**/Transactions', route => route.request().method() === 'POST' && failing
    ? route.fulfill({ status: 500, json: { message: 'temporary failure' } }) : route.fallback());
  await page.goto('/');
  await page.getByRole('button', { name: 'Thêm giao dịch', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Thêm giao dịch', exact: true });
  await dialog.getByRole('button', { name: 'Chuyển tiền', exact: true }).click();
  await dialog.getByRole('spinbutton', { name: 'Số tiền', exact: false }).fill('100000');
  await pick(page, dialog.getByRole('combobox', { name: 'Tài khoản đích', exact: true }), 'cash');
  await dialog.getByRole('textbox', { name: 'Mô tả', exact: true }).fill('Rút tiền mặt');
  await dialog.getByRole('button', { name: 'Lưu giao dịch', exact: true }).click();
  await expect(page.getByText('Không thể lưu giao dịch.', { exact: false })).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'Mô tả', exact: true })).toHaveValue('Rút tiền mặt');
  failing = false;
  await dialog.getByRole('button', { name: 'Lưu giao dịch', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  const saved = requests.find(item => item.path === 'transactions')!.body;
  expect(saved.type).toBe(3);
  expect(saved.accountId).toBe('bank');
  expect(saved.toAccountId).toBe('cash');
  expect(saved.categoryId).toBeUndefined();
});
