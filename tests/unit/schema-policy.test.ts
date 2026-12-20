import { readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";

const dir = "supabase/migrations";
const sql = readdirSync(dir)
  .filter((file) => file.endsWith(".sql"))
  .sort()
  .map((file) => readFileSync(dir + "/" + file, "utf8").replace(/--.*$/gm, ""))
  .join("\n")
  .replace(/\s+/g, " ")
  .toLowerCase();

it("declares RLS on application tables and keeps access server-only", () => {
  const tables = new Set([...sql.matchAll(/create table (?:if not exists )?(\w+)/g)].map((m) => m[1]));
  expect(tables.size).toBeGreaterThanOrEqual(21);
  for (const name of tables) expect(sql.includes("alter table " + name + " enable row level security")).toBe(true);
  expect(sql).not.toMatch(/disable row level security|create policy /);
});

it("declares revocations for application RPCs and no client execute grants", () => {
  const functions = new Set([...sql.matchAll(/create (?:or replace )?function (\w+)\(/g)].map((m) => m[1]));
  const revoked = new Set(
    [...sql.matchAll(/revoke all on function ([^;]+) from public, anon, authenticated;/g)].flatMap((m) =>
      m[1].split(",").map((f) => f.trim()),
    ),
  );
  expect(functions.size).toBeGreaterThanOrEqual(26);
  expect([...functions].filter((f) => !revoked.has(f))).toEqual([]);
  expect(sql).not.toMatch(/grant (?:all|execute) on function [^;]+ to (?:anon|authenticated|public)\b/);
});
