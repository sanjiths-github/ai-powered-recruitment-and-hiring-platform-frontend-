import { chromium, expect } from '@playwright/test';

// Read-only UI checks: no interview or invitation is submitted.
const browser = await chromium.connectOverCDP(
  process.env.MOBILE_CDP_URL ?? 'http://127.0.0.1:9223',
);
const page = browser
  .contexts()
  .flatMap((context) => context.pages())
  .find((item) => /^http:\/\/(192\.168\.|localhost)/.test(item.url()));
if (!page) throw new Error('Connect the RemoteSaaS debug WebView first.');
const origin = new URL(page.url()).origin;
const session = await page.context().newCDPSession(page);
try {
  await session.send('Emulation.setDeviceMetricsOverride', {
    width: 320,
    height: 800,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await page.goto(origin + '/recruiter/interviews', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Search interviews', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const search = page.getByRole('textbox', { name: 'Search interviews from header' });
  await search.fill('layout check');
  await search.fill('');
  await page.getByRole('button', { name: 'View results', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Open navigation', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Close navigation', exact: true }).click();
  await page.locator('.post-job-button').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const box = await page.getByRole('dialog').boundingBox();
  if (!box || box.x < 0 || box.x + box.width > 321 || box.y < 0 || box.y + box.height > 801)
    throw new Error('Schedule dialog exceeds the viewport.');
  await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  console.log(
    'PASS: 320px interview search, navigation drawer, schedule dialog bounds and dismissal. No records submitted.',
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await session.send('Emulation.clearDeviceMetricsOverride');
  await page.goto(origin + '/recruiter/dashboard', { waitUntil: 'domcontentloaded' });
  await session.detach();
  process.exit(process.exitCode ?? 0);
}
