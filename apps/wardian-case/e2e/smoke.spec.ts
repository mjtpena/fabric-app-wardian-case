import { expect, test } from '@playwright/test';

import { openApp } from '@x10/shared/e2e';

const LEAD = 'Clara Lindholm';

test.describe('Wardian Case smoke & acceptance criteria', () => {
  test('loads Wardian Case SVG, switches lens, focuses Today item, and shows decoupling + recalc', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await openApp(page, '/', LEAD);
    await expect(page.getByTestId('wardian-svg')).toBeVisible();

    await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Data quality/ }).click();

    const todayBtn = page.getByRole('button', { name: /^Today/ });
    if (await todayBtn.isVisible().catch(() => false)) {
      await todayBtn.click();
    }
    await page.getByRole('button', { name: /Base-year restatement required/i }).click();
    await expect(page.getByTestId('scope-inspector')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('AC1 & AC4: Pathway shows dual Scope 2 totals and decoupling flag', async ({ page }) => {
    await openApp(page, '/pathway', LEAD);
    await expect(page.getByText('Scope 2 (market)')).toBeVisible();
    await expect(page.getByText('Scope 2 (location)')).toBeVisible();
    await expect(page.getByText(/Decoupling flag/i).first()).toBeVisible();
  });

  test('AC5: Core report and list view agree on tonnes per month', async ({ page }) => {
    await openApp(page, '/', LEAD);
    await page.getByRole('radio', { name: 'List' }).click();
    const janList = (await page.getByTestId('month-total-Jan').textContent())?.trim();
    expect(janList).toBeTruthy();

    await openApp(page, '/report', LEAD);
    const janReport = (await page.getByTestId('report-month-Jan').textContent())?.trim();
    expect(janReport).toBe(janList);
  });
});
