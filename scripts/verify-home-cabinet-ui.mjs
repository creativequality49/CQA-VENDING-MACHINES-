import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = new URL(process.env.CQA_UI_BASE_URL || 'http://127.0.0.1:3100');
if (base.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(base.hostname)) {
  throw new Error('Homepage browser QA is local-only.');
}
const browser = await chromium.launch({
  executablePath: process.env.CQA_UI_BROWSER_EXECUTABLE,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const viewports = [[320,568], [360,640], [393,851], [768,1024], [1024,600], [1280,720], [1440,900]];
const destinationLinks = [
  ['Explore Marketplace', '/marketplace'], ['Build My Machine', '/onboarding?plan=pro'],
  ['AI Workforce', '/workers'], ['Automations', '/automations'], ['Digital Products', '/digital-products'],
  ['Business Solutions', '/machines'], ['Pricing', '/pricing'], ['My Dashboard', '/owner/dashboard'],
];

try {
  for (const [width, height] of viewports) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    await page.route('**/*', (route) => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    assert.equal((await page.goto(base.href)).status(), 200);
    const cabinet = page.getByRole('region', { name: 'Your business. One machine.' });
    const bounds = await cabinet.boundingBox();
    assert.deepEqual([bounds.y, bounds.width, bounds.height].map(Math.round), [0, width, height]);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert.equal(await page.locator('.cqa-topbar').isVisible(), false);
    const keys = cabinet.getByRole('group', { name: 'Choose a destination' });
    const buttons = await keys.getByRole('button').all();
    assert.equal(buttons.length, destinationLinks.length);
    for (const button of buttons) {
      const box = await button.boundingBox();
      assert.ok(box.height >= 44 && box.y + box.height <= height, 'Control fits in the first screen');
    }
    assert.equal(await cabinet.getByRole('link', { name: /Try the machine demo/ }).getAttribute('href'), '#machine-build-demo');
    assert.equal(await page.locator('#machine-build-demo').count(), 1);
    const build = keys.getByRole('button', { name: 'Build My Machine' });
    await build.click();
    const details = cabinet.getByRole('region', { name: 'Build My Machine' });
    assert.equal(await details.evaluate((element) => element === document.activeElement), true);
    assert.equal(await details.getByRole('link').getAttribute('href'), '/onboarding?plan=pro');
    await page.keyboard.press('Escape');
    assert.equal(await build.evaluate((element) => element === document.activeElement), true);
    if (width === 393 || width === 1440) {
      for (const [label, href] of destinationLinks) {
        await keys.getByRole('button', { name: label, exact: true }).click();
        const panel = cabinet.getByRole('region', { name: label, exact: true });
        assert.equal(await panel.getByRole('link').getAttribute('href'), href);
        await panel.getByRole('button', { name: 'Close compartment' }).click();
      }
      await cabinet.getByText('Browse destination links', { exact: true }).click();
      assert.equal(await cabinet.getByRole('link', { name: 'Digital vault' }).getAttribute('href'), '/vault');
      await cabinet.getByText('Browse destination links', { exact: true }).click();
      await keys.getByRole('button', { name: 'Automations', exact: true }).click();
      await cabinet.getByRole('link', { name: /View automations/ }).click();
      await page.waitForURL('**/automations');
      await page.getByRole('heading', { name: 'Choose your automation.' }).waitFor();
      assert.equal(await page.locator('.cqa-topbar').isVisible(), true);
      const packageButtons = page.locator('#packages button[aria-pressed]');
      assert.ok(await packageButtons.count() >= 2);
      await packageButtons.nth(1).click();
      assert.equal(await packageButtons.nth(1).getAttribute('aria-pressed'), 'true');
      assert.equal(await packageButtons.first().getAttribute('aria-pressed'), 'false');
      assert.equal(await page.getByRole('link', { name: 'Register early interest' }).first().getAttribute('href'), '/founding-customers');
      assert.equal(await page.locator('main a[href*="buy.stripe.com"], main a[href*="checkout.stripe.com"]').count(), 0);
    }
    assert.deepEqual(errors, []);
    console.log(`PASS ${width}×${height}: homepage cabinet${width === 393 || width === 1440 ? ', eight destinations and Automations' : ''}`);
    await page.close();
  }
} finally {
  await browser.close();
}
