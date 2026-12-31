import { expect, test } from '@playwright/test';

for (const locale of ['zh', 'en']) {
  test(`design lab ${locale}`, async ({ page }) => {
    await page.goto(`/${locale}/design-lab/`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(locale === 'zh' ? '设计实验室' : 'Design Lab');
    await expect(page.locator('section a[href*="/tutorials/"]').first()).toBeVisible();
    await expect(page.getByRole('progressbar')).toHaveAttribute('value', '0');
    await expect(page.locator('pre code')).toContainText('console.log');
    await expect(page.getByRole('heading', { name: /完成示例|Completion preview/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
