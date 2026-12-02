import { Locator, Page } from '@playwright/test';

export async function pick(page: Page, trigger: Locator, value: string) {
  await trigger.click();
  await page.locator(`[role="option"][data-value="${value}"]`).click();
}
