import { test, expect } from '@playwright/test';
for (const lang of ['zh', 'en']) test(`${lang} local map`, async ({ page }) => {
  await page.goto(`/${lang}/`);
  const map = page.getByTestId('goals');
  await map.locator('select').selectOption({ index: 1 });
  const goal = await map.locator('select').inputValue();
  await map.locator('summary').click();
  const skip = map.locator('button').first();
  await skip.click();
  await expect(skip).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(map.locator('select')).toHaveValue(goal);
  await map.locator('summary').click();
  await expect(skip).toHaveAttribute('aria-pressed', 'true');
  await skip.click();
  await expect(skip).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});
