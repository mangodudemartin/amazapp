import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => indexedDB.deleteDatabase('birth-documentation'));
  await page.reload();
});
test('starts a session and records repeated events', async ({ page }) => {
  await page.getByRole('button', { name: 'Start session' }).click();
  const crown = page.getByRole('button', { name: 'Crown', exact: true });
  await crown.click();
  await crown.click();
  await expect(page.locator('.log article')).toHaveCount(2);
});
test('captures and recovers a shoulder timer', async ({ page }) => {
  await page.getByRole('button', { name: 'Start session' }).click();
  await page.getByRole('button', { name: 'Shoulder dystocia' }).click();
  await expect(page.getByText('Shoulder dystocia', { exact: true }).last()).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Stop shoulder timer' })).toBeVisible();
});
test('shows monitoring count controls after explicit start', async ({ page }) => {
  await page.getByRole('button', { name: 'Start session' }).click();
  await page.getByRole('link', { name: 'Monitor' }).click();
  await expect(page.getByRole('button', { name: '6', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'START' }).click();
  await expect(page.getByRole('button', { name: 'STOP' })).toBeVisible();
});
