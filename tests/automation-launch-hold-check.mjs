import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);

function load(path, mocks = {}, globals = {}) {
  const code = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText;
  const module = { exports: {} };
  const resolve = id => Object.hasOwn(mocks, id) ? mocks[id] : require(id);
  new Function('require', 'module', 'exports', ...Object.keys(globals), code)(
    resolve, module, module.exports, ...Object.values(globals),
  );
  return module.exports;
}

const catalog = load('lib/cqa-automation-catalog.ts');
const marketplace = load('lib/cqa-marketplace.ts', {
  '@/lib/cqa-supabase-config': load('lib/cqa-supabase-config.ts'),
});
const sellable = catalog.CQA_AUTOMATION_OFFERS.filter(offer => offer.paymentUrl);
const stub = { __esModule: true, default: () => null };

function renderPages(env) {
  const gates = load('lib/cqa-launch-gate.ts', {}, { process: { env } });
  const style = { default: {} };
  const mocks = {
    'next/link': { __esModule: true, default: props => React.createElement('a', props, props.children) },
    '@/components/JourneyNav': stub,
    '@/components/MachineArtwork': stub,
    '@/lib/cqa-automation-catalog': catalog,
    '@/lib/cqa-launch-gate': gates,
    '@/lib/cqa-marketplace': marketplace,
    '@/app/journey.module.css': style,
    '../journey.module.css': style,
    './pricing-board.module.css': style,
  };
  let cabinet;
  const automations = load('app/automations/page.tsx', {
    ...mocks,
    '@/components/VendingConsole': {
      __esModule: true,
      default: props => { cabinet = props; return null; },
    },
  });
  const pricing = load('app/pricing/page.tsx', mocks);
  const automationHtml = renderToStaticMarkup(React.createElement(automations.default));
  const pricingHtml = renderToStaticMarkup(React.createElement(pricing.default));
  return { automationHtml, pricingHtml, cabinet, gates, metadata: automations.metadata };
}

function assertWorkflowHandoff({ automationHtml, pricingHtml, cabinet }) {
  assert.equal(cabinet.title, 'CQA Automation Machine');
  assert.equal(cabinet.actionLabel, 'View workflow');
  assert.equal(cabinet.items.length, 6);
  for (const item of cabinet.items) {
    assert.ok(automationHtml.includes(`id="${item.href.slice(1)}"`));
    assert.equal(item.price, undefined, 'The cabinet does not display duplicate pricing');
  }
  for (const { id } of sellable) {
    assert.ok(automationHtml.includes(`href="/pricing#automation-${id}"`));
    assert.ok(pricingHtml.includes(`id="automation-${id}"`));
    assert.ok(pricingHtml.includes(`href="/automations#${id}"`));
  }
  assert.doesNotMatch(automationHtml, /buy\.stripe\.com|checkout\.stripe\.com/);
}

const held = [
  {}, { STRIPE_SECRET_KEY: 'sk_live_fixture' },
  { STRIPE_SECRET_KEY: 'rk_live_fixture', CQA_CUSTOMER_LAUNCH_APPROVED: 'false' },
  { STRIPE_SECRET_KEY: 'sk_test_fixture' },
  { STRIPE_SECRET_KEY: 'rk_test_fixture', CQA_CUSTOMER_LAUNCH_APPROVED: 'true' },
  { STRIPE_SECRET_KEY: 'rkcs_test_fixture', CQA_CUSTOMER_LAUNCH_APPROVED: 'true' },
  { STRIPE_SECRET_KEY: 'unknown', CQA_CUSTOMER_LAUNCH_APPROVED: 'true' },
  { STRIPE_SECRET_KEY: 'sk_live_fixture', CQA_CUSTOMER_LAUNCH_APPROVED: 'TRUE' },
  { VERCEL_ENV: 'preview', STRIPE_SECRET_KEY: 'sk_live_fixture', CQA_CUSTOMER_LAUNCH_APPROVED: 'true' },
  { VERCEL_ENV: 'production', STRIPE_SECRET_KEY: 'sk_test_fixture', CQA_CUSTOMER_LAUNCH_APPROVED: 'true' },
  {
    VERCEL_ENV: 'preview',
    CQA_COMMERCE_TEST_PROJECT: 'ndzmlywsuywkhgqdbzft',
    SUPABASE_URL: 'https://ndzmlywsuywkhgqdbzft.supabase.co',
    NEXT_PUBLIC_SUPABASE_URL: 'https://ndzmlywsuywkhgqdbzft.supabase.co',
    STRIPE_SECRET_KEY: 'sk_test_fixture',
  },
];
for (const env of held) {
  const pages = renderPages(env);
  assertWorkflowHandoff(pages);
  assert.equal(pages.gates.isCqaLiveCatalogCheckoutAllowed(), false);
  assert.match(pages.automationHtml, /Prelaunch · payments paused/);
  assert.match(pages.pricingHtml, /These prices are proposed while automation checkout is paused/);
  assert.match(pages.pricingHtml, /href="\/founding-customers"/);
  assert.doesNotMatch(pages.pricingHtml, /buy\.stripe\.com|checkout\.stripe\.com|Buy securely with Stripe/);
  for (const offer of sellable) assert.equal(pages.pricingHtml.includes(offer.paymentUrl), false);
}
console.log('PASS eleven held configurations keep checkout links off both pages and retain workflow-to-price navigation');

for (const prefix of ['sk_live_', 'rk_live_', 'rkcs_live_']) {
  const pages = renderPages({
    VERCEL_ENV: 'production',
    STRIPE_SECRET_KEY: prefix + 'fixture',
    CQA_CUSTOMER_LAUNCH_APPROVED: 'true',
  });
  assertWorkflowHandoff(pages);
  assert.equal(pages.gates.isCqaLiveCatalogCheckoutAllowed(), true);
  assert.match(pages.automationHtml, /Checkout available/);
  for (const offer of sellable) assert.ok(pages.pricingHtml.includes(offer.paymentUrl));
  assert.equal((pages.pricingHtml.match(/>Buy securely with Stripe</g) || []).length, sellable.length);
}
console.log('PASS explicit live approval exposes original payment URLs on canonical pricing only');

assert.doesNotMatch(renderPages({}).metadata.description, /live Stripe checkout/i);
console.log('PASS automation metadata makes no unverified live checkout claim');
