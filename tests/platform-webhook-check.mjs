import fs from 'node:fs';import ts from 'typescript';import assert from 'node:assert/strict';import Stripe from 'stripe';
const compiled=ts.transpileModule(fs.readFileSync('app/api/stripe/webhook/route.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
const aliasCompiled=ts.transpileModule(fs.readFileSync('app/api/stripe/webhook-handlers/route.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
function loadHandler(deps, legacy = false) {
 const canonical={};
 new Function('require','exports',compiled)(name=>{assert.ok(deps[name],name);return deps[name]},canonical);
 if (!legacy) return canonical;
 const alias={};
 new Function('require','exports',aliasCompiled)(name=>{assert.equal(name,'../webhook/route');return canonical},alias);
 return alias;
}
const stripe=new Stripe('sk_test_fixture_only');const secret='whsec_fixture_only';const oldSecret=process.env.STRIPE_WEBHOOK_SECRET;process.env.STRIPE_WEBHOOK_SECRET=secret;
try{for(const legacy of [false,true]) for(const t of [
 {name:'invalid signed event denied before database',invalid:true,status:400},
 {name:'tampered raw payload denied before database',tampered:true,status:400},
 {name:'paid checkout grants verified metadata owner',grants:1},
 {name:'unpaid checkout does not grant',unpaid:true},
 {name:'duplicate does not grant again',duplicate:true},
 {name:'late checkout cannot restore fully refunded purchase',refunded:true,grants:1,grantStatus:'cancelled'},
 {name:'late checkout cannot restore cancelled subscription',subscription:true,cancelled:true,grants:1,grantStatus:'cancelled'},
 {name:'subscription created uses current cancelled state',type:'customer.subscription.created',cancelled:true,updates:1},
 {name:'subscription deletion revokes only subscription identity',type:'customer.subscription.deleted',cancelled:true,updates:1},
 {name:'full refund revokes matching checkout only',type:'charge.refunded',refunded:true,revokes:1},
 {name:'partial refund preserves product access',type:'charge.refunded'},
 {name:'CQA handled event does not grant catalog entitlement',billing:true},
 {name:'FanX handled event preserves its separate entitlement contract',fanx:true}
 ]){
  const grants=[],updates=[],revokes=[];let reads=0,marked=0;
  const object=t.type?.startsWith('customer.subscription')?{id:'sub_fixture',status:'canceled',metadata:{userId:'buyer'}}:t.type==='charge.refunded'?{id:'ch_fixture',refunded:!!t.refunded,payment_intent:'pi_fixture'}:{id:'cs_fixture',payment_status:t.unpaid?'unpaid':'paid',customer:'cus_fixture',subscription:t.subscription?'sub_fixture':null,payment_intent:'pi_fixture',metadata:{userId:'buyer',productId:'product',tier:t.subscription?'subscription':'pro',machineSlug:'store'}};
  const event={id:'evt_fixture',type:t.type||'checkout.session.completed',data:{object}};
  const client={webhooks:stripe.webhooks,subscriptions:{retrieve:async()=>({id:'sub_fixture',status:t.cancelled?'canceled':'active',metadata:{userId:'buyer'}})},paymentIntents:{retrieve:async()=>({latest_charge:{refunded:!!t.refunded}})},checkout:{sessions:{list:async input=>{assert.equal(input.payment_intent,'pi_fixture');return{data:[{id:'cs_fixture',mode:'payment',metadata:{userId:'buyer',productId:'product'}},{id:'cs_other',mode:'subscription',metadata:{userId:'buyer',productId:'product'}},{id:'cs_unrelated',mode:'payment',metadata:{}}]}}}}};
  const deps={'next/server':{NextResponse:{json:(body,o)=>({body,status:o?.status||200})}},'stripe':Stripe,'@/lib/stripe':{getStripeClient:()=>client},'@/lib/entitlements':{hasProcessedStripeEvent:async()=>{reads++;return !!t.duplicate},markStripeEventProcessed:async()=>{marked++},upsertCheckoutEntitlement:async v=>grants.push(v),updateSubscriptionEntitlement:async v=>updates.push(v),revokeCheckoutEntitlement:async v=>revokes.push(v)},'@/lib/cqa-billing':{handleCqaBillingStripeEvent:async()=>!!t.billing},'@/lib/fanx-commerce':{handleFanXStripeEvent:async()=>!!t.fanx},'@/lib/cqa-webhook-events':{claimCqaWebhookEvent:async()=>({duplicate:false,claimedAt:'lease'}),finishCqaWebhookEvent:async()=>{}}};
  const exports=loadHandler(deps,legacy);
  const payload=JSON.stringify(event),signature=t.invalid?'t=1,v1=invalid':stripe.webhooks.generateTestHeaderString({payload,secret});
  const result=await exports.POST(new Request('https://example.test/webhook',{method:'POST',headers:{'stripe-signature':signature},body:t.tampered?payload+' ':payload}));
  assert.equal(result.status,t.status||200,t.name);assert.equal(grants.length,t.grants||0,t.name);assert.equal(updates.length,t.updates||0,t.name);assert.equal(revokes.length,t.revokes||0,t.name);
  if(t.status===400)assert.equal(reads,0);if(t.duplicate)assert.equal(marked,0);if(grants.length){assert.equal(grants[0].userId,'buyer');assert.equal(grants[0].status,t.grantStatus||'active')}if(updates.length){assert.equal(updates[0].userId,'buyer');assert.equal(updates[0].stripeSubscriptionId,'sub_fixture');assert.equal(updates[0].status,'cancelled')}if(revokes.length)assert.deepEqual(revokes,['cs_fixture']);console.log('PASS '+(legacy?'compatibility: ':'canonical: ')+t.name);
}
for (const legacy of [false, true]) {
 let status = null, processed = false, attempts = 0, grants = 0;
 const finishes = [];
 const event = { id: 'evt_retry_fixture', type: 'checkout.session.completed', data: { object: {
  id: 'cs_retry_fixture', payment_status: 'paid', payment_intent: 'pi_retry_fixture', customer: 'cus_fixture', subscription: null,
  metadata: { userId: 'buyer', productId: 'product', tier: 'pro', machineSlug: 'store' }
 } } };
 const deps = {
  'next/server': { NextResponse: { json: (body, options) => ({ body, status: options?.status || 200 }) } },
  stripe: Stripe,
  '@/lib/stripe': { getStripeClient: () => ({ webhooks: stripe.webhooks, paymentIntents: { retrieve: async () => ({ latest_charge: { refunded: false } }) } }) },
  '@/lib/entitlements': {
   hasProcessedStripeEvent: async () => processed,
   markStripeEventProcessed: async () => { processed = true; },
   upsertCheckoutEntitlement: async () => { attempts++; if (attempts === 1) throw new Error('temporary entitlement failure'); grants++; },
  },
  '@/lib/cqa-billing': { handleCqaBillingStripeEvent: async () => false },
  '@/lib/fanx-commerce': { handleFanXStripeEvent: async () => false },
  '@/lib/cqa-webhook-events': {
   claimCqaWebhookEvent: async () => {
    if (status === 'processed') return { duplicate: true, claimedAt: null };
    assert.ok(status === null || status === 'failed');
    status = 'processing'; return { duplicate: false, claimedAt: 'lease' };
   },
   finishCqaWebhookEvent: async (_id, _lease, failure) => { status = failure !== undefined ? 'failed' : 'processed'; finishes.push(status); },
  },
 };
 const handler = loadHandler(deps, legacy);
 const payload = JSON.stringify(event), signature = stripe.webhooks.generateTestHeaderString({ payload, secret });
 const request = () => new Request('https://example.test/webhook', { method: 'POST', headers: { 'stripe-signature': signature }, body: payload });
 const originalError = console.error; console.error = () => {};
 try {
  const failed = await handler.POST(request());
  assert.equal(failed.status, 500); assert.equal(status, 'failed'); assert.equal(processed, false);
  assert.deepEqual(failed.body, { error: 'Webhook processing failed.' });
  assert.equal((await handler.POST(request())).status, 200);
  assert.equal((await handler.POST(request())).body.duplicate, true);
  assert.equal(grants, 1); assert.equal(attempts, 2); assert.deepEqual(finishes, ['failed', 'processed']);
  // Failure to persist an error must not reject the handler or disclose details.
  processed = false; status = null;
  deps['@/lib/entitlements'].upsertCheckoutEntitlement = async () => { throw new Error('private database detail'); };
  deps['@/lib/cqa-webhook-events'].finishCqaWebhookEvent = async () => { throw new Error('lost lease'); };
  const unconfirmed = await handler.POST(request());
  assert.equal(unconfirmed.status, 500);
  assert.deepEqual(unconfirmed.body, { error: 'Webhook processing failed.' });
  assert.equal(processed, false);
 } finally { console.error = originalError; }
 console.log('PASS '+(legacy?'compatibility':'canonical')+' failed entitlement is retried and only successful work is deduplicated');
 console.log('PASS '+(legacy?'compatibility':'canonical')+' lost failure-write lease returns sanitized retryable 500');
}
}finally{if(oldSecret===undefined)delete process.env.STRIPE_WEBHOOK_SECRET;else process.env.STRIPE_WEBHOOK_SECRET=oldSecret}
