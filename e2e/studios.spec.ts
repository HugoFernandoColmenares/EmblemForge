import { expect, test } from '@playwright/test';

test('la forja reproduce y exporta un clip corto', async ({ page }) => {
  await page.goto('/forge');
  await expect(page.getByRole('link', { name: 'Emblem Forge' })).toBeVisible();
  await expect(page.locator('.seg-fx')).toContainText('Impacto Armagedón');
  await expect(page.locator('.readout')).not.toHaveText(/0\.00s/, { timeout: 8000 });
  const download = page.waitForEvent('download', { timeout: 90000 });
  await page.getByRole('button', { name: 'WebM' }).click();
  expect((await download).suggestedFilename()).toContain('.webm');
  await expect(page).toHaveScreenshot('forge-1440.png', { maxDiffPixelRatio: 0.08 });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page).toHaveScreenshot('forge-390.png', { maxDiffPixelRatio: 0.08 });
});

test('el códice siembra un cuadro y marca un vencedor', async ({ page }) => {
  await page.goto('/codex');
  await page.getByLabel('Combatientes, uno por línea').fill('Luis\nAna\nLuis');
  await page.getByRole('button', { name: 'Generar cuadro' }).click();
  await expect(page.getByRole('button', { name: 'Paso Franco (BYE)' })).toBeVisible();
  const ana = page.getByRole('button', { name: 'Ana' }).first();
  await ana.click();
  await expect(ana).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveScreenshot('codex-1440.png', { maxDiffPixelRatio: 0.08 });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page).toHaveScreenshot('codex-390.png', { maxDiffPixelRatio: 0.08 });
});

test('el overlay cambia el nombre y la salida no tiene cabecera', async ({ page }) => {
  await page.goto('/overlay');
  const name = page.getByLabel('Nombre P1');
  await name.fill('MAESTRO');
  await expect(name).toHaveValue('MAESTRO');
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page).toHaveScreenshot('overlay-1440.png', { maxDiffPixelRatio: 0.08 });
  await page.goto('/overlay/output');
  await expect(page.getByRole('link', { name: 'Inicio' })).toHaveCount(0);
  await expect(page.locator('canvas')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page).toHaveScreenshot('overlay-output-390.png', { maxDiffPixelRatio: 0.08 });
});
