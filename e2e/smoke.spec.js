import { expect, test } from '@playwright/test';

test.describe('harness smoke test', () => {
  test('the real API is up, seeded and reachable through the Vite proxy', async ({ request }) => {
    const health = await request.get('/api/v1/health');
    expect(health.status()).toBe(200);
    expect((await health.json()).data).toMatchObject({ status: 'ok', db: 'connected' });

    const list = await request.get('/api/v1/incidents?limit=1');
    expect(list.status()).toBe(200);
    expect((await list.json()).meta.total).toBeGreaterThan(0);
  });

  test('the dashboard renders live data in Chrome', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Unresolved/ })).toBeVisible();
    await expect(page.getByLabel('Acting as')).not.toHaveValue('');
  });
});
