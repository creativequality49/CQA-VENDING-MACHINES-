import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const db = new PGlite();
try {
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create table cqa_ai_runs(id uuid default gen_random_uuid(),business_id uuid,user_id uuid,
    agent_key text,model text,request_excerpt text,metadata jsonb,status text,created_at timestamptz default now());`);
  await db.exec(await readFile("supabase/migrations/20261205010000_admit_ai_run.sql", "utf8"));
  const admit = async id => (await db.query(
    "select public.cqa_admit_ai_run($1::uuid,null,'support','test','test','{}',1) as id", [id])).rows[0].id;
  const a = "00000000-0000-4000-8000-000000000001", b = "00000000-0000-4000-8000-000000000002";
  assert.ok(await admit(a));
  assert.equal(await admit(a), null);
  assert.ok(await admit(b));
  await db.query("update cqa_ai_runs set created_at = now() - interval '2 hours' where business_id=$1", [a]);
  assert.ok(await admit(a));
  await db.exec("set role authenticated");
  await assert.rejects(admit(b), /permission denied/);
  console.log("PASS tenant-specific rolling admission limits, expiry and restricted invocation");
} finally { await db.close(); }
