import assert from "node:assert/strict";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the AmazeING game shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>AmazeING — Memory Maze<\/title>/i);
  assert.match(html, /viewport-fit=cover/i);
  assert.match(html, /name="theme-color" content="#041513"/i);
  assert.match(html, /src="\/og\.png"/);
  assert.match(html, /Welcome, explorer/);
  assert.match(html, /Your next path is waiting/);
  assert.match(html, /Begin the journey/);
  assert.match(html, /Next explorer/);
  assert.match(html, /Settings/);
  assert.match(html, /Statistics/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/);
});
