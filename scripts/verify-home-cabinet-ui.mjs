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
  ['Home', '/'], ['Marketplace', '/marketplace'],
  ['Pricing', '/pricing'], ['My Dashboard', '/workspace'],
];

// Start the local app with the disposable public-nav-qa Supabase fixture URL.
const fixtureHost = 'public-nav-qa.supabase.co';
const fixtureOrigin = 'https://' + fixtureHost;
const ownerId = '10000000-0000-4000-8000-000000000001';
const businessId = '10000000-0000-4000-8000-000000000002';

try {
  for (const [width, height] of viewports) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    await page.route('**/*', (route) => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    assert.equal((await page.goto(base.href)).status(), 200);
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    assert.equal(await page.locator('meta[name="theme-color"]').getAttribute('content'), '#101018');
    const cabinet = page.getByRole('region', { name: 'Digital vending machine' });
    const bounds = await cabinet.boundingBox();
    assert.deepEqual([bounds.y, bounds.width].map(Math.round), [0, width]);
    assert.ok(bounds.height >= height, "Cabinet fills the first screen");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert.equal(await page.locator('.cqa-topbar').isVisible(), false);
    const glass = await cabinet.locator('[data-cqa-glass]').boundingBox();
    assert.ok(glass.height > bounds.height * .47, 'The glass cabinet takes up most of the machine');
    assert.ok(glass.y < height * .43, 'The product shelves are visible on entry');
    const keys = cabinet.getByRole('group', { name: 'Choose a destination' });
    const buttons = await keys.getByRole('button').all();
    assert.equal(buttons.length, destinationLinks.length);
    for (const button of buttons) {
      const box = await button.boundingBox();
      assert.ok(box.height >= 44 && box.y + box.height <= height, 'Control fits in the first screen');
    }
    assert.equal(await cabinet.getByRole('link', { name: /Try the machine demo/ }).getAttribute('href'), '#machine-build-demo');
    assert.equal(await page.locator('#machine-build-demo').count(), 1);
    const build = cabinet.getByRole('button', { name: 'Build My Machine', exact: true });
    assert.equal(await keys.getByRole('button', { name: 'Home', exact: true }).getAttribute('aria-current'), 'page');
    assert.equal(await cabinet.getByRole('link', { name: 'Explore the CQA Activewear preview' }).getAttribute('href'), '/marketplace#cqa-activewear');
    const productImages = cabinet.getByRole('link', { name: 'Explore the CQA Activewear preview' }).locator('img');
    assert.equal(await productImages.count(), 4);
    await productImages.first().scrollIntoViewIfNeeded();
    await productImages.first().evaluate(img => img.decode());
    const photo = await productImages.first().boundingBox();
    assert.ok(photo.width > 0 && photo.height > 0, 'Activewear artwork is visible on the featured shelf');
    await page.evaluate(() => scrollTo(0,0));
    const creatorShelf = cabinet.getByRole('group', { name: 'Creator shelf' });
    assert.equal(await creatorShelf.getByRole('link').count(), 3);
    for (const name of ['Digital products','AI workers','Machine collection']) {
      assert.equal(await creatorShelf.getByRole('link', { name, exact: true }).count(), 1);
    }
    await cabinet.getByRole('button', { name: 'Push to browse Marketplace' }).click();
    assert.equal(await cabinet.getByRole('region', { name: 'Marketplace' }).getByRole('link').getAttribute('href'), '/marketplace');
    await page.keyboard.press('Escape');
    await build.click();
    const details = cabinet.getByRole('region', { name: 'Build My Machine' });
    assert.equal(await details.evaluate((element) => element === document.activeElement), true);
    assert.equal(await details.getByRole('link').getAttribute('href'), '/onboarding?plan=pro');
    await page.keyboard.press('Escape');
    assert.equal(await build.evaluate((element) => element === document.activeElement), true);
    if (width === 393 || width === 1440) {
      for (const [label, href] of destinationLinks.slice(1)) {
        await keys.getByRole('button', { name: label, exact: true }).click();
        const panel = cabinet.getByRole('region', { name: label, exact: true });
        assert.equal(await panel.getByRole('link').getAttribute('href'), href);
        await panel.getByRole('button', { name: 'Close compartment' }).click();
      }
      assert.equal(await cabinet.getByText('Browse destination links', { exact: true }).count(), 0);
      assert.equal(await page.locator('footer').getByRole('link', { name: 'Contact & support' }).getAttribute('href'), '/contact?service=support');
      await keys.getByRole('button', { name: 'My Dashboard', exact: true }).click();
      await cabinet.getByRole('link', { name: 'Choose your dashboard' }).click();
      await page.waitForURL('**/workspace');
      await page.getByRole('heading', { name: 'My Dashboard', exact: true }).waitFor();
      assert.equal(await page.getByRole('link', { name: 'Open Business Dashboard' }).getAttribute('href'), '/owner/dashboard');
      assert.equal(await page.getByRole('link', { name: 'Open My Orders & Downloads' }).getAttribute('href'), '/account');
      assert.equal(await page.getByRole('link', { name: /Already use the Customer Vault/ }).getAttribute('href'), '/vault');
      assert.equal(await page.getByRole('heading', { name: /Manage your workspace/ }).count(), 0, 'Public chooser contains no owner data');
      assert.equal(await page.locator('.mobile-dock, .cqa-announcement').count(), 0, 'No duplicate dock or promotional menu strip');
      const menuButton = page.locator('summary[aria-label="Open navigation menu"]');
      if (width <= 980) {
        await menuButton.click();
        assert.equal(await page.locator('.cqa-desktop-links').isVisible(), false);
      } else {
        assert.equal(await menuButton.isVisible(), false, 'No duplicate desktop menu');
      }
      const nav = page.getByRole('navigation', { name: 'Primary navigation' });
      assert.equal(await nav.count(), 1);
      assert.deepEqual(await nav.locator('a').evaluateAll(links => links.map(link => link.getAttribute('href'))), ['/', '/marketplace', '/pricing', '/workspace']);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await nav.getByRole('link', { name: 'Home', exact: true }).click();
      await page.waitForURL(base.href);
      await cabinet.getByRole('button', { name: 'Build My Machine', exact: true }).waitFor();
      await cabinet.getByRole('link', { name: 'Explore the CQA Activewear preview' }).click();
      await page.waitForURL('**/marketplace#cqa-activewear');
      const activewear = page.getByRole('region', { name: 'CQA Activewear' });
      await activewear.getByText(/not yet available to order/).waitFor();
      const conceptGrid = activewear.getByRole('list', { name: 'Activewear design concepts' });
      assert.deepEqual(await conceptGrid.locator('strong').allTextContents(), ['Logo tee', 'Pink hoodie', 'Training leggings', 'Logo cap']);
      await conceptGrid.locator('img').last().evaluate(img => img.decode());
      assert.equal(await activewear.locator('a[href*="stripe.com"]').count(), 0);
      assert.equal(await activewear.getByRole('link', { name: /Ask about CQA Activewear/ }).getAttribute('href'), '/contact?service=cqa-activewear');
      const categories = page.getByRole('navigation', { name: 'Shop categories' });
      assert.equal(await categories.getByRole('link', { name: /Digital products/ }).getAttribute('href'), '/digital-products');
      assert.equal(await categories.getByRole('link', { name: /Machine collection/ }).getAttribute('href'), '/machines');
      await activewear.getByRole('link', { name: /Ask about CQA Activewear/ }).click();
      await page.getByRole('heading', { name: 'Ask about CQA Activewear.' }).waitFor();
      await page.getByRole('textbox', { name: 'Activewear enquiry' }).waitFor();
      await page.goto(new URL('/pricing', base).href);
      const automationLink = page.getByRole('link', { name: 'Compare Automation Packages' });
      assert.equal(await page.getByRole('link', { name: 'Explore AI Workers' }).getAttribute('href'), '/workers');
      await automationLink.click();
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
    console.log(`PASS ${width}×${height}: homepage cabinet${width === 393 || width === 1440 ? ', four destinations, shopper and owner entry points, and Automations' : ''}`);
    await page.close();
  }
  const theme = await browser.newPage({ colorScheme: 'light' });
  await theme.goto(base.href);
  assert.equal(await theme.locator('html').getAttribute('data-theme'), 'dark', 'Light OS does not change the CQA default');
  await theme.getByRole('button', { name: 'Switch to light mode' }).click();
  await theme.reload();
  await theme.getByRole('button', { name: 'Switch to dark mode' }).waitFor();
  assert.equal(await theme.locator('html').getAttribute('data-theme'), 'light', 'Explicit light choice survives reload');
  await theme.evaluate(() => localStorage.removeItem('cqa-theme'));
  await theme.reload();
  assert.equal(await theme.locator('html').getAttribute('data-theme'), 'dark', 'Unknown or deleted choice falls back to dark');
  await theme.close();
  const noJS = await browser.newPage({ javaScriptEnabled: false, colorScheme: 'light' });
  await noJS.goto(base.href);
  assert.equal(await noJS.locator('html').getAttribute('data-theme'), 'dark');
  await noJS.close();
  const owner = await browser.newPage({ viewport: { width: 393, height: 851 } });
  await owner.addInitScript(({ ownerId, fixtureHost }) => {
    const expire = Math.floor(Date.now() / 1000) + 3600;
    const encode = (value) => btoa(JSON.stringify(value)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
    const token = encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode({ sub: ownerId, aud: 'authenticated', role: 'authenticated', exp: expire }) + '.fixture';
    const user = { id: ownerId, email: 'owner@example.test', aud: 'authenticated', role: 'authenticated', app_metadata: { provider: 'email' }, user_metadata: {}, created_at: new Date().toISOString() };
    localStorage.setItem('sb-' + fixtureHost.split('.')[0] + '-auth-token', JSON.stringify({ access_token: token, refresh_token: 'local-fixture', token_type: 'bearer', expires_at: expire, expires_in: 3600, user }));
  }, { ownerId, fixtureHost });
  let requestedOwner = false;
  await owner.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin === base.origin) return route.continue();
    if (url.origin !== fixtureOrigin) return route.abort();
    const headers = { 'access-control-allow-origin': base.origin, 'access-control-allow-methods': 'GET, OPTIONS', 'access-control-allow-headers': '*' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (url.pathname === '/rest/v1/cqa_businesses') {
      requestedOwner = url.searchParams.get('owner_id') === 'eq.' + ownerId;
      return route.fulfill({ headers, json: [{ id: businessId, name: 'QA Storefront', slug: 'qa-store', category: 'Retail', plan: 'starter', status: 'draft', verified: false }] });
    }
    return route.fulfill({ headers, json: [] });
  });
  await owner.goto(new URL('/owner/dashboard', base).href);
  await owner.getByRole('heading', { name: 'QA Storefront', exact: true }).waitFor();
  assert.ok(requestedOwner, 'Business fixture requested with signed-in owner filter');
  const manage = owner.getByRole('region', { name: 'Manage your workspace' });
  assert.equal(await manage.getByRole('heading', { level: 3 }).count(), 4);
  for (const [label, href] of [
    ['Machine builder', '/owner/setup'], ['Orders & dispatch', '/owner/orders'],
    ['Manage automations', '/owner/automations'], ['Connected services', '/owner/integrations'],
  ]) assert.equal(await manage.getByRole('link', { name: label, exact: true }).getAttribute('href'), href);
  assert.equal(await owner.evaluate(() => document.documentElement.scrollWidth), 393);
  console.log('PASS signed-in owner fixture: four management groups and owner-scoped business request');
  await owner.close();
} finally {
  await browser.close();
}
