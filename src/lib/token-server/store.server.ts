import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { getSql } from "@/lib/db";
import { cleanStoredToken, isBotToken, tokenDetail } from "@/lib/token-server/validate";
import { HttpError } from "@/lib/token-server/http.server";

const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 32 * 1024 * 1024 } as const;

export type ActivityRow = {
  role: "admin" | "member";
  ip: string;
  action: string;
  detail: string;
  at: string;
};

type AdminCache = { at: number; salt: string | null; hash: string | null };
const globalCache = globalThis as typeof globalThis & { __tmAdminCache?: AdminCache };

let tokenCache: { at: number; tokens: string[] } | null = null;

function bustTokens() {
  tokenCache = null;
}

export function bustAdminCache() {
  globalCache.__tmAdminCache = undefined;
}

function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" && value) return value;
  return new Date().toISOString();
}

function isUnique(error: unknown): boolean {
  if (typeof error === "object" && error && "code" in error && (error as { code?: string }).code === "23505") {
    return true;
  }
  const message = error instanceof Error ? error.message : String(error);
  return /unique|duplicate key/i.test(message);
}

export async function getAdminSecrets(): Promise<{ salt: string | null; hash: string | null }> {
  const now = Date.now();
  const cached = globalCache.__tmAdminCache;
  if (cached && now - cached.at < 5000) return cached;
  const sql = await getSql();
  const rows = await sql<{ admin_salt: string | null; admin_hash: string | null }>`
    select admin_salt, admin_hash from app_settings where id = 1
  `;
  const next = {
    at: now,
    salt: rows[0]?.admin_salt ?? null,
    hash: rows[0]?.admin_hash ?? null,
  };
  globalCache.__tmAdminCache = next;
  return next;
}

export async function needsSetup(): Promise<boolean> {
  if (process.env.ADMIN_KEY?.trim()) return false;
  const secrets = await getAdminSecrets();
  return !secrets.hash;
}

export function scryptEqual(key: string, salt: string, hash: string): boolean {
  try {
    const calc = scryptSync(key.normalize("NFKC"), Buffer.from(salt, "base64url"), 32, SCRYPT);
    const expected = Buffer.from(hash, "base64url");
    if (calc.length !== expected.length) return false;
    return timingSafeEqual(calc, expected);
  } catch {
    return false;
  }
}

export async function verifyAdminKey(key: string): Promise<"env" | "db" | null> {
  if (!key || key.length > 256) return null;
  const env = process.env.ADMIN_KEY?.trim() ?? "";
  if (env) {
    const a = Buffer.from(key);
    const b = Buffer.from(env);
    if (a.length === b.length && timingSafeEqual(a, b)) return "env";
  }
  const secrets = await getAdminSecrets();
  if (secrets.hash && secrets.salt && scryptEqual(key, secrets.salt, secrets.hash)) return "db";
  return null;
}

export async function sessionKey(kind: "e" | "d"): Promise<string | null> {
  if (kind === "e") return process.env.ADMIN_KEY?.trim() || null;
  const secrets = await getAdminSecrets();
  return secrets.hash;
}

export async function createAdminKey(key: string): Promise<boolean> {
  const salt = randomBytes(16).toString("base64url");
  const hash = scryptSync(key.normalize("NFKC"), Buffer.from(salt, "base64url"), 32, SCRYPT).toString(
    "base64url",
  );
  const sql = await getSql();
  const rows = await sql<{ id: number }>`
    insert into app_settings (id, member_add_locked, admin_salt, admin_hash)
    values (1, false, ${salt}, ${hash})
    on conflict (id) do update
      set admin_salt = excluded.admin_salt,
          admin_hash = excluded.admin_hash
      where app_settings.admin_hash is null
    returning id
  `;
  bustAdminCache();
  return rows.length > 0;
}

export async function getSettings(): Promise<{ memberAddLocked: boolean }> {
  const sql = await getSql();
  const rows = await sql<{ member_add_locked: boolean }>`
    select member_add_locked from app_settings where id = 1
  `;
  return { memberAddLocked: rows[0]?.member_add_locked === true };
}

export async function setLocked(locked: boolean, ip: string): Promise<void> {
  const sql = await getSql();
  await sql`
    update app_settings set member_add_locked = ${locked} where id = 1
  `;
  await appendActivity({
    role: "admin",
    ip,
    action: locked ? "lock_member_add" : "unlock_member_add",
    detail: locked
      ? "Mengunci fitur tambah token untuk member"
      : "Membuka kembali fitur tambah token untuk member",
  });
}

async function appendActivity(entry: {
  role: "admin" | "member";
  ip: string;
  action: string;
  detail: string;
}): Promise<void> {
  const sql = await getSql();
  await sql`
    insert into activity (role, ip, action, detail)
    values (${entry.role}, ${entry.ip.slice(0, 64)}, ${entry.action.slice(0, 64)}, ${entry.detail.slice(0, 200)})
  `;
  await sql`
    delete from activity
    where id in (
      select id from activity order by id desc offset 300
    )
  `;
}

export async function listTokens(): Promise<string[]> {
  const sql = await getSql();
  const rows = await sql<{ token: string }>`select token from bot_tokens order by id asc`;
  return rows.map((row) => row.token).filter((token) => cleanStoredToken(token));
}

async function cachedTokens(): Promise<string[]> {
  if (tokenCache && Date.now() - tokenCache.at < 8000) return tokenCache.tokens;
  const tokens = await listTokens();
  tokenCache = { at: Date.now(), tokens };
  return tokens;
}

export async function tokenIsValid(token: string): Promise<boolean> {
  const tokens = await cachedTokens();
  return tokens.includes(token);
}

export async function addToken(token: string, role: "admin" | "member", ip: string): Promise<number> {
  if (!isBotToken(token)) {
    throw new HttpError(400, { error: "Token bot tidak valid" });
  }
  const sql = await getSql();
  if (role === "member") {
    const settings = await getSettings();
    if (settings.memberAddLocked) {
      throw new HttpError(423, {
        error: "Fitur tambah token untuk member sedang dinonaktifkan oleh admin. Silakan hubungi admin.",
        locked: true,
      });
    }
    try {
      await sql`
        insert into activity (role, ip, action, detail)
        values ('member', ${ip}, 'add_token', ${tokenDetail(token)})
      `;
    } catch (error) {
      if (isUnique(error)) {
        throw new HttpError(403, { error: "IP kamu sudah pernah menambahkan token sebelumnya" });
      }
      throw error;
    }
    try {
      await sql`insert into bot_tokens (token) values (${token})`;
    } catch (error) {
      await sql`
        delete from activity
        where role = 'member' and action = 'add_token' and ip = ${ip}
      `;
      if (isUnique(error)) throw new HttpError(409, { error: "Token sudah terdaftar sebelumnya" });
      throw error;
    }
  } else {
    try {
      await sql`insert into bot_tokens (token) values (${token})`;
    } catch (error) {
      if (isUnique(error)) throw new HttpError(409, { error: "Token sudah ada" });
      throw error;
    }
    await appendActivity({ role: "admin", ip, action: "add_token", detail: tokenDetail(token) });
  }
  bustTokens();
  const rows = await sql<{ total: number }>`select count(*) as total from bot_tokens`;
  return Number(rows[0]?.total ?? 0);
}

export async function removeToken(token: string, ip: string): Promise<number> {
  const clean = cleanStoredToken(token);
  if (!clean) throw new HttpError(400, { error: "Token wajib diisi" });
  const sql = await getSql();
  const removed = await sql<{ id: number }>`
    delete from bot_tokens where token = ${clean} returning id
  `;
  if (removed.length === 0) throw new HttpError(404, { error: "Token tidak ditemukan" });
  await appendActivity({ role: "admin", ip, action: "remove_token", detail: tokenDetail(clean) });
  bustTokens();
  const rows = await sql<{ total: number }>`select count(*) as total from bot_tokens`;
  return Number(rows[0]?.total ?? 0);
}

export async function memberStatus(ip: string): Promise<{ used: boolean; locked: boolean }> {
  const sql = await getSql();
  const [settings, usedRows] = await Promise.all([
    getSettings(),
    sql<{ id: number }>`
      select id from activity
      where role = 'member' and action = 'add_token' and ip = ${ip}
      limit 1
    `,
  ]);
  return { used: usedRows.length > 0, locked: settings.memberAddLocked };
}

export async function stats(): Promise<{
  tokens: { total: number };
  members: { totalAdds: number; uniqueIps: number };
  activity: ActivityRow[];
}> {
  const sql = await getSql();
  const [tokenRows, memberRows, activityRows] = await Promise.all([
    sql<{ total: number }>`select count(*) as total from bot_tokens`,
    sql<{ total_adds: number; unique_ips: number }>`
      select count(*) as total_adds, count(distinct ip) as unique_ips
      from activity
      where role = 'member' and action = 'add_token'
    `,
    sql<{ role: string; ip: string; action: string; detail: string; created_at: unknown }>`
      select role, ip, action, detail, created_at
      from activity
      order by id desc
      limit 100
    `,
  ]);
  return {
    tokens: { total: Number(tokenRows[0]?.total ?? 0) },
    members: {
      totalAdds: Number(memberRows[0]?.total_adds ?? 0),
      uniqueIps: Number(memberRows[0]?.unique_ips ?? 0),
    },
    activity: activityRows.map((row) => ({
      role: row.role === "member" ? "member" : "admin",
      ip: row.ip,
      action: row.action,
      detail: row.detail,
      at: iso(row.created_at),
    })),
  };
}

export async function allowDurable(bucket: string, max: number, windowMs: number): Promise<boolean> {
  const sql = await getSql();
  const resetAt = new Date(Date.now() + windowMs).toISOString();
  const rows = await sql<{ count: number }>`
    insert into rate_limits (bucket, count, reset_at)
    values (${bucket.slice(0, 120)}, 1, ${resetAt})
    on conflict (bucket) do update set
      count = case
        when rate_limits.reset_at <= now() then 1
        else rate_limits.count + 1
      end,
      reset_at = case
        when rate_limits.reset_at <= now() then excluded.reset_at
        else rate_limits.reset_at
      end
    returning count
  `;
  if (Math.random() < 0.05) {
    await sql`delete from rate_limits where reset_at < now() - interval '1 day'`;
  }
  return Number(rows[0]?.count ?? 1) <= max;
}
