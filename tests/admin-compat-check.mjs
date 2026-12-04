import fs from 'node:fs';
import ts from 'typescript';
import assert from 'node:assert/strict';

const compiled = ts.transpileModule(fs.readFileSync('app/admin/page.tsx', 'utf8'), {
 compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }
}).outputText;
let destination;
const redirectSignal = new Error('NEXT_REDIRECT');
const exports = {};
new Function('require', 'exports', compiled)(name => {
 assert.equal(name, 'next/navigation', 'compatibility page cannot load any privileged data or controls');
 return { redirect: target => { destination = target; throw redirectSignal; } };
}, exports);
assert.throws(() => exports.default(), error => error === redirectSignal);
assert.equal(destination, '/owner/dashboard');
console.log('PASS old admin URL redirects to the tenant-scoped owner workspace without loading metrics');

const middlewareCode = ts.transpileModule(fs.readFileSync('middleware.ts', 'utf8'), {
 compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }
}).outputText;
const prior = process.env.AGE_GATE_SECRET;
process.env.AGE_GATE_SECRET = 'age-fixture-only';
try {
 let legacyReads = 0;
 const middlewareExports = {};
 new Function('require', 'exports', middlewareCode)(name => {
  if (name === 'next/server') return { NextResponse: { next: () => ({ kind: 'next' }), redirect: url => ({ kind: 'redirect', url }) } };
  assert.equal(name, 'next-auth/jwt');
  return { getToken: async () => { legacyReads++; return null; } };
 }, middlewareExports);
 for (const path of ['/admin', '/admin/']) {
  const result = await middlewareExports.middleware({ nextUrl: { pathname: path, clone: () => new URL('https://example.test'+path) }, cookies: { get: () => undefined } });
  assert.equal(result.kind, 'next');
 }
 assert.equal(legacyReads, 0, 'Supabase owners do not need a separate NextAuth cookie to reach the redirect');
 for (const path of ['/creator-studio', '/fanxfantasy/library', '/fanxfantasy/messages']) {
  const result = await middlewareExports.middleware({ nextUrl: { pathname: path, clone: () => new URL('https://example.test'+path) }, cookies: { get: () => undefined } });
  assert.equal(result.kind, 'redirect');
  assert.equal(result.url.pathname, '/age-check');
  assert.equal(result.url.searchParams.get('returnTo'), path);
 }
 assert.equal(legacyReads, 0);
 console.log('PASS admin compatibility leaves age assurance checks intact');
} finally {
 if (prior === undefined) delete process.env.AGE_GATE_SECRET;
 else process.env.AGE_GATE_SECRET = prior;
}
