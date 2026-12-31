import { expect, test } from '@playwright/test';

test('one failed site does not block the rest of the board', async ({ page }) => {
  await page.goto('/');

  const failed = page.locator('[data-site-id="site-reykjavik"]');
  const healthy = page.locator('[data-site-id="site-austin"]');

  await expect(failed.locator('.pill.missing').filter({ visible: true })).toHaveText('No forecast');
  await expect(failed.getByRole('button', { name: 'Retry' }).filter({ visible: true })).toBeVisible();

  await expect(healthy.locator('.pill').filter({ visible: true })).toHaveText('Fresh forecast');
  await expect(healthy.locator('.badge').filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'This week’s board' })).toBeVisible();
});
