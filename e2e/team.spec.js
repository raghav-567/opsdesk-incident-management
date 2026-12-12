import { expect, test } from '@playwright/test';

/**
 * Team management end to end. Touches only a member it creates, so the seeded members the
 * workflow specs rely on stay as they are.
 */
test.describe('team management', () => {
  test('add a member, refuse a duplicate email, deactivate and reactivate', async ({ page }) => {
    const stamp = Date.now().toString(36);
    const name = `Sam Rivera ${stamp}`;
    const email = `sam.${stamp}@opsdesk.dev`;

    await page.goto('/');
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Team' })
      .click();
    await expect(page.getByRole('heading', { level: 1, name: 'Team' })).toBeVisible();

    await page.getByLabel('Name').fill(name);
    await page.getByLabel('Email').fill(email.toUpperCase());
    await page.getByLabel('Role', { exact: true }).selectOption('lead');
    const [created] = await Promise.all([
      page.waitForResponse(
        (r) => r.request().method() === 'POST' && r.url().endsWith('/api/v1/team-members'),
      ),
      page.getByRole('button', { name: 'Add member' }).click(),
    ]);
    expect(created.status()).toBe(201);
    expect((await created.json()).data).toMatchObject({
      name,
      email,
      role: 'lead',
      isActive: true,
    });
    await expect(page.getByText(`${name} added to the team`)).toBeVisible();
    // The new member can be picked in the Acting-as selector straight away.
    await expect(page.getByLabel('Acting as').locator('option', { hasText: name })).toHaveCount(1);

    // Same email again (any case) is a 409, shown on the field.
    await page.getByLabel('Name').fill('Someone Else');
    await page.getByLabel('Email').fill(email);
    await page.getByRole('button', { name: 'Add member' }).click();
    await expect(page.getByText('A team member with this email already exists')).toBeVisible();

    const [deactivated] = await Promise.all([
      page.waitForResponse(
        (r) => r.request().method() === 'PATCH' && r.url().includes('/api/v1/team-members/'),
      ),
      page.getByRole('button', { name: `Deactivate ${name}` }).click(),
    ]);
    expect(deactivated.status()).toBe(200);
    expect((await deactivated.json()).data.isActive).toBe(false);
    await expect(page.getByRole('button', { name: `Reactivate ${name}` })).toBeVisible();
    await expect(page.getByLabel('Acting as').locator('option', { hasText: name })).toHaveCount(0);

    await page.getByRole('button', { name: `Reactivate ${name}` }).click();
    await expect(page.getByRole('button', { name: `Deactivate ${name}` })).toBeVisible();
  });
});
