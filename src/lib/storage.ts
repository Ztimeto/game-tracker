import { ALL_STATUSES, type BacklogItem, type BacklogStatus } from "./games";
import type { Language } from "./i18n";

export type Theme = "dark" | "light";

export const STORAGE_KEYS = {
  items: "backlog.items.v1",
  lang: "backlog.lang",
  theme: "backlog.theme",
} as const;

export function isLanguage(value: unknown): value is Language {
  return value === "id" || value === "en";
}

export function isTheme(value: unknown): value is Theme {
  return value === "dark" || value === "light";
}

function isStatus(value: unknown): value is BacklogStatus {
  return typeof value === "string" && (ALL_STATUSES as string[]).includes(value);
}

export function sanitizeItem(raw: unknown, makeId: () => string): BacklogItem | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const title = typeof row.title === "string" ? row.title.trim().slice(0, 200) : "";
  if (!title) return null;

  const rating = typeof row.rating === "number" && Number.isFinite(row.rating) ? Math.min(5, Math.max(0, Math.round(row.rating))) : 0;
  const target = typeof row.targetPrice === "number" && Number.isFinite(row.targetPrice) && row.targetPrice >= 0 ? row.targetPrice : undefined;

  const item: BacklogItem = {
    id: typeof row.id === "string" && row.id ? row.id : makeId(),
    title,
    thumb: typeof row.thumb === "string" && /^https?:\/\//i.test(row.thumb) ? row.thumb : "",
    status: isStatus(row.status) ? row.status : "on_hold",
    rating,
    notes: typeof row.notes === "string" ? row.notes.slice(0, 4000) : "",
    addedAt: typeof row.addedAt === "number" && Number.isFinite(row.addedAt) ? row.addedAt : Date.now(),
  };
  if (target !== undefined) item.targetPrice = target;
  if (typeof row.storeName === "string" && row.storeName) item.storeName = row.storeName.slice(0, 80);
  if (typeof row.salePrice === "string" && row.salePrice) item.salePrice = row.salePrice.slice(0, 20);
  if (typeof row.dealID === "string" && row.dealID) item.dealID = row.dealID;
  return item;
}

export function readStoredItems(raw: string | null, makeId: () => string): BacklogItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [];
    return list.map((row) => sanitizeItem(row, makeId)).filter((row): row is BacklogItem => row !== null);
  } catch {
    return [];
  }
}

export function buildBackup(items: BacklogItem[]): string {
  return JSON.stringify({ app: "game-tracker", version: 1, exportedAt: new Date().toISOString(), items }, null, 2);
}

/** Accepts a full backup file or a bare array. Throws when the file is not usable JSON. */
export function parseBackup(text: string, makeId: () => string): BacklogItem[] {
  const parsed: unknown = JSON.parse(text);
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === "object" && Array.isArray((parsed as { items?: unknown }).items)
      ? ((parsed as { items: unknown[] }).items)
      : null;
  if (!list) throw new Error("Unsupported backup shape");
  return list.map((row) => sanitizeItem(row, makeId)).filter((row): row is BacklogItem => row !== null);
}

/** Adds imported items that are not already present, by id. */
export function mergeItems(current: BacklogItem[], incoming: BacklogItem[]): BacklogItem[] {
  const known = new Set(current.map((item) => item.id));
  const additions = incoming.filter((item) => !known.has(item.id));
  return [...additions, ...current];
}
