import assert from "node:assert/strict";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the Hebrew WeddingOS shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<html lang="he" dir="rtl">/i);
  assert.match(html, /WeddingOS/);
  assert.match(html, /כל החתונה במקום אחד/);
  assert.match(html, /מסדרים את כל פרטי החתונה/);
  assert.match(html, /name="theme-color" content="#163f35"/i);
  assert.doesNotMatch(html, /AmazeING|codex-preview|react-loading-skeleton/);
});

