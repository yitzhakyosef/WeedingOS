import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("application preserves the Hebrew RTL shell", async () => {
  const layout = await readFile(new URL("../app/layout.tsx", import.meta.url), "utf8");
  assert.match(layout, /<html lang="he" dir="rtl">/);
  assert.match(layout, /WeddingOS — כל החתונה במקום אחד/);
  assert.match(layout, /themeColor: "#163f35"/);
});

test("production API and Excel guest import are wired", async () => {
  const route = await readFile(new URL("../app/api/[...segments]/route.ts", import.meta.url), "utf8");
  const guests = await readFile(new URL("../components/guests-module.tsx", import.meta.url), "utf8");
  const migration = await readFile(new URL("../supabase/migrations/202608110001_initial.sql", import.meta.url), "utf8");
  assert.match(route, /handleWeddingApi/);
  assert.match(guests, /ייבוא Excel/);
  assert.match(guests, /שיוך למשפחה/);
  assert.match(migration, /family_name text not null/);
  assert.match(migration, /storage\.buckets/);
});

test("Vercel deployment is closed when no access password is configured", async () => {
  const proxy = await readFile(new URL("../proxy.ts", import.meta.url), "utf8");
  assert.match(proxy, /WEDDINGOS_ACCESS_PASSWORD/);
  assert.match(proxy, /status: 503/);
  assert.match(proxy, /WWW-Authenticate/);
});
