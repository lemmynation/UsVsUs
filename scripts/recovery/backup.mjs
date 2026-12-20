// Run only from a private, trusted copy. No server ever listens during restore.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createCipheriv, createDecipheriv, randomBytes, createHash } from "node:crypto";
import { gzipSync, gunzipSync } from "node:zlib";
import assert from "node:assert/strict";
import pg from "pg";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
const hash = (b) => createHash("sha256").update(b).digest("hex");
const ref = fs.readFileSync("project", "utf8").trim();
const key = Buffer.from(fs.readFileSync(0, "utf8").trim(), "base64");
const [mode, target] = process.argv.slice(2);
let stage = "setup";
const schema = "('public','supabase_migrations')";
const roleQuery =
  "select rolname,rolcanlogin,rolinherit,rolsuper,rolcreaterole,rolcreatedb,rolreplication,rolbypassrls from pg_roles where rolname !~ '^(pg_|cli_)' order by 1";
const memberships =
  "select distinct parent.rolname as parent, child.rolname as member,m.admin_option,m.inherit_option,m.set_option from pg_auth_members m join pg_roles parent on parent.oid=m.roleid join pg_roles child on child.oid=m.member where child.rolname !~ '^(pg_|cli_)' order by 1,2";
const query = async (db, sql) => (await db.query(sql)).rows;
const quote = (s) => '"' + s.replaceAll('"', '""') + '"';
async function inspect(db) {
  const tables = await query(
    db,
    "select schemaname,tablename,tableowner,rowsecurity from pg_tables where schemaname in " + schema + " order by 1,2",
  );
  for (const r of tables) {
    const name = quote(r.schemaname) + "." + quote(r.tablename);
    const [stats] = await query(
      db,
      "select count(*)::text n,md5(string_agg(d,'' order by d)) digest from (select md5(to_jsonb(t)::text) d from " +
        name +
        " t) q",
    );
    Object.assign(r, stats);
  }
  const functions = await query(
    db,
    "select proname,pg_get_function_identity_arguments(oid) args,pg_get_userbyid(proowner) owner,prosecdef,proconfig,md5(prosrc) body from pg_proc where pronamespace='public'::regnamespace order by 1,2",
  );
  const privileges = await query(
    db,
    "select grantee,table_name,privilege_type,is_grantable from information_schema.table_privileges where table_schema='public' order by 1,2,3,4",
  );
  const rpc = await query(
    db,
    "select rolname,proname,has_function_privilege(rolname,p.oid,'execute') allowed from pg_roles cross join pg_proc p where pronamespace='public'::regnamespace and rolname in ('anon','authenticated','service_role') order by 1,2,3",
  );
  const policies = await query(db, "select * from pg_policies where schemaname='public' order by tablename,policyname");
  const indexes = await query(db, "select tablename,indexname from pg_indexes where schemaname='public' order by 1,2");
  return { tables, functions, privileges, rpc, policies, indexes };
}
async function capture() {
  stage = "cli";
  assert.match(ref, /^[a-z0-9]{20}$/);
  const args = ["db", "dump", "--remote=" + ref, "--dry-run"];
  const output = execFileSync(path.resolve("supabase.exe"), args, {
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
    timeout: 90000,
  });
  const env = {};
  for (const m of output.matchAll(
    /^export (PGHOST|PGPORT|PGUSER|PGDATABASE|PGPASSWORD)=['"]?([a-zA-Z0-9_.-]+)['"]?\r?$/gm,
  ))
    env[m[1]] = m[2];
  assert.equal(env.PGUSER, "cli_login_postgres." + ref);
  assert.match(env.PGHOST, /^[\w-]+\.pooler\.supabase\.com$/);
  assert.equal(env.PGPORT, "5432");
  assert.equal(env.PGDATABASE, "postgres");
  assert.ok(env.PGPASSWORD);
  stage = "connect";
  const db = new pg.Client({
    host: env.PGHOST,
    port: 5432,
    user: env.PGUSER,
    database: "postgres",
    password: env.PGPASSWORD,
    ssl: { rejectUnauthorized: true, ca: fs.readFileSync("supabase.crt") },
    connectionTimeoutMillis: 20000,
    query_timeout: 60000,
  });
  await db.connect();
  try {
    stage = "snapshot";
    await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    await db.query("SET LOCAL ROLE postgres");
    const [meta] = await query(
      db,
      "select pg_export_snapshot() id, current_setting('transaction_read_only') ro,current_setting('server_version') version,transaction_timestamp()::text captured",
    );
    assert.equal(meta.ro, "on");
    stage = "scope";
    const extras = await query(
      db,
      "select count(*)::int n from pg_tables where schemaname not in ('public','supabase_migrations','auth','storage','vault','realtime','information_schema','pg_catalog') and schemaname not like 'pg_%'",
    );
    assert.equal(extras[0].n, 0);
    const [other] = await query(
      db,
      "select (select count(*) from auth.users)::int users,(select count(*) from storage.objects)::int objects,(select count(*) from storage.buckets)::int buckets,(select count(*) from vault.secrets)::int secrets,(select count(*) from pg_largeobject_metadata)::int blobs",
    );
    assert.ok(Object.values(other).every((n) => n === 0));
    const roles = await query(db, roleQuery);
    const grants = await query(db, memberships);
    await db.query("SET LOCAL TIME ZONE 'UTC'");
    const catalog = await inspect(db);
    stage = "dump";
    const sql = execFileSync(
      path.resolve("tools/pgsql/bin/pg_dump.exe"),
      [
        "--no-password",
        "--role=postgres",
        "--schema=public",
        "--schema=supabase_migrations",
        "--snapshot=" + meta.id,
        "--inserts",
        "--rows-per-insert=100",
        "--encoding=UTF8",
        "--lock-wait-timeout=10s",
      ],
      {
        env: {
          SystemRoot: process.env.SystemRoot,
          ...env,
          PGSSLMODE: "verify-full",
          PGSSLROOTCERT: path.resolve("supabase.crt"),
        },
        encoding: "utf8",
        maxBuffer: 128 * 1024 * 1024,
        timeout: 180000,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    assert.ok(sql.includes("-- PostgreSQL database dump complete"));
    return {
      meta,
      other,
      roles,
      grants,
      catalog,
      sql: sql.replaceAll("\r\n", "\n"),
      sqlHash: hash(sql.replaceAll("\r\n", "\n")),
      project: hash(ref),
    };
  } finally {
    await db.end();
  }
}
function encrypt(obj) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(gzipSync(JSON.stringify(obj))), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]);
}
function decrypt(buf) {
  const d = createDecipheriv("aes-256-gcm", key, buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(12, 28));
  const obj = JSON.parse(gunzipSync(Buffer.concat([d.update(buf.subarray(28)), d.final()])));
  assert.equal(obj.project, hash(ref));
  assert.equal(obj.sqlHash, hash(obj.sql));
  return obj;
}
async function restore(obj) {
  const start = performance.now();
  stage = "local-init";
  const local = await PGlite.create({ extensions: { pgcrypto } });
  try {
    await local.exec("create schema extensions;create extension pgcrypto schema extensions;drop schema public");
    for (const r of obj.roles)
      if (r.rolname !== "postgres")
        await local.exec(
          "create role " + quote(r.rolname) + " nologin" + (r.rolname === "service_role" ? " bypassrls" : ""),
        );
    stage = "local-sql";
    const sql = obj.sql.replace(/^\\(?:un)?restrict \w+\r?$/gm, "");
    await local.exec(sql);
    stage = "local-catalog";
    await local.exec("set time zone 'UTC'");
    const observed = await inspect(local);
    for (const name of Object.keys(observed)) {
      stage = "compare-" + name;
      assert.deepEqual(observed[name], obj.catalog[name]);
    }
    stage = "guest-denial";
    const app = observed.tables.filter((t) => t.schemaname === "public");
    assert.ok(app.length >= 21 && app.every((t) => t.rowsecurity));
    assert.equal(observed.policies.length, 0);
    assert.ok(observed.rpc.every((r) => r.allowed === (r.rolname === "service_role")));
    for (const role of ["anon", "authenticated"]) {
      assert.ok(!obj.grants.some((g) => g.member === role));
      const r = obj.roles.find((r) => r.rolname === role);
      assert.ok(!r.rolsuper && !r.rolcanlogin && !r.rolbypassrls);
      await local.exec("set role " + role);
      for (const t of app) {
        try {
          assert.equal((await query(local, "select count(*)::int n from public." + quote(t.tablename)))[0].n, 0);
        } catch (e) {
          if (e.code !== "42501") throw e;
        }
      }
      await local.exec("reset role");
    }
    return {
      restoreMs: Math.round(performance.now() - start),
      tables: app.length,
      functions: observed.functions.length,
      indexes: observed.indexes.length,
      allCountsMatched: true,
      guestRows: 0,
    };
  } finally {
    await local.close();
  }
}
async function main() {
  if (mode === "Verify") {
    const raw = fs.readFileSync(path.join(target, "snapshot.enc"));
    assert.equal(hash(raw), JSON.parse(fs.readFileSync(path.join(target, "manifest.json"))).sha256);
    console.log(JSON.stringify(await restore(decrypt(raw))));
    return;
  }
  assert.equal(mode, "Backup");
  const obj = await capture();
  stage = "encrypt";
  const raw = encrypt(obj);
  fs.mkdirSync(target);
  const f = path.join(target, "snapshot.enc");
  fs.writeFileSync(f, raw, { flag: "wx", flush: true });
  const disk = fs.readFileSync(f);
  assert.equal(hash(raw), hash(disk));
  const proof = await restore(decrypt(disk));
  const manifest = {
    format: 1,
    created: obj.meta.captured,
    version: obj.meta.version,
    encrypted: "AES-256-GCM",
    bytes: disk.length,
    sha256: hash(disk),
    ...proof,
  };
  fs.writeFileSync(path.join(target, "manifest.json"), JSON.stringify(manifest, null, 2), { flag: "wx", flush: true });
  console.log(JSON.stringify(manifest));
}
main().catch((e) => {
  console.error(stage, e.code || e.name);
  process.exitCode = 1;
});
