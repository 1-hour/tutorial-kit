import { test, expect } from '@playwright/test';

for (const locale of ['zh', 'en']) {
  test(`${locale} goal, search and focus`, async ({ page }) => {
    await page.goto(`/${locale}/`);
    await page.getByTestId('home-search').click();
    await expect(page.locator('input:visible').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByTestId('goals').locator('a').first().click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/tutorials/`));
    await page.clock.install();
    await page.getByTestId('focus-start').click();
    const bar = page.getByTestId('focus-bar');
    await bar.getByRole('button').first().click();
    const timer = bar.getByRole('timer');
    const paused = await timer.innerText();
    await page.reload();
    await expect(timer).toHaveText(paused);
    await page.clock.fastForward(61000);
    await expect(timer).toHaveText(paused);
    await bar.getByRole('button').first().click();
    await page.reload();
    await expect(timer).toBeVisible();
    await page.clock.fastForward(3601000);
    await expect(bar.getByRole('status')).toBeVisible();
    await expect(page.getByTestId('lesson-status')).toBeVisible();
    await bar.getByRole('button').last().click();
    await page.reload();
    await expect(page.getByTestId('focus-start')).toBeVisible();
    await expect(bar).toHaveCount(0);
  });
}

for (const locale of ['zh', 'en']) {
  test(`${locale} local dashboard and opt-in PNG`, async ({ page }) => {
    await page.goto(`/${locale}/tutorials/claude-code-basics/`);
    const boxes = page.getByTestId('step-checklist-claude-code-basics').getByRole('checkbox');
    await expect(boxes.first()).toBeVisible();
    for (const box of await boxes.all()) await box.check();
    const card = page.getByTestId('completion-card');
    await expect(card).toContainText(locale === 'zh' ? '成果已自验' : 'Self-verified');
    const download = page.waitForEvent('download');
    await card.getByRole('button').click();
    expect((await download).suggestedFilename()).toBe('claude-code-basics.png');
    await page.goto(`/${locale}/tutorials/`);
    await expect(page.getByTestId('tutorials-progress').getByRole('link')).toHaveAttribute('href', `/${locale}/tutorials/claude-code-basics/`);
  });
}
