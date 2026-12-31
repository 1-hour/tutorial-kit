import { expect, test, type Locator } from '@playwright/test';

const sellingPath = '/zh/tutorials/xiaohongshu-personal-selling/';
const claudeZhPath = '/zh/tutorials/claude-code-basics/';
const claudeEnPath = '/en/tutorials/claude-code-basics/';

type AnalyticsEvent = [string, string, Record<string, unknown>];

async function expectTouchTarget(locator: Locator) {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);
}

async function completeChecklist(checklist: Locator) {
  const boxes = checklist.getByRole('checkbox');
  const count = await boxes.count();
  for (let index = 0; index < count; index += 1) {
    if (!(await boxes.nth(index).isChecked())) await boxes.nth(index).check();
  }
  return count;
}

test('navigation, search, and language controls remain available at every viewport', async ({ page }, testInfo) => {
  await page.goto('/zh/');
  const desktop = (testInfo.project.use.viewport?.width ?? 390) >= 1024;
  const search = page.getByRole('button', { name: '搜索教程...', exact: true });
  const language = page.getByRole('button', { name: '切换语言', exact: true });
  await expectTouchTarget(search);
  await expectTouchTarget(language);

  const menu = page.locator('header details > summary');
  if (desktop) {
    await expect(menu).toBeHidden();
    await expect(page.locator('header > div > div > nav').getByRole('link')).toHaveCount(5);
  } else {
    await expectTouchTarget(menu);
    await menu.click();
    const links = page.locator('header details nav').getByRole('link');
    await expect(links).toHaveCount(5);
    for (let index = 0; index < 5; index += 1) await expectTouchTarget(links.nth(index));
    await menu.click();
  }

  await search.click();
  const input = page.getByPlaceholder('搜索教程...');
  await expect(input).toBeFocused();
  await input.fill('Claude');
  await expect(page.locator('.fixed a[href="/zh/tutorials/claude-code-basics/"]')).toBeVisible();
  await page.getByRole('button', { name: 'ESC', exact: true }).click();
  await expect(input).toHaveCount(0);

  await language.click();
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await expect(page).toHaveURL(/\/en\/$/);
});

test('reading, practice, and self-verification are separate and can be downgraded', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tutorial-completed', JSON.stringify(['claude-code-basics', 'unknown-slug']));
    localStorage.setItem('1hour-guide:step-progress:v1:unknown-slug', JSON.stringify({ done: 2, total: 2 }));
  });
  await page.goto(claudeZhPath);
  const status = page.getByTestId('lesson-status');
  const checklist = page.getByTestId('step-checklist-claude-code-basics');
  await expect(status).toContainText('已阅读');
  await expect(status).not.toContainText('成果已自行验收');

  const boxes = checklist.getByRole('checkbox');
  await expect(boxes).toHaveCount(6);
  await boxes.first().check();
  await expect(status).toContainText('实操进行中 1/6');
  await expect(status).toContainText('阅读');

  await completeChecklist(checklist);
  await expect(status).toContainText('成果已自行验收');
  await page.goto('/zh/tutorials/');
  const progress = page.getByTestId('tutorials-progress');
  await expect(progress).toContainText('已阅读 1 篇');
  await expect(progress).toContainText('进行中 0 门');
  await expect(progress).toContainText('成果已验收 1 门');

  await page.goto(claudeZhPath);
  await checklist.getByRole('checkbox').first().uncheck();
  await expect(status).toContainText('实操进行中 5/6');
  await page.goto('/zh/tutorials/');
  await expect(progress).toContainText('成果已验收 0 门');
  await expect(progress).toContainText('进行中 1 门');
});

test('scrolling marks only reading, never practical completion', async ({ page }) => {
  await page.goto(sellingPath);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.getByTestId('lesson-status')).toContainText('已阅读');
  await expect(page.getByTestId('lesson-status')).not.toContainText('成果已自行验收');
  await expect(page.getByTestId('step-checklist-xiaohongshu-personal-selling').getByRole('progressbar')).toHaveAttribute('value', '0');
  const summary = await page.evaluate(() => JSON.parse(localStorage.getItem('1hour-guide:step-progress:v1:xiaohongshu-personal-selling') ?? 'null'));
  expect(summary).toEqual({ done: 0, total: 7 });
});

test('lesson analytics deduplicates start, measures verification, and does not backfill old progress', async ({ page }) => {
  await page.addInitScript(() => {
    const target = window as unknown as { __lessonEvents: AnalyticsEvent[] };
    target.__lessonEvents = [];
    Object.defineProperty(target, 'gtag', {
      configurable: false,
      writable: false,
      value: (...args: unknown[]) => target.__lessonEvents.push(args as AnalyticsEvent),
    });
  });
  await page.goto(claudeEnPath);
  const boxes = page.getByTestId('step-checklist-claude-code-basics').getByRole('checkbox');
  await boxes.first().check();
  await boxes.first().uncheck();
  await boxes.first().check();
  await completeChecklist(page.getByTestId('step-checklist-claude-code-basics'));
  await boxes.last().uncheck();
  await boxes.last().check();

  const events = await page.evaluate(() => (window as unknown as { __lessonEvents: AnalyticsEvent[] }).__lessonEvents);
  const starts = events.filter((event) => event[1] === 'lesson_start');
  const outcomes = events.filter((event) => event[1] === 'lesson_outcome_self_verified');
  expect(starts, JSON.stringify(events)).toHaveLength(1);
  expect(events.filter((event) => event[1] === 'lesson_step_completed')).toHaveLength(await boxes.count());
  expect(events.filter((event) => event[1] === 'lesson_completed')).toEqual([
    ['event', 'lesson_completed', { tutorial_slug: 'claude-code-basics', locale: 'en' }],
  ]);
  expect(outcomes).toHaveLength(1);
  expect(outcomes[0][2].step_id).toBe('outcome-verified');
  expect(Number.isInteger(outcomes[0][2].elapsed_seconds)).toBe(true);
  expect(outcomes[0][2].elapsed_seconds as number).toBeGreaterThanOrEqual(0);
  expect(JSON.stringify(outcomes[0][2])).not.toContain('npm');
});

test('continue-learning resumes a valid local lesson and records only the resume event', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('1hour-guide:last-tutorial:v1', 'claude-code-basics');
    localStorage.setItem('1hour-guide:step-progress:v1:claude-code-basics', JSON.stringify({ done: 2, total: 6 }));
    Object.defineProperty(window, 'gtag', {
      configurable: false,
      writable: false,
      value: (...args: unknown[]) => {
        const events = JSON.parse(localStorage.getItem('__test-lesson-events') ?? '[]') as AnalyticsEvent[];
        events.push(args as AnalyticsEvent);
        localStorage.setItem('__test-lesson-events', JSON.stringify(events));
      },
    });
  });
  await page.goto('/en/tutorials/');
  const resume = page.getByRole('link', { name: 'Resume lesson →' });
  await expect(resume).toBeVisible();
  await expect(page.getByRole('region', { name: 'Continue learning' })).toContainText('Practice 2/6');
  await resume.click();
  await expect(page).toHaveURL(/\/en\/tutorials\/claude-code-basics\/$/);
  const events = await page.evaluate(() => JSON.parse(localStorage.getItem('__test-lesson-events') ?? '[]') as AnalyticsEvent[]);
  const resumes = events.filter((event) => event[1] === 'lesson_resume');
  expect(resumes).toHaveLength(1);
  expect(resumes[0][2]).toMatchObject({ tutorial_slug: 'claude-code-basics', locale: 'en' });
});

test('legacy checklist progress does not invent a start time', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('1hour-guide:step-checklist:v1:claude-code-basics', JSON.stringify(['install']));
    const target = window as unknown as { __lessonEvents: AnalyticsEvent[] };
    target.__lessonEvents = [];
    Object.defineProperty(target, 'gtag', {
      configurable: false,
      writable: false,
      value: (...args: unknown[]) => target.__lessonEvents.push(args as AnalyticsEvent),
    });
  });
  await page.goto(claudeEnPath);
  const boxes = page.getByTestId('step-checklist-claude-code-basics').getByRole('checkbox');
  await expect(boxes.first()).toBeChecked();
  await boxes.nth(1).check();
  const events = await page.evaluate(() => (window as unknown as { __lessonEvents: AnalyticsEvent[] }).__lessonEvents);
  expect(events.filter((event) => event[1] === 'lesson_step_completed')).toHaveLength(1);
  expect(events.filter((event) => event[1] === 'lesson_start')).toHaveLength(0);
  expect(await page.evaluate(() => localStorage.getItem('1hour-guide:lesson-started-at:v1:claude-code-basics'))).toBeNull();
});

test('analytics failures cannot block local checklist progress', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'gtag', {
      configurable: false,
      writable: false,
      value: () => {
        throw new Error('Analytics unavailable');
      },
    });
  });
  await page.goto(claudeEnPath);
  const first = page.getByTestId('step-checklist-claude-code-basics').getByRole('checkbox').first();
  await first.check();
  await expect(first).toBeChecked();
  await expect(page.getByTestId('lesson-status')).toContainText('In progress 1/6');
});

test('pilot task anchors, quiz placement, and HowTo schemas match the lesson structure', async ({ page }) => {
  await page.goto(sellingPath);
  const sellingTasks = page.locator('article section[id^="task-"]');
  await expect(sellingTasks).toHaveCount(7);
  await expect(page.getByTestId('decision-quiz-xiaohongshu-personal-selling')).toHaveCount(1);
  await expect(sellingTasks.first().getByTestId('decision-quiz-xiaohongshu-personal-selling')).toBeVisible();
  const sellingChecklist = page.getByTestId('step-checklist-xiaohongshu-personal-selling');
  await expect(sellingChecklist.getByRole('checkbox')).toHaveCount(7);
  const taskLinks = sellingChecklist.locator('a[href^="#task-"]');
  await expect(taskLinks).toHaveCount(7);
  for (let index = 0; index < 7; index += 1) {
    const id = await taskLinks.nth(index).getAttribute('href');
    await expect(page.locator(`article section[id="${id?.slice(1)}"]`)).toHaveCount(1);
  }

  for (const [path, stepCount, taskCount] of [[sellingPath, 6, 7], [claudeEnPath, 5, 6], [claudeZhPath, 5, 6]] as const) {
    await page.goto(path);
    const schemas = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) => JSON.parse(text));
    const howTo = schemas.find((schema) => schema['@type'] === 'HowTo');
    expect(howTo.totalTime).toBe('PT60M');
    expect(howTo.step).toHaveLength(stepCount);
    await expect(page.locator('article section[id^="task-"]')).toHaveCount(taskCount);
  }

  await page.goto('/zh/tutorials/xiaohongshu-launch/');
  await expect(page.locator('article section[id^="task-"]')).toHaveCount(0);
});

test('task controls complete idempotently, follow real anchors, and keep all progress in sync', async ({ page }) => {
  await page.addInitScript(() => {
    const target = window as unknown as { __lessonEvents: AnalyticsEvent[] };
    target.__lessonEvents = [];
    Object.defineProperty(target, 'gtag', {
      configurable: false,
      writable: false,
      value: (...args: unknown[]) => target.__lessonEvents.push(args as AnalyticsEvent),
    });
  });
  await page.goto(claudeEnPath);
  const checklist = page.getByTestId('step-checklist-claude-code-basics');
  const tasks = ['install', 'first-session', 'iterate', 'project-rules', 'verify-cli', 'outcome-verified'];

  for (let index = 0; index < tasks.length; index += 1) {
    const id = tasks[index];
    await page.getByTestId(`complete-task-${id}`).click();
    if (index < tasks.length - 1) {
      const nextId = tasks[index + 1];
      await expect(page).toHaveURL(new RegExp(`#task-${nextId}$`));
      await expect(page.locator(`#task-${nextId}-title`)).toBeFocused();
    } else {
      await expect(page).toHaveURL(/#lesson-checklist$/);
      await expect(checklist).toBeFocused();
    }
    await expect(checklist.getByRole('checkbox').nth(index)).toBeChecked();
  }
  await expect(page.getByTestId('lesson-status')).toContainText('Outcome self-verified');
  await expect(checklist.getByRole('progressbar')).toHaveAttribute('value', '6');

  await page.getByTestId('complete-task-outcome-verified').click();
  const events = await page.evaluate(() => (window as unknown as { __lessonEvents: AnalyticsEvent[] }).__lessonEvents);
  expect(events.filter((event) => event[1] === 'lesson_start')).toHaveLength(1);
  expect(events.filter((event) => event[1] === 'lesson_step_completed')).toHaveLength(6);
  expect(events.filter((event) => event[1] === 'lesson_outcome_self_verified')).toHaveLength(1);

  await checklist.getByRole('checkbox').first().uncheck();
  await expect(page.getByTestId('lesson-status')).toContainText('In progress 5/6');
  await expect(checklist.getByRole('progressbar')).toHaveAttribute('value', '5');
});

test('task controls and checklist share the same in-memory fallback when storage is blocked', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Storage blocked', 'SecurityError');
    };
  });
  await page.goto(claudeEnPath);
  await page.getByTestId('complete-task-install').click();
  await expect(page.getByTestId('step-checklist-claude-code-basics').getByRole('checkbox').first()).toBeChecked();
  await expect(page.getByTestId('lesson-status')).toContainText('In progress 1/6');
  const summary = await page.evaluate(() => localStorage.getItem('1hour-guide:step-progress:v1:claude-code-basics'));
  expect(summary).toBeNull();
});

test('step navigation exposes current position without completing on scroll', async ({ page }, testInfo) => {
  await page.goto(claudeZhPath);
  const desktop = (testInfo.project.use.viewport?.width ?? 390) >= 1024;
  const navigation = page.getByTestId(desktop ? 'desktop-lesson-navigation' : 'mobile-lesson-navigation');
  await expect(navigation).toBeVisible();
  if (!desktop) await navigation.locator('summary').click();
  const target = page.getByTestId(`${desktop ? 'desktop' : 'mobile'}-step-iterate`);
  await target.click();
  await expect(page).toHaveURL(/#task-iterate$/);
  await expect(target).toHaveAttribute('aria-current', 'step');
  await expect(page.getByTestId('step-checklist-claude-code-basics').getByRole('progressbar')).toHaveAttribute('value', '0');
  await page.goto('/zh/tutorials/xiaohongshu-launch/');
  await expect(page.locator('[data-testid^="complete-task-"]')).toHaveCount(0);
  await expect(page.getByTestId('desktop-lesson-navigation')).toHaveCount(0);
});

test('outcome paths are complete, shared, localized, and included in the sitemap', async ({ page }) => {
  for (const [locale, pathCount] of [['zh', 3], ['en', 2]] as const) {
    const courseLinks = new Set<string>();
    for (const suffix of ['', 'tutorials/', 'roadmap/']) {
      await page.goto(`/${locale}/${suffix}`);
      const paths = page.locator('[data-path-id]');
      await expect(paths).toHaveCount(pathCount);
      await expect(page.locator(`[data-path-id="ai-cli"]`)).toBeVisible();
      await expect(page.locator(`[data-path-id="app-mvp"]`)).toBeVisible();
      await expect(page.locator('[data-path-id="xiaohongshu-digital-product"]')).toHaveCount(locale === 'zh' ? 1 : 0);
      const hrefs = await paths.locator('a[href^="/"]').evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).getAttribute('href') ?? ''));
      hrefs.forEach((href) => courseLinks.add(href));
    }
    for (const href of courseLinks) {
      const response = await page.request.get(href);
      expect(response.ok(), `${href} should resolve`).toBe(true);
    }
    await page.goto(`/${locale}/roadmap/`);
    await expect(page.locator('body')).not.toContainText('237');
  }

  const sitemap = await page.request.get('/sitemap.xml');
  expect(sitemap.ok()).toBe(true);
  const xml = await sitemap.text();
  expect(xml).toContain('/zh/roadmap/');
  expect(xml).toContain('/en/roadmap/');
});

test('Chinese dates, checkpoints, answers, durations, and lesson status are localized and unobstructed', async ({ page }) => {
  await page.goto('/zh/tutorials/xiaohongshu-launch/');
  await expect(page.locator('article header')).toContainText(/\d{4}年\d{1,2}月\d{1,2}日/);
  await expect(page.getByText('检查点', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Checkpoint', { exact: true })).toHaveCount(0);
  await expect(page.locator('summary').filter({ hasText: '查看答案' }).first()).toBeVisible();
  await expect(page.locator('summary').filter({ hasText: 'Show answer' })).toHaveCount(0);
  await expect(page.locator('article a[href="/zh/tutorials/xiaohongshu-personal-selling/"]').last()).toContainText('分钟');
  const status = page.getByTestId('lesson-status');
  await expect(status).toBeVisible();
  expect(await status.evaluate((element) => getComputedStyle(element).position)).not.toBe('fixed');
});

test.describe('JavaScript-disabled classroom fallback', () => {
  test.use({ javaScriptEnabled: false });

  test('navigation, answers, decision rules, and task links work without JavaScript', async ({ page }, testInfo) => {
    await page.goto(sellingPath);
    const menu = page.locator('header details > summary');
    if ((testInfo.project.use.viewport?.width ?? 390) < 1024) {
      await menu.click();
      await expect(page.locator('header details nav').getByRole('link')).toHaveCount(5);
    }
    await expect(page.getByText('无 JavaScript 时的判断规则：', { exact: false })).toBeVisible();
    const firstTaskLink = page.getByTestId('step-checklist-xiaohongshu-personal-selling').locator('a[href^="#task-"]').first();
    const href = await firstTaskLink.getAttribute('href');
    await firstTaskLink.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(page.locator(`article section[id="${href?.slice(1)}"]`)).toBeVisible();

    const lessonNavigation = page.getByTestId(
      (testInfo.project.use.viewport?.width ?? 390) >= 1024
        ? 'desktop-lesson-navigation'
        : 'mobile-lesson-navigation',
    );
    await expect(lessonNavigation).toBeVisible();
    if ((testInfo.project.use.viewport?.width ?? 390) < 1024) {
      await lessonNavigation.locator('summary').click();
      await expect(lessonNavigation).toHaveJSProperty('open', true);
    }
    await page.getByTestId('complete-task-fit-check').click();
    await expect(page).toHaveURL(/#task-choose-product$/);
    expect(await page.evaluate(() => localStorage.getItem('1hour-guide:step-checklist:v1:xiaohongshu-personal-selling'))).toBeNull();

    await page.goto('/zh/tutorials/xiaohongshu-launch/');
    const answer = page.locator('article details').filter({ has: page.locator('summary', { hasText: '查看答案' }) }).first();
    await answer.locator('summary').click();
    await expect(answer).toHaveJSProperty('open', true);
  });
});
