import { o as __toESM } from "../_runtime.mjs";
import { Wt as require_react, _ as createRootRoute, d as HeadContent, g as createFileRoute, h as lazyRouteComponent, m as Outlet, p as createRouter, u as Scripts, v as useRouter, y as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as TriangleAlert } from "../_libs/lucide-react.mjs";
import { a as union, i as string, n as number, r as object, t as literal } from "../_libs/zod.mjs";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
// node_modules/.nitro/vite/services/ssr/assets/router-82KCEshL.js
var import_jsx_runtime = require_jsx_runtime();
var import_react = /* @__PURE__ */ __toESM(require_react());
var __defProp = Object.defineProperty;
var __exportAll = (all, flags) => {
	let target = Object.setPrototypeOf({}, null);
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!(flags & 1)) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return flags & 2 ? target : Object.preventExtensions(target);
};
var FALLBACK_MESSAGE = "An unexpected error occurred. Try reloading the page.";
function errorMessage(error) {
	if (error instanceof Error && error.message) return error.message;
	if (typeof error === "string" && error) return error;
	return FALLBACK_MESSAGE;
}
function AppErrorComponent({ error }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-red-500",
				"aria-hidden": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
					className: "size-10",
					strokeWidth: 2
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-lg font-semibold",
				children: "Something went wrong"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "max-w-md text-sm break-words text-zinc-500 dark:text-zinc-400",
				children: errorMessage(error)
			})
		]
	});
}
/**
* Path-based preview hosts serve the dev server under `/{port_id}/` and strip
* that prefix before forwarding, so SSR sees `/` while the browser URL keeps the
* prefix. TanStack Start resets `basepath` on hydration, so a `rewrite` keeps
* client routing and generated links aligned with the public URL.
*/
var PATH_BASED_PREVIEW_HOSTS = /* @__PURE__ */ new Set([
	"preview.grok.genai.mil",
	"preview.grok.mil",
	"preview.grokgsac.com"
]);
var PORT_ID_PREFIX = /^\/hds-[a-z0-9]+-\d+-[a-z0-9]+(?=\/|$)/i;
function previewPathPrefix(hostname, pathname) {
	if (!PATH_BASED_PREVIEW_HOSTS.has(hostname.toLowerCase())) return void 0;
	return PORT_ID_PREFIX.exec(pathname)?.[0];
}
function prefixRewrite(prefix) {
	return {
		input: ({ url }) => {
			if (url.pathname === prefix) url.pathname = "/";
			else if (url.pathname.startsWith(`${prefix}/`)) url.pathname = url.pathname.slice(prefix.length);
			return url;
		},
		output: ({ url }) => {
			url.pathname = `${prefix}${url.pathname}`;
			return url;
		}
	};
}
function previewPathRewrite() {
	if (typeof window === "undefined") return void 0;
	const prefix = previewPathPrefix(window.location.hostname, window.location.pathname);
	return prefix ? prefixRewrite(prefix) : void 0;
}
/**
* App-wide client provider mounted once near the root (in `src/routes/__root.tsx`):
*
*   <AuthProvider><Outlet /></AuthProvider>
*
* Better Auth's React client (`@/lib/auth/client`) needs NO context provider —
* its `useSession()` works standalone — so this is a passthrough today. It's
* kept as the single, stable mount point for any future client-side providers
* (e.g. a toast or theme provider) without churning the root shell.
*/
function AuthProvider({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children });
}
var CONNECTOR_TOKEN_READY_EVENT = "grok:connector-token-ready";
function isGrokEmbedderOrigin(origin) {
	try {
		const url = new URL(origin);
		if (url.protocol !== "https:" && url.protocol !== "http:") return false;
		const host = url.hostname.toLowerCase();
		if (host === "grok.com" || host.endsWith(".grok.com")) return true;
		if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return true;
		return false;
	} catch {
		return false;
	}
}
function isSandboxPreviewGuestHost(hostname) {
	const host = hostname.toLowerCase();
	return host === "grok-sandbox.com" || host.endsWith(".grok-sandbox.com");
}
function isRemintPreviewPair(guestHost, parentHost) {
	const guest = guestHost.toLowerCase();
	const parent = parentHost.toLowerCase();
	const i = guest.indexOf(".preview.");
	if (i <= 0) return false;
	const label = guest.slice(0, i);
	const rest = guest.slice(i + 9);
	if (label.includes(".") || !rest.includes(".")) return false;
	return parent === rest || parent === `grok.${rest}`;
}
function resolveParentEmbedderOrigin(parentIsSelf, referrer, ancestorOrigin, guestHostname = "") {
	if (parentIsSelf) return null;
	for (const candidate of [referrer, ancestorOrigin ?? ""].filter(Boolean)) try {
		const url = new URL(candidate.includes("://") ? candidate : `https://${candidate}`);
		if (url.protocol !== "https:" && url.protocol !== "http:") continue;
		if (isGrokEmbedderOrigin(url.origin)) return url.origin;
		if (isSandboxPreviewGuestHost(guestHostname) || isRemintPreviewPair(guestHostname, url.hostname)) return url.origin;
	} catch {}
	return null;
}
/**
* Guest side of the grok-web ↔ sandbox preview postMessage bridge.
*
* Activates only when this page is framed by an allowlisted Grok embedder.
* Top-level runs (download/export, local `npm run dev`, deployed sites) noop.
*/
var PREVIEW_BRIDGE_CHANNEL = "grok-preview-bridge";
var EnvelopeSchema = object({
	channel: literal(PREVIEW_BRIDGE_CHANNEL),
	version: number().int().positive(),
	type: string().min(1)
});
var HelloSchema = EnvelopeSchema.extend({ type: literal("hello") });
var NavigateSchema = EnvelopeSchema.extend({
	type: literal("navigate"),
	path: string().min(1)
});
var HistorySchema = EnvelopeSchema.extend({
	type: literal("history"),
	delta: union([literal(-1), literal(1)])
});
var ConnectorTokenReadySchema = EnvelopeSchema.extend({ type: literal("connector-token-ready") });
function isSafeBridgePath(path) {
	if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return false;
	try {
		return new URL(path, "https://preview.invalid").origin === "https://preview.invalid";
	} catch {
		return false;
	}
}
/**
* Origin of the Grok embedder framing this page, or null when the page runs
* top-level (download/export, local `npm run dev`, deployed sites) or under a
* non-Grok parent. Client-only; null during SSR.
*/
function resolveCurrentEmbedderOrigin() {
	if (typeof window === "undefined") return null;
	const ancestorOrigin = typeof location.ancestorOrigins !== "undefined" && location.ancestorOrigins.length > 0 ? location.ancestorOrigins[0] : null;
	return resolveParentEmbedderOrigin(window.parent === window, document.referrer, ancestorOrigin, window.location.hostname);
}
/**
* Install host↔guest messaging. Returns a dispose function.
* Noops (returns a no-op dispose) when not embedded under a Grok parent.
*/
function installPreviewHostBridge(options = {}) {
	const parentOrigin = resolveCurrentEmbedderOrigin();
	if (parentOrigin === null) return () => {};
	const ROOT_STATE_KEY = "__grokPreviewBridgeRoot";
	const originalPushState = window.history.pushState.bind(window.history);
	const originalReplaceState = window.history.replaceState.bind(window.history);
	const isAtHistoryRoot = () => {
		const state = window.history.state;
		return Boolean(state && typeof state === "object" && state[ROOT_STATE_KEY] === true);
	};
	try {
		const current = window.history.state;
		if (!(current !== null && typeof current === "object" && Object.prototype.hasOwnProperty.call(current, ROOT_STATE_KEY))) {
			const isRoot = window.history.length <= 1;
			originalReplaceState(current && typeof current === "object" ? {
				...current,
				[ROOT_STATE_KEY]: isRoot
			} : { [ROOT_STATE_KEY]: isRoot }, "", window.location.href);
		}
	} catch {}
	const post = (message) => {
		window.parent.postMessage(message, parentOrigin);
	};
	const reportLocation = () => {
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "location",
			path: window.location.pathname || "/",
			search: window.location.search,
			hash: window.location.hash
		});
	};
	const reportRoutes = () => {
		const paths = options.getRoutePaths?.() ?? [];
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "routes",
			paths
		});
	};
	const defaultNavigate = (path) => {
		if (!isSafeBridgePath(path)) return;
		try {
			const url = new URL(path, window.location.origin);
			if (url.origin !== window.location.origin) return;
			const next = `${url.pathname}${url.search}${url.hash}`;
			window.history.pushState(window.history.state, "", next);
			window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
		} catch {}
	};
	const navigate = (path) => {
		if (!isSafeBridgePath(path)) return;
		if (options.navigate) {
			options.navigate(path);
			return;
		}
		defaultNavigate(path);
	};
	const announce = () => {
		reportLocation();
		reportRoutes();
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "ready"
		});
	};
	const onHello = (data) => {
		if (!HelloSchema.safeParse(data).success) return;
		announce();
	};
	const onNavigate = (data) => {
		const parsed = NavigateSchema.safeParse(data);
		if (!parsed.success) return;
		navigate(parsed.data.path);
		queueMicrotask(reportLocation);
	};
	const onHistory = (data) => {
		const parsed = HistorySchema.safeParse(data);
		if (!parsed.success) return;
		if (parsed.data.delta === -1 && isAtHistoryRoot()) return;
		window.history.go(parsed.data.delta);
	};
	const onConnectorTokenReady = (data) => {
		if (!ConnectorTokenReadySchema.safeParse(data).success) return;
		window.dispatchEvent(new Event(CONNECTOR_TOKEN_READY_EVENT));
	};
	const hostMessageHandlers = /* @__PURE__ */ new Map([
		["hello", onHello],
		["navigate", onNavigate],
		["history", onHistory],
		["connector-token-ready", onConnectorTokenReady]
	]);
	const onMessage = (event) => {
		if (event.source !== window.parent) return;
		if (event.origin !== parentOrigin) return;
		const envelope = EnvelopeSchema.safeParse(event.data);
		if (!envelope.success || envelope.data.version !== 1) return;
		hostMessageHandlers.get(envelope.data.type)?.(event.data);
	};
	const onPopState = () => {
		reportLocation();
	};
	const onHashChange = () => {
		reportLocation();
	};
	window.history.pushState = (data, unused, url) => {
		const next = data && typeof data === "object" ? {
			...data,
			[ROOT_STATE_KEY]: false
		} : data;
		originalPushState(next, unused, url);
		reportLocation();
	};
	window.history.replaceState = (data, unused, url) => {
		const next = isAtHistoryRoot() ? {
			...data && typeof data === "object" ? data : {},
			[ROOT_STATE_KEY]: true
		} : data;
		originalReplaceState(next, unused, url);
		reportLocation();
	};
	window.addEventListener("message", onMessage);
	window.addEventListener("popstate", onPopState);
	window.addEventListener("hashchange", onHashChange);
	announce();
	return () => {
		window.removeEventListener("message", onMessage);
		window.removeEventListener("popstate", onPopState);
		window.removeEventListener("hashchange", onHashChange);
		window.history.pushState = originalPushState;
		window.history.replaceState = originalReplaceState;
	};
}
/** Collect static path patterns from a TanStack route tree (best-effort). */
function collectRoutePathsFromTree(routeTree) {
	const paths = /* @__PURE__ */ new Set();
	const walk = (node) => {
		if (!node || typeof node !== "object") return;
		const record = node;
		const full = typeof record.fullPath === "string" ? record.fullPath : typeof record.path === "string" ? record.path : null;
		if (full !== null && full !== "") paths.add(full.startsWith("/") ? full : `/${full}`);
		else if (full === "") paths.add("/");
		const children = record.children;
		if (Array.isArray(children)) for (const child of children) walk(child);
		else if (children && typeof children === "object") for (const child of Object.values(children)) walk(child);
	};
	walk(routeTree);
	return [...paths];
}
/**
* Mount once in `__root.tsx` so the Grok preview chrome can drive navigation
* (and later receive registered routes). Noops when the app is not embedded.
*/
function PreviewHostBridge() {
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		return installPreviewHostBridge({
			navigate: (path) => {
				router.history.push(path);
			},
			getRoutePaths: () => collectRoutePathsFromTree(router.routeTree)
		});
	}, [router]);
	return null;
}
var styles_default = "/assets/styles-B71eKJID.css";
var APP_NAME = "Token Manager";
var Route$8 = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1"
			},
			{ title: APP_NAME },
			{
				name: "description",
				content: "Kelola dan validasi token bot Telegram. Satu token per jaringan, kontrol penuh untuk admin."
			},
			{
				name: "theme-color",
				content: "#141311"
			}
		],
		links: [
			{
				rel: "icon",
				type: "image/svg+xml",
				href: "/favicon.svg"
			},
			{
				rel: "stylesheet",
				href: styles_default
			},
			{
				rel: "preconnect",
				href: "https://fonts.googleapis.com"
			},
			{
				rel: "preconnect",
				href: "https://fonts.gstatic.com",
				crossOrigin: "anonymous"
			},
			{
				rel: "stylesheet",
				href: "https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,560;9..144,650&family=IBM+Plex+Mono:wght@400;500&display=swap"
			},
			{
				rel: "manifest",
				href: "/__grok/manifest.webmanifest"
			},
			{
				rel: "apple-touch-icon",
				href: "/__grok/icon-180.png"
			}
		]
	}),
	component: () => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("html", {
		lang: "id",
		className: "antialiased",
		suppressHydrationWarning: true,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("head", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeadContent, {}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("body", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewHostBridge, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {}) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scripts, {})
		] })]
	})
});
var $$splitComponentImporter = () => import("./routes-DrMfCQQJ.mjs");
var Route$7 = createFileRoute("/")({ component: lazyRouteComponent($$splitComponentImporter, "component") });
var BOT_TOKEN = /^\d{6,16}:[A-Za-z0-9_-]{30,100}$/;
function isBotToken(value) {
	return BOT_TOKEN.test(value);
}
function botId(token) {
	const id = token.split(":")[0] ?? "";
	return /^\d{6,16}$/.test(id) ? id : null;
}
function tokenDetail(token) {
	const id = botId(token);
	return id ? `Token bot ${id}` : "Token bot";
}
function maskToken(token) {
	const id = botId(token);
	const secret = token.split(":")[1];
	if (id && secret && secret.length >= 4) return `${id}:${secret.slice(0, 2)}····${secret.slice(-2)}`;
	if (token.length <= 6) return "••••••";
	return `${token.slice(0, 3)}····${token.slice(-2)}`;
}
function cleanStoredToken(value) {
	if (typeof value !== "string") return null;
	const token = value.trim();
	if (token.length < 1 || token.length > 300) return null;
	if (/[\u0000-\u001f\u007f]/.test(token)) return null;
	return token;
}
function isIpv4(value) {
	const parts = value.split(".");
	if (parts.length !== 4) return false;
	return parts.every((part) => {
		if (!/^\d{1,3}$/.test(part)) return false;
		if (part.length > 1 && part.startsWith("0")) return false;
		const n = Number(part);
		return n >= 0 && n <= 255;
	});
}
function isIpv6(value) {
	if (!value.includes(":") || value.length > 64) return false;
	if (!/^[0-9a-fA-F:]+$/.test(value)) return false;
	const halves = value.split("::");
	if (halves.length > 2) return false;
	const groups = halves.flatMap((half) => half ? half.split(":") : []);
	if (groups.some((group) => group.length < 1 || group.length > 4)) return false;
	if (halves.length === 2) return groups.length <= 7;
	return groups.length === 8;
}
function isSafeIp(value) {
	return isIpv4(value) || isIpv6(value);
}
var WRITE = /* @__PURE__ */ new Set([
	"POST",
	"PUT",
	"PATCH",
	"DELETE"
]);
var buckets = /* @__PURE__ */ new Map();
var HttpError = class extends Error {
	status;
	body;
	constructor(status, body) {
		super(typeof body.error === "string" ? body.error : "error");
		this.status = status;
		this.body = body;
	}
};
function isHttps(request) {
	const proto = (request.headers.get("x-forwarded-proto") ?? "").split(",")[0]?.trim();
	if (proto) return proto === "https";
	return new URL(request.url).protocol === "https:";
}
function json(request, status, body, extra) {
	const headers = new Headers();
	headers.set("Content-Type", "application/json; charset=utf-8");
	headers.set("X-Content-Type-Options", "nosniff");
	headers.set("X-Frame-Options", "DENY");
	headers.set("Referrer-Policy", "no-referrer");
	headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
	headers.set("Cache-Control", "no-store");
	if (isHttps(request)) headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
	if (extra) for (const [key, value] of Object.entries(extra)) headers.append(key, value);
	return new Response(JSON.stringify(body), {
		status,
		headers
	});
}
function clientIp(request) {
	const candidates = [
		request.headers.get("x-vercel-forwarded-for"),
		request.headers.get("x-real-ip"),
		request.headers.get("x-forwarded-for")
	];
	for (const header of candidates) {
		if (!header) continue;
		const first = header.split(",")[0]?.trim() ?? "";
		if (isSafeIp(first)) return first;
	}
	if (!process.env.VERCEL) return "127.0.0.1";
	return null;
}
function originAllowed(request) {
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
function guard(request, allowed) {
	const method = request.method.toUpperCase();
	if (method === "OPTIONS") return new Response(null, {
		status: 204,
		headers: {
			"X-Content-Type-Options": "nosniff",
			"Cache-Control": "no-store",
			Allow: [...allowed, "OPTIONS"].join(", ")
		}
	});
	if (!allowed.includes(method)) return json(request, 405, { error: "Method not allowed" }, { Allow: allowed.join(", ") });
	if (WRITE.has(method) && !originAllowed(request)) return json(request, 403, { error: "Origin ditolak" });
	return null;
}
function allowMemory(key, max, windowMs) {
	const now = Date.now();
	if (buckets.size > 5e3) {
		for (const [name, bucket] of buckets) if (bucket.reset < now) buckets.delete(name);
	}
	const current = buckets.get(key);
	if (!current || current.reset < now) {
		buckets.set(key, {
			count: 1,
			reset: now + windowMs
		});
		return true;
	}
	current.count += 1;
	return current.count <= max;
}
async function readJsonBody(request) {
	const declared = Number(request.headers.get("content-length") || 0);
	if (Number.isFinite(declared) && declared > 4096) return json(request, 400, { error: "Request body too large" });
	if (!(request.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) return json(request, 415, { error: "Content-Type harus application/json" });
	const text = await request.text();
	if (text.length > 4096) return json(request, 400, { error: "Request body too large" });
	try {
		const data = JSON.parse(text);
		if (!data || typeof data !== "object" || Array.isArray(data)) return json(request, 400, { error: "Invalid JSON" });
		return data;
	} catch {
		return json(request, 400, { error: "Invalid JSON" });
	}
}
function tooMany(request) {
	return json(request, 429, { error: "Terlalu banyak permintaan, coba lagi nanti" });
}
var _0002_token_manager_default = "create table if not exists bot_tokens (\n  id bigserial primary key,\n  token text not null unique,\n  created_at timestamptz not null default now()\n);\n\ncreate table if not exists activity (\n  id bigserial primary key,\n  role text not null check (role in ('admin', 'member')),\n  ip text not null,\n  action text not null,\n  detail text not null,\n  created_at timestamptz not null default now()\n);\n\ncreate unique index if not exists activity_one_token_per_ip\n  on activity (ip)\n  where role = 'member' and action = 'add_token';\n\ncreate index if not exists activity_created_idx on activity (created_at desc);\n\ncreate table if not exists app_settings (\n  id int primary key,\n  member_add_locked boolean not null default false,\n  admin_salt text,\n  admin_hash text\n);\n\ninsert into app_settings (id, member_add_locked)\nvalues (1, false)\non conflict (id) do nothing;\n\ncreate table if not exists rate_limits (\n  bucket text primary key,\n  count int not null,\n  reset_at timestamptz not null\n);\n";
/**
* Migration bookkeeping shared by the two appliers — `scripts/migrate.mjs`
* (deploy, `readdir`) and `src/lib/db.ts` (PGLite preview, `import.meta.glob`).
*
* Applied files are keyed by BASENAME, so the same file applies once no matter
* which directory it is globbed from. That is what makes the auth schema safe to
* copy from `migrations/auth/` into `migrations/` when an app turns sign-in on:
* a database that already has `0001_auth.sql` will not re-run it.
*
* Neither applier descends into subdirectories, so `migrations/auth/*.sql` is
* out of scope for both until it is copied up.
*/
/**
* The `_migrations` key for a migration path (or bare filename).
* @param {string} path
* @returns {string}
*/
function migrationName(path) {
	return path.split("/").pop() ?? path;
}
/**
* @param {string} path
* @returns {boolean}
*/
function isMigrationFile(path) {
	return path.endsWith(".sql");
}
/**
* Migrations in `paths` that are not yet in `applied`, in apply order.
* Non-`.sql` entries (a `readdir` also yields `migrations/auth/`) are dropped.
* @param {Iterable<string>} paths
* @param {Iterable<string>} applied
* @returns {Array<{ name: string, path: string }>}
*/
function pendingMigrations(paths, applied) {
	const done = new Set(applied);
	return [...paths].filter(isMigrationFile).map((path) => ({
		name: migrationName(path),
		path
	})).sort((a, b) => a.name.localeCompare(b.name)).filter(({ name }) => !done.has(name));
}
var rawDatabaseUrl = typeof process !== "undefined" ? process.env.DATABASE_URL : void 0;
var databaseUrl = rawDatabaseUrl && rawDatabaseUrl.trim() ? rawDatabaseUrl : void 0;
/**
* Active backend: real **Neon** when `DATABASE_URL` is set (deployed / configured
* sandbox), otherwise a local embedded **PGLite** (Postgres compiled to WASM) so
* the app has a working database even with nothing configured — the live preview
* included. Swap in Neon later by just setting `DATABASE_URL`; no code changes.
*/
var dbSource = databaseUrl ? "neon" : "pglite";
/**
* Init state lives on globalThis as promises: dev HMR creates new instances of
* this module, and two instances racing module-level state would open a second
* pool or run two concurrent PGLite migration passes (whose duplicate
* `_migrations` insert rejects — and would get memoized, poisoning every later
* `getSql()`). A failed init clears its slot so the next call retries.
*/
var globalRef = globalThis;
/**
* Result-type parity: Postgres sends every value as text plus a type OID — the
* JS value is the DRIVER's parsing choice, and pg and PGLite disagree (pg:
* int8 -> string, date -> local-midnight Date; PGLite: int8 -> BigInt, which
* JSON.stringify rejects, date -> UTC Date). Normalize both so preview and
* production return identical, JSON-safe shapes:
*   int8/bigint (incl. count(*)) -> number (past 2^53 loses precision — cast
*                                   `::text` if you ever need huge integers)
*   date                         -> 'YYYY-MM-DD' string
*   interval                     -> Postgres interval text
* numeric already comes back as a string on both (arbitrary precision).
*/
var OID_INT8 = 20;
var OID_DATE = 1082;
var OID_INTERVAL = 1186;
var identity = (v) => v;
/** Wrap a query runner in the tagged-template + `.query()` `Sql` surface. */
function toSql(run) {
	const sql = (async (strings, ...values) => {
		let text = strings[0];
		for (let i = 0; i < values.length; i += 1) text += `$${i + 1}${strings[i + 1]}`;
		return run(text, values);
	});
	sql.query = (text, params = []) => run(text, params);
	return sql;
}
function createNeonSql() {
	globalRef.__pgSqlPromise__ ??= (async () => {
		const { Pool, types } = await import("../_libs/pg.mjs");
		types.setTypeParser(OID_INT8, Number);
		types.setTypeParser(OID_DATE, identity);
		types.setTypeParser(OID_INTERVAL, identity);
		const pool = new Pool({ connectionString: databaseUrl });
		return toSql(async (text, params) => {
			return (await pool.query(text, params)).rows;
		});
	})().catch((err) => {
		globalRef.__pgSqlPromise__ = void 0;
		throw err;
	});
	return globalRef.__pgSqlPromise__;
}
async function createPgliteSql() {
	globalRef.__pgliteInstance__ ??= (async () => {
		const { PGlite } = await import("../_libs/electric-sql__pglite.mjs").then((n) => n.t);
		const pg = new PGlite({ parsers: {
			[OID_INT8]: Number,
			[OID_DATE]: identity,
			[OID_INTERVAL]: identity
		} });
		await pg.waitReady;
		await pg.exec("create table if not exists _migrations (name text primary key, applied_at timestamptz not null default now())");
		return pg;
	})().catch((err) => {
		globalRef.__pgliteInstance__ = void 0;
		throw err;
	});
	const pg = await globalRef.__pgliteInstance__;
	const migrate = async () => {
		const migrations = /* #__PURE__ */ Object.assign({ "/migrations/0002_token_manager.sql": _0002_token_manager_default });
		const done = (await pg.query("select name from _migrations")).rows.map((r) => r.name);
		for (const { name, path } of pendingMigrations(Object.keys(migrations), done)) await pg.transaction(async (tx) => {
			await tx.exec(migrations[path]);
			await tx.query("insert into _migrations (name) values ($1)", [name]);
		});
	};
	const pass = (globalRef.__pgliteMigrateChain__ ?? Promise.resolve()).catch(() => void 0).then(migrate);
	globalRef.__pgliteMigrateChain__ = pass;
	await pass;
	return toSql(async (text, params) => {
		return (await pg.query(text, params)).rows;
	});
}
var sqlPromise = null;
async function createSql() {
	if (typeof window !== "undefined") throw new Error("@/lib/db is server-only — call getSql() from a createServerFn handler or a server route loader, never from client code.");
	return dbSource === "neon" ? createNeonSql() : createPgliteSql();
}
/**
* Get the shared, **server-only** SQL client. Neon when `DATABASE_URL` is set,
* otherwise the local PGLite fallback. Memoized — safe to call per request.
*
* Schema comes from `migrations/*.sql`, auto-applied before the first query on
* both backends — define tables there, never inline in server functions.
*/
function getSql() {
	sqlPromise ??= createSql().catch((err) => {
		sqlPromise = null;
		throw err;
	});
	return sqlPromise;
}
/**
* Finish DB bootstrap before the server handles traffic.
*
* - **PGLite** (preview / no `DATABASE_URL`): open the in-memory DB and apply
*   `migrations/*.sql`. Idempotent — concurrent callers share one promise.
* - **Neon**: no-op (pool is created lazily on first query).
*
* Vite `configureServer` awaits this at dev startup; production imports of this
* module kick it off immediately (see bottom of file).
*/
function ensureDbReady() {
	if (dbSource !== "pglite") return Promise.resolve();
	return getSql().then(() => void 0);
}
var globalBoot = globalThis;
if (typeof window === "undefined" && dbSource === "pglite") globalBoot.__pgBootstrapPromise__ ??= ensureDbReady().catch((err) => {
	globalBoot.__pgBootstrapPromise__ = void 0;
	console.error("[db] PGLite bootstrap failed:", err);
	throw err;
});
var SCRYPT = {
	N: 16384,
	r: 8,
	p: 1,
	maxmem: 33554432
};
var globalCache = globalThis;
var tokenCache = null;
function bustTokens() {
	tokenCache = null;
}
function bustAdminCache() {
	globalCache.__tmAdminCache = void 0;
}
function iso(value) {
	if (value instanceof Date) return value.toISOString();
	if (typeof value === "string" && value) return value;
	return (/* @__PURE__ */ new Date()).toISOString();
}
function isUnique(error) {
	if (typeof error === "object" && error && "code" in error && error.code === "23505") return true;
	const message = error instanceof Error ? error.message : String(error);
	return /unique|duplicate key/i.test(message);
}
async function getAdminSecrets() {
	const now = Date.now();
	const cached = globalCache.__tmAdminCache;
	if (cached && now - cached.at < 5e3) return cached;
	const rows = await (await getSql())`
    select admin_salt, admin_hash from app_settings where id = 1
  `;
	const next = {
		at: now,
		salt: rows[0]?.admin_salt ?? null,
		hash: rows[0]?.admin_hash ?? null
	};
	globalCache.__tmAdminCache = next;
	return next;
}
async function needsSetup() {
	if (process.env.ADMIN_KEY?.trim()) return false;
	return !(await getAdminSecrets()).hash;
}
function scryptEqual(key, salt, hash) {
	try {
		const calc = scryptSync(key.normalize("NFKC"), Buffer.from(salt, "base64url"), 32, SCRYPT);
		const expected = Buffer.from(hash, "base64url");
		if (calc.length !== expected.length) return false;
		return timingSafeEqual(calc, expected);
	} catch {
		return false;
	}
}
async function verifyAdminKey(key) {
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
async function sessionKey(kind) {
	if (kind === "e") return process.env.ADMIN_KEY?.trim() || null;
	return (await getAdminSecrets()).hash;
}
async function createAdminKey(key) {
	const salt = randomBytes(16).toString("base64url");
	const hash = scryptSync(key.normalize("NFKC"), Buffer.from(salt, "base64url"), 32, SCRYPT).toString("base64url");
	const rows = await (await getSql())`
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
async function getSettings() {
	return { memberAddLocked: (await (await getSql())`
    select member_add_locked from app_settings where id = 1
  `)[0]?.member_add_locked === true };
}
async function setLocked(locked, ip) {
	await (await getSql())`
    update app_settings set member_add_locked = ${locked} where id = 1
  `;
	await appendActivity({
		role: "admin",
		ip,
		action: locked ? "lock_member_add" : "unlock_member_add",
		detail: locked ? "Mengunci fitur tambah token untuk member" : "Membuka kembali fitur tambah token untuk member"
	});
}
async function appendActivity(entry) {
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
async function listTokens() {
	return (await (await getSql())`select token from bot_tokens order by id asc`).map((row) => row.token).filter((token) => cleanStoredToken(token));
}
async function cachedTokens() {
	if (tokenCache && Date.now() - tokenCache.at < 8e3) return tokenCache.tokens;
	const tokens = await listTokens();
	tokenCache = {
		at: Date.now(),
		tokens
	};
	return tokens;
}
async function tokenIsValid(token) {
	return (await cachedTokens()).includes(token);
}
async function addToken(token, role, ip) {
	if (!isBotToken(token)) throw new HttpError(400, { error: "Token bot tidak valid" });
	const sql = await getSql();
	if (role === "member") {
		if ((await getSettings()).memberAddLocked) throw new HttpError(423, {
			error: "Fitur tambah token untuk member sedang dinonaktifkan oleh admin. Silakan hubungi admin.",
			locked: true
		});
		try {
			await sql`
        insert into activity (role, ip, action, detail)
        values ('member', ${ip}, 'add_token', ${tokenDetail(token)})
      `;
		} catch (error) {
			if (isUnique(error)) throw new HttpError(403, { error: "IP kamu sudah pernah menambahkan token sebelumnya" });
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
		await appendActivity({
			role: "admin",
			ip,
			action: "add_token",
			detail: tokenDetail(token)
		});
	}
	bustTokens();
	const rows = await sql`select count(*) as total from bot_tokens`;
	return Number(rows[0]?.total ?? 0);
}
async function removeToken(token, ip) {
	const clean = cleanStoredToken(token);
	if (!clean) throw new HttpError(400, { error: "Token wajib diisi" });
	const sql = await getSql();
	if ((await sql`
    delete from bot_tokens where token = ${clean} returning id
  `).length === 0) throw new HttpError(404, { error: "Token tidak ditemukan" });
	await appendActivity({
		role: "admin",
		ip,
		action: "remove_token",
		detail: tokenDetail(clean)
	});
	bustTokens();
	const rows = await sql`select count(*) as total from bot_tokens`;
	return Number(rows[0]?.total ?? 0);
}
async function memberStatus(ip) {
	const sql = await getSql();
	const [settings, usedRows] = await Promise.all([getSettings(), sql`
      select id from activity
      where role = 'member' and action = 'add_token' and ip = ${ip}
      limit 1
    `]);
	return {
		used: usedRows.length > 0,
		locked: settings.memberAddLocked
	};
}
async function stats() {
	const sql = await getSql();
	const [tokenRows, memberRows, activityRows] = await Promise.all([
		sql`select count(*) as total from bot_tokens`,
		sql`
      select count(*) as total_adds, count(distinct ip) as unique_ips
      from activity
      where role = 'member' and action = 'add_token'
    `,
		sql`
      select role, ip, action, detail, created_at
      from activity
      order by id desc
      limit 100
    `
	]);
	return {
		tokens: { total: Number(tokenRows[0]?.total ?? 0) },
		members: {
			totalAdds: Number(memberRows[0]?.total_adds ?? 0),
			uniqueIps: Number(memberRows[0]?.unique_ips ?? 0)
		},
		activity: activityRows.map((row) => ({
			role: row.role === "member" ? "member" : "admin",
			ip: row.ip,
			action: row.action,
			detail: row.detail,
			at: iso(row.created_at)
		}))
	};
}
async function allowDurable(bucket, max, windowMs) {
	const sql = await getSql();
	const resetAt = new Date(Date.now() + windowMs).toISOString();
	const rows = await sql`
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
	if (Math.random() < .05) await sql`delete from rate_limits where reset_at < now() - interval '1 day'`;
	return Number(rows[0]?.count ?? 1) <= max;
}
var COOKIE = "tm_session";
var TTL_MS = 288e5;
function sign(body, key) {
	return createHmac("sha256", key).update(body).digest("base64url");
}
function cookieHeader(request, value, maxAge) {
	const parts = [
		`${COOKIE}=${value}`,
		"HttpOnly",
		"Path=/",
		"SameSite=Strict",
		`Max-Age=${maxAge}`
	];
	if (isHttps(request)) parts.push("Secure");
	return parts.join("; ");
}
function readCookie(request, name) {
	const header = request.headers.get("cookie");
	if (!header) return null;
	for (const part of header.split(";")) {
		const [rawName, ...rest] = part.trim().split("=");
		if (rawName === name) return rest.join("=");
	}
	return null;
}
function issueSession(request, kind, key) {
	const body = `v1.${kind}.${Date.now() + TTL_MS}.${randomBytes(16).toString("base64url")}`;
	return cookieHeader(request, `${body}.${sign(body, key)}`, TTL_MS / 1e3);
}
function clearSession(request) {
	return cookieHeader(request, "", 0);
}
async function hasValidSession(request) {
	const raw = readCookie(request, COOKIE);
	if (!raw) return false;
	const parts = raw.split(".");
	if (parts.length !== 5) return false;
	const [version, kind, expStr, nonce, sig] = parts;
	if (version !== "v1" || kind !== "e" && kind !== "d") return false;
	if (!expStr || !/^\d+$/.test(expStr) || !nonce || !sig) return false;
	const exp = Number(expStr);
	const now = Date.now();
	if (!Number.isFinite(exp) || exp < now || exp > now + TTL_MS + 6e4) return false;
	const key = await sessionKey(kind);
	if (!key) return false;
	const expected = sign(`v1.${kind}.${expStr}.${nonce}`, key);
	const a = Buffer.from(sig);
	const b = Buffer.from(expected);
	if (a.length !== b.length) return false;
	return timingSafeEqual(a, b);
}
function clientError(request, error) {
	if (error instanceof HttpError) return json(request, error.status, error.body);
	console.error("token-server request failed");
	return json(request, 500, { error: "Server error" });
}
async function isAdmin(request) {
	if (await hasValidSession(request)) return true;
	const header = (request.headers.get("x-admin-key") ?? "").trim();
	if (!header || header.length > 256) return false;
	return await verifyAdminKey(header) !== null;
}
async function requireAdmin(request) {
	if (await isAdmin(request)) return null;
	return json(request, 401, { error: "Unauthorized" });
}
function ipOrReject(request) {
	const ip = clientIp(request);
	if (!ip) return json(request, 400, { error: "Tidak dapat memverifikasi jaringan" });
	return ip;
}
function presentedToken(request, body) {
	const header = (request.headers.get("x-bot-token") ?? "").trim();
	if (header) return header.slice(0, 300);
	if (body && typeof body.token === "string") return body.token.trim().slice(0, 300);
	return (new URL(request.url).searchParams.get("token") ?? "").trim().slice(0, 300);
}
async function checkToken(request) {
	const blocked = guard(request, ["GET", "POST"]);
	if (blocked) return blocked;
	if (!allowMemory(`tok:${clientIp(request) ?? "anon"}`, 60, 6e4)) return json(request, 429, { error: "Too many requests" });
	let body;
	if (request.method === "POST") {
		const parsed = await readJsonBody(request);
		if (parsed instanceof Response) return parsed;
		body = parsed;
	}
	const token = presentedToken(request, body);
	if (!token) return json(request, 400, { error: "Missing token parameter" });
	if (!isBotToken(token)) return json(request, 400, { valid: false });
	try {
		return json(request, 200, { valid: await tokenIsValid(token) });
	} catch (error) {
		return clientError(request, error);
	}
}
async function memberAdd(request) {
	const blocked = guard(request, ["POST"]);
	if (blocked) return blocked;
	const ipResult = ipOrReject(request);
	if (ipResult instanceof Response) return ipResult;
	if (!allowMemory(`madd:${ipResult}`, 10, 6e4)) return tooMany(request);
	try {
		if (!await allowDurable(`madd:${ipResult}`, 10, 6e5)) return tooMany(request);
		const body = await readJsonBody(request);
		if (body instanceof Response) return body;
		await addToken(typeof body.token === "string" ? body.token.trim() : "", "member", ipResult);
		return json(request, 200, {
			ok: true,
			message: "Token berhasil ditambahkan! Bot kamu sudah aktif."
		});
	} catch (error) {
		return clientError(request, error);
	}
}
async function memberState(request) {
	const blocked = guard(request, ["GET"]);
	if (blocked) return blocked;
	const ipResult = ipOrReject(request);
	if (ipResult instanceof Response) return ipResult;
	if (!allowMemory(`mst:${ipResult}`, 60, 6e4)) return json(request, 429, { error: "Too many requests" });
	try {
		return json(request, 200, await memberStatus(ipResult));
	} catch (error) {
		return clientError(request, error);
	}
}
async function adminTokens(request) {
	const blocked = guard(request, [
		"GET",
		"POST",
		"DELETE"
	]);
	if (blocked) return blocked;
	const ip = clientIp(request) ?? "unknown";
	if (!allowMemory(`adm:${ip}`, 120, 6e4)) return json(request, 429, { error: "Too many requests" });
	const denied = await requireAdmin(request);
	if (denied) return denied;
	try {
		if (request.method === "GET") return json(request, 200, {
			ok: true,
			tokens: await listTokens()
		});
		const body = await readJsonBody(request);
		if (body instanceof Response) return body;
		const token = typeof body.token === "string" ? body.token.trim() : "";
		if (request.method === "POST") return json(request, 201, {
			ok: true,
			count: await addToken(token, "admin", ip === "unknown" ? "admin" : ip),
			message: "Token berhasil ditambahkan"
		});
		return json(request, 200, {
			ok: true,
			count: await removeToken(token, ip === "unknown" ? "admin" : ip),
			message: "Token berhasil dihapus"
		});
	} catch (error) {
		return clientError(request, error);
	}
}
async function adminStats(request) {
	const blocked = guard(request, ["GET"]);
	if (blocked) return blocked;
	if (!allowMemory(`adm:${clientIp(request) ?? "unknown"}`, 120, 6e4)) return json(request, 429, { error: "Too many requests" });
	const denied = await requireAdmin(request);
	if (denied) return denied;
	try {
		return json(request, 200, {
			ok: true,
			...await stats()
		});
	} catch (error) {
		return clientError(request, error);
	}
}
async function adminSettings(request) {
	const blocked = guard(request, ["GET", "POST"]);
	if (blocked) return blocked;
	const ip = clientIp(request) ?? "admin";
	if (!allowMemory(`ast:${ip}`, 120, 6e4)) return json(request, 429, { error: "Too many requests" });
	const denied = await requireAdmin(request);
	if (denied) return denied;
	try {
		if (request.method === "GET") return json(request, 200, {
			ok: true,
			...await getSettings()
		});
		const body = await readJsonBody(request);
		if (body instanceof Response) return body;
		if (typeof body.memberAddLocked !== "boolean") return json(request, 400, { error: "memberAddLocked harus true/false" });
		await setLocked(body.memberAddLocked, ip);
		return json(request, 200, {
			ok: true,
			...await getSettings(),
			message: "Pengaturan berhasil disimpan"
		});
	} catch (error) {
		return clientError(request, error);
	}
}
function acceptableKey(key) {
	return key.length >= 8 && key.length <= 128 && !/[\u0000-\u001f\u007f]/.test(key);
}
async function adminSession(request) {
	if (request.method === "GET") {
		const blocked = guard(request, ["GET"]);
		if (blocked) return blocked;
		try {
			return json(request, 200, {
				ok: true,
				authenticated: await isAdmin(request),
				needsSetup: await needsSetup()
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
	if (!allowMemory(`login:${ip}`, 10, 6e4)) return tooMany(request);
	try {
		if (!await allowDurable(`login:${ip}`, 8, 9e5)) return json(request, 429, { error: "Terlalu banyak percobaan login. Coba lagi nanti." });
		const body = await readJsonBody(request);
		if (body instanceof Response) return body;
		const key = typeof body.key === "string" ? body.key.trim() : "";
		if (!acceptableKey(key) && body.setup === true) return json(request, 400, { error: "Kunci admin minimal 8 karakter" });
		if (body.setup === true) {
			if (!await needsSetup()) return json(request, 409, { error: "Kunci admin sudah dibuat" });
			if (!acceptableKey(key)) return json(request, 400, { error: "Kunci admin minimal 8 karakter" });
			if (!await createAdminKey(key)) return json(request, 409, { error: "Kunci admin sudah dibuat" });
			const secrets = await getAdminSecrets();
			if (!secrets.hash) return json(request, 500, { error: "Server error" });
			return json(request, 200, {
				ok: true,
				message: "Kunci admin dibuat"
			}, { "Set-Cookie": issueSession(request, "d", secrets.hash) });
		}
		const kind = await verifyAdminKey(key);
		if (!kind) return json(request, 401, { error: await needsSetup() ? "Admin belum dikonfigurasi" : "Unauthorized" });
		const signKey = kind === "env" ? process.env.ADMIN_KEY?.trim() : (await getAdminSecrets()).hash;
		if (!signKey) return json(request, 401, { error: "Unauthorized" });
		return json(request, 200, {
			ok: true,
			message: "Login berhasil"
		}, { "Set-Cookie": issueSession(request, kind === "env" ? "e" : "d", signKey) });
	} catch (error) {
		return clientError(request, error);
	}
}
var Route$6 = createFileRoute("/api/tokens")({ server: { handlers: {
	GET: async ({ request }) => checkToken(request),
	POST: async ({ request }) => checkToken(request)
} } });
var Route$5 = createFileRoute("/api/admin/session")({ server: { handlers: {
	GET: async ({ request }) => adminSession(request),
	POST: async ({ request }) => adminSession(request),
	DELETE: async ({ request }) => adminSession(request)
} } });
var Route$4 = createFileRoute("/api/admin/settings")({ server: { handlers: {
	GET: async ({ request }) => adminSettings(request),
	POST: async ({ request }) => adminSettings(request)
} } });
var Route$3 = createFileRoute("/api/admin/stats")({ server: { handlers: { GET: async ({ request }) => adminStats(request) } } });
var Route$2 = createFileRoute("/api/admin/tokens")({ server: { handlers: {
	GET: async ({ request }) => adminTokens(request),
	POST: async ({ request }) => adminTokens(request),
	DELETE: async ({ request }) => adminTokens(request)
} } });
var Route$1 = createFileRoute("/api/member/add")({ server: { handlers: { POST: async ({ request }) => memberAdd(request) } } });
var Route = createFileRoute("/api/member/status")({ server: { handlers: { GET: async ({ request }) => memberState(request) } } });
var rootRouteChildren = {
	IndexRoute: Route$7.update({
		id: "/",
		path: "/",
		getParentRoute: () => Route$8
	}),
	ApiTokensRoute: Route$6.update({
		id: "/api/tokens",
		path: "/api/tokens",
		getParentRoute: () => Route$8
	}),
	ApiAdminSessionRoute: Route$5.update({
		id: "/api/admin/session",
		path: "/api/admin/session",
		getParentRoute: () => Route$8
	}),
	ApiAdminSettingsRoute: Route$4.update({
		id: "/api/admin/settings",
		path: "/api/admin/settings",
		getParentRoute: () => Route$8
	}),
	ApiAdminStatsRoute: Route$3.update({
		id: "/api/admin/stats",
		path: "/api/admin/stats",
		getParentRoute: () => Route$8
	}),
	ApiAdminTokensRoute: Route$2.update({
		id: "/api/admin/tokens",
		path: "/api/admin/tokens",
		getParentRoute: () => Route$8
	}),
	ApiMemberAddRoute: Route$1.update({
		id: "/api/member/add",
		path: "/api/member/add",
		getParentRoute: () => Route$8
	}),
	ApiMemberStatusRoute: Route.update({
		id: "/api/member/status",
		path: "/api/member/status",
		getParentRoute: () => Route$8
	})
};
var routeTree = Route$8._addFileChildren(rootRouteChildren)._addFileTypes();
var router_exports = /* @__PURE__ */ __exportAll({ getRouter: () => getRouter });
function getRouter() {
	return createRouter({
		routeTree,
		rewrite: previewPathRewrite(),
		defaultErrorComponent: AppErrorComponent
	});
}
export { previewPathPrefix as i, isBotToken as n, maskToken as r, router_exports as t };
