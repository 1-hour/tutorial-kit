import { expect, test, type Locator } from '@playwright/test';

async function expectTouchTarget(locator: Locator) {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);
}

test('homepage previews the real five-part Claude lesson without simulated output or progress', async ({ page }) => {
  await page.goto('/zh/');
  const preview = page.getByTestId('classroom-preview');
  await expect(preview).toBeVisible();
  await expect(preview).toHaveAttribute('data-lesson-slug', 'claude-code-basics');
  await expect(preview).toContainText('第 1 课，共');
  await expect(preview.locator('ol').first().locator('li')).toHaveCount(5);
  await expect(preview).toContainText('安装 Claude Code 并登录');
  await expect(preview).toContainText('首会话：下需求、看它搭骨架、批权限');
  await expect(preview).toContainText('安装 CLI、核对真实版本输出');
  await expect(preview).toContainText('成果验收包：只接受真实文件与命令证据');
  await expect(preview).toContainText('一个真实可运行、错误可控、规则可复现且未提交 .env 的天气 CLI');
  await expect(preview.locator('pre')).toHaveCount(0);
  await expect(preview.locator('[data-testid^="step-checklist-"]')).toHaveCount(0);
  await expect(preview).not.toContainText('25°C');

  const cta = preview.getByRole('link', { name: '打开这个任务' });
  await expect(cta).toHaveAttribute('href', '/zh/tutorials/claude-code-basics/#task-install');
  await cta.click();
  await expect(page).toHaveURL(/\/zh\/tutorials\/claude-code-basics\/#task-install$/);
  await expect(page.locator('#task-install')).toBeVisible();
});

test('homepage uses three principles, an exact course count, and consistent primary actions', async ({ page }) => {
  await page.goto('/zh/');
  for (const title of ['时间盒学习', '结果导向', '内置检查点']) {
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  }
  for (const title of ['新手友好', '推荐下一步', '延伸资源']) {
    await expect(page.getByRole('heading', { name: title, exact: true })).toHaveCount(0);
  }
  await expect(page.locator('body')).not.toContainText('42+');
  await expect(page.locator('.gradient-text').filter({ hasText: /^42$/ })).toHaveCount(1);

  const primary = page.getByRole('link', { name: '开始学习' }).first();
  await expect(primary).toHaveCSS('background-color', 'rgb(255, 107, 53)');
  const path = page.locator('[data-path-id="ai-cli"]');
  await expect(path.getByRole('link', { name: '从第一课开始' })).toHaveCSS('background-color', 'rgb(255, 107, 53)');
  await expectTouchTarget(path.locator('ol a').first());

  await page.goto('/zh/roadmap/');
  await expect(page.getByRole('link', { name: '开始第一条路径' })).toHaveCSS('background-color', 'rgb(255, 107, 53)');
});

test('roadmap has generic metadata, compact capability browsing, touch targets, and unique IDs', async ({ page }, testInfo) => {
  await page.goto('/zh/roadmap/');
  await expect(page.getByRole('heading', { level: 1, name: '学习路线图' })).toBeVisible();
  await expect(page).toHaveTitle(/学习路线图/);
  await expect(page).not.toHaveTitle(/AI 学习路线图/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://1hour.guide/zh/roadmap/');
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', 'https://1hour.guide/en/roadmap/');
  await expect(page.locator('body')).not.toContainText('6 层能力');

  const ids = await page.locator('[id]').evaluateAll((elements) => elements.map((element) => element.id));
  expect(new Set(ids).size).toBe(ids.length);
  const mobileLayers = page.locator('details[aria-labelledby^="mobile-layer-"]');
  const desktopLayers = page.locator('section[aria-labelledby^="desktop-layer-"]');
  await expect(mobileLayers).toHaveCount(6);
  await expect(desktopLayers).toHaveCount(6);

  const desktop = (testInfo.project.use.viewport?.width ?? 390) >= 768;
  if (desktop) {
    await expect(desktopLayers.first()).toBeVisible();
    await expect(mobileLayers.first()).toBeHidden();
    await expectTouchTarget(desktopLayers.first().locator('ol a').first());
  } else {
    await expect(mobileLayers.first()).toBeVisible();
    await expect(desktopLayers.first()).toBeHidden();
    await expectTouchTarget(mobileLayers.first().locator('summary'));
    await mobileLayers.first().locator('summary').click();
    await expect(mobileLayers.first()).toHaveJSProperty('open', true);
    await expectTouchTarget(mobileLayers.first().locator('ol a').first());
  }
});
