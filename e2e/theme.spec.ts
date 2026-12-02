import { test, expect } from '@playwright/test';
import { mockApp, capture } from './app-fixture';

test.setTimeout(120_000);

test('bright theme covers every authenticated page', async ({ page }, testInfo) => {
  await mockApp(page, true, true);
  const routes = [
    ['/', 'Tổng quan tài chính', 'Tổng số dư'],
    ['/accounts', 'Quản lý Tài khoản', 'Tài khoản ngân hàng'],
    ['/transactions', 'Lịch sử Giao dịch', 'Ăn trưa'],
    ['/categories', 'Quản lý Danh mục', 'Lương'],
    ['/budgets', 'Ngân sách', 'Đã vượt ngân sách'],
    ['/savings', 'Tiết kiệm', 'Chuyến đi Đà Lạt'],
    ['/reports', 'Báo cáo tài chính', 'Điểm nổi bật tháng 12/2026'],
    ['/profile', 'Hồ sơ cá nhân', 'Nguyễn Minh An'],
    ['/admin/users', 'Quản lý Người dùng', 'Danh sách thành viên'],
  ];
  for (const [route, title, loadedText] of routes) {
    await page.goto(route);
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    const main = page.locator('#main-content');
    await expect(main.getByText(loadedText, { exact: true }).first()).toBeVisible();
    const name = route === '/' ? 'dashboard' : route.slice(1).replaceAll('/', '-');
    await capture(page, testInfo, `${name}-top`);
    await main.evaluate(element => { element.scrollTop = element.scrollHeight; });
    await capture(page, testInfo, `${name}-bottom`);
  }
});

test('login, register and missing page share the bright theme', async ({ page }, testInfo) => {
  await mockApp(page, false);
  for (const [route, title] of [['/auth/login', 'Đăng nhập'], ['/auth/register', 'Đăng ký tài khoản']]) {
    await page.goto(route);
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await capture(page, testInfo, route.split('/').at(-1)!);
  }
  await page.goto('/missing-page-for-ui-test');
  await expect(page.getByRole('heading', { name: 'Trang này chưa có ở đây' })).toBeVisible();
  await capture(page, testInfo, 'not-found');
});
