import { expect, test } from '@playwright/test';

const catalogPath = '/zh/tutorials/';
const cards = (page: import('@playwright/test').Page) => page.locator('[data-catalog-item]');

test('catalog shows nine cards, adds nine more, and resets pagination after filtering', async ({ page }) => {
  await page.goto(catalogPath);
  await expect(cards(page)).toHaveCount(9);
  await expect(page.locator('[data-catalog-item]:visible')).toHaveCount(9);
  await expect(page.getByRole('status')).toContainText('显示 9 / 42 门课程');

  await page.getByRole('button', { name: '显示更多课程' }).click();
  await expect(cards(page)).toHaveCount(18);
  await expect(page.locator('[data-catalog-item]:visible')).toHaveCount(18);
  await expect(page.getByRole('status')).toContainText('显示 18 / 42 门课程');

  await page.getByLabel('搜索课程').fill('a');
  await expect(cards(page)).toHaveCount(9);
  await expect(page.getByRole('status')).toContainText(/显示 9 \/ \d+ 门课程/);
});

test('catalog combines fuzzy search, category, and difficulty with AND semantics', async ({ page }) => {
  await page.goto(catalogPath);
  await page.getByLabel('搜索课程').fill('Claude Code');
  await page.getByLabel('分类', { exact: true }).selectOption('ai-tools');
  await page.getByLabel('难度', { exact: true }).selectOption('beginner');
  await expect(page.locator('[data-catalog-item="claude-code-basics"]')).toBeVisible();
  await expect(page.getByRole('status')).toContainText('显示 1 / 1 门课程');

  await page.getByLabel('分类', { exact: true }).selectOption('marketing');
  await expect(page.getByText('没有符合搜索和筛选条件的课程。')).toBeVisible();
  await expect(cards(page)).toHaveCount(0);
  await page.getByRole('button', { name: '重置筛选' }).click();
  await expect(cards(page)).toHaveCount(9);
  await expect(page.getByLabel('搜索课程')).toHaveValue('');
});

test('catalog derives all four local learning states with the correct priority', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tutorial-completed', JSON.stringify([
      'claude-code-basics',
      'xiaohongshu-personal-selling',
      'git-basics',
    ]));
    localStorage.setItem('1hour-guide:step-progress:v1:claude-code-basics', JSON.stringify({ done: 6, total: 6 }));
    localStorage.setItem('1hour-guide:step-progress:v1:xiaohongshu-personal-selling', JSON.stringify({ done: 2, total: 7 }));
  });
  await page.goto(catalogPath);
  const status = page.getByLabel('学习状态', { exact: true });

  for (const [value, slug, query] of [
    ['verified', 'claude-code-basics', 'Claude Code'],
    ['in_progress', 'xiaohongshu-personal-selling', '个人售卖'],
    ['read', 'git-basics', 'Git 基础'],
    ['not_started', 'ai-chatbot', 'AI 聊天机器人'],
  ] as const) {
    await status.selectOption(value);
    await page.getByLabel('搜索课程').fill(query);
    await expect(page.locator(`[data-catalog-item="${slug}"]`)).toBeVisible();
  }

  await status.selectOption('verified');
  await page.getByLabel('搜索课程').fill('个人售卖');
  await expect(page.locator('[data-catalog-item="xiaohongshu-personal-selling"]')).toHaveCount(0);
  await status.selectOption('read');
  await page.getByLabel('搜索课程').fill('Claude Code');
  await expect(page.locator('[data-catalog-item="claude-code-basics"]')).toHaveCount(0);
  await page.getByLabel('搜索课程').fill('个人售卖');
  await expect(page.locator('[data-catalog-item="xiaohongshu-personal-selling"]')).toHaveCount(0);
});

test('catalog ignores damaged learning data without mixing it into valid states', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tutorial-completed', '{broken');
    localStorage.setItem('1hour-guide:step-progress:v1:claude-code-basics', '{broken');
    localStorage.setItem('1hour-guide:step-progress:v1:xiaohongshu-personal-selling', JSON.stringify({ done: 99, total: 7 }));
  });
  await page.goto(catalogPath);
  await page.getByLabel('学习状态', { exact: true }).selectOption('verified');
  await expect(page.locator('[data-catalog-item="claude-code-basics"]')).toHaveCount(0);
  await expect(page.locator('[data-catalog-item="xiaohongshu-personal-selling"]')).toHaveCount(0);
  await page.getByLabel('学习状态', { exact: true }).selectOption('not_started');
  await page.getByLabel('搜索课程').fill('Claude Code');
  await expect(page.locator('[data-catalog-item="claude-code-basics"]')).toBeVisible();
  await page.getByLabel('搜索课程').fill('小红书');
  await expect(page.locator('[data-catalog-item="xiaohongshu-personal-selling"]')).toBeVisible();
});

test('catalog filtering does not request content or a separate search index at runtime', async ({ page }) => {
  const contentRequests: string[] = [];
  page.on('request', (request) => {
    if (/search-index|\.mdx|\/api\/|\/content\//.test(request.url())) contentRequests.push(request.url());
  });
  await page.goto(catalogPath);
  await page.getByLabel('搜索课程').fill('Claude');
  await page.getByLabel('分类', { exact: true }).selectOption('ai-tools');
  await page.getByLabel('难度', { exact: true }).selectOption('beginner');
  await expect(page.locator('[data-catalog-item="claude-code-basics"]')).toBeVisible();
  expect(contentRequests).toEqual([]);
});

test.describe('JavaScript-disabled catalog fallback', () => {
  test.use({ javaScriptEnabled: false });

  test('all 42 courses remain visible exactly once and enhancement controls stay hidden', async ({ page }) => {
    await page.goto(catalogPath);
    await expect(cards(page)).toHaveCount(42);
    await expect(page.locator('[data-catalog-item]:visible')).toHaveCount(42);
    const slugs = await cards(page).evaluateAll((elements) => elements.map((element) => element.getAttribute('data-catalog-item')));
    expect(new Set(slugs).size).toBe(42);
    await expect(page.locator('input[type="search"]')).toBeHidden();
    await expect(page.getByRole('button', { name: '显示更多课程' })).toHaveCount(0);
  });
});
