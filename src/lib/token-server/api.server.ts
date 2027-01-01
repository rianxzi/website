import { isBotToken } from "@/lib/token-server/validate";
import {
  allowMemory,
  clientIp,
  guard,
  HttpError,
  json,
  readJsonBody,
  tooMany,
} from "@/lib/token-server/http.server";
import { clearSession, hasValidSession, issueSession } from "@/lib/token-server/session.server";
import {
  addToken,
  allowDurable,
  createAdminKey,
  getAdminSecrets,
  getSettings,
  listTokens,
  memberStatus,
  needsSetup,
  removeToken,
  setLocked,
  stats,
  tokenIsValid,
  verifyAdminKey,
} from "@/lib/token-server/store.server";

function clientError(request: Request, error: unknown): Response {
  if (error instanceof HttpError) return json(request, error.status, error.body);
  console.error("token-server request failed");
  return json(request, 500, { error: "Server error" });
}

async function isAdmin(request: Request): Promise<boolean> {
  if (await hasValidSession(request)) return true;
  const header = (request.headers.get("x-admin-key") ?? "").trim();
  if (!header || header.length > 256) return false;
  return (await verifyAdminKey(header)) !== null;
}

async function requireAdmin(request: Request): Promise<Response | null> {
  if (await isAdmin(request)) return null;
  return json(request, 401, { error: "Unauthorized" });
}

function ipOrReject(request: Request): string | Response {
  const ip = clientIp(request);
  if (!ip) return json(request, 400, { error: "Tidak dapat memverifikasi jaringan" });
  return ip;
}

function presentedToken(request: Request, body?: Record<string, unknown>): string {
  const header = (request.headers.get("x-bot-token") ?? "").trim();
  if (header) return header.slice(0, 300);
  if (body && typeof body.token === "string") return body.token.trim().slice(0, 300);
  return (new URL(request.url).searchParams.get("token") ?? "").trim().slice(0, 300);
}

export async function checkToken(request: Request): Promise<Response> {
  const blocked = guard(request, ["GET", "POST"]);
  if (blocked) return blocked;
  const ip = clientIp(request) ?? "anon";
  if (!allowMemory(`tok:${ip}`, 60, 60_000)) return json(request, 429, { error: "Too many requests" });

  let body: Record<string, unknown> | undefined;
  if (request.method === "POST") {
    const parsed = await readJsonBody(request);
    if (parsed instanceof Response) return parsed;
    body = parsed;
  }
  const token = presentedToken(request, body);
  if (!token) return json(request, 400, { error: "Missing token parameter" });
  if (!isBotToken(token)) return json(request, 400, { valid: false });
  try {
    const valid = await tokenIsValid(token);
    return json(request, 200, { valid });
  } catch (error) {
    return clientError(request, error);
  }
}

export async function memberAdd(request: Request): Promise<Response> {
  const blocked = guard(request, ["POST"]);
  if (blocked) return blocked;
  const ipResult = ipOrReject(request);
  if (ipResult instanceof Response) return ipResult;
  if (!allowMemory(`madd:${ipResult}`, 10, 60_000)) return tooMany(request);
  try {
    if (!(await allowDurable(`madd:${ipResult}`, 10, 10 * 60_000))) return tooMany(request);
    const body = await readJsonBody(request);
    if (body instanceof Response) return body;
    const token = typeof body.token === "string" ? body.token.trim() : "";
    await addToken(token, "member", ipResult);
    return json(request, 200, { ok: true, message: "Token berhasil ditambahkan! Bot kamu sudah aktif." });
  } catch (error) {
    return clientError(request, error);
  }
}

export async function memberState(request: Request): Promise<Response> {
  const blocked = guard(request, ["GET"]);
  if (blocked) return blocked;
  const ipResult = ipOrReject(request);
  if (ipResult instanceof Response) return ipResult;
  if (!allowMemory(`mst:${ipResult}`, 60, 60_000)) return json(request, 429, { error: "Too many requests" });
  try {
    return json(request, 200, await memberStatus(ipResult));
  } catch (error) {
    return clientError(request, error);
  }
}

export async function adminTokens(request: Request): Promise<Response> {
  const blocked = guard(request, ["GET", "POST", "DELETE"]);
  if (blocked) return blocked;
  const ip = clientIp(request) ?? "unknown";
  if (!allowMemory(`adm:${ip}`, 120, 60_000)) return json(request, 429, { error: "Too many requests" });
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    if (request.method === "GET") {
      return json(request, 200, { ok: true, tokens: await listTokens() });
    }
    const body = await readJsonBody(request);
    if (body instanceof Response) return body;
    const token = typeof body.token === "string" ? body.token.trim() : "";
    if (request.method === "POST") {
      const count = await addToken(token, "admin", ip === "unknown" ? "admin" : ip);
      return json(request, 201, { ok: true, count, message: "Token berhasil ditambahkan" });
    }
    const count = await removeToken(token, ip === "unknown" ? "admin" : ip);
    return json(request, 200, { ok: true, count, message: "Token berhasil dihapus" });
  } catch (error) {
    return clientError(request, error);
  }
}

export async function adminStats(request: Request): Promise<Response> {
  const blocked = guard(request, ["GET"]);
  if (blocked) return blocked;
  const ip = clientIp(request) ?? "unknown";
  if (!allowMemory(`adm:${ip}`, 120, 60_000)) return json(request, 429, { error: "Too many requests" });
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    return json(request, 200, { ok: true, ...(await stats()) });
  } catch (error) {
    return clientError(request, error);
  }
}

export async function adminSettings(request: Request): Promise<Response> {
  const blocked = guard(request, ["GET", "POST"]);
  if (blocked) return blocked;
  const ip = clientIp(request) ?? "admin";
  if (!allowMemory(`ast:${ip}`, 120, 60_000)) return json(request, 429, { error: "Too many requests" });
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    if (request.method === "GET") {
      return json(request, 200, { ok: true, ...(await getSettings()) });
    }
    const body = await readJsonBody(request);
    if (body instanceof Response) return body;
    if (typeof body.memberAddLocked !== "boolean") {
      return json(request, 400, { error: "memberAddLocked harus true/false" });
    }
    await setLocked(body.memberAddLocked, ip);
    const settings = await getSettings();
    return json(request, 200, { ok: true, ...settings, message: "Pengaturan berhasil disimpan" });
  } catch (error) {
    return clientError(request, error);
  }
}

function acceptableKey(key: string): boolean {
  return key.length >= 8 && key.length <= 128 && !/[\u0000-\u001f\u007f]/.test(key);
}

export async function adminSession(request: Request): Promise<Response> {
  if (request.method === "GET") {
    const blocked = guard(request, ["GET"]);
    if (blocked) return blocked;
    try {
      return json(request, 200, {
        ok: true,
        authenticated: await isAdmin(request),
        needsSetup: await needsSetup(),
      });
    } catch (error) {
      return clientError(request, error);
    }
  }
  if (request.method === "DELETE") {
    const blocked = guard(request, ["DELETE"]);
    if (blocked) return blocked;
    return json(request, 200, { ok: true }, { "Set-Cookie": clearSession(request) });
  }
  const blocked = guard(request, ["POST"]);
  if (blocked) return blocked;
  const ip = clientIp(request) ?? "anon";
  if (!allowMemory(`login:${ip}`, 10, 60_000)) return tooMany(request);
  try {
    if (!(await allowDurable(`login:${ip}`, 8, 15 * 60_000))) {
      return json(request, 429, { error: "Terlalu banyak percobaan login. Coba lagi nanti." });
    }
    const body = await readJsonBody(request);
    if (body instanceof Response) return body;
    const key = typeof body.key === "string" ? body.key.trim() : "";
    if (!acceptableKey(key) && body.setup === true) {
      return json(request, 400, { error: "Kunci admin minimal 8 karakter" });
    }
    if (body.setup === true) {
      if (!(await needsSetup())) return json(request, 409, { error: "Kunci admin sudah dibuat" });
      if (!acceptableKey(key)) return json(request, 400, { error: "Kunci admin minimal 8 karakter" });
      const created = await createAdminKey(key);
      if (!created) return json(request, 409, { error: "Kunci admin sudah dibuat" });
      const secrets = await getAdminSecrets();
      if (!secrets.hash) return json(request, 500, { error: "Server error" });
      return json(
        request,
        200,
        { ok: true, message: "Kunci admin dibuat" },
        { "Set-Cookie": issueSession(request, "d", secrets.hash) },
      );
    }
    const kind = await verifyAdminKey(key);
    if (!kind) {
      const setup = await needsSetup();
      return json(request, 401, {
        error: setup ? "Admin belum dikonfigurasi" : "Unauthorized",
      });
    }
    const signKey = kind === "env" ? process.env.ADMIN_KEY?.trim() : (await getAdminSecrets()).hash;
    if (!signKey) return json(request, 401, { error: "Unauthorized" });
    return json(
      request,
      200,
      { ok: true, message: "Login berhasil" },
      { "Set-Cookie": issueSession(request, kind === "env" ? "e" : "d", signKey) },
    );
  } catch (error) {
    return clientError(request, error);
  }
}
