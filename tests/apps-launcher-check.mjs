import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);
function compile(path) {
  return ts.transpileModule(readFileSync(path, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
}
const modulesExport = {};
new Function("exports", compile("app/apps/modules.ts"))(modulesExport);
const modules = modulesExport.cqaAppModules;
const expected = new Map([
  ["builder", "/owner/setup"], ["marketplace", "/marketplace"], ["account", "/account"],
  ["library", "/marketplace/library"], ["products", "/owner/products"], ["operations", "/owner/operations"],
  ["workers", "/owner/workers"], ["leads", "/lead-machine"], ["automations", "/owner/automations"]
]);
assert.equal(modules.length, expected.size);
assert.equal(new Set(modules.map(app => app.id)).size, expected.size);
for (const app of modules) {
  assert.equal(app.href, expected.get(app.id), app.id);
  assert.ok(existsSync(`app${app.href}/page.tsx`), `${app.id} must open a real existing page`);
  assert.ok(app.access && app.note, `${app.id} states its access and requirements`);
  assert.ok(!/^https?:|^\/\//.test(app.href), `${app.id} stays in the canonical application`);
}
console.log("PASS all nine launcher modules target real canonical application routes");

const pageExport = {};
const link = ({ href, children, ...props }) => React.createElement("a", { href, ...props }, children);
new Function("exports", "require", compile("app/apps/page.tsx"))(pageExport, name => {
  if (name === "next/link") return { default: link };
  if (name === "./modules") return modulesExport;
  if (name === "./apps.module.css") return { default: new Proxy({}, { get: (_, key) => String(key) }) };
  return require(name);
});
const html = renderToStaticMarkup(React.createElement(pageExport.default));
assert.equal(pageExport.metadata.alternates.canonical, "/apps");
assert.match(html, /<h1>One place for your business\.<\/h1>/);
assert.match(html, /aria-labelledby="apps-heading"/);
assert.match(html, /href="\/login\?next=\/apps"/);
for (const app of modules) assert.ok(html.includes(`href="${app.href}"`), app.id);
assert.match(html, /not connected to this workspace yet/);
assert.doesNotMatch(html, /href="(?:https?:|\/\/|\/creator-studio|\/fanxfantasy)/);
assert.match(html, /Review drafts before use/);
assert.match(html, /Access key required/);
console.log("PASS rendered launcher preserves access expectations and labels unconnected capabilities honestly");

const nav = readFileSync("components/NavBar.tsx", "utf8");
assert.match(nav, /href="\/apps" className="cqa-dashboard-link">CQA Apps/);
assert.match(nav, /href="\/apps"><b>▦<\/b><span>Apps/);
assert.match(nav, /<ThemeToggle\s*\/>/);
console.log("PASS desktop and mobile navigation expose Apps and retain the theme control");
