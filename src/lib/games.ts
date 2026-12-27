import { fill, translations, type Language } from "./i18n";

export type StoreMap = Record<string, string>;

export interface DealItem {
  dealID: string;
  title: string;
  storeID: string;
  storeName: string;
  salePrice: number;
  normalPrice: number;
  savings: number;
  metacriticScore: number;
  thumb: string;
  steamAppID: string;
  releaseDate: number;
  dealRating: number;
}

export type BacklogStatus = "playing" | "completed" | "on_hold" | "dropped" | "wishlist";

export interface BacklogItem {
  id: string;
  title: string;
  thumb: string;
  status: BacklogStatus;
  rating: number;
  notes: string;
  addedAt: number;
  targetPrice?: number;
  storeName?: string;
  salePrice?: string;
  /** Extra fields keep a link back to the deal a game came from. */
  dealID?: string;
}

export type DealSort = "DealRating" | "Price" | "Savings" | "Recent";

export interface DealQuery {
  title?: string;
  storeID?: string;
  upperPrice?: number;
  sortBy?: DealSort;
  pageNumber?: number;
}

export const DEAL_SORTS: DealSort[] = ["DealRating", "Price", "Savings", "Recent"];
export const BACKLOG_STATUSES: BacklogStatus[] = ["playing", "completed", "on_hold", "dropped"];
export const ALL_STATUSES: BacklogStatus[] = [...BACKLOG_STATUSES, "wishlist"];

/** Stores shown as quick chips, in display order. Names come from the stores API. */
export const QUICK_STORE_IDS = ["1", "25", "7", "15", "13", "27"];

const STORE_FALLBACK: StoreMap = {
  "1": "Steam",
  "7": "GOG",
  "13": "Uplay",
  "15": "Fanatical",
  "25": "Epic Games Store",
  "27": "Gamesplanet",
};

export function storeLabel(stores: StoreMap, storeID: string): string {
  return stores[storeID] ?? STORE_FALLBACK[storeID] ?? `Store #${storeID}`;
}

let storesPromise: Promise<StoreMap> | null = null;

export async function fetchStores(): Promise<StoreMap> {
  if (!storesPromise) {
    storesPromise = fetch("/api/stores")
      .then(async (res) => {
        if (!res.ok) throw new Error("stores request failed");
        const data = (await res.json()) as { stores?: StoreMap };
        const map = data.stores ?? {};
        return Object.keys(map).length > 0 ? map : STORE_FALLBACK;
      })
      .catch(() => {
        storesPromise = null;
        return STORE_FALLBACK;
      });
  }
  return storesPromise;
}

export async function fetchDeals(
  query: DealQuery,
  signal?: AbortSignal,
): Promise<{ deals: DealItem[]; offline: boolean; hasMore: boolean }> {
  const params = new URLSearchParams();
  if (query.title?.trim()) params.set("title", query.title.trim());
  if (query.storeID && query.storeID !== "all") params.set("storeID", query.storeID);
  if (typeof query.upperPrice === "number" && Number.isFinite(query.upperPrice) && query.upperPrice > 0) {
    params.set("upperPrice", String(query.upperPrice));
  }
  if (query.sortBy) params.set("sortBy", query.sortBy);
  if (query.pageNumber) params.set("pageNumber", String(query.pageNumber));

  try {
    const [res, stores] = await Promise.all([
      fetch(`/api/deals?${params.toString()}`, { signal }),
      fetchStores(),
    ]);
    if (!res.ok) return { deals: [], offline: true, hasMore: false };
    const data = (await res.json()) as { deals?: DealItem[]; offline?: boolean; hasMore?: boolean };
    if (data.offline) return { deals: [], offline: true, hasMore: false };
    const deals = (data.deals ?? []).map((deal) => ({
      ...deal,
      storeName: storeLabel(stores, deal.storeID),
    }));
    return { deals, offline: false, hasMore: Boolean(data.hasMore) };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    return { deals: [], offline: true, hasMore: false };
  }
}

export function dealUrl(dealID: string): string {
  return `https://www.cheapshark.com/redirect?dealID=${dealID}`;
}

export function uid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatUsd(value: number): string {
  return usd.format(value);
}

export function formatDate(timestamp: number, lang: Language): string {
  return new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(timestamp));
}

export function sameTitle(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function statusLabel(lang: Language, status: BacklogStatus): string {
  const t = translations[lang];
  const keys: Record<BacklogStatus, keyof typeof t> = {
    playing: "statusPlaying",
    completed: "statusCompleted",
    on_hold: "statusOnHold",
    dropped: "statusDropped",
    wishlist: "statusWishlist",
  };
  return t[keys[status]];
}

export function dealToItem(deal: DealItem, status: "on_hold" | "wishlist"): BacklogItem {
  return {
    id: uid(),
    title: deal.title,
    thumb: deal.thumb,
    status,
    rating: 0,
    notes: "",
    addedAt: Date.now(),
    storeName: deal.storeName,
    salePrice: deal.salePrice.toFixed(2),
    dealID: deal.dealID,
  };
}

export function countLabel(lang: Language, template: string, n: number): string {
  const t = translations[lang];
  if (lang === "id" && n === 1 && template === t.dealsCount) return t.dealsCountOne;
  return fill(template, { n });
}
