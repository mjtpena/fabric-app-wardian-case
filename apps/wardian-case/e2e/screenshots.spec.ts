import { test } from '@playwright/test';

import { openApp } from '@x10/shared/e2e';

const LEAD = 'Clara Lindholm';

test.describe('Wardian Case screenshots', () => {
  test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to capture screenshots');

  test('capture 6 high-signal screenshots', async ({ page }, info) => {
    const isPhone = info.project.name === 'phone';
    await page.emulateMedia({ reducedMotion: 'reduce' });

    if (!isPhone) {
      await page.emulateMedia({ colorScheme: 'light' });
      await openApp(page, '/', LEAD);
      await page.getByTestId('demo-banner').getByRole('button').first().click().catch(() => undefined);
      await page.waitForTimeout(400);
      await page.screenshot({ path: 'docs/redesign/desktop-light-stage.png' });

      await page.emulateMedia({ colorScheme: 'dark' });
      await page.waitForTimeout(400);
      await page.screenshot({ path: 'docs/redesign/desktop-dark-stage.png' });

      await page.emulateMedia({ colorScheme: 'light' });
      await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Data quality/ }).click();
      await page.locator('[aria-label^="Scope 2"]').click();
      await page.waitForTimeout(400);
      await page.screenshot({ path: 'docs/redesign/desktop-lens.png' });

      await page.getByRole('link', { name: 'Pathway' }).first().click();
      await page.waitForTimeout(400);
      await page.screenshot({ path: 'docs/redesign/desktop-tool.png', fullPage: true });
    } else {
      await page.emulateMedia({ colorScheme: 'light' });
      await openApp(page, '/', LEAD);
      await page.getByTestId('demo-banner').getByRole('button').first().click().catch(() => undefined);
      await page.waitForTimeout(400);
      await page.screenshot({ path: 'docs/redesign/phone-light-stage.png' });

      await page.emulateMedia({ colorScheme: 'dark' });
      await page.waitForTimeout(400);
      await page.screenshot({ path: 'docs/redesign/phone-dark-stage.png' });
    }
  });
});
