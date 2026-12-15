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
    page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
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
    const keys = cabinet.getByRole('navigation', { name: 'Choose a destination' });
    const buttons = await keys.getByRole('link').all();
    assert.equal(buttons.length, destinationLinks.length);
    for (const button of buttons) {
      const box = await button.boundingBox();
      assert.ok(box.height >= 44 && box.y + box.height <= height, 'Control fits in the first screen');
    }
    assert.equal(await cabinet.getByRole('link', { name: /Try the machine demo/ }).getAttribute('href'), '#machine-build-demo');
    assert.equal(await page.locator('#machine-build-demo').count(), 1);
    const build = cabinet.getByRole('link', { name: 'Build My Machine', exact: true });
    assert.equal(await keys.getByRole('link', { name: 'Home', exact: true }).getAttribute('aria-current'), 'page');
    assert.equal(await cabinet.getByRole('link', { name: 'Explore the CQA Activewear preview' }).getAttribute('href'), '/marketplace#cqa-activewear');
    const wearShelf = cabinet.getByRole('group', { name: 'Featured Activewear shelf' });
    const productImages = wearShelf.locator('img');
    assert.equal(await productImages.count(), 3);
    assert.equal(await wearShelf.getByText('Price TBC').count(), 3);
    await productImages.first().scrollIntoViewIfNeeded();
    await productImages.first().evaluate(img => img.decode());
    const photo = await productImages.first().boundingBox();
    assert.ok(photo.width > 0 && photo.height > 0, 'Activewear artwork is visible on the featured shelf');
    await page.evaluate(() => scrollTo(0,0));
    const niches = cabinet.getByRole('group', { name: 'Vending niches' });
    for (const [name, prices] of [
      ['Digital kits', ['$29 AUD', '$79 AUD', '$129 AUD']],
      ['Machine plans', ['A$97/mo', 'A$297/mo', 'A$997/mo']],
      ['AI workers', ['A$49/mo', 'A$69/mo', 'A$69/mo']],
      ['Automations', ['A$596', 'A$1,146', 'A$2,446']],
    ]) {
      const control = niches.getByRole('button', { name, exact: true });
      await control.click();
      assert.equal(await control.getAttribute('aria-pressed'), 'true');
      const cards = cabinet.getByRole('group', { name: name + ' offers' }).locator('[data-cqa-offer-card]');
      assert.deepEqual(await cards.locator('b').allTextContents(), prices);
      assert.equal(await cards.locator('img').count(), 3);
      await cards.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode().then(() => {
        if (img.naturalWidth < 32) throw Error("Missing offer artwork");
      }))));
      const rows = await cards.evaluateAll(elements => elements.map(element => Math.round(element.getBoundingClientRect().top)));
      assert.equal(new Set(rows).size, 1, 'All three cards stay in one vending row');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    }
    await niches.getByRole('button', { name: 'Digital kits', exact: true }).click();
    if (process.env.CQA_SCREENSHOT_DIR && [393, 1440].includes(width)) {
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: process.env.CQA_SCREENSHOT_DIR + '/home-' + width + '.png' });
      await page.screenshot({ path: process.env.CQA_SCREENSHOT_DIR + '/CQA-neon-' + width + '.png' });
    }
    await cabinet.getByRole('button', { name: 'Push to browse Marketplace' }).click();
    assert.equal(await cabinet.getByRole('region', { name: 'Marketplace' }).getByRole('link').getAttribute('href'), '/marketplace');
    await page.keyboard.press('Escape');
    const pushButton = cabinet.getByRole('button', { name: 'Push to browse Marketplace' });
    assert.equal(await pushButton.evaluate((element) => element === document.activeElement), true);
    assert.equal(await build.getAttribute('href'), '/onboarding?plan=pro');
    assert.deepEqual(await keys.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href'))), destinationLinks.map(([, path]) => path));
    if (width === 393 || width === 1440) {
      await build.click();
      await page.waitForURL('**/onboarding?plan=pro');
      await page.getByRole('heading', { name: 'Build Your Digital Machine' }).waitFor();
      if (process.env.CQA_SCREENSHOT_DIR) await page.screenshot({ path: process.env.CQA_SCREENSHOT_DIR + '/builder-' + width + '.png', fullPage: false });
      await page.getByRole('button', { name: 'Use example' }).click();
      await page.getByRole('heading', { name: 'A first look at your machine' }).waitFor();
      await page.getByText('Example Studio', { exact: true }).first().waitFor();
      await page.getByRole('button', { name: /Next step/ }).click();
      await page.getByRole('heading', { name: 'Choose a plan and launch' }).waitFor();
      await page.getByText(/Customer payments are paused/).waitFor();
      await page.goto(base.href);
      await cabinet.getByRole('button', { name: 'Machine plans', exact: true }).click();
      await cabinet.getByRole('link', { name: /Enterprise/ }).click();
      await page.waitForURL('**/pricing?plan=elite#plan-selection');
      await page.getByRole('heading', { name: /Enterprise · Done-For-You/ }).waitFor();
      await page.getByText('First payment:', { exact: false }).waitFor();
      await page.getByText('Ongoing:', { exact: false }).waitFor();
      await page.getByText(/CQA sale fee on your sales/).waitFor();
      await page.locator('#plan-selection img').first().evaluate(img => img.decode());
      await page.goto(base.href);
      await cabinet.getByRole('button', { name: 'AI workers', exact: true }).click();
      await cabinet.getByRole('link', { name: /AI Marketing Worker/ }).click();
      await page.waitForURL('**/workers?role=marketing#workers');
      await page.getByRole('heading', { name: 'AI Marketing Worker', exact: true }).waitFor();
      await page.goto(base.href);
      await keys.getByRole('link', { name: 'Marketplace', exact: true }).click();
      await page.waitForURL('**/marketplace');
      if (process.env.CQA_SCREENSHOT_DIR) await page.screenshot({ path: process.env.CQA_SCREENSHOT_DIR + '/marketplace-' + width + '.png', fullPage: false });
      await page.getByRole('navigation', { name: 'Shop categories' }).locator('img').first().evaluate(img => img.decode());
      assert.ok(await page.locator('#marketplace-search').evaluate(search => Boolean(search.compareDocumentPosition(document.querySelector('#cqa-activewear')) & Node.DOCUMENT_POSITION_FOLLOWING)));
      await page.goto(base.href);
      await keys.getByRole('link', { name: 'Pricing', exact: true }).click();
      await page.waitForURL('**/pricing');
      await page.getByRole('heading', {name: 'Choose your machine plan.'}).waitFor();
      if (process.env.CQA_SCREENSHOT_DIR) await page.screenshot({ path: process.env.CQA_SCREENSHOT_DIR + '/pricing-' + width + '.png', fullPage: false });
      await page.goto(base.href);
      assert.equal(await page.locator('footer').getByRole('link', { name: 'Contact & support' }).getAttribute('href'), '/contact?service=support');
      await keys.getByRole('link', { name: 'My Dashboard', exact: true }).click();
      await page.waitForURL('**/workspace');
      await page.getByRole('heading', { name: 'My Dashboard', exact: true }).waitFor();
      if (process.env.CQA_SCREENSHOT_DIR) await page.screenshot({ path: process.env.CQA_SCREENSHOT_DIR + '/dashboard-' + width + '.png', fullPage: false });
      await page.getByRole('region', { name: 'Choose your dashboard' }).locator('img').last().evaluate(img => img.decode());
      const chooser = page.getByRole('region', { name: 'Choose your dashboard' });
      const business = chooser.getByRole('article', { name: 'My Business' });
      const purchases = chooser.getByRole('article', { name: 'My Purchases' });
      assert.deepEqual(await business.locator('a').evaluateAll(links => links.map(link => link.getAttribute('href'))), ['/owner/dashboard']);
      assert.deepEqual(await purchases.locator('a').evaluateAll(links => links.map(link => link.getAttribute('href'))), ['/account', '/vault']);
      assert.equal(await page.getByRole('navigation', { name: 'Account shortcuts' }).count(), 0, 'No duplicate dashboard destinations');
      for (const link of await chooser.getByRole('link').all()) {
        assert.ok((await link.boundingBox()).height >= 44, 'Dashboard actions have phone-sized targets');
      }
      assert.equal(await page.getByRole('heading', { name: /Manage your workspace/ }).count(), 0, 'Public chooser contains no owner data');
      assert.equal(await page.locator('.mobile-dock, .cqa-announcement').count(), 0, 'No duplicate dock or promotional menu strip');
      const menuButton = page.locator('summary.cqa-menu-trigger');
      if (width <= 980) {
        await menuButton.click();
        assert.equal(await page.locator('.cqa-desktop-links').isVisible(), false);
      } else {
        assert.equal(await menuButton.isVisible(), false, 'No duplicate desktop menu');
      }
      const nav = page.getByRole('navigation', { name: 'Primary navigation' });
      assert.equal(await nav.count(), 1);
      assert.equal(await nav.getByRole('link', { name: 'My Dashboard', exact: true }).getAttribute('aria-current'), 'page');
      assert.deepEqual(await nav.locator('a').evaluateAll(links => links.map(link => link.getAttribute('href'))), ['/', '/marketplace', '/pricing', '/workspace']);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await nav.getByRole('link', { name: 'Home', exact: true }).click();
      await page.waitForURL(base.href);
      await cabinet.getByRole('link', { name: 'Build My Machine', exact: true }).waitFor();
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
      await page.getByRole('heading', { name: 'Automations' }).waitFor();
      if (process.env.CQA_SCREENSHOT_DIR) await page.screenshot({ path: process.env.CQA_SCREENSHOT_DIR + '/automations-' + width + '.png', fullPage: false });
      assert.equal(await page.locator('.cqa-topbar').isVisible(), true);
      const packageButtons = page.locator('#packages button[aria-pressed]');
      assert.ok(await packageButtons.count() >= 2);
      await packageButtons.nth(1).click();
      assert.equal(await packageButtons.nth(1).getAttribute('aria-pressed'), 'true');
      assert.equal(await packageButtons.first().getAttribute('aria-pressed'), 'false');
      assert.equal(await page.getByRole('link', { name: 'Register early interest' }).first().getAttribute('href'), '/founding-customers');
      assert.equal(await page.locator('main a[href*="buy.stripe.com"], main a[href*="checkout.stripe.com"]').count(), 0);
      const specialist = page.locator('#specialists');
      const workerCards = specialist.locator('[data-cqa-offer-card]');
      assert.deepEqual(await workerCards.locator('b').allTextContents(), ['A$596', 'A$626', 'A$496']);
      const nextOffers = specialist.getByRole('button', { name: 'Next ›' });
      for (let step = 0; step < 4; step++) await nextOffers.click();
      assert.equal(await workerCards.count(), 3);
      assert.equal(await workerCards.last().locator('b').textContent(), 'A$1,246');
      assert.equal(await nextOffers.getAttribute('aria-disabled'), 'true');
      await workerCards.last().click();
      assert.ok(await specialist.getByRole('heading', { name: 'Real Estate Property Intelligence Worker' }).isVisible());
      await page.goto(new URL('/automations#real_estate_property_intelligence_worker', base).href);
      await page.waitForFunction(() => document.querySelector('#specialists button[data-cqa-offer-card][aria-pressed="true"]')?.textContent.includes('Real Estate'));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await page.goto(new URL('/digital-products#business-launch-kit', base).href);
      const firstKit = page.locator('#business-launch-kit');
      assert.equal(await firstKit.locator('b').textContent(), '$29 AUD');
      assert.equal(await page.locator('.cqa-digital-shelf').count(), 2);
      for (const shelf of await page.locator('.cqa-digital-shelf').all()) assert.equal(await shelf.locator('[data-cqa-offer-card]').count(), 3);
      await firstKit.getByText('Intended contents', { exact: true }).click();
      assert.equal(await firstKit.getByText('One-offer workbook', { exact: true }).isVisible(), true);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);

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
  await noJS.getByRole('navigation', { name: 'Choose a destination' }).getByRole('link', { name: 'Pricing', exact: true }).click();
  await noJS.waitForURL('**/pricing');
  await noJS.close();
  const guest = await browser.newPage({ viewport: { width: 393, height: 851 } });
  await guest.route('**/*', route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
  await guest.goto(new URL('/workspace', base).href);
  await guest.getByRole('link', { name: 'Open Business Dashboard' }).click();
  await guest.waitForURL(url => url.pathname === '/login' && url.searchParams.get('next') === '/owner/dashboard');
  await guest.goto(new URL('/workspace', base).href);
  await guest.getByRole('link', { name: 'Open My Orders & Downloads' }).click();
  await guest.waitForURL(url => url.pathname === '/login' && url.searchParams.get('next') === '/account');
  await guest.close();
  console.log('PASS guest dashboard routes reach their intended sign-in paths');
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
  if (process.env.CQA_SCREENSHOT_DIR) {
    await owner.screenshot({ path: process.env.CQA_SCREENSHOT_DIR + '/owner-dashboard-393.png', fullPage: false });
    await owner.setViewportSize({ width: 1440, height: 900 });
    await owner.screenshot({ path: process.env.CQA_SCREENSHOT_DIR + '/owner-dashboard-1440.png', fullPage: false });
    await owner.setViewportSize({ width: 393, height: 851 });
  }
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
