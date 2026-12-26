import { expect, test, type Page } from '@playwright/test';

const pages = [
  { path: '/zh/tutorials/xiaohongshu-personal-selling/', hasCta: true },
  { path: '/zh/tutorials/xiaohongshu-launch/', hasCta: false },
  { path: '/zh/tutorials/chatgpt-content-30days/', hasCta: false },
  { path: '/en/tutorials/desk-repair-video/', hasCta: true },
  { path: '/en/tutorials/competitive-analysis/', hasCta: false },
  { path: '/en/tutorials/ppt-makeover/', hasCta: false },
  { path: '/en/tutorials/claude-code-basics/', hasCta: false },
  { path: '/en/tutorials/langchain-basics/', hasCta: false },
];

async function capture(page: Page, testInfo: import('@playwright/test').TestInfo, name: string) {
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
}

for (const { path, hasCta } of pages) {
  const name = path.split('/').filter(Boolean).pop()!;

  test(`${name}: responsive layout and images`, async ({ page }, testInfo) => {
    const expectedWidth = testInfo.project.use.viewport?.width ?? 390;
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    const images = await page.locator('article img').evaluateAll((items) =>
      items.map((image) => ({
        src: (image as HTMLImageElement).currentSrc,
        alt: (image as HTMLImageElement).alt,
        loaded: (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0,
      })),
    );
    for (const image of images) {
      expect(image.alt, `alt for ${image.src}`).not.toBe('');
      expect(image.loaded, `loaded image ${image.src}`).toBe(true);
    }

    const overflow = await page.evaluate(() => {
      const viewportWidth = document.documentElement.clientWidth;
      const offenders = Array.from(document.querySelectorAll<HTMLElement>('body *'))
        .filter((element) => {
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return rect.width > 0 && style.position !== 'fixed' && (rect.right > viewportWidth + 1 || rect.left < -1);
        })
        .slice(0, 20)
        .map((element) => ({
          tag: element.tagName,
          className: element.className,
          text: element.textContent?.trim().slice(0, 100),
          left: Math.round(element.getBoundingClientRect().left),
          right: Math.round(element.getBoundingClientRect().right),
          width: Math.round(element.getBoundingClientRect().width),
        }));
      return {
        viewportWidth,
        documentWidth: document.documentElement.scrollWidth,
        bodyWidth: document.body.scrollWidth,
        offenders,
      };
    });

    await capture(page, testInfo, 'full-page');
    expect(overflow, JSON.stringify(overflow.offenders, null, 2)).toMatchObject({
      viewportWidth: expectedWidth,
      documentWidth: expectedWidth,
      bodyWidth: expectedWidth,
    });
  });

  test(`${name}: CTA and product footer links`, async ({ page }, testInfo) => {
    await page.goto(path);
    await page.context().route(/^https:\/\//, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Link target</title>' }),
    );

    if (hasCta) {
      const cta = page.locator('article section a[target="_blank"]').first();
      await expect(cta).toBeVisible();
      await cta.scrollIntoViewIfNeeded();
      const ctaBox = await cta.boundingBox();
      expect(ctaBox?.height).toBeGreaterThanOrEqual(44);
      await expect(cta).toHaveAttribute('href', /utm_source=1hour\.guide/);
      await cta.screenshot({ path: testInfo.outputPath('cta.png') });

      const popupPromise = page.waitForEvent('popup');
      await cta.click();
      const popup = await popupPromise;
      await popup.waitForLoadState();
      await expect(popup).toHaveTitle('Link target');
      await popup.close();
    }

    for (const product of ['wuma.dev', 'zshare.wencai.app', 'shop.wencai.app']) {
      const link = page.locator(`footer a[href*="${product}"]`);
      await link.scrollIntoViewIfNeeded();
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', /utm_campaign=footer/);
      const box = await link.boundingBox();
      expect(box?.height, `${product} touch target`).toBeGreaterThanOrEqual(44);
    }
    await page.locator('footer').screenshot({ path: testInfo.outputPath('footer.png') });
  });
}
