import { expect, test } from '@playwright/test';

/**
 * The seven user workflows, end to end in Chrome against the real API and a real MongoDB.
 * Each step also checks the API response the UI triggered (status code and envelope).
 * Steps share one incident, so they run in order.
 */

const TOKEN = `e2e-${Date.now().toString(36)}`;
const TITLE = `Checkout 502s from payments gateway ${TOKEN}`;
let key; // INC-xxxx of the incident created in workflow 1

/**
 * Waits for the API call matching method + path regex (and, optionally, a predicate on its query
 * string) and returns { status, body }. The query predicate matters for list requests: without
 * it, an unrelated GET /incidents still in flight (an earlier filter, a refetch) can be taken for
 * the one the action triggered, which made the search step flaky.
 */
async function apiCall(page, method, pathRe, action, matchQuery = () => true) {
  const [response] = await Promise.all([
    page.waitForResponse((r) => {
      const url = new URL(r.url());
      return (
        r.request().method() === method && pathRe.test(url.pathname) && matchQuery(url.searchParams)
      );
    }),
    action(),
  ]);
  const text = await response.text();
  return { status: response.status(), body: text ? JSON.parse(text) : null };
}

const timeline = (page) => page.getByRole('region', { name: 'Activity' });
const triage = (page) => page.getByRole('region', { name: 'Triage' });

async function dashboardStats(request) {
  const res = await request.get('/api/v1/stats/dashboard');
  expect(res.status()).toBe(200);
  return (await res.json()).data;
}

test.describe.serial('OpsDesk workflows', () => {
  test('1. create an incident', async ({ page }) => {
    await page.goto('/incidents/new');
    await expect(page.getByRole('heading', { level: 1, name: 'Report incident' })).toBeVisible();

    // Client-side validation blocks an empty submit without calling the API.
    let posted = false;
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url().endsWith('/api/v1/incidents')) posted = true;
    });
    await page.getByRole('button', { name: 'Report incident' }).click();
    await expect(page.getByText(/title must be at least/i)).toBeVisible();
    expect(posted).toBe(false);

    await page.getByLabel('Title').fill(TITLE);
    await page.getByLabel('Severity').selectOption('High');
    await page.getByLabel('Description').fill('Error rate 12% since 14:05 UTC on /checkout.');
    await page.getByLabel('Affected service').fill('payments-gateway');
    await page.getByLabel('Tags').fill('payments, p1');

    const { status, body } = await apiCall(page, 'POST', /^\/api\/v1\/incidents$/, () =>
      page.getByRole('button', { name: 'Report incident' }).click(),
    );
    expect(status).toBe(201);
    expect(body.data).toMatchObject({
      title: TITLE,
      severity: 'High',
      status: 'Open',
      assignee: null,
      service: 'payments-gateway',
      tags: ['payments', 'p1'],
      resolvedAt: null,
    });
    expect(body.data.key).toMatch(/^INC-\d{4,}$/);
    expect(body.data.reporter).not.toHaveProperty('email');
    key = body.data.key;

    await expect(page).toHaveURL(new RegExp(`/incidents/${key}$`));
    await expect(page.getByRole('heading', { level: 1, name: TITLE })).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: `${key} reported` })).toBeVisible();
    await expect(timeline(page).getByText('reported this incident')).toBeVisible();
  });

  test('2. view and filter incidents (search, chips, assignee, sort, URL survives reload)', async ({
    page,
  }) => {
    await page.goto('/incidents');
    const table = page.getByRole('table');
    await expect(table.getByRole('row')).not.toHaveCount(1); // header + data rows

    // Search (debounced) hits the API with q and narrows to our incident.
    const search = await apiCall(
      page,
      'GET',
      /^\/api\/v1\/incidents$/,
      () => page.getByLabel('Search').fill(TOKEN),
      (q) => q.get('q') === TOKEN,
    );
    expect(search.status).toBe(200);
    expect(search.body.meta).toMatchObject({ total: 1, page: 1 });
    await expect(page).toHaveURL(new RegExp(`q=${TOKEN}`));
    await expect(table.getByRole('link', { name: TITLE })).toBeVisible();
    await expect(table.getByRole('row')).toHaveCount(2);

    // Status + severity chips and the assignee filter, each reflected in the URL and the request.
    const byStatus = await apiCall(
      page,
      'GET',
      /^\/api\/v1\/incidents$/,
      () => page.getByRole('button', { name: 'Open', exact: true }).click(),
      (q) => q.get('status') === 'Open' && q.get('q') === TOKEN,
    );
    expect(byStatus.body.data.every((i) => i.status === 'Open')).toBe(true);
    await page.getByRole('button', { name: 'High', exact: true }).click();
    await page.getByLabel('Assignee').selectOption('unassigned');
    await expect(page).toHaveURL(/status=Open/);
    await expect(page).toHaveURL(/severity=High/);
    await expect(page).toHaveURL(/assignee=unassigned/);
    await expect(table.getByRole('link', { name: TITLE })).toBeVisible();

    // A filter that excludes it shows the filtered empty state.
    await page.getByRole('button', { name: 'Resolved', exact: true }).click();
    await page.getByRole('button', { name: 'Open', exact: true }).click();
    await expect(page.getByText('No incidents match these filters')).toBeVisible();
    await page.getByRole('button', { name: 'Open', exact: true }).click();
    await page.getByRole('button', { name: 'Resolved', exact: true }).click();

    // The view survives a reload: the URL is the source of truth.
    await page.reload();
    await expect(page.getByLabel('Search')).toHaveValue(TOKEN);
    await expect(page.getByRole('button', { name: 'Open', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByLabel('Assignee')).toHaveValue('unassigned');
    await expect(page.getByRole('table').getByRole('link', { name: TITLE })).toBeVisible();

    // Clear, then sort by severity (most severe first) across all incidents.
    await page.getByRole('button', { name: 'Clear filters' }).first().click();
    await expect(page).toHaveURL(/\/incidents$/);
    const sorted = await apiCall(
      page,
      'GET',
      /^\/api\/v1\/incidents$/,
      () => page.getByLabel('Sort by').selectOption('severity'),
      (q) => q.get('sort') === 'severity',
    );
    const ranks = sorted.body.data.map((i) => ['Critical', 'High', 'Medium', 'Low'].indexOf(i.severity));
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    await expect(page.getByLabel('Order')).toHaveValue('desc');
  });

  test('3. update severity and status inline', async ({ page }) => {
    await page.goto(`/incidents/${key}`);

    const sev = await apiCall(page, 'PATCH', new RegExp(`/api/v1/incidents/${key}$`), () =>
      triage(page).getByLabel('Severity').selectOption('Critical'),
    );
    expect(sev.status).toBe(200);
    expect(sev.body.data).toMatchObject({ severity: 'Critical', severityRank: 1 });
    await expect(page.getByRole('status').filter({ hasText: 'Severity updated' })).toBeVisible();
    await expect(timeline(page).getByText('changed severity from High to Critical')).toBeVisible();

    const st = await apiCall(page, 'PATCH', new RegExp(`/api/v1/incidents/${key}$`), () =>
      triage(page).getByLabel('Status').selectOption('Investigating'),
    );
    expect(st.status).toBe(200);
    expect(st.body.data).toMatchObject({ status: 'Investigating', resolvedAt: null });
    await expect(timeline(page).getByText('changed status from Open to Investigating')).toBeVisible();

    // Survives a reload (it really was saved).
    await page.reload();
    await expect(triage(page).getByLabel('Severity')).toHaveValue('Critical');
    await expect(triage(page).getByLabel('Status')).toHaveValue('Investigating');
  });

  test('4. assign and unassign', async ({ page }) => {
    await page.goto(`/incidents/${key}`);
    // The incident header (a <header> inside <main>, so not a 'banner' landmark).
    const header = page.locator('main header');

    const assign = await apiCall(page, 'PATCH', new RegExp(`/api/v1/incidents/${key}$`), () =>
      triage(page).getByLabel('Assignee').selectOption({ label: 'Chen Wei' }),
    );
    expect(assign.status).toBe(200);
    expect(assign.body.data.assignee).toMatchObject({ name: 'Chen Wei' });
    expect(assign.body.data.assignee).not.toHaveProperty('email');
    await expect(header.getByText('Chen Wei')).toBeVisible();
    await expect(timeline(page).getByText('assigned to Chen Wei')).toBeVisible();

    const unassign = await apiCall(page, 'PATCH', new RegExp(`/api/v1/incidents/${key}$`), () =>
      triage(page).getByLabel('Assignee').selectOption(''),
    );
    expect(unassign.body.data.assignee).toBeNull();
    await expect(header.getByText('Unassigned')).toBeVisible();
    await expect(timeline(page).getByText('unassigned Chen Wei')).toBeVisible();

    // Leave it assigned for the remaining steps.
    await apiCall(page, 'PATCH', new RegExp(`/api/v1/incidents/${key}$`), () =>
      triage(page).getByLabel('Assignee').selectOption({ label: 'Chen Wei' }),
    );
    await expect(header.getByText('Chen Wei')).toBeVisible();
  });

  test('5. add a comment', async ({ page }) => {
    await page.goto(`/incidents/${key}`);
    const comments = page.getByRole('region', { name: /Comments/ });
    const box = comments.getByLabel('Add a comment');

    await expect(comments.getByRole('button', { name: 'Comment' })).toBeDisabled();
    await box.fill('Rolled back gateway to v2.3.1; error rate recovering.');
    const res = await apiCall(page, 'POST', new RegExp(`/api/v1/incidents/${key}/comments$`), () =>
      comments.getByRole('button', { name: 'Comment' }).click(),
    );
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      body: 'Rolled back gateway to v2.3.1; error rate recovering.',
    });
    expect(res.body.data.author).toHaveProperty('name');

    await expect(comments.getByText('Rolled back gateway to v2.3.1')).toBeVisible();
    await expect(box).toHaveValue('');
    await expect(timeline(page).getByText('commented').first()).toBeVisible();
  });

  test('6. resolve an incident', async ({ page, request }) => {
    const before = await dashboardStats(request);
    await page.goto(`/incidents/${key}`);

    const res = await apiCall(page, 'PATCH', new RegExp(`/api/v1/incidents/${key}$`), () =>
      triage(page).getByLabel('Status').selectOption('Resolved'),
    );
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Resolved');
    expect(Number.isNaN(Date.parse(res.body.data.resolvedAt))).toBe(false);

    await expect(page.getByText('Resolved', { exact: true }).first()).toBeVisible();
    await expect(page.locator('dt', { hasText: 'Resolved' })).toBeVisible(); // resolvedAt shown
    await expect(timeline(page).getByText('changed status from Investigating to Resolved')).toBeVisible();

    const after = await dashboardStats(request);
    expect(after.resolvedCount).toBe(before.resolvedCount + 1);
    expect(after.byStatus.Investigating).toBe(before.byStatus.Investigating - 1);

    // The dashboard UI reflects it too.
    await page.goto('/');
    await expect(page.getByText(`${after.resolvedCount} resolved`)).toBeVisible();
  });

  test('7. delete an incident', async ({ page, request }) => {
    const before = await dashboardStats(request);
    await page.goto(`/incidents/${key}`);

    await page.getByRole('button', { name: 'Delete' }).click();
    const dialog = page.getByRole('dialog', { name: `Delete ${key}?` });
    await expect(dialog).toBeVisible();
    // Cancel first: nothing happens.
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('heading', { level: 1, name: TITLE })).toBeVisible();

    await page.getByRole('button', { name: 'Delete' }).click();
    const res = await apiCall(page, 'DELETE', new RegExp(`/api/v1/incidents/${key}$`), () =>
      page.getByRole('dialog').getByRole('button', { name: 'Delete incident' }).click(),
    );
    expect(res.status).toBe(204);
    expect(res.body).toBeNull();

    await expect(page).toHaveURL(/\/incidents$/);
    await expect(page.getByRole('status').filter({ hasText: `${key} deleted` })).toBeVisible();

    // Gone from search, from its own URL, and from the dashboard.
    await page.getByLabel('Search').fill(TOKEN);
    await expect(page.getByText('No incidents match these filters')).toBeVisible();
    await page.goto(`/incidents/${key}`);
    await expect(page.getByRole('heading', { name: 'Not found' })).toBeVisible();
    await expect(page.getByText(`Incident ${key} does not exist or was deleted.`)).toBeVisible();
    const after = await dashboardStats(request);
    expect(after.total).toBe(before.total - 1);
  });
});
