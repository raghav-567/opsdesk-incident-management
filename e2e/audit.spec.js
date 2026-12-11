import { expect, test } from '@playwright/test';

/**
 * Audit of states the workflow specs do not reach: the database going down and coming back,
 * the mobile layout, and screenshots of each main screen for visual review.
 */

const CONTROL = `http://127.0.0.1:${process.env.E2E_CONTROL_PORT ?? 4101}`;
const SHOTS = 'e2e-results/screens';

test.describe('database outage', () => {
  test.afterEach(async ({ request }) => {
    await request.post(`${CONTROL}/db/connect`);
  });

  test('API answers 503 fast, the UI explains it promptly, and recovers', async ({ page, request }) => {
    expect((await request.post(`${CONTROL}/db/disconnect`)).status()).toBe(200);

    const started = Date.now();
    const list = await request.get('/api/v1/incidents');
    expect(Date.now() - started).toBeLessThan(2000);
    expect(list.status()).toBe(503);
    expect(await list.json()).toEqual({
      error: { code: 'DATABASE_UNAVAILABLE', message: 'The database is unavailable. Try again shortly.' },
    });
    const health = await request.get('/api/v1/health');
    expect(health.status()).toBe(503);
    expect((await health.json()).data).toMatchObject({ status: 'degraded', db: 'disconnected' });

    // The UI must say what is wrong while it retries, not spin silently through the retries.
    await page.goto('/incidents');
    const alert = page.getByRole('alert').filter({ hasText: 'Database unavailable' });
    await expect(alert).toBeVisible({ timeout: 5000 });
    await page.screenshot({ path: `${SHOTS}/db-down.png` });

    // Writes fail with a clear message too.
    await page.goto('/incidents/new');
    await page.getByLabel('Title').fill('Written while the database is down');
    await page.getByLabel('Severity').selectOption('Low');
    await page.getByRole('button', { name: 'Report incident' }).click();
    await expect(page.getByRole('alert').filter({ hasText: /database is unavailable/i })).toBeVisible();

    // Back up: the list loads again.
    await request.post(`${CONTROL}/db/connect`);
    await page.goto('/incidents');
    await expect(page.getByRole('table')).toBeVisible();
    expect((await request.get('/api/v1/health')).status()).toBe(200);
  });
});

test.describe('mobile layout', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('drawer navigation, incident cards and the detail page work on a phone', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'Main', exact: true })).toBeHidden();
    await page.screenshot({ path: `${SHOTS}/mobile-dashboard.png`, fullPage: true });

    await page.getByRole('button', { name: 'Open navigation' }).click();
    const drawer = page.getByRole('dialog', { name: 'Navigation' });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByLabel('Acting as')).toBeVisible();
    await drawer.getByRole('link', { name: 'Incidents' }).click();
    await expect(drawer).toBeHidden();
    await expect(page).toHaveURL(/\/incidents$/);

    await expect(page.getByRole('table')).toBeHidden();
    const cards = page.getByRole('list', { name: 'Incidents' });
    await expect(cards).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/mobile-list.png`, fullPage: true });

    await cards.getByRole('link').first().click();
    await expect(page).toHaveURL(/\/incidents\/INC-\d{4}$/);
    await expect(page.getByRole('region', { name: 'Triage' })).toBeVisible();
    // Nothing overflows horizontally.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `${SHOTS}/mobile-detail.png`, fullPage: true });
  });
});

test.describe('desktop screens', () => {
  test('dashboard, list, detail and create render without console errors', async ({ page }) => {
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/');
    await expect(page.getByRole('region', { name: 'Recent incidents' })).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/dashboard.png`, fullPage: true });

    await page.goto('/incidents?sort=severity');
    await expect(page.getByRole('table')).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/list.png` });

    await page.getByRole('table').getByRole('link').first().click();
    await expect(page.getByRole('region', { name: 'Activity' }).getByRole('listitem').first()).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/detail.png`, fullPage: true });

    await page.goto('/incidents/new');
    await page.getByRole('button', { name: 'Report incident' }).click();
    await page.screenshot({ path: `${SHOTS}/create-validation.png` });

    await page.getByRole('link', { name: 'Collapse sidebar' }).or(page.getByRole('button', { name: 'Collapse sidebar' })).click();
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/collapsed-sidebar.png` });

    expect(errors).toEqual([]);
  });
});
