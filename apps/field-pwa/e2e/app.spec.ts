import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => indexedDB.deleteDatabase('birth-documentation'));
  await page.reload();
  await page.getByRole('button', { name: 'Start session' }).click();
});

test('starts a session and records repeated events', async ({ page }) => {
  const crown = page.getByRole('button', { name: 'Crown', exact: true });
  await crown.click();
  await crown.click();
  await expect(page.locator('.session-log article')).toHaveCount(2);
});

test('captures and recovers a shoulder timer', async ({ page }) => {
  await page.getByRole('main').getByRole('link', { name: 'Shoulder dystocia', exact: true }).click();
  await page.getByRole('button', { name: 'START SHOULDER TIMER' }).click();
  await expect(page.getByRole('button', { name: 'BABY BORN' })).toBeVisible();
  await page.getByRole('link', { name: 'Session', exact: true }).click();
  await expect(page.locator('.timer-card')).toHaveCount(0);
  await page.getByRole('link', { name: 'Shoulder dystocia', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'BABY BORN' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'BABY BORN' })).toBeVisible();
  await page.getByRole('button', { name: 'BABY BORN' }).click();
  await expect(page.getByRole('heading', { name: 'Resuscitation' })).toBeVisible();
  await expect(page.locator('.session-log')).toContainText('Baby born — shoulder dystocia timer completed');
  await expect(page.locator('.session-log')).toContainText('Timer Started At');
  await expect(page.locator('.session-log')).toContainText('Timer Ended At');
  await expect(page.locator('.session-log')).toContainText('Total Seconds');
});

test('starts monitoring blank for a new session', async ({ page }) => {
  await page.getByRole('main').getByRole('link', { name: 'Fetal monitor', exact: true }).click();
  for (const count of [6, 7, 8]) {
    await page.getByRole('button', { name: `Record ${count} beats` }).click();
  }
  await expect(page.locator('.session-log article')).toHaveCount(3);
  await page.getByRole('link', { name: 'Session', exact: true }).click();
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByRole('main').getByRole('link', { name: 'Fetal monitor', exact: true }).click();
  await expect(page.locator('.heart-rate-readout')).toContainText('— bpm');
  await expect(page.locator('.session-log article')).toHaveCount(0);
  await expect(page.locator('canvas')).toHaveCount(1);
});

test('shows monitoring count controls after explicit start', async ({ page }) => {
  await page.getByRole('main').getByRole('link', { name: 'Fetal monitor', exact: true }).click();
  const count = page.getByRole('button', { name: 'Record 6 beats' });
  await expect(count).toBeEnabled();
  await count.click();
  await expect(page.locator('.session-log')).toContainText('FHT 72 bpm');
  await expect(page.locator('.heart-rate-readout')).toContainText('72.0 bpm');
  await expect(page.getByText('Heart Rate', { exact: true })).toBeVisible();
  const timerWidths = await page.locator('.monitor-timers > section').evaluateAll((panels) =>
    panels.map((panel) => panel.getBoundingClientRect().width),
  );
  expect(Math.abs(timerWidths[0] - timerWidths[1])).toBeLessThan(1);
  await expect(
    page.getByText(
      'Heart-rate baseline is an arithmetic summary of entered counts. Contraction marks show timing only.',
      { exact: true },
    ),
  ).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Start contraction' })).toBeVisible();
  await page.getByRole('button', { name: 'Start contraction' }).click();
  await expect(page.getByRole('button', { name: 'Stop contraction' })).toBeEnabled();
  await page.getByRole('button', { name: 'Stop contraction' }).click();
  await expect(page.getByRole('button', { name: 'Start contraction' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Stop contraction' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Start contraction' }).click();
  await expect(page.getByRole('button', { name: 'Start contraction' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Stop contraction' })).toBeEnabled();
  await page.getByRole('button', { name: 'Stop contraction' }).click();
  await expect(page.getByRole('button', { name: 'Start contraction' })).toBeVisible();
  await expect(page.locator('.contraction-controls strong')).toHaveText('00:00');
  await expect(page.locator('.session-log')).toContainText('Contraction stopped');
  await expect(page.locator('.session-log')).toContainText('Contraction stopped');
  await expect(page.getByRole('button', { name: 'START', exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'START', exact: true }).first().click();
  await page.getByRole('button', { name: 'Record 8 beats' }).click();
  await page.getByRole('button', { name: 'STOP', exact: true }).first().click();
  await page.getByRole('button', { name: 'START', exact: true }).first().click();
  await expect(page.locator('.heart-rate-readout')).toContainText('84.0 bpm');
  await expect(page.getByRole('button', { name: 'Record 10 beats' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Skip FHT count' })).toHaveText('skip');
  await expect(page.locator('.number-grid button')).toHaveCount(12);
});

test('records PPH additions and contractions', async ({ page }) => {
  await page.getByRole('link', { name: 'PPH', exact: true }).click();
  await page.getByRole('button', { name: '+25 mL' }).click();
  await page.getByRole('button', { name: '+50 mL' }).click();
  await expect(page.locator('.ebl-state')).toContainText('75 mL');
  await expect(page.getByRole('button', { name: 'Record PPH onset' })).toHaveCount(0);
  await expect(page.getByText('Placenta status', { exact: true })).toHaveCount(0);
  const medicationButtons = page.locator('.medication-grid button');
  await expect(medicationButtons).toHaveCount(4);
  const medicationSizes = await medicationButtons.evaluateAll((buttons) =>
    buttons.map((button) => ({
      width: button.getBoundingClientRect().width,
      height: button.getBoundingClientRect().height,
    })),
  );
  expect(new Set(medicationSizes.map((size) => size.height)).size).toBe(1);
  expect(new Set(medicationSizes.map((size) => size.width)).size).toBe(1);
  await page.getByRole('button', { name: /Pitocin 10 mL/ }).click();
  await expect(page.locator('.session-log')).toContainText('Pitocin');
  await page.getByRole('link', { name: 'Fetal monitor', exact: true }).first().click();
  await page.getByRole('button', { name: 'Start contraction' }).click();
  await page.getByRole('button', { name: 'Stop contraction' }).click();
  await expect(page.locator('.session-log')).toContainText('Contraction stopped');
});

test('corrections replace displayed record values', async ({ page }) => {
  await page.getByRole('button', { name: 'Crown', exact: true }).click();
  await page.getByRole('link', { name: 'Corrections', exact: true }).click();
  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByLabel('Event / record').fill('Crown corrected');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('cell', { name: /Crown corrected/ })).toBeVisible();
  await expect(page.getByText('Crown', { exact: true })).toHaveCount(0);
});

test('starting a maneuver starts shoulder timing and logs readable durations', async ({ page }) => {
  await page.getByRole('main').getByRole('link', { name: 'Shoulder dystocia', exact: true }).click();
  const gaskin = page.locator('.maneuver').filter({ hasText: 'Gaskin' });
  await gaskin.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('button', { name: 'BABY BORN' })).toBeVisible();
  await expect(page.locator('.session-log')).toContainText('Gaskin start');
  await gaskin.getByRole('button', { name: 'End', exact: true }).click();
  await expect(page.locator('.session-log')).toContainText('Gaskin end');
  await expect(page.locator('.session-log')).toContainText('Duration Seconds');
  await expect(page.locator('.session-log')).not.toContainText('Interval Id');
});

test('dismisses resuscitation by stopping its timer', async ({ page }) => {
  await page.getByRole('navigation').getByRole('link', { name: 'Resuscitation', exact: true }).click();
  await page.getByRole('button', { name: 'START TIMER', exact: true }).click();
  await expect(page.locator('.timer-card')).toBeVisible();
  await expect(page.locator('.session-log')).toContainText('Resuscitation timer start');
  await page.getByRole('button', { name: 'Dismiss / not needed' }).click();
  await expect(page.getByRole('heading', { name: 'Quick documentation' })).toBeVisible();
  await page.getByRole('navigation').getByRole('link', { name: 'Resuscitation', exact: true }).click();
  await expect(page.getByRole('button', { name: 'START TIMER', exact: true })).toBeVisible();
  await expect(page.locator('.timer-card')).toHaveCount(0);
  await expect(page.locator('.session-log')).toContainText('Resuscitation timer end');
  await expect(page.locator('.session-log')).toContainText('Duration Seconds');
});
