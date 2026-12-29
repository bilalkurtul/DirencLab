import { test, expect } from '@playwright/test';

test.describe('DirençLab end-to-end verification', () => {
  test('navigates all screens and captures screenshots', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Çalışma Alanı' })).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'screenshots/dashboard-dark.png', fullPage: false });

    // Toggle light theme for light screenshot
    await page.getByRole('button', { name: 'Açık tema' }).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'screenshots/dashboard-light.png', fullPage: false });

    // Switch back to dark mode
    await page.getByRole('button', { name: 'Koyu tema' }).click();
    await page.waitForTimeout(300);

    // Optimizer
    await page.getByRole('button', { name: 'Akıllı Optimizasyon' }).first().click();
    await expect(page.getByRole('heading', { name: 'Akıllı Direnç Optimizasyonu' })).toBeVisible();
    await page.locator('#opt-target').fill('3.5k');
    await page.getByRole('button', { name: 'Optimizasyonu Çalıştır' }).click();
    await expect(page.getByText('Seçili Çözüm Şeması')).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'screenshots/optimizer.png', fullPage: false });

    // Color Code
    await page.getByRole('button', { name: 'Renk Kodu' }).first().click();
    await expect(page.getByRole('heading', { name: 'Direnç Renk Kodu' })).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'screenshots/color-code.png', fullPage: false });

    // Series / Parallel
    await page.getByRole('button', { name: 'Seri / Paralel' }).first().click();
    await expect(page.getByRole('heading', { name: 'Seri, Paralel ve Karma Devre', level: 1 })).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'screenshots/series-parallel.png', fullPage: false });

    // Remaining screens smoke check
    for (const navLabel of [
      'Standart Seriler',
      'Gerilim Bölücü',
      'LED Hesaplayıcı',
      'Tolerans & Güç',
      'Direnç Stokları',
      'Ek Araçlar',
      'Ayarlar',
    ]) {
      await page.getByRole('button', { name: navLabel }).first().click();
      await expect(page.locator('main h1')).toBeVisible();
    }

    // Language switch check (Turkish -> English)
    await page.getByRole('button', { name: 'Switch language' }).click();
    await expect(page.getByRole('heading', { name: 'Settings & Data' })).toBeVisible();

    // Mobile viewport screenshot
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/optimizer');
    await page.waitForTimeout(200);
    await page.screenshot({ path: 'screenshots/mobile.png', fullPage: false });
  });
});
