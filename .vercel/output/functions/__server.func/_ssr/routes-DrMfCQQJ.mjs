import { o as __toESM } from "../_runtime.mjs";
import { Wt as require_react, y as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { _ as Check, a as Search, c as LogOut, d as LayoutDashboard, f as KeyRound, g as Copy, h as EyeOff, i as ShieldCheck, l as Lock, m as Eye, o as Plus, p as History, r as Trash2, s as Menu, t as X, u as LockOpen } from "../_libs/lucide-react.mjs";
import { i as previewPathPrefix, n as isBotToken, r as maskToken } from "./router-82KCEshL.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-DrMfCQQJ.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function apiUrl(path) {
	if (typeof window === "undefined") return path;
	return `${previewPathPrefix(window.location.hostname, window.location.pathname) ?? ""}${path}`;
}
async function api(path, opts) {
	try {
		const response = await fetch(apiUrl(path), {
			method: opts?.method ?? "GET",
			headers: opts?.body !== void 0 ? { "Content-Type": "application/json" } : void 0,
			body: opts?.body !== void 0 ? JSON.stringify(opts.body) : void 0,
			credentials: "same-origin"
		});
		const data = await response.json().catch(() => ({}));
		return {
			ok: response.ok,
			status: response.status,
			data
		};
	} catch {
		return {
			ok: false,
			status: 0,
			data: { error: "Koneksi gagal" }
		};
	}
}
function textOf(data, fallback) {
	return typeof data.error === "string" ? data.error : fallback;
}
function timeAgo(iso) {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "";
	const diff = (Date.now() - date.getTime()) / 1e3;
	if (diff < 60) return "Baru saja";
	if (diff < 3600) return `${Math.floor(diff / 60)} menit lalu`;
	if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`;
	return `${date.toLocaleDateString("id-ID", {
		day: "2-digit",
		month: "short",
		year: "2-digit"
	})} ${date.toLocaleTimeString("id-ID", {
		hour: "2-digit",
		minute: "2-digit"
	})}`;
}
function TokenApp() {
	const [view, setView] = (0, import_react.useState)("member");
	const [page, setPage] = (0, import_react.useState)("overview");
	const [phase, setPhase] = (0, import_react.useState)("loading");
	const [needsSetup, setNeedsSetup] = (0, import_react.useState)(false);
	const [menuOpen, setMenuOpen] = (0, import_react.useState)(false);
	const [loginOpen, setLoginOpen] = (0, import_react.useState)(false);
	const [toast, setToast] = (0, import_react.useState)("");
	const [tokenInput, setTokenInput] = (0, import_react.useState)("");
	const [memberMsg, setMemberMsg] = (0, import_react.useState)(null);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [stats, setStats] = (0, import_react.useState)({
		tokens: 0,
		ips: 0,
		adds: 0
	});
	const [activity, setActivity] = (0, import_react.useState)([]);
	const [tokens, setTokens] = (0, import_react.useState)([]);
	const [locked, setLocked] = (0, import_react.useState)(false);
	const [lockBusy, setLockBusy] = (0, import_react.useState)(false);
	const [tokenQuery, setTokenQuery] = (0, import_react.useState)("");
	const [activityQuery, setActivityQuery] = (0, import_react.useState)("");
	const [adminToken, setAdminToken] = (0, import_react.useState)("");
	const [revealed, setRevealed] = (0, import_react.useState)({});
	const [pendingDelete, setPendingDelete] = (0, import_react.useState)(null);
	function notify(message) {
		setToast(message);
	}
	async function refreshMember() {
		const status = await api("/api/member/status");
		if (!status.ok) {
			setPhase("form");
			return;
		}
		if (status.data.locked === true) setPhase("locked");
		else if (status.data.used === true) setPhase("used");
		else setPhase("form");
	}
	async function refreshAdmin(background = false) {
		const [statsRes, tokenRes, settingsRes] = await Promise.all([
			api("/api/admin/stats"),
			api("/api/admin/tokens"),
			api("/api/admin/settings")
		]);
		if (statsRes.status === 401 || tokenRes.status === 401) {
			setView("member");
			refreshMember();
			if (!background) notify("Sesi admin berakhir");
			return;
		}
		if (!statsRes.ok || !tokenRes.ok || !settingsRes.ok) {
			if (!background) notify(textOf(statsRes.data, "Gagal memuat data"));
			return;
		}
		const tokenInfo = statsRes.data.tokens;
		const memberInfo = statsRes.data.members;
		setStats({
			tokens: Number(tokenInfo?.total ?? 0),
			ips: Number(memberInfo?.uniqueIps ?? 0),
			adds: Number(memberInfo?.totalAdds ?? 0)
		});
		setActivity(Array.isArray(statsRes.data.activity) ? statsRes.data.activity : []);
		setTokens(Array.isArray(tokenRes.data.tokens) ? tokenRes.data.tokens : []);
		setLocked(settingsRes.data.memberAddLocked === true);
	}
	(0, import_react.useEffect)(() => {
		let alive = true;
		(async () => {
			const [session, status] = await Promise.all([api("/api/admin/session"), api("/api/member/status")]);
			if (!alive) return;
			setNeedsSetup(session.data.needsSetup === true);
			if (session.data.authenticated === true) {
				setView("admin");
				await refreshAdmin();
				return;
			}
			if (status.data.locked === true) setPhase("locked");
			else if (status.data.used === true) setPhase("used");
			else setPhase("form");
		})();
		return () => {
			alive = false;
		};
	}, []);
	(0, import_react.useEffect)(() => {
		if (view !== "admin") return;
		const id = window.setInterval(() => {
			if (document.hidden) return;
			refreshAdmin(true);
		}, 8e3);
		return () => window.clearInterval(id);
	}, [view]);
	(0, import_react.useEffect)(() => {
		if (!toast) return;
		const id = window.setTimeout(() => setToast(""), 2600);
		return () => window.clearTimeout(id);
	}, [toast]);
	async function submitMember(event) {
		event.preventDefault();
		const token = tokenInput.trim();
		setMemberMsg(null);
		if (!token) {
			setMemberMsg({
				kind: "err",
				text: "Token tidak boleh kosong"
			});
			return;
		}
		if (!isBotToken(token)) {
			setMemberMsg({
				kind: "err",
				text: "Format token bot tidak valid"
			});
			return;
		}
		setSubmitting(true);
		const result = await api("/api/member/add", {
			method: "POST",
			body: { token }
		});
		setSubmitting(false);
		if (!result.ok) {
			setMemberMsg({
				kind: "err",
				text: textOf(result.data, "Gagal menambahkan token")
			});
			if (result.data.locked === true || result.status === 403) refreshMember();
			return;
		}
		setMemberMsg({
			kind: "ok",
			text: typeof result.data.message === "string" ? result.data.message : "Token berhasil ditambahkan!"
		});
		setTokenInput("");
		window.setTimeout(() => void refreshMember(), 700);
	}
	async function submitLogin(event) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const key = String(form.get("key") ?? "").trim();
		const confirm = String(form.get("confirm") ?? "").trim();
		if (needsSetup && key !== confirm) {
			notify("Konfirmasi kunci tidak sama");
			return;
		}
		const result = await api("/api/admin/session", {
			method: "POST",
			body: needsSetup ? {
				key,
				setup: true
			} : { key }
		});
		if (!result.ok) {
			notify(textOf(result.data, "Gagal masuk"));
			return;
		}
		setLoginOpen(false);
		setNeedsSetup(false);
		setView("admin");
		setPage("overview");
		notify(needsSetup ? "Kunci admin dibuat" : "Login berhasil");
		await refreshAdmin();
	}
	async function logout() {
		await api("/api/admin/session", { method: "DELETE" });
		setView("member");
		setMenuOpen(false);
		notify("Logout berhasil");
		refreshMember();
	}
	async function toggleLock() {
		const next = !locked;
		setLockBusy(true);
		const result = await api("/api/admin/settings", {
			method: "POST",
			body: { memberAddLocked: next }
		});
		setLockBusy(false);
		if (!result.ok) {
			notify(textOf(result.data, "Gagal menyimpan pengaturan"));
			return;
		}
		setLocked(next);
		notify(next ? "Tambah token member dikunci" : "Tambah token member dibuka kembali");
	}
	async function addAdminToken(event) {
		event.preventDefault();
		const token = adminToken.trim();
		if (!token) return;
		const result = await api("/api/admin/tokens", {
			method: "POST",
			body: { token }
		});
		if (!result.ok) {
			notify(textOf(result.data, "Gagal menambahkan"));
			return;
		}
		setAdminToken("");
		notify("Token ditambahkan");
		await refreshAdmin(true);
	}
	async function confirmDelete() {
		if (!pendingDelete) return;
		const result = await api("/api/admin/tokens", {
			method: "DELETE",
			body: { token: pendingDelete }
		});
		setPendingDelete(null);
		if (!result.ok) {
			notify(textOf(result.data, "Gagal menghapus"));
			return;
		}
		notify("Token dihapus");
		await refreshAdmin(true);
	}
	const visibleTokens = (0, import_react.useMemo)(() => {
		const q = tokenQuery.trim().toLowerCase();
		return tokens.filter((token) => token.toLowerCase().includes(q));
	}, [tokenQuery, tokens]);
	const visibleActivity = (0, import_react.useMemo)(() => {
		const q = activityQuery.trim().toLowerCase();
		return activity.filter((item) => JSON.stringify(item).toLowerCase().includes(q));
	}, [activity, activityQuery]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-dvh bg-ink text-fg",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-1 bg-accent" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "sticky top-0 z-30 border-b border-line bg-ink/95 backdrop-blur",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "grid size-10 place-items-center rounded-xl bg-accent text-accent-ink",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
								className: "size-5",
								strokeWidth: 2.25
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block font-display text-lg leading-none",
							children: view === "admin" ? "Dashboard Admin" : "Token Manager"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mt-1 block text-sm text-muted",
							children: view === "admin" ? "Kelola token dan aktivitas" : "Bot Validator"
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "grid size-11 place-items-center rounded-full text-fg hover:bg-raised",
						"aria-label": "Menu",
						"aria-expanded": menuOpen,
						onClick: () => setMenuOpen((open) => !open),
						children: menuOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { className: "size-5" })
					})]
				}), menuOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mx-auto w-full max-w-5xl px-4 pb-3",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "ml-auto w-56 overflow-hidden rounded-xl border border-line bg-surface",
						children: view === "admin" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuButton, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutDashboard, { className: "size-4" }),
							label: "Dashboard Admin",
							onClick: () => {
								setPage("overview");
								setMenuOpen(false);
							}
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuButton, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "size-4" }),
							label: "Logout",
							danger: true,
							onClick: () => void logout()
						})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuButton, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "size-4" }),
							label: needsSetup ? "Buat kunci admin" : "Login Admin",
							onClick: () => {
								setMenuOpen(false);
								setLoginOpen(true);
							}
						})
					})
				}) : null]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: "mx-auto w-full max-w-5xl px-4 pt-8 pb-28 md:pb-12",
				children: view === "member" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MemberHome, {
					phase,
					tokenInput,
					setTokenInput,
					memberMsg,
					submitting,
					onSubmit: submitMember
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminHome, {
					page,
					setPage,
					stats,
					locked,
					lockBusy,
					onToggleLock: () => void toggleLock(),
					activity,
					visibleActivity,
					activityQuery,
					setActivityQuery,
					tokens,
					visibleTokens,
					tokenQuery,
					setTokenQuery,
					adminToken,
					setAdminToken,
					onAddToken: addAdminToken,
					revealed,
					onReveal: (token) => setRevealed((current) => ({
						...current,
						[token]: !current[token]
					})),
					onCopy: async (token) => {
						try {
							await navigator.clipboard.writeText(token);
							notify("Token disalin");
						} catch {
							notify("Gagal menyalin");
						}
					},
					onDelete: setPendingDelete
				})
			}),
			view === "admin" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				className: "safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface md:hidden",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex max-w-5xl",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavButton, {
							page: "overview",
							current: page,
							label: "Ringkasan",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutDashboard, { className: "size-5" }),
							onSelect: setPage
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavButton, {
							page: "tokens",
							current: page,
							label: "Token",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "size-5" }),
							onSelect: setPage
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavButton, {
							page: "history",
							current: page,
							label: "Riwayat",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "size-5" }),
							onSelect: setPage
						})
					]
				})
			}) : null,
			loginOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 grid place-items-end bg-ink/70 px-4 py-4 sm:place-items-center",
				onClick: () => setLoginOpen(false),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "w-full max-w-md rounded-2xl border border-line bg-surface p-5",
					onClick: (event) => event.stopPropagation(),
					onSubmit: (event) => void submitLogin(event),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-4 flex items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-2xl",
								children: needsSetup ? "Buat kunci admin" : "Login Admin"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-sm text-muted",
								children: needsSetup ? "Ini hanya sekali. Simpan kuncinya — tidak bisa dilihat lagi setelah dibuat." : "Masukkan kunci admin untuk mengakses dashboard."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "grid size-11 place-items-center rounded-full hover:bg-raised",
								"aria-label": "Tutup",
								onClick: () => setLoginOpen(false),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-5" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "mb-3 block text-sm font-semibold",
							htmlFor: "admin-key",
							children: ["Kunci admin", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "admin-key",
								name: "key",
								type: "password",
								autoComplete: needsSetup ? "new-password" : "current-password",
								minLength: 8,
								maxLength: 128,
								required: true,
								className: "mt-2 h-12 w-full rounded-xl border border-line bg-raised px-3 text-base text-fg outline-none"
							})]
						}),
						needsSetup ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "mb-3 block text-sm font-semibold",
							htmlFor: "admin-confirm",
							children: ["Ulangi kunci", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "admin-confirm",
								name: "confirm",
								type: "password",
								autoComplete: "new-password",
								minLength: 8,
								maxLength: 128,
								required: true,
								className: "mt-2 h-12 w-full rounded-xl border border-line bg-raised px-3 text-base text-fg outline-none"
							})]
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							className: "mt-2 h-12 w-full rounded-xl bg-accent text-base font-semibold text-accent-ink",
							children: needsSetup ? "Simpan dan masuk" : "Masuk"
						})
					]
				})
			}) : null,
			pendingDelete ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 grid place-items-center bg-ink/70 px-4",
				onClick: () => setPendingDelete(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-2xl border border-line bg-surface p-5",
					onClick: (event) => event.stopPropagation(),
					role: "dialog",
					"aria-modal": "true",
					"aria-labelledby": "delete-title",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "delete-title",
							className: "font-display text-2xl",
							children: "Hapus token ini?"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 font-mono text-sm text-muted",
							children: maskToken(pendingDelete)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm text-muted",
							children: "Token langsung tidak lolos validasi bot. Member tidak bisa menambahkannya lagi dari jaringan yang sama."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-5 flex gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "h-11 flex-1 rounded-xl border border-line",
								onClick: () => setPendingDelete(null),
								children: "Batal"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "h-11 flex-1 rounded-xl bg-danger font-semibold text-accent-ink",
								onClick: () => void confirmDelete(),
								children: "Hapus"
							})]
						})
					]
				})
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: `pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 transition-opacity ${toast ? "opacity-100" : "opacity-0"}`,
				role: "status",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "rounded-full border border-line bg-raised px-4 py-2 text-sm",
					children: toast
				})
			})
		]
	});
}
function MenuButton({ icon, label, onClick, danger = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		onClick,
		className: `flex h-12 w-full items-center gap-3 px-4 text-left text-sm font-semibold hover:bg-raised ${danger ? "text-danger" : "text-fg"}`,
		children: [icon, label]
	});
}
function NavButton({ page, current, label, icon, onSelect }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		className: `flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold ${page === current ? "text-accent" : "text-muted"}`,
		onClick: () => onSelect(page),
		children: [icon, label]
	});
}
function MemberHome({ phase, tokenInput, setTokenInput, memberMsg, submitting, onSubmit }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_420px]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "pt-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-semibold tracking-widest text-accent",
					children: "BOT VALIDATOR"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-3 max-w-xl font-display text-4xl leading-tight md:text-5xl",
					children: "Aktifkan token bot Telegram."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 max-w-md text-base text-muted",
					children: "Masukkan token dari BotFather. Setiap jaringan hanya bisa mendaftarkan satu token, dan token itu tidak bisa dihapus sendiri."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "mt-6 space-y-3 text-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Rule, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }),
							text: "Satu token untuk satu jaringan."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Rule, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "size-4" }),
							text: "Penghapusan hanya lewat dashboard admin."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Rule, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "size-4" }),
							text: "Bot memeriksa token lewat endpoint validasi."
						})
					]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-2xl border border-line bg-surface p-5",
			children: [
				phase === "loading" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "py-10 text-center text-sm text-muted",
					children: "Memuat…"
				}) : null,
				phase === "locked" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusBlock, {
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "size-7 text-danger" }),
					title: "Pendaftaran token ditutup",
					body: "Fitur tambah token untuk member sedang dinonaktifkan sementara oleh admin. Silakan coba lagi nanti atau hubungi admin."
				}) : null,
				phase === "used" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusBlock, {
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-7 text-accent" }),
					title: "Token sudah ditambahkan",
					body: "Perangkat atau jaringan kamu sudah pernah menambahkan token. Setiap member hanya bisa menambahkan 1 token dan tidak dapat menghapusnya sendiri. Hubungi admin jika perlu bantuan."
				}) : null,
				phase === "form" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mb-5 grid size-12 place-items-center rounded-xl bg-raised text-accent",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-2xl",
							children: "Tambah token bot"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "mt-4 block text-sm font-semibold",
							htmlFor: "bot-token",
							children: ["Token bot", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								id: "bot-token",
								value: tokenInput,
								onChange: (event) => setTokenInput(event.target.value),
								rows: 3,
								maxLength: 300,
								spellCheck: false,
								autoCapitalize: "off",
								autoCorrect: "off",
								placeholder: "123456789:AAExxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
								className: "mt-2 w-full resize-none rounded-xl border border-line bg-raised px-3 py-3 font-mono text-sm text-fg outline-none"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: submitting,
							className: "mt-4 h-12 w-full rounded-xl bg-accent text-base font-semibold text-accent-ink disabled:opacity-60",
							children: submitting ? "Memeriksa…" : "Aktifkan token"
						}),
						memberMsg ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `mt-3 rounded-xl border px-3 py-3 text-sm ${memberMsg.kind === "ok" ? "border-line text-accent" : "border-danger/40 text-danger"}`,
							children: memberMsg.text
						}) : null
					]
				}) : null
			]
		})]
	});
}
function Rule({ icon, text }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
		className: "flex items-center gap-3 text-muted",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "grid size-8 place-items-center rounded-full border border-line text-accent",
			children: icon
		}), text]
	});
}
function StatusBlock({ icon, title, body }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "py-4 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mx-auto grid size-16 place-items-center rounded-full border border-line bg-raised",
				children: icon
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "mt-4 font-display text-2xl",
				children: title
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted",
				children: body
			})
		]
	});
}
function AdminHome(props) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "md:grid md:grid-cols-[200px_minmax(0,1fr)] md:gap-8",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
			className: "mb-6 hidden md:block",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "sticky top-24 space-y-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SideLink, {
						page: "overview",
						current: props.page,
						label: "Ringkasan",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutDashboard, { className: "size-4" }),
						onSelect: props.setPage
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SideLink, {
						page: "tokens",
						current: props.page,
						label: "Token",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "size-4" }),
						onSelect: props.setPage
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SideLink, {
						page: "history",
						current: props.page,
						label: "Riwayat",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "size-4" }),
						onSelect: props.setPage
					})
				]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
			props.page === "overview" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-3xl",
					children: "Ringkasan"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: props.lockBusy,
					onClick: props.onToggleLock,
					"aria-pressed": props.locked,
					className: "mt-5 flex w-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 text-left disabled:opacity-60",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `grid size-11 place-items-center rounded-xl ${props.locked ? "bg-danger/15 text-danger" : "bg-accent/15 text-accent"}`,
							children: props.locked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "size-5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "size-5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block font-semibold",
								children: props.locked ? "Tambah token member terkunci" : "Kunci tambah token member"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-1 block text-sm text-muted",
								children: props.locked ? "Member tidak bisa menambahkan token baru sekarang. Aktifkan lagi kapan saja." : "Jika aktif, member tidak bisa menambahkan token baru sama sekali."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `h-7 w-12 rounded-full p-1 ${props.locked ? "bg-danger" : "bg-line"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `block size-5 rounded-full bg-fg transition-transform ${props.locked ? "translate-x-5" : ""}` })
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 grid gap-3 sm:grid-cols-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
							value: props.stats.tokens,
							label: "Total token"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
							value: props.stats.ips,
							label: "Member unik (IP)"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
							value: props.stats.adds,
							label: "Token dari member"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 rounded-2xl border border-line bg-surface p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold",
							children: "Endpoint validasi"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 font-mono text-sm text-muted",
							children: "GET /api/tokens"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm text-muted",
							children: "Bot yang sudah terpasang tetap bisa mengirim ?token=. Header x-bot-token lebih aman karena tidak masuk ke log URL."
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "mt-8 text-sm font-semibold tracking-widest text-muted",
					children: "AKTIVITAS TERBARU"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActivityList, {
					items: props.activity.slice(0, 6),
					empty: "Belum ada aktivitas"
				})
			] }) : null,
			props.page === "tokens" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-3xl",
					children: "Token"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "mt-5 flex gap-2",
					onSubmit: props.onAddToken,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: props.adminToken,
						onChange: (event) => props.setAdminToken(event.target.value),
						placeholder: "Token bot baru",
						maxLength: 300,
						spellCheck: false,
						className: "h-12 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 font-mono text-sm outline-none"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						className: "h-12 rounded-xl bg-accent px-4 font-semibold text-accent-ink",
						children: "Tambah"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "mt-3 flex h-12 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: props.tokenQuery,
						onChange: (event) => props.setTokenQuery(event.target.value),
						placeholder: "Cari token",
						className: "h-full w-full bg-transparent text-sm text-fg outline-none"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-3 space-y-2",
					children: props.visibleTokens.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted",
						children: props.tokens.length ? "Tidak ada yang cocok" : "Belum ada token"
					}) : props.visibleTokens.map((token) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 rounded-2xl border border-line bg-surface p-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "min-w-0 flex-1 break-all font-mono text-sm",
								children: props.revealed[token] ? token : maskToken(token)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconButton, {
								label: props.revealed[token] ? "Sembunyikan token" : "Tampilkan token",
								onClick: () => props.onReveal(token),
								children: props.revealed[token] ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "size-4" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconButton, {
								label: "Salin token",
								onClick: () => props.onCopy(token),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "size-4" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconButton, {
								label: "Hapus token",
								danger: true,
								onClick: () => props.onDelete(token),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4" })
							})
						]
					}, token))
				})
			] }) : null,
			props.page === "history" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-3xl",
					children: "Riwayat"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "mt-5 flex h-12 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: props.activityQuery,
						onChange: (event) => props.setActivityQuery(event.target.value),
						placeholder: "Cari riwayat",
						className: "h-full w-full bg-transparent text-sm text-fg outline-none"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActivityList, {
					items: props.visibleActivity,
					empty: "Tidak ada riwayat"
				})
			] }) : null
		] })]
	});
}
function SideLink({ page, current, label, icon, onSelect }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		onClick: () => onSelect(page),
		className: `flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold ${page === current ? "bg-surface text-accent" : "text-muted hover:bg-surface"}`,
		children: [icon, label]
	});
}
function Stat({ value, label }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-2xl border border-line bg-surface p-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "font-display text-3xl tabular-nums",
			children: value
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-1 text-sm text-muted",
			children: label
		})]
	});
}
function ActivityList({ items, empty }) {
	if (items.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "mt-3 rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted",
		children: empty
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "mt-3 space-y-2",
		children: items.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
			className: "rounded-2xl border border-line bg-surface p-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `rounded-full px-2 py-1 text-xs font-semibold tracking-wide uppercase ${item.role === "member" ? "bg-raised text-fg" : "bg-accent/15 text-accent"}`,
						children: item.role
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("time", {
						className: "text-xs text-muted",
						children: timeAgo(item.at)
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm",
					children: item.detail || item.action
				}),
				item.ip ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 font-mono text-xs text-muted",
					children: ["IP ", item.ip]
				}) : null
			]
		}, `${item.at}-${item.ip}-${index}`))
	});
}
function IconButton({ label, onClick, children, danger = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		"aria-label": label,
		onClick,
		className: `grid size-11 shrink-0 place-items-center rounded-xl ${danger ? "bg-danger/15 text-danger" : "bg-raised text-fg"}`,
		children
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TokenApp, {});
}
export { Home as component };
