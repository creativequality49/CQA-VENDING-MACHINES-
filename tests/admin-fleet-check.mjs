import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";

const source = fs.readFileSync("app/api/admin/fleet/route.ts", "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});

async function probe(user, token = "fixture-token") {
  const exports = {};
  let privileged = 0;
  const tables = [];
  const imports = {
    "next/server": { NextResponse: { json: (body, init = {}) => ({ body, ...init }) } },
    "@/lib/cqa-marketplace": {
      getPublicSupabaseClient: () => ({ auth: { getUser: async () => ({ data: { user } }) } }),
    },
    "@/lib/cqa-supabase-admin": {
      getCqaSupabaseAdmin() {
        privileged += 1;
        return {
          from(table) {
            tables.push(table);
            const row = {
              select(columns, options) {
                assert.ok(["id", "business_id", "order_id"].includes(columns));
                assert.deepEqual(options, { head: true, count: "exact" });
                return row;
              },
              eq: () => row,
              in: () => row,
              then(resolve) {
                resolve(table === "cqa_ai_runs" ? { error: true, count: null } : { count: 2 });
              },
            };
            return row;
          },
        };
      },
    },
  };
  new Function("exports", "require", outputText)(exports, (name) => imports[name]);
  const request = new Request("https://example.test/api/admin/fleet", {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const response = await exports.GET(request);
  assert.equal(response.headers["Cache-Control"], "private, no-store");
  return { response, privileged, tables };
}

const verified = { email_confirmed_at: "verified" };
for (const [user, token, expected] of [
  [null, "", 401],
  [null, "invalid", 401],
  [{ app_metadata: { role: "admin" } }, "unconfirmed", 401],
  [{ ...verified, is_anonymous: true, app_metadata: { role: "admin" } }, "anonymous", 401],
  [{ ...verified, user_metadata: { role: "admin" } }, "self-assigned", 403],
  [{ ...verified, app_metadata: { role: "owner" } }, "owner", 403],
  [{ ...verified, app_metadata: { role: "content_admin" } }, "content-admin", 403],
]) {
  const { response, privileged } = await probe(user, token);
  assert.equal(response.status, expected);
  assert.equal(privileged, 0);
  assert.equal(response.body.metrics, undefined);
}

const { response, tables, privileged } = await probe({ ...verified, app_metadata: { role: "admin" } });
assert.equal(privileged, 1);
assert.equal(tables.length, 8);
assert.equal(response.body.metrics.machines, 2);
assert.equal(response.body.metrics.aiRuns, null);
console.log("PASS Fleet Command rejects invalid, unverified, or non-admin accounts before privileged access and reports live aggregate counts only");
