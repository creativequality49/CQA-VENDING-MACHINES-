import fs from 'node:fs';
import ts from 'typescript';
import assert from 'node:assert/strict';

const compiled = ts.transpileModule(fs.readFileSync('app/api/health/route.ts', 'utf8'), {
 compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }
}).outputText;
const configured = {
 VERCEL_ENV: 'production', SUPABASE_URL: 'https://health-fixture.supabase.co',
 NEXT_PUBLIC_SUPABASE_URL: 'https://health-fixture.supabase.co',
 STRIPE_SECRET_KEY: 'secret-health-stripe', STRIPE_WEBHOOK_SECRET: 'secret-health-platform',
 STRIPE_CONNECT_WEBHOOK_SECRET: 'secret-health-connect', RESEND_API_KEY: 'secret-health-email',
 CQA_AUTOMATION_FROM_EMAIL: 'secret-health-sender', CQA_EMAIL_FROM: '',
 R2_ACCOUNT_ID: 'secret-health-account', R2_ACCESS_KEY_ID: 'secret-health-access',
 R2_SECRET_ACCESS_KEY: 'secret-health-storage', R2_BUCKET: 'secret-health-bucket',
};
const saved = Object.fromEntries(Object.keys(configured).map(key => [key, process.env[key]]));
const originalFetch = globalThis.fetch;

async function check(scenario = {}) {
 Object.assign(process.env, configured);
 for (const key of scenario.missingEnv || []) delete process.env[key];
 if (scenario.preview) process.env.VERCEL_ENV = 'preview';
 const probes = [], edgeRequests = [];
 const client = kind => ({ from(table) { return { select(columns) { return { async limit(rows) {
  assert.equal(rows, 0, 'health must never retrieve real database records');
  probes.push({ kind, table, columns });
  if (kind === 'admin' && table === scenario.throwTable) throw new Error('secret-health-database-outage');
  const error = kind === 'admin' && (table === scenario.missingTable || columns.split(',').includes(scenario.missingColumn))
    ? { message: 'secret-health-provider-detail' } : null;
  return { data: [], error };
 } }; } }; } });
 globalThis.fetch = async (url, options) => {
  edgeRequests.push(String(url));
  assert.equal(String(url), 'https://health-fixture.supabase.co/functions/v1/cqa-stripe-webhook');
  assert.equal(options.method, 'GET'); assert.equal(options.cache, 'no-store');
  return new Response(null, { status: 405 });
 };
 const deps = {
  '@/lib/cqa-preview-isolation': { getCqaPreviewIsolationDiagnostics: async () => ({ fixture: true }) },
  '@/lib/stripe': { getStripeKeyConfigurationStatus: () => 'ok' },
  '@/lib/cqa-ai-provider': { getCqaChatProvider: async () => null, getCqaEmbeddingProvider: async () => null },
  'next/server': { NextResponse: { json: (body, options) => ({ body, ...options }) } },
  '@/lib/cqa-marketplace': { getPublicSupabaseClient: () => client('public') },
  '@/lib/cqa-supabase-admin': { getCqaSupabaseAdmin: () => { if (scenario.noAdmin) throw new Error('secret-health-admin'); return client('admin'); } },
  '@/lib/cqa-supabase-config': { requireCqaSupabaseUrl: value => value },
 };
 const exports = {};
 new Function('require', 'exports', compiled)(name => { assert.ok(deps[name], name); return deps[name]; }, exports);
 const result = await exports.GET();
 assert.equal(result.headers['Cache-Control'], 'no-store');
 assert.equal(result.body.configurationOnly, true);
 assert.match(result.body.verificationScope, /does not verify signup.*payment.*private-file delivery/);
 assert.doesNotMatch(JSON.stringify(result.body), /secret-health|health-fixture\.supabase|provider-detail/);
 assert.equal(edgeRequests.length, 1, 'no real payment, email, storage or AI operations are run');
 return { ...result, probes };
}

try {
 let result = await check();
 assert.equal(result.status, 200);
 assert.equal(result.body.launchConfigurationReady, true);
 assert.equal(result.body.commerceReady, true);
 assert.equal(result.body.privateStorage, 'ok');
 assert.equal(result.body.customerFulfillmentConfigurationReady, true);
 assert.equal(result.body.merchantFulfillmentConfigurationReady, true);
 assert.equal(result.body.privateDeliveryConfigurationReady, true);
 assert.equal(result.body.aiWorkforceReady, false, 'delivery health does not claim AI configuration');
 const required = {
  cqa_order_workspaces: ['order_id','business_id','state','revision','asset_key'],
  cqa_order_events: ['order_id','actor_user_id','actor_role','kind'],
  cqa_inventory_reservations: ['idempotency_key','inventory_tracked','offer_snapshot','stripe_checkout_session_id','expires_at'],
  cqa_product_fulfillment_jobs: ['order_id','business_id','kind','state'],
  cqa_order_shipments: ['shipping_address','tracking_number','tracking_url','revision'],
 };
 for (const [table, columns] of Object.entries(required)) {
  const probe = result.probes.find(probe => probe.kind === 'admin' && probe.table === table);
  assert.ok(probe, table);
  for (const column of columns) assert.ok(probe.columns.split(',').includes(column), `${table}.${column}`);
 }
 console.log('PASS module health checks required columns without reading records or claiming provider proof');

 for (const table of Object.keys(required)) {
  result = await check({ missingTable: table });
  assert.equal(result.status, 503, table);
  assert.equal(result.body.commerceReady, true, 'core-commerce compatibility flag keeps its original meaning');
  assert.equal(result.body.launchConfigurationReady, false);
  assert.equal(result.body.privateDeliveryConfigurationReady, false);
  if (table === 'cqa_order_workspaces' || table === 'cqa_order_events') {
   assert.equal(result.body.customerFulfillmentSchema, 'error');
   assert.equal(result.body.customerFulfillmentConfigurationReady, false);
  } else {
   assert.equal(result.body.customerFulfillmentSchema, 'ok');
   assert.equal(result.body.merchantFulfillmentSchema, 'error');
   assert.equal(result.body.merchantFulfillmentConfigurationReady, false);
  }
 }
 for (const column of ['purchase_snapshot','product_revision','inventory_quantity']) {
  result = await check({ missingColumn: column });
  assert.equal(result.status, 503, column);
  assert.equal(result.body.launchConfigurationReady, false);
 }
 result = await check({ throwTable: 'cqa_order_shipments' });
 assert.equal(result.status, 503);
 assert.equal(result.body.merchantFulfillmentSchema, 'error');
 assert.equal(result.body.customerFulfillmentSchema, 'ok');
 console.log('PASS each missing fulfilment table, required-column mismatch and probe exception degrades health');

 for (const key of ['R2_ACCOUNT_ID','R2_ACCESS_KEY_ID','R2_SECRET_ACCESS_KEY','R2_BUCKET']) {
  result = await check({ missingEnv: [key] });
  assert.equal(result.status, 503, key);
  assert.equal(result.body.privateStorage, 'missing');
  assert.equal(result.body.privateDeliveryConfigurationReady, false);
  assert.equal(result.body.merchantFulfillmentConfigurationReady, true);
  assert.equal(result.body.launchConfigurationReady, false);
 }
 for (const key of ['RESEND_API_KEY','CQA_AUTOMATION_FROM_EMAIL','STRIPE_WEBHOOK_SECRET','STRIPE_CONNECT_WEBHOOK_SECRET']) {
  result = await check({ missingEnv: [key] });
  assert.equal(result.status, 503, key);
  assert.equal(result.body.customerFulfillmentConfigurationReady, false);
 }
 result = await check({ noAdmin: true });
 assert.equal(result.status, 503);
 assert.equal(result.body.legacyServiceRole, 'missing');
 assert.equal(result.body.customerFulfillmentSchema, 'missing');
 result = await check({ preview: true });
 assert.deepEqual(result.body.previewIsolation, { fixture: true });
 console.log('PASS all four R2 settings, email and webhook secrets gate configuration; Preview diagnostics are preserved');
} finally {
 globalThis.fetch = originalFetch;
 for (const [key, value] of Object.entries(saved)) {
  if (value === undefined) delete process.env[key]; else process.env[key] = value;
 }
}
