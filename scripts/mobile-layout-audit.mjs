import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

// Inspect only this project's debug WebView; never read tokens or private page text.
const browser = await chromium.connectOverCDP(
  process.env.MOBILE_CDP_URL ?? 'http://127.0.0.1:9223',
);
const page = browser
  .contexts()
  .flatMap((context) => context.pages())
  .find((item) => /^http:\/\/(192\.168\.|localhost)/.test(item.url()));
if (!page) throw new Error('Connect the RemoteSaaS debug WebView first.');
const origin = new URL(page.url()).origin;
const routes = [
  '/recruiter/dashboard',
  '/recruiter/company',
  '/recruiter/company/team',
  '/recruiter/jobs',
  '/recruiter/applicants',
  '/recruiter/candidate-matches',
  '/recruiter/interviews',
  '/recruiter/messages',
  '/recruiter/profile',
  '/mobile',
];
const results = [];
const viewportSizes = process.env.MOBILE_TEST_WIDTHS?.split(',').map(Number) ?? [null];
const session = await page.context().newCDPSession(page);
await mkdir('.mobile-tools/layout', { recursive: true });
try {
  for (const width of viewportSizes) {
    if (width)
      await session.send('Emulation.setDeviceMetricsOverride', {
        width,
        height: 800,
        deviceScaleFactor: 1,
        mobile: true,
      });
    for (const route of routes) {
      await page.goto(origin + route, { waitUntil: 'domcontentloaded', timeout: 90000 });
      await page.locator('.mobile-bottom-nav').waitFor({ timeout: 30000 });
      await page.waitForTimeout(1000);
      const metrics = await page.evaluate(() => ({
        width: document.documentElement.clientWidth,
        visualWidth: innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        overflow: [...document.querySelectorAll('body *')]
          .filter((element) => {
            const box = element.getBoundingClientRect();
            if (
              !box.width ||
              box.right <= document.documentElement.clientWidth + 2 ||
              box.left < 0 ||
              element.closest('.sr-only')
            )
              return false;
            let parent = element.parentElement;
            while (parent && parent !== document.body) {
              if (['auto', 'scroll', 'hidden', 'clip'].includes(getComputedStyle(parent).overflowX))
                return false;
              parent = parent.parentElement;
            }
            return true;
          })
          .slice(0, 15)
          .map((element) => ({
            tag: element.tagName,
            class: String(element.className),
            width: Math.round(element.getBoundingClientRect().width),
          })),
      }));
      results.push({ route, ...metrics });
      if (!width)
        await page.screenshot({ path: `.mobile-tools/layout/${route.replaceAll('/', '-')}.png` });
    }
  }
  await writeFile('.mobile-tools/layout/results.json', JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
  if (
    results.some(
      (result) =>
        result.scrollWidth > result.width + 2 ||
        result.visualWidth > result.width + 2 ||
        result.overflow.length,
    )
  )
    process.exitCode = 1;
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  if (!page.isClosed()) {
    await session.send('Emulation.clearDeviceMetricsOverride');
    await page.goto(origin + '/recruiter/dashboard', { waitUntil: 'domcontentloaded' });
    await session.detach();
  }
  // Closing a CDP browser would terminate the user's Android WebView. Disconnect only.
  process.exit(process.exitCode ?? 0);
}
