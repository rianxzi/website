import { isSafeIp } from "@/lib/token-server/validate";

const WRITE = new Set(["POST", "PUT", "PATCH", "DELETE"]);

type Bucket = { count: number; reset: number };
const buckets = new Map<string, Bucket>();

export class HttpError extends Error {
  status: number;
  body: Record<string, unknown>;

  constructor(status: number, body: Record<string, unknown>) {
    super(typeof body.error === "string" ? body.error : "error");
    this.status = status;
    this.body = body;
  }
}

export function isHttps(request: Request): boolean {
  const proto = (request.headers.get("x-forwarded-proto") ?? "").split(",")[0]?.trim();
  if (proto) return proto === "https";
  return new URL(request.url).protocol === "https:";
}

export function json(
  request: Request,
  status: number,
  body: unknown,
  extra?: Record<string, string>,
): Response {
  const headers = new Headers();
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set("Cache-Control", "no-store");
  if (isHttps(request)) {
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  if (extra) {
    for (const [key, value] of Object.entries(extra)) headers.append(key, value);
  }
  return new Response(JSON.stringify(body), { status, headers });
}

export function clientIp(request: Request): string | null {
  const candidates = [
    request.headers.get("x-vercel-forwarded-for"),
    request.headers.get("x-real-ip"),
    request.headers.get("x-forwarded-for"),
  ];
  for (const header of candidates) {
    if (!header) continue;
    const first = header.split(",")[0]?.trim() ?? "";
    if (isSafeIp(first)) return first;
  }
  if (!process.env.VERCEL) return "127.0.0.1";
  return null;
}

export function originAllowed(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  let originHost = "";
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const forwarded = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = request.headers.get("host")?.trim();
  return originHost === forwarded || originHost === host;
}

export function guard(request: Request, allowed: string[]): Response | null {
  const method = request.method.toUpperCase();
  if (method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
        Allow: [...allowed, "OPTIONS"].join(", "),
      },
    });
  }
  if (!allowed.includes(method)) {
    return json(request, 405, { error: "Method not allowed" }, { Allow: allowed.join(", ") });
  }
  if (WRITE.has(method) && !originAllowed(request)) {
    return json(request, 403, { error: "Origin ditolak" });
  }
  return null;
}

export function allowMemory(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [name, bucket] of buckets) {
      if (bucket.reset < now) buckets.delete(name);
    }
  }
  const current = buckets.get(key);
  if (!current || current.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  current.count += 1;
  return current.count <= max;
}

export async function readJsonBody(
  request: Request,
): Promise<Record<string, unknown> | Response> {
  const declared = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(declared) && declared > 4096) {
    return json(request, 400, { error: "Request body too large" });
  }
  const type = (request.headers.get("content-type") ?? "").toLowerCase();
  if (!type.includes("application/json")) {
    return json(request, 415, { error: "Content-Type harus application/json" });
  }
  const text = await request.text();
  if (text.length > 4096) return json(request, 400, { error: "Request body too large" });
  try {
    const data: unknown = JSON.parse(text);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return json(request, 400, { error: "Invalid JSON" });
    }
    return data as Record<string, unknown>;
  } catch {
    return json(request, 400, { error: "Invalid JSON" });
  }
}

export function tooMany(request: Request): Response {
  return json(request, 429, { error: "Terlalu banyak permintaan, coba lagi nanti" });
}
