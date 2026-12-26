import { expect, test } from '@playwright/test';

const sellingPath = '/zh/tutorials/xiaohongshu-personal-selling/';
const claudeEnPath = '/en/tutorials/claude-code-basics/';
const claudeZhPath = '/zh/tutorials/claude-code-basics/';

test('selling checklist persists and is isolated from Claude progress', async ({ page }) => {
  await page.goto(sellingPath);
  const checklist = page.getByTestId('step-checklist-xiaohongshu-personal-selling');
  const first = checklist.getByRole('checkbox').first();
  await first.check();
  await expect(checklist.getByRole('progressbar')).toHaveAttribute('value', '1');
  await page.reload();
  await expect(first).toBeChecked();
  await expect(checklist.getByRole('progressbar')).toHaveAttribute('value', '1');

  await page.goto(claudeEnPath);
  const claudeChecklist = page.getByTestId('step-checklist-claude-code-basics');
  await expect(claudeChecklist.getByRole('checkbox').first()).toBeEnabled();
  await expect(claudeChecklist.getByRole('progressbar')).toHaveAttribute('value', '0');
  await expect(claudeChecklist.getByRole('checkbox').first()).not.toBeChecked();
});

test('Claude checklist restores across locales', async ({ page }) => {
  await page.goto(claudeEnPath);
  const english = page.getByTestId('step-checklist-claude-code-basics');
  await english.getByRole('checkbox').first().check();
  await page.reload();
  await expect(english.getByRole('checkbox').first()).toBeChecked();

  await page.goto(claudeZhPath);
  const chinese = page.getByTestId('step-checklist-claude-code-basics');
  await expect(chinese.getByRole('checkbox').first()).toBeChecked();
  await expect(chinese.getByRole('progressbar')).toHaveAttribute('value', '1');
});

test('damaged or blocked storage does not break checklist interaction', async ({ page }) => {
  await page.addInitScript(() => {
    const key = '1hour-guide:step-checklist:v1:xiaohongshu-personal-selling';
    localStorage.setItem(key, '{damaged');
    Storage.prototype.setItem = function () {
      throw new DOMException('Storage blocked', 'SecurityError');
    };
  });
  await page.goto(sellingPath);
  const checklist = page.getByTestId('step-checklist-xiaohongshu-personal-selling');
  const first = checklist.getByRole('checkbox').first();
  await expect(first).toBeEnabled();
  await first.check();
  await expect(first).toBeChecked();
  await expect(checklist.getByRole('progressbar')).toHaveAttribute('value', '1');
});

test('copy blocks copy exact selling copy, commands, prompts, and project rules', async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(sellingPath);
  const sellingBlock = page.getByTestId('copy-block-xiaohongshu-personal-selling-product-description');
  await sellingBlock.getByRole('button', { name: '复制', exact: true }).click();
  await expect(sellingBlock.getByRole('button', { name: '已复制 ✓' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`【包含什么】
- 60 张高清壁纸（4K，iPhone 15/16 全适配）
- 附赠 10 张 iPad 横屏版

【什么风格】
ins 冷淡风，低饱和度，适合极简桌面

【怎么交付】
下单后自动发货，你会收到一条网盘链接，
里面有全部图片；下载遇到问题可私信联系我

【版权说明】
所有图片可个人使用，禁止二次售卖

【有疑问】
评论区或私信留言，我会回`);

  await page.goto(claudeEnPath);
  const expectedCopies = [
    ['install', 'npm install -g @anthropic-ai/claude-code\nclaude --version'],
    ['start-session', 'mkdir weather-cli && cd weather-cli\nclaude'],
    [
      'weather-brief',
      'Build a Node.js CLI called "weather": takes a city name, fetches current\nconditions from OpenWeatherMap (key will live in .env), and prints a clean,\nemoji-formatted summary. Prefer zero dependencies — use native fetch.\nKeep the code in a few small files. Show me your plan first.\nErrors must end with a human-readable message and exit code 1. Provide .env.example and never commit .env.',
    ],
    [
      'project-rules',
      '## Conventions\n- ESM only, no require()\n- No new dependencies without asking first\n- Errors must exit with code 1 and a human-readable message\n- All user-facing output in English',
    ],
  ] as const;
  for (const [copyId, expected] of expectedCopies) {
    const block = page.getByTestId(`copy-block-claude-code-basics-${copyId}`);
    await block.getByRole('button', { name: 'Copy', exact: true }).click();
    await expect(block.getByRole('button', { name: 'Copied ✓' })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(expected);
  }
  await expect(page.locator('[data-testid^="copy-block-claude-code-basics-"]')).toHaveCount(7);
  const weatherExample = page.locator('article pre').filter({ hasText: 'weather "Tokyo"' });
  await expect(weatherExample).toBeVisible();
  expect(await weatherExample.evaluate((element) => element.closest('[data-testid^="copy-block-"]'))).toBeNull();
});

test('clipboard rejection reports failure and preserves the source text', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')) },
    });
  });
  await page.goto(sellingPath);
  const block = page.getByTestId('copy-block-xiaohongshu-personal-selling-product-description');
  await block.getByRole('button', { name: '复制', exact: true }).click();
  await expect(block.getByRole('button', { name: '重试复制' })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: '复制失败，请手动选择文本复制' })).toBeVisible();
  await expect(block.getByRole('button', { name: '已复制 ✓' })).toHaveCount(0);
  await expect(block.locator('code')).toContainText('【包含什么】');
});

test('decision quiz handles incomplete, ready, and each no branch', async ({ page }) => {
  await page.goto(sellingPath);
  const quiz = page.getByTestId('decision-quiz-xiaohongshu-personal-selling');
  const questions = quiz.getByRole('group');
  await expect(questions).toHaveCount(3);
  await expect(quiz.getByRole('heading', { level: 3 })).toHaveCount(1);
  await expect(quiz.getByRole('heading', { level: 4 })).toHaveCount(0);

  await questions.nth(0).getByLabel('否', { exact: true }).check();
  await questions.nth(1).getByLabel('是', { exact: true }).check();
  await questions.nth(2).getByLabel('是', { exact: true }).check();
  await expect(quiz.getByRole('heading', { level: 4 })).toHaveText('先建立持续输出习惯');

  await questions.nth(0).getByLabel('是', { exact: true }).check();
  await questions.nth(1).getByLabel('否', { exact: true }).check();
  await expect(quiz.getByRole('heading', { level: 4 })).toHaveText('重新选品，而不是靠营销补救');

  await questions.nth(1).getByLabel('是', { exact: true }).check();
  await questions.nth(2).getByLabel('否', { exact: true }).check();
  await expect(quiz.getByRole('heading', { level: 4 })).toHaveText('先选择更快的变现方式');

  await questions.nth(2).getByLabel('是', { exact: true }).check();
  await expect(quiz.getByRole('heading', { level: 4 })).toHaveText('可以小成本验证完整流程');
});

test('self-test cards support keyboard and independent expansion in both locales', async ({ page }) => {
  await page.goto(claudeEnPath);
  const cards = page.locator('#real-run-check, #error-path-check, #project-memory-check');
  await expect(cards).toHaveCount(3);
  const firstSummary = cards.nth(0).locator('summary');
  await firstSummary.focus();
  await firstSummary.press('Enter');
  await expect(cards.nth(0)).toHaveJSProperty('open', true);
  await cards.nth(1).locator('summary').click();
  await expect(cards.nth(0)).toHaveJSProperty('open', true);
  await expect(cards.nth(1)).toHaveJSProperty('open', true);
  await firstSummary.press('Space');
  await expect(cards.nth(0)).toHaveJSProperty('open', false);

  await page.goto(claudeZhPath);
  await expect(page.locator('#real-run-check, #error-path-check, #project-memory-check')).toHaveCount(3);
  await expect(page.locator('#real-run-check')).toBeVisible();
  await expect(page.locator('#error-path-check')).toBeVisible();
  await expect(page.locator('#project-memory-check')).toBeVisible();
});

test.describe('JavaScript-disabled static fallback', () => {
  test.use({ javaScriptEnabled: false });

  test('content and native answers remain readable without JavaScript', async ({ page }) => {
    await page.goto(sellingPath);
    const checklist = page.getByTestId('step-checklist-xiaohongshu-personal-selling');
    await expect(checklist).toBeVisible();
    await expect(checklist.getByRole('checkbox').first()).toBeDisabled();
    await expect(page.locator('[data-testid^="copy-block-"] button')).toHaveCount(0);
    await expect(page.locator('code').filter({ hasText: '【包含什么】' })).toBeVisible();
    await expect(page.getByText('无 JavaScript 时的判断规则：', { exact: false })).toBeVisible();

    await page.goto(claudeEnPath);
    await expect(page.locator('code').filter({ hasText: 'npm install -g @anthropic-ai/claude-code' }).first()).toBeVisible();
    await expect(page.locator('[data-testid^="copy-block-"] button')).toHaveCount(0);
    const firstCard = page.locator('#real-run-check');
    await firstCard.locator('summary').click();
    await expect(firstCard).toHaveJSProperty('open', true);
    await expect(firstCard).toContainText('actual API call');
  });
});
