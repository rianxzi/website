import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { isHttps } from "@/lib/token-server/http.server";
import { sessionKey } from "@/lib/token-server/store.server";

const COOKIE = "tm_session";
const TTL_MS = 8 * 60 * 60 * 1000;

function sign(body: string, key: string): string {
  return createHmac("sha256", key).update(body).digest("base64url");
}

function cookieHeader(request: Request, value: string, maxAge: number): string {
  const parts = [
    `${COOKIE}=${value}`,
    "HttpOnly",
    "Path=/",
    "SameSite=Strict",
    `Max-Age=${maxAge}`,
  ];
  if (isHttps(request)) parts.push("Secure");
  return parts.join("; ");
}

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [rawName, ...rest] = part.trim().split("=");
    if (rawName === name) return rest.join("=");
  }
  return null;
}

export function issueSession(request: Request, kind: "e" | "d", key: string): string {
  const exp = Date.now() + TTL_MS;
  const nonce = randomBytes(16).toString("base64url");
  const body = `v1.${kind}.${exp}.${nonce}`;
  return cookieHeader(request, `${body}.${sign(body, key)}`, TTL_MS / 1000);
}

export function clearSession(request: Request): string {
  return cookieHeader(request, "", 0);
}

export async function hasValidSession(request: Request): Promise<boolean> {
  const raw = readCookie(request, COOKIE);
  if (!raw) return false;
  const parts = raw.split(".");
  if (parts.length !== 5) return false;
  const [version, kind, expStr, nonce, sig] = parts;
  if (version !== "v1" || (kind !== "e" && kind !== "d")) return false;
  if (!expStr || !/^\d+$/.test(expStr) || !nonce || !sig) return false;
  const exp = Number(expStr);
  const now = Date.now();
  if (!Number.isFinite(exp) || exp < now || exp > now + TTL_MS + 60_000) return false;
  const key = await sessionKey(kind);
  if (!key) return false;
  const body = `v1.${kind}.${expStr}.${nonce}`;
  const expected = sign(body, key);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
