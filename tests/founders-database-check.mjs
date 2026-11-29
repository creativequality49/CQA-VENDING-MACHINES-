import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const migrations = new URL('../supabase/migrations/', import.meta.url);
const migration = (await readdir(migrations)).find((file) => file.endsWith('_cqa_founders.sql'));
assert.ok(migration, 'The founding-members migration must be committed');

const machineMigration = new URL('20261129013400_cqa_founders_machine_access.sql', migrations);
const db = new PGlite();
const uuid = (n) => `ad000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const buyer = uuid(1);
const other = uuid(2);
const machine = uuid(30);
const foreignMachine = uuid(31);
const packageId = 'starter';
const disclosure = 'founders-2026-11-v1';

async function row(sql, args = []) {
  return (await db.query(sql, args)).rows[0];
}

async function reserve(id, user) {
  return db.query('select public.cqa_founders_reserve($1,$2,$3)', [id, user, `${user}@example.test`]);
}

async function hold(id, user, mode = 'test') {
  return row('select * from public.cqa_founders_hold($1,$2,$3,$4,$5)', [id, user, `${user}@example.test`, mode, disclosure]);
}

async function transition(order, action, changes = {}) {
  const fields = { session: `cs_${order.id}`, intent: `pi_${order.id}`, mode: order.mode, amount: order.amount_cents, currency: 'aud', ...changes };
  return db.query('select public.cqa_founders_apply_checkout($1,$2,$3,$4,$5,$6,$7)', [
    order.id, fields.session, fields.intent, fields.mode, fields.amount, fields.currency, action,
  ]);
}

async function work(order, action, machineId = null) {
  return db.query('select public.cqa_founders_work_order($1,$2,$3)', [order.id, action, machineId]);
}

async function order(id) {
  return row('select * from public.cqa_founders_orders where id = $1', [id]);
}

async function machineAccess(businessId, machineId) {
  return (await row('select public.cqa_founders_machine_access($1,$2) as active', [businessId, machineId])).active;
}

async function consume(businessId, machineId, kind, amount) {
  return (await row('select public.cqa_founders_consume_allowance($1,$2,$3,$4) as result', [businessId, machineId, kind, amount])).result;
}

async function remaining() {
  const result = await row('select available from public.cqa_founders_availability() where package_id = $1', [packageId]);
  return Number(result.available);
}

async function mailCount(kind, orderId) {
  const result = await row('select count(*)::int as total from public.cqa_founders_outbox where kind = $1 and order_id = $2', [kind, orderId]);
  return result.total;
}

try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create schema storage;
    grant usage on schema public, auth, storage to anon, authenticated, service_role;
    create table auth.users (id uuid primary key);
    create table storage.buckets (id text primary key, name text not null, public boolean not null);
    create table public.cqa_businesses (id uuid primary key, owner_id uuid references auth.users, status text not null);
    create table public.cqa_machines (id uuid primary key, business_id uuid references public.cqa_businesses, slug text not null, status text not null, updated_at timestamptz default now());
    create table public.cqa_plan_subscriptions (business_id uuid references public.cqa_businesses, status text not null);
    grant select, update on public.cqa_businesses, public.cqa_machines to service_role;
    grant select, insert, delete on public.cqa_plan_subscriptions to service_role;
  `);
  for (const user of [buyer, other, uuid(3)]) await db.query('insert into auth.users values ($1)', [user]);
  await db.query("insert into public.cqa_businesses values ($1,$2,'live'),($3,$4,'live')", [uuid(10), buyer, uuid(11), other]);
  await db.query("insert into public.cqa_machines values ($1,$2,'owned-machine','review'),($3,$4,'foreign-machine','live')", [machine, uuid(10), foreignMachine, uuid(11)]);
  await db.exec(await readFile(new URL(migration, migrations), 'utf8'));
  await db.exec(await readFile(machineMigration, 'utf8'));
  assert.equal((await row("select public from storage.buckets where id = 'cqa-founders-private'")).public, false);

  const { rows: packages } = await db.query('select id, amount_cents, access_months, capacity from public.cqa_founders_packages order by amount_cents');
  assert.deepEqual(packages.map(({ id, amount_cents, access_months, capacity }) => [id, amount_cents, access_months, capacity]), [
    ['launch-kit', 2900, 0, null], ['starter', 7900, 3, 25], ['growth', 14900, 6, 10], ['partner', 59900, 12, 5],
  ]);
  await db.exec('set role service_role');
  await assert.rejects(hold(packageId, buyer, 'live'), /paused/i);
  await assert.rejects(reserve('launch-kit', buyer), /does not offer reservations/i);
  await db.query('update public.cqa_founders_packages set capacity = 1 where id = $1', [packageId]);
  await Promise.all([reserve(packageId, buyer), reserve(packageId, buyer)]);
  assert.equal(await remaining(), 0);
  await assert.rejects(reserve(packageId, other), /no remaining places/i);
  assert.equal((await row("select count(*)::int as total from public.cqa_founders_outbox where kind = 'reserved'")).total, 1);
  console.log('PASS published prices and capacities, free reservation dedupe, inventory ceiling and private storage');

  await db.exec(`
    update public.cqa_founders_packages set estimated_delivery = current_date + 30, ai_allowance = 50, storage_allowance_bytes = 1024;
    insert into public.cqa_founders_readiness values ('test', now(), now(), now(), now(), null, 'local SQL fixture');
  `);
  await assert.rejects(hold(packageId, buyer), /paused/i);
  await db.exec("update public.cqa_founders_readiness set delivery_verified_at = now() where mode = 'test'");
  await assert.rejects(hold(packageId, buyer, 'live'), /paused/i);
  await assert.rejects(hold('launch-kit', other), /verified Launch Kit is unavailable/i);
  const pending = await hold(packageId, buyer);
  assert.equal(pending.disclosure_version, disclosure);
  assert.equal(pending.ai_allowance, 50);
  assert.equal(Number(pending.storage_allowance_bytes), 1024);
  assert.equal((await hold(packageId, buyer)).id, pending.id);
  assert.equal(await remaining(), 0);
  await assert.rejects(hold(packageId, other), /no remaining places/i);
  await transition(pending, 'bind', { intent: null });
  await assert.rejects(transition(pending, 'paid', { session: 'cs_other' }), /does not match/i);
  await assert.rejects(transition(pending, 'paid', { amount: 1 }), /does not match/i);
  await assert.rejects(transition(pending, 'paid', { mode: 'live' }), /does not match/i);
  await transition(pending, 'expire', { intent: null });
  assert.equal((await order(pending.id)).status, 'cancelled');
  assert.equal((await row('select status from public.cqa_founders_reservations where id = $1', [pending.reservation_id])).status, 'reserved');
  assert.equal(await remaining(), 0);
  console.log('PASS readiness gates, asset gate, immutable order price/allowances, payment binding and reservation restoration');

  const purchase = await hold(packageId, buyer);
  assert.notEqual(purchase.id, pending.id);
  await transition(purchase, 'awaiting');
  assert.equal((await order(purchase.id)).status, 'awaiting_payment');
  assert.equal(await mailCount('confirmed', purchase.id), 0);
  await Promise.all([transition(purchase, 'paid'), transition(purchase, 'paid')]);
  assert.equal((await order(purchase.id)).status, 'queued');
  assert.equal((await order(purchase.id)).access_ends_at, null);
  assert.equal(await mailCount('confirmed', purchase.id), 1);
  assert.equal(await machineAccess(uuid(10), machine), false);
  await work(purchase, 'start');
  await assert.rejects(work(purchase, 'activate', foreignMachine), /owned by this customer/i);
  await work(purchase, 'activate', machine);
  const activated = await order(purchase.id);
  assert.equal(activated.status, 'active');
  assert.equal(activated.machine_slug, 'owned-machine');
  const { valid } = await row("select access_ends_at = activated_at + interval '3 months' as valid from public.cqa_founders_orders where id = $1", [purchase.id]);
  assert.equal(valid, true);
  await work(purchase, 'activate', machine);
  assert.deepEqual((await order(purchase.id)).activated_at, activated.activated_at);
  assert.equal(await mailCount('onboarding', purchase.id), 1);
  assert.equal(await machineAccess(uuid(10), machine), true);
  assert.equal(await machineAccess(uuid(10), foreignMachine), false);
  assert.equal(await machineAccess(uuid(11), machine), false);
  const allowed = `founder:${purchase.id}`;
  assert.equal(await consume(uuid(11), foreignMachine, 'ai_requests', 100), 'legacy');
  assert.equal(await consume(uuid(10), machine, 'ai_requests', 49), allowed);
  assert.deepEqual((await Promise.all([
    consume(uuid(10), machine, 'ai_requests', 1),
    consume(uuid(10), machine, 'ai_requests', 1),
  ])).sort(), ['exhausted', allowed].sort());
  assert.equal(await consume(uuid(10), machine, 'storage_bytes', 1024), allowed);
  assert.equal(await consume(uuid(10), machine, 'storage_bytes', 1), 'exhausted');
  await db.query('select public.cqa_founders_restore_storage($1, 2)', [purchase.id]);
  assert.equal(await consume(uuid(10), machine, 'storage_bytes', 2), allowed);
  await db.query("update public.cqa_machines set status = 'live' where id = $1", [machine]);
  await db.query("update public.cqa_founders_orders set access_ends_at = now() where id = $1", [purchase.id]);
  assert.equal(await machineAccess(uuid(10), machine), false);
  assert.equal(await consume(uuid(10), machine, 'ai_requests', 1), 'inactive');
  await db.query("insert into public.cqa_plan_subscriptions values ($1, 'active')", [uuid(10)]);
  assert.equal(await consume(uuid(10), machine, 'ai_requests', 100), 'legacy');
  assert.equal((await row("select public.cqa_founders_unpublish_ended() as closed")).closed, 0);
  await db.query("delete from public.cqa_plan_subscriptions where business_id = $1", [uuid(10)]);
  await db.query("update public.cqa_founders_orders set access_ends_at = activated_at + interval '3 months' where id = $1", [purchase.id]);
  console.log('PASS linked machine access is tenant-scoped and AI/storage allowances are atomic, expire and preserve active recurring plans');
  await work(purchase, 'refund');
  assert.equal(await machineAccess(uuid(10), machine), false);
  assert.equal(await consume(uuid(10), machine, 'ai_requests', 1), 'inactive');
  assert.equal((await order(purchase.id)).status, 'refund_pending');
  await transition(purchase, 'refund');
  await transition(purchase, 'paid');
  await transition(purchase, 'refund');
  const refunded = await order(purchase.id);
  assert.equal(refunded.status, 'refunded');
  assert.equal(refunded.refunded_cents, refunded.amount_cents);
  assert.equal(await mailCount('refunded', purchase.id), 1);
  assert.equal((await row("select public.cqa_founders_unpublish_ended() as closed")).closed, 1);
  assert.equal((await row("select status from public.cqa_machines where id = $1", [machine])).status, "review");
  assert.equal((await row("select status from public.cqa_machines where id = $1", [foreignMachine])).status, "live");
  assert.equal(await remaining(), 1);
  console.log('PASS provisioning queue, cross-tenant denial, activation-based access and refund replay protection');

  const assetId = uuid(20);
  await db.query("insert into public.cqa_founders_assets (id,version,object_path,filename,sha256,verified_at,enabled) values ($1,'v1','launch-kit/v1/product.zip','kit.zip',repeat('a',64),now(),true)", [assetId]);
  const kit = await hold('launch-kit', other);
  assert.equal(kit.asset_id, assetId);
  await db.query('update public.cqa_founders_assets set enabled = false where id = $1', [assetId]);
  await transition(kit, 'paid');
  assert.equal((await order(kit.id)).status, 'delivered');
  assert.equal((await order(kit.id)).asset_id, assetId);
  await transition(kit, 'refund');
  assert.equal((await order(kit.id)).status, 'refunded');
  console.log('PASS verified version is bound to checkout and a refund revokes the delivery state');

  for (const role of ['authenticated', 'anon']) {
    await db.exec(`reset role; set role ${role}`);
    for (const table of ['orders', 'reservations', 'assets', 'readiness', 'outbox']) {
      await assert.rejects(db.query(`select * from public.cqa_founders_${table}`), { code: '42501' });
    }
    await assert.rejects(reserve(packageId, buyer), { code: '42501' });
    await assert.rejects(hold(packageId, buyer), { code: '42501' });
    await assert.rejects(transition(purchase, 'paid'), { code: '42501' });
    await assert.rejects(work(purchase, 'activate', machine), { code: '42501' });
    await assert.rejects(machineAccess(uuid(10), machine), { code: '42501' });
    await assert.rejects(consume(uuid(10), machine, 'ai_requests', 1), { code: '42501' });
  }
  console.log('PASS authenticated and anonymous roles cannot bypass scoped server APIs');
} finally {
  await db.close();
}
