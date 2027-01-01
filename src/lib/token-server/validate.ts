const BOT_TOKEN = /^\d{6,16}:[A-Za-z0-9_-]{30,100}$/;

export function isBotToken(value: string): boolean {
  return BOT_TOKEN.test(value);
}

export function botId(token: string): string | null {
  const id = token.split(":")[0] ?? "";
  return /^\d{6,16}$/.test(id) ? id : null;
}

export function tokenDetail(token: string): string {
  const id = botId(token);
  return id ? `Token bot ${id}` : "Token bot";
}

export function maskToken(token: string): string {
  const id = botId(token);
  const secret = token.split(":")[1];
  if (id && secret && secret.length >= 4) {
    return `${id}:${secret.slice(0, 2)}····${secret.slice(-2)}`;
  }
  if (token.length <= 6) return "••••••";
  return `${token.slice(0, 3)}····${token.slice(-2)}`;
}

export function cleanStoredToken(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const token = value.trim();
  if (token.length < 1 || token.length > 300) return null;
  if (/[\u0000-\u001f\u007f]/.test(token)) return null;
  return token;
}

function isIpv4(value: string): boolean {
  const parts = value.split(".");
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false;
    if (part.length > 1 && part.startsWith("0")) return false;
    const n = Number(part);
    return n >= 0 && n <= 255;
  });
}

function isIpv6(value: string): boolean {
  if (!value.includes(":") || value.length > 64) return false;
  if (!/^[0-9a-fA-F:]+$/.test(value)) return false;
  const halves = value.split("::");
  if (halves.length > 2) return false;
  const groups = halves.flatMap((half) => (half ? half.split(":") : []));
  if (groups.some((group) => group.length < 1 || group.length > 4)) return false;
  if (halves.length === 2) return groups.length <= 7;
  return groups.length === 8;
}

export function isSafeIp(value: string): boolean {
  return isIpv4(value) || isIpv6(value);
}
