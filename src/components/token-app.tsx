import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  History,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import { apiUrl } from "@/lib/api-url";
import { isBotToken, maskToken } from "@/lib/token-server/validate";

type Page = "overview" | "tokens" | "history";
type MemberPhase = "loading" | "form" | "used" | "locked";
type Activity = { role: "admin" | "member"; ip: string; action: string; detail: string; at: string };

type ApiResult = { ok: boolean; status: number; data: Record<string, unknown> };

async function api(path: string, opts?: { method?: string; body?: unknown }): Promise<ApiResult> {
  try {
    const response = await fetch(apiUrl(path), {
      method: opts?.method ?? "GET",
      headers: opts?.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: opts?.body !== undefined ? JSON.stringify(opts.body) : undefined,
      credentials: "same-origin",
    });
    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    return { ok: response.ok, status: response.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: "Koneksi gagal" } };
  }
}

function textOf(data: Record<string, unknown>, fallback: string): string {
  return typeof data.error === "string" ? data.error : fallback;
}

function timeAgo(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diff = (Date.now() - date.getTime()) / 1000;
  if (diff < 60) return "Baru saja";
  if (diff < 3600) return `${Math.floor(diff / 60)} menit lalu`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`;
  return `${date.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "2-digit" })} ${date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`;
}

export function TokenApp() {
  const [view, setView] = useState<"member" | "admin">("member");
  const [page, setPage] = useState<Page>("overview");
  const [phase, setPhase] = useState<MemberPhase>("loading");
  const [needsSetup, setNeedsSetup] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [memberMsg, setMemberMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [stats, setStats] = useState({ tokens: 0, ips: 0, adds: 0 });
  const [activity, setActivity] = useState<Activity[]>([]);
  const [tokens, setTokens] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  const [lockBusy, setLockBusy] = useState(false);
  const [tokenQuery, setTokenQuery] = useState("");
  const [activityQuery, setActivityQuery] = useState("");
  const [adminToken, setAdminToken] = useState("");
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  function notify(message: string) {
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
      api("/api/admin/settings"),
    ]);
    if (statsRes.status === 401 || tokenRes.status === 401) {
      setView("member");
      void refreshMember();
      if (!background) notify("Sesi admin berakhir");
      return;
    }
    if (!statsRes.ok || !tokenRes.ok || !settingsRes.ok) {
      if (!background) notify(textOf(statsRes.data, "Gagal memuat data"));
      return;
    }
    const tokenInfo = statsRes.data.tokens as { total?: number } | undefined;
    const memberInfo = statsRes.data.members as { uniqueIps?: number; totalAdds?: number } | undefined;
    setStats({
      tokens: Number(tokenInfo?.total ?? 0),
      ips: Number(memberInfo?.uniqueIps ?? 0),
      adds: Number(memberInfo?.totalAdds ?? 0),
    });
    setActivity(Array.isArray(statsRes.data.activity) ? (statsRes.data.activity as Activity[]) : []);
    setTokens(Array.isArray(tokenRes.data.tokens) ? (tokenRes.data.tokens as string[]) : []);
    setLocked(settingsRes.data.memberAddLocked === true);
  }

  useEffect(() => {
    let alive = true;
    void (async () => {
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
    // Boot only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (view !== "admin") return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      void refreshAdmin(true);
    }, 8000);
    return () => window.clearInterval(id);
    // Refresh while the dashboard is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  async function submitMember(event: React.FormEvent) {
    event.preventDefault();
    const token = tokenInput.trim();
    setMemberMsg(null);
    if (!token) {
      setMemberMsg({ kind: "err", text: "Token tidak boleh kosong" });
      return;
    }
    if (!isBotToken(token)) {
      setMemberMsg({ kind: "err", text: "Format token bot tidak valid" });
      return;
    }
    setSubmitting(true);
    const result = await api("/api/member/add", { method: "POST", body: { token } });
    setSubmitting(false);
    if (!result.ok) {
      setMemberMsg({ kind: "err", text: textOf(result.data, "Gagal menambahkan token") });
      if (result.data.locked === true || result.status === 403) void refreshMember();
      return;
    }
    setMemberMsg({
      kind: "ok",
      text: typeof result.data.message === "string" ? result.data.message : "Token berhasil ditambahkan!",
    });
    setTokenInput("");
    window.setTimeout(() => void refreshMember(), 700);
  }

  async function submitLogin(event: React.FormEvent<HTMLFormElement>) {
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
      body: needsSetup ? { key, setup: true } : { key },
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
    void refreshMember();
  }

  async function toggleLock() {
    const next = !locked;
    setLockBusy(true);
    const result = await api("/api/admin/settings", {
      method: "POST",
      body: { memberAddLocked: next },
    });
    setLockBusy(false);
    if (!result.ok) {
      notify(textOf(result.data, "Gagal menyimpan pengaturan"));
      return;
    }
    setLocked(next);
    notify(next ? "Tambah token member dikunci" : "Tambah token member dibuka kembali");
  }

  async function addAdminToken(event: React.FormEvent) {
    event.preventDefault();
    const token = adminToken.trim();
    if (!token) return;
    const result = await api("/api/admin/tokens", { method: "POST", body: { token } });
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
      body: { token: pendingDelete },
    });
    setPendingDelete(null);
    if (!result.ok) {
      notify(textOf(result.data, "Gagal menghapus"));
      return;
    }
    notify("Token dihapus");
    await refreshAdmin(true);
  }

  const visibleTokens = useMemo(() => {
    const q = tokenQuery.trim().toLowerCase();
    return tokens.filter((token) => token.toLowerCase().includes(q));
  }, [tokenQuery, tokens]);

  const visibleActivity = useMemo(() => {
    const q = activityQuery.trim().toLowerCase();
    return activity.filter((item) => JSON.stringify(item).toLowerCase().includes(q));
  }, [activity, activityQuery]);

  return (
    <div className="min-h-dvh bg-ink text-fg">
      <div className="h-1 bg-accent" />
      <header className="sticky top-0 z-30 border-b border-line bg-ink/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-ink">
              <ShieldCheck className="size-5" strokeWidth={2.25} />
            </span>
            <span>
              <span className="block font-display text-lg leading-none">
                {view === "admin" ? "Dashboard Admin" : "Token Manager"}
              </span>
              <span className="mt-1 block text-sm text-muted">
                {view === "admin" ? "Kelola token dan aktivitas" : "Bot Validator"}
              </span>
            </span>
          </div>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-full text-fg hover:bg-raised"
            aria-label="Menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
        {menuOpen ? (
          <div className="mx-auto w-full max-w-5xl px-4 pb-3">
            <div className="ml-auto w-56 overflow-hidden rounded-xl border border-line bg-surface">
              {view === "admin" ? (
                <>
                  <MenuButton
                    icon={<LayoutDashboard className="size-4" />}
                    label="Dashboard Admin"
                    onClick={() => {
                      setPage("overview");
                      setMenuOpen(false);
                    }}
                  />
                  <MenuButton icon={<LogOut className="size-4" />} label="Logout" danger onClick={() => void logout()} />
                </>
              ) : (
                <MenuButton
                  icon={<KeyRound className="size-4" />}
                  label={needsSetup ? "Buat kunci admin" : "Login Admin"}
                  onClick={() => {
                    setMenuOpen(false);
                    setLoginOpen(true);
                  }}
                />
              )}
            </div>
          </div>
        ) : null}
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 pt-8 pb-28 md:pb-12">
        {view === "member" ? (
          <MemberHome
            phase={phase}
            tokenInput={tokenInput}
            setTokenInput={setTokenInput}
            memberMsg={memberMsg}
            submitting={submitting}
            onSubmit={submitMember}
          />
        ) : (
          <AdminHome
            page={page}
            setPage={setPage}
            stats={stats}
            locked={locked}
            lockBusy={lockBusy}
            onToggleLock={() => void toggleLock()}
            activity={activity}
            visibleActivity={visibleActivity}
            activityQuery={activityQuery}
            setActivityQuery={setActivityQuery}
            tokens={tokens}
            visibleTokens={visibleTokens}
            tokenQuery={tokenQuery}
            setTokenQuery={setTokenQuery}
            adminToken={adminToken}
            setAdminToken={setAdminToken}
            onAddToken={addAdminToken}
            revealed={revealed}
            onReveal={(token) => setRevealed((current) => ({ ...current, [token]: !current[token] }))}
            onCopy={async (token) => {
              try {
                await navigator.clipboard.writeText(token);
                notify("Token disalin");
              } catch {
                notify("Gagal menyalin");
              }
            }}
            onDelete={setPendingDelete}
          />
        )}
      </main>

      {view === "admin" ? (
        <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface md:hidden">
          <div className="mx-auto flex max-w-5xl">
            <NavButton page="overview" current={page} label="Ringkasan" icon={<LayoutDashboard className="size-5" />} onSelect={setPage} />
            <NavButton page="tokens" current={page} label="Token" icon={<KeyRound className="size-5" />} onSelect={setPage} />
            <NavButton page="history" current={page} label="Riwayat" icon={<History className="size-5" />} onSelect={setPage} />
          </div>
        </nav>
      ) : null}

      {loginOpen ? (
        <div className="fixed inset-0 z-40 grid place-items-end bg-ink/70 px-4 py-4 sm:place-items-center" onClick={() => setLoginOpen(false)}>
          <form
            className="w-full max-w-md rounded-2xl border border-line bg-surface p-5"
            onClick={(event) => event.stopPropagation()}
            onSubmit={(event) => void submitLogin(event)}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl">{needsSetup ? "Buat kunci admin" : "Login Admin"}</h2>
                <p className="mt-1 text-sm text-muted">
                  {needsSetup
                    ? "Ini hanya sekali. Simpan kuncinya — tidak bisa dilihat lagi setelah dibuat."
                    : "Masukkan kunci admin untuk mengakses dashboard."}
                </p>
              </div>
              <button type="button" className="grid size-11 place-items-center rounded-full hover:bg-raised" aria-label="Tutup" onClick={() => setLoginOpen(false)}>
                <X className="size-5" />
              </button>
            </div>
            <label className="mb-3 block text-sm font-semibold" htmlFor="admin-key">
              Kunci admin
              <input
                id="admin-key"
                name="key"
                type="password"
                autoComplete={needsSetup ? "new-password" : "current-password"}
                minLength={8}
                maxLength={128}
                required
                className="mt-2 h-12 w-full rounded-xl border border-line bg-raised px-3 text-base text-fg outline-none"
              />
            </label>
            {needsSetup ? (
              <label className="mb-3 block text-sm font-semibold" htmlFor="admin-confirm">
                Ulangi kunci
                <input
                  id="admin-confirm"
                  name="confirm"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  required
                  className="mt-2 h-12 w-full rounded-xl border border-line bg-raised px-3 text-base text-fg outline-none"
                />
              </label>
            ) : null}
            <button type="submit" className="mt-2 h-12 w-full rounded-xl bg-accent text-base font-semibold text-accent-ink">
              {needsSetup ? "Simpan dan masuk" : "Masuk"}
            </button>
          </form>
        </div>
      ) : null}

      {pendingDelete ? (
        <div className="fixed inset-0 z-40 grid place-items-center bg-ink/70 px-4" onClick={() => setPendingDelete(null)}>
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-5" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="delete-title">
            <h2 id="delete-title" className="font-display text-2xl">Hapus token ini?</h2>
            <p className="mt-2 font-mono text-sm text-muted">{maskToken(pendingDelete)}</p>
            <p className="mt-2 text-sm text-muted">Token langsung tidak lolos validasi bot. Member tidak bisa menambahkannya lagi dari jaringan yang sama.</p>
            <div className="mt-5 flex gap-3">
              <button type="button" className="h-11 flex-1 rounded-xl border border-line" onClick={() => setPendingDelete(null)}>
                Batal
              </button>
              <button type="button" className="h-11 flex-1 rounded-xl bg-danger font-semibold text-accent-ink" onClick={() => void confirmDelete()}>
                Hapus
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className={`pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 transition-opacity ${toast ? "opacity-100" : "opacity-0"}`} role="status">
        <p className="rounded-full border border-line bg-raised px-4 py-2 text-sm">{toast}</p>
      </div>
    </div>
  );
}

function MenuButton({
  icon,
  label,
  onClick,
  danger = false,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-12 w-full items-center gap-3 px-4 text-left text-sm font-semibold hover:bg-raised ${danger ? "text-danger" : "text-fg"}`}
    >
      {icon}
      {label}
    </button>
  );
}

function NavButton({
  page,
  current,
  label,
  icon,
  onSelect,
}: {
  page: Page;
  current: Page;
  label: string;
  icon: React.ReactNode;
  onSelect: (page: Page) => void;
}) {
  const on = page === current;
  return (
    <button
      type="button"
      className={`flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold ${on ? "text-accent" : "text-muted"}`}
      onClick={() => onSelect(page)}
    >
      {icon}
      {label}
    </button>
  );
}

function MemberHome({
  phase,
  tokenInput,
  setTokenInput,
  memberMsg,
  submitting,
  onSubmit,
}: {
  phase: MemberPhase;
  tokenInput: string;
  setTokenInput: (value: string) => void;
  memberMsg: { kind: "ok" | "err"; text: string } | null;
  submitting: boolean;
  onSubmit: (event: React.FormEvent) => void;
}) {
  return (
    <section className="grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_420px]">
      <div className="pt-2">
        <p className="text-sm font-semibold tracking-widest text-accent">BOT VALIDATOR</p>
        <h1 className="mt-3 max-w-xl font-display text-4xl leading-tight md:text-5xl">Aktifkan token bot Telegram.</h1>
        <p className="mt-4 max-w-md text-base text-muted">
          Masukkan token dari BotFather. Setiap jaringan hanya bisa mendaftarkan satu token, dan token itu tidak bisa dihapus sendiri.
        </p>
        <ul className="mt-6 space-y-3 text-sm">
          <Rule icon={<Plus className="size-4" />} text="Satu token untuk satu jaringan." />
          <Rule icon={<Lock className="size-4" />} text="Penghapusan hanya lewat dashboard admin." />
          <Rule icon={<ShieldCheck className="size-4" />} text="Bot memeriksa token lewat endpoint validasi." />
        </ul>
      </div>
      <div className="rounded-2xl border border-line bg-surface p-5">
        {phase === "loading" ? <p className="py-10 text-center text-sm text-muted">Memuat…</p> : null}
        {phase === "locked" ? (
          <StatusBlock
            icon={<Lock className="size-7 text-danger" />}
            title="Pendaftaran token ditutup"
            body="Fitur tambah token untuk member sedang dinonaktifkan sementara oleh admin. Silakan coba lagi nanti atau hubungi admin."
          />
        ) : null}
        {phase === "used" ? (
          <StatusBlock
            icon={<Check className="size-7 text-accent" />}
            title="Token sudah ditambahkan"
            body="Perangkat atau jaringan kamu sudah pernah menambahkan token. Setiap member hanya bisa menambahkan 1 token dan tidak dapat menghapusnya sendiri. Hubungi admin jika perlu bantuan."
          />
        ) : null}
        {phase === "form" ? (
          <form onSubmit={onSubmit}>
            <div className="mb-5 grid size-12 place-items-center rounded-xl bg-raised text-accent">
              <Plus className="size-5" />
            </div>
            <h2 className="font-display text-2xl">Tambah token bot</h2>
            <label className="mt-4 block text-sm font-semibold" htmlFor="bot-token">
              Token bot
              <textarea
                id="bot-token"
                value={tokenInput}
                onChange={(event) => setTokenInput(event.target.value)}
                rows={3}
                maxLength={300}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                placeholder="123456789:AAExxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                className="mt-2 w-full resize-none rounded-xl border border-line bg-raised px-3 py-3 font-mono text-sm text-fg outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="mt-4 h-12 w-full rounded-xl bg-accent text-base font-semibold text-accent-ink disabled:opacity-60"
            >
              {submitting ? "Memeriksa…" : "Aktifkan token"}
            </button>
            {memberMsg ? (
              <p className={`mt-3 rounded-xl border px-3 py-3 text-sm ${memberMsg.kind === "ok" ? "border-line text-accent" : "border-danger/40 text-danger"}`}>
                {memberMsg.text}
              </p>
            ) : null}
          </form>
        ) : null}
      </div>
    </section>
  );
}

function Rule({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <li className="flex items-center gap-3 text-muted">
      <span className="grid size-8 place-items-center rounded-full border border-line text-accent">{icon}</span>
      {text}
    </li>
  );
}

function StatusBlock({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="py-4 text-center">
      <div className="mx-auto grid size-16 place-items-center rounded-full border border-line bg-raised">{icon}</div>
      <h2 className="mt-4 font-display text-2xl">{title}</h2>
      <p className="mt-2 text-sm text-muted">{body}</p>
    </div>
  );
}

function AdminHome(props: {
  page: Page;
  setPage: (page: Page) => void;
  stats: { tokens: number; ips: number; adds: number };
  locked: boolean;
  lockBusy: boolean;
  onToggleLock: () => void;
  activity: Activity[];
  visibleActivity: Activity[];
  activityQuery: string;
  setActivityQuery: (value: string) => void;
  tokens: string[];
  visibleTokens: string[];
  tokenQuery: string;
  setTokenQuery: (value: string) => void;
  adminToken: string;
  setAdminToken: (value: string) => void;
  onAddToken: (event: React.FormEvent) => void;
  revealed: Record<string, boolean>;
  onReveal: (token: string) => void;
  onCopy: (token: string) => void;
  onDelete: (token: string) => void;
}) {
  return (
    <div className="md:grid md:grid-cols-[200px_minmax(0,1fr)] md:gap-8">
      <aside className="mb-6 hidden md:block">
        <div className="sticky top-24 space-y-1">
          <SideLink page="overview" current={props.page} label="Ringkasan" icon={<LayoutDashboard className="size-4" />} onSelect={props.setPage} />
          <SideLink page="tokens" current={props.page} label="Token" icon={<KeyRound className="size-4" />} onSelect={props.setPage} />
          <SideLink page="history" current={props.page} label="Riwayat" icon={<History className="size-4" />} onSelect={props.setPage} />
        </div>
      </aside>
      <div>
        {props.page === "overview" ? (
          <section>
            <h2 className="font-display text-3xl">Ringkasan</h2>
            <button
              type="button"
              disabled={props.lockBusy}
              onClick={props.onToggleLock}
              aria-pressed={props.locked}
              className="mt-5 flex w-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 text-left disabled:opacity-60"
            >
              <span className={`grid size-11 place-items-center rounded-xl ${props.locked ? "bg-danger/15 text-danger" : "bg-accent/15 text-accent"}`}>
                {props.locked ? <Lock className="size-5" /> : <Unlock className="size-5" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">
                  {props.locked ? "Tambah token member terkunci" : "Kunci tambah token member"}
                </span>
                <span className="mt-1 block text-sm text-muted">
                  {props.locked
                    ? "Member tidak bisa menambahkan token baru sekarang. Aktifkan lagi kapan saja."
                    : "Jika aktif, member tidak bisa menambahkan token baru sama sekali."}
                </span>
              </span>
              <span className={`h-7 w-12 rounded-full p-1 ${props.locked ? "bg-danger" : "bg-line"}`}>
                <span className={`block size-5 rounded-full bg-fg transition-transform ${props.locked ? "translate-x-5" : ""}`} />
              </span>
            </button>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Stat value={props.stats.tokens} label="Total token" />
              <Stat value={props.stats.ips} label="Member unik (IP)" />
              <Stat value={props.stats.adds} label="Token dari member" />
            </div>
            <div className="mt-4 rounded-2xl border border-line bg-surface p-4">
              <p className="text-sm font-semibold">Endpoint validasi</p>
              <p className="mt-1 font-mono text-sm text-muted">GET /api/tokens</p>
              <p className="mt-2 text-sm text-muted">
                Bot yang sudah terpasang tetap bisa mengirim ?token=. Header x-bot-token lebih aman karena tidak masuk ke log URL.
              </p>
            </div>
            <h3 className="mt-8 text-sm font-semibold tracking-widest text-muted">AKTIVITAS TERBARU</h3>
            <ActivityList items={props.activity.slice(0, 6)} empty="Belum ada aktivitas" />
          </section>
        ) : null}

        {props.page === "tokens" ? (
          <section>
            <h2 className="font-display text-3xl">Token</h2>
            <form className="mt-5 flex gap-2" onSubmit={props.onAddToken}>
              <input
                value={props.adminToken}
                onChange={(event) => props.setAdminToken(event.target.value)}
                placeholder="Token bot baru"
                maxLength={300}
                spellCheck={false}
                className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 font-mono text-sm outline-none"
              />
              <button type="submit" className="h-12 rounded-xl bg-accent px-4 font-semibold text-accent-ink">
                Tambah
              </button>
            </form>
            <label className="mt-3 flex h-12 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-muted">
              <Search className="size-4" />
              <input
                value={props.tokenQuery}
                onChange={(event) => props.setTokenQuery(event.target.value)}
                placeholder="Cari token"
                className="h-full w-full bg-transparent text-sm text-fg outline-none"
              />
            </label>
            <div className="mt-3 space-y-2">
              {props.visibleTokens.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
                  {props.tokens.length ? "Tidak ada yang cocok" : "Belum ada token"}
                </p>
              ) : (
                props.visibleTokens.map((token) => (
                  <div key={token} className="flex items-center gap-2 rounded-2xl border border-line bg-surface p-3">
                    <p className="min-w-0 flex-1 break-all font-mono text-sm">{props.revealed[token] ? token : maskToken(token)}</p>
                    <IconButton label={props.revealed[token] ? "Sembunyikan token" : "Tampilkan token"} onClick={() => props.onReveal(token)}>
                      {props.revealed[token] ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </IconButton>
                    <IconButton label="Salin token" onClick={() => props.onCopy(token)}>
                      <Copy className="size-4" />
                    </IconButton>
                    <IconButton label="Hapus token" danger onClick={() => props.onDelete(token)}>
                      <Trash2 className="size-4" />
                    </IconButton>
                  </div>
                ))
              )}
            </div>
          </section>
        ) : null}

        {props.page === "history" ? (
          <section>
            <h2 className="font-display text-3xl">Riwayat</h2>
            <label className="mt-5 flex h-12 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-muted">
              <Search className="size-4" />
              <input
                value={props.activityQuery}
                onChange={(event) => props.setActivityQuery(event.target.value)}
                placeholder="Cari riwayat"
                className="h-full w-full bg-transparent text-sm text-fg outline-none"
              />
            </label>
            <ActivityList items={props.visibleActivity} empty="Tidak ada riwayat" />
          </section>
        ) : null}
      </div>
    </div>
  );
}

function SideLink({
  page,
  current,
  label,
  icon,
  onSelect,
}: {
  page: Page;
  current: Page;
  label: string;
  icon: React.ReactNode;
  onSelect: (page: Page) => void;
}) {
  const on = page === current;
  return (
    <button
      type="button"
      onClick={() => onSelect(page)}
      className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold ${on ? "bg-surface text-accent" : "text-muted hover:bg-surface"}`}
    >
      {icon}
      {label}
    </button>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <p className="font-display text-3xl tabular-nums">{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </div>
  );
}

function ActivityList({ items, empty }: { items: Activity[]; empty: string }) {
  if (items.length === 0) {
    return <p className="mt-3 rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">{empty}</p>;
  }
  return (
    <div className="mt-3 space-y-2">
      {items.map((item, index) => (
        <article key={`${item.at}-${item.ip}-${index}`} className="rounded-2xl border border-line bg-surface p-4">
          <div className="flex items-center justify-between gap-3">
            <span className={`rounded-full px-2 py-1 text-xs font-semibold tracking-wide uppercase ${item.role === "member" ? "bg-raised text-fg" : "bg-accent/15 text-accent"}`}>
              {item.role}
            </span>
            <time className="text-xs text-muted">{timeAgo(item.at)}</time>
          </div>
          <p className="mt-2 text-sm">{item.detail || item.action}</p>
          {item.ip ? <p className="mt-1 font-mono text-xs text-muted">IP {item.ip}</p> : null}
        </article>
      ))}
    </div>
  );
}

function IconButton({
  label,
  onClick,
  children,
  danger = false,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`grid size-11 shrink-0 place-items-center rounded-xl ${danger ? "bg-danger/15 text-danger" : "bg-raised text-fg"}`}
    >
      {children}
    </button>
  );
}
