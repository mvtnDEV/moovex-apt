const HEX = "0123456789abcdef";
const ALNUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

// Seeded PRNG (mulberry32). generateOrders()/generateAlerts() reseed to a fixed
// value before running so the mock dataset is byte-identical on the server
// render and the client hydration pass — otherwise Math.random()/Date.now()
// would produce different orders on each side and break React hydration.
let rngState = 42;

export function seedRng(seed: number): void {
  rngState = seed >>> 0;
}

function nextRandom(): number {
  rngState |= 0;
  rngState = (rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randomInt(min: number, max: number): number {
  return Math.floor(nextRandom() * (max - min + 1)) + min;
}

export function chance(probability: number): boolean {
  return nextRandom() < probability;
}

export function pick<T>(arr: T[]): T {
  return arr[randomInt(0, arr.length - 1)];
}

export function pickWeighted<T>(entries: [T, number][]): T {
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = nextRandom() * total;
  for (const [value, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return entries[entries.length - 1][0];
}

export function randomString(length: number, alphabet: string): string {
  let out = "";
  for (let i = 0; i < length; i++) out += alphabet[randomInt(0, alphabet.length - 1)];
  return out;
}

export function cuid(): string {
  return "c" + randomString(24, ALNUM.toLowerCase());
}

export function randomHex(length: number): string {
  return randomString(length, HEX);
}

export function randomOrderNumber(): string {
  return "#" + randomInt(100000, 999999).toString();
}

export function randomQrCode(): string {
  return "mn_" + randomHex(8);
}

export function randomExternalId(): string {
  return "MV-" + randomString(8, ALNUM);
}

export function randomPhone(): string {
  return "+569" + randomString(8, "0123456789");
}

export function generateRut(): string {
  const num = randomInt(8000000, 24999999);
  const digits = num.toString();
  let sum = 0;
  let multiplier = 2;
  for (let i = digits.length - 1; i >= 0; i--) {
    sum += parseInt(digits[i], 10) * multiplier;
    multiplier = multiplier < 7 ? multiplier + 1 : 2;
  }
  const remainder = 11 - (sum % 11);
  const dv = remainder === 11 ? "0" : remainder === 10 ? "K" : remainder.toString();

  const withDots = digits
    .split("")
    .reverse()
    .reduce((acc, digit, idx) => {
      const sep = idx > 0 && idx % 3 === 0 ? "." : "";
      return digit + sep + acc;
    }, "");

  return `${withDots}-${dv}`;
}

export function formatCLP(value: number): string {
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("es-CL", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return `${formatDate(iso)} ${formatTime(iso)}`;
}

export function isToday(iso: string): boolean {
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "recién";
  if (minutes < 60) return `hace ${minutes}min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours}h`;
  const days = Math.floor(hours / 24);
  return `hace ${days}d`;
}

export function hoursAgo(iso: string): number {
  return (Date.now() - new Date(iso).getTime()) / 3600000;
}

export function daysAgoDate(days: number, hour?: number, minute?: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  if (hour !== undefined) d.setHours(hour, minute ?? randomInt(0, 59), 0, 0);
  return d;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] ?? "") .concat(parts[1]?.[0] ?? "").toUpperCase();
}

export function formatLongDate(date: Date = new Date()): string {
  const text = new Intl.DateTimeFormat("es-CL", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}
