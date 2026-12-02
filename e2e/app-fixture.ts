import { Page, expect, TestInfo } from '@playwright/test';

export const user = { id: 'ux-user', username: 'demo', fullName: 'Nguyễn Minh An', email: 'demo@example.test', isAdmin: false };
export const token = `test.${Buffer.from(JSON.stringify({ exp: 4102444800 })).toString('base64')}.signature`;
export async function mockApp(page: Page, authenticated = true, admin = false) {
  const activeUser = { ...user, isAdmin: admin };
  await page.clock.setFixedTime(new Date('2026-12-01T03:00:00Z'));
  if (authenticated) await page.addInitScript(({ user, token }) => {
    localStorage.setItem('auth-storage', JSON.stringify({ state: { user, token, refreshToken: 'test-only', isAuthenticated: true }, version: 0 }));
  }, { user: activeUser, token });
  const accounts = [{ id: 'bank', name: 'Tài khoản ngân hàng', accountType: '1', balance: 18000000, currency: 'VND', color: '#1e3a8a', icon: 'wallet', isDefault: true, createdAt: '2026-01-01' }, { id: 'cash', name: 'Tiền mặt', accountType: '3', balance: 2000000, currency: 'VND', color: '#047857', icon: 'wallet', isDefault: false, createdAt: '2026-01-01' }];
  const categories = [{ id: 'food', name: 'Ăn uống', type: 2, icon: 'utensils', color: '#047857', isSystem: false }, { id: 'salary', name: 'Lương', type: 1, icon: 'wallet', color: '#1e3a8a', isSystem: false }];
  const transactions = [{ id: 'lunch', description: 'Ăn trưa', amount: 50000, type: 2, accountId: 'bank', accountName: accounts[0].name, categoryId: 'food', categoryName: 'Ăn uống', transactionDate: '2026-12-01T12:00:00' }];
  const budgets = [{ id: 'budget-food', category: categories[0], month: 12, year: 2026, limitAmount: 1000000, spentAmount: 1100000, remainingAmount: -100000, percentage: 110 }];
  const savings = [{ id: 'trip', name: 'Chuyến đi Đà Lạt', targetAmount: 10000000, currentAmount: 2000000, remainingAmount: 8000000, percentage: 20, status: 1, icon: 'plane', color: '#1e3a8a', deadline: '2027-06-01' }];
  const requests: { path: string; body: Record<string, unknown> }[] = [];
  await page.route('**/api/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api\//, '').toLowerCase();
    if (request.method() === 'PUT' && path.startsWith('accounts/')) {
      const body = request.postDataJSON(); requests.push({ path, body });
      const account = accounts.find(item => item.id === path.split('/')[1]);
      if (account) Object.assign(account, body);
      return route.fulfill({ status: 204 });
    }
    if (request.method() === 'POST') {
      const body = request.postDataJSON(); requests.push({ path, body });
      if (path === 'transactions') {
        const account = accounts.find(item => item.id === body.accountId)!;
        const tx = { ...body, id: `tx-${transactions.length}`, accountName: account.name, categoryName: categories.find(item => item.id === body.categoryId)?.name ?? '' };
        transactions.unshift(tx);
        account.balance += body.type === 1 ? body.amount : -body.amount;
        return route.fulfill({ json: tx });
      }
      if (path === 'accounts') { const account = { ...accounts[0], ...body, id: 'new-account', balance: body.initialBalance }; accounts.push(account); return route.fulfill({ json: account }); }
      if (path === 'budgets') { const budget = { ...budgets[0], ...body, id: 'budget-new', category: categories.find(item => item.id === body.categoryId), spentAmount: 0 }; budgets.push(budget); return route.fulfill({ json: budget }); }
      if (path === 'savingsgoals') { const goal = { ...savings[0], ...body, id: 'goal-new', currentAmount: 0, status: 1 }; savings.push(goal); return route.fulfill({ json: goal }); }
      if (path.endsWith('/contribute')) { savings[0].currentAmount += body.amount; return route.fulfill({ json: savings[0] }); }
      if (path === 'auth/login') return route.fulfill({ json: { token, refreshToken: 'test-only', username: user.username, userId: user.id } });
      return route.fulfill({ status: 400, json: { message: 'Unexpected test mutation' } });
    }
    if (request.method() !== 'GET') return route.fulfill({ status: 400, json: { message: 'Unexpected test request' } });
    if (path === 'auth/me') return route.fulfill({ json: activeUser });
    if (path === 'admin/users') return route.fulfill({ json: [activeUser, { ...user, id: 'member-2', fullName: 'Trần Thanh Mai', username: 'thanhmai' }] });
    if (path === 'accounts') return route.fulfill({ json: accounts });
    if (path === 'categories') return route.fulfill({ json: categories.filter(item => !url.searchParams.get('type') || item.type === Number(url.searchParams.get('type'))) });
    if (path === 'transactions') {
      let items = [...transactions];
      for (const key of ['type', 'accountId', 'categoryId']) {
        const val = url.searchParams.get(key);
        if (val) items = items.filter(item => String(item[key as keyof typeof item]) === val);
      }
      const search = url.searchParams.get('search');
      if (search) items = items.filter(item => item.description.includes(search));
      const size = Number(url.searchParams.get('pageSize') || 20);
      return route.fulfill({ json: { items: items.slice(0, size), total: items.length, page: 1, pageSize: size } });
    }
    if (path === 'reports/dashboard') return route.fulfill({ json: { totalBalance: accounts.reduce((sum, item) => sum + item.balance, 0), totalIncome: 15000000, totalExpense: 1100000, netSavings: 13900000, month: 12, year: 2026, topExpenseCategories: [{ categoryName: 'Ăn uống', amount: 1100000, percentage: 100 }], dailyTrend: [{ date: '2026-12-01', income: 15000000, expense: 1100000 }] } });
    if (path === 'reports/monthly') return route.fulfill({ json: [{ month: 12, year: 2026, income: 15000000, expense: 1100000, net: 13900000 }, { month: 11, year: 2026, income: 12000000, expense: 1000000, net: 11000000 }] });
    if (path === 'reports/category-expenses') return route.fulfill({ json: [{ categoryName: 'Ăn uống', categoryIcon: 'utensils', amount: 1100000, percentage: 100 }] });
    if (path === 'budgets') return route.fulfill({ json: budgets.filter(item => item.month === Number(url.searchParams.get('month')) && item.year === Number(url.searchParams.get('year'))) });
    if (path === 'savingsgoals') return route.fulfill({ json: savings });
    return route.fulfill({ json: [] });
  });
  return { requests };
}

export async function capture(page: Page, testInfo: TestInfo, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await testInfo.attach(name, { body: await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true, animations: 'disabled', scale: 'css' }), contentType: 'image/png' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
}
