import { NextResponse, type NextRequest } from "next/server";

const CHEAPSHARK_API = "https://www.cheapshark.com/api/1.0";
const USER_AGENT = process.env.CHEAPSHARK_USER_AGENT ?? "GameBacklogTracker/1.0 (Next.js personal backlog app)";
const SORTS = new Set(["DealRating", "Price", "Savings", "Recent"]);
const PAGE_SIZE = 24;

interface CheapSharkDeal {
  dealID?: string;
  title?: string;
  storeID?: string | number;
  salePrice?: string;
  normalPrice?: string;
  savings?: string;
  metacriticScore?: string;
  thumb?: string;
  steamAppID?: string | null;
  releaseDate?: number;
  dealRating?: string;
}

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function offline() {
  return NextResponse.json({ deals: [], offline: true });
}

export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams;

  const params = new URLSearchParams({
    pageSize: String(PAGE_SIZE),
    onSale: "1",
    sortBy: SORTS.has(search.get("sortBy") ?? "") ? (search.get("sortBy") as string) : "DealRating",
  });

  const title = search.get("title")?.trim();
  if (title) params.set("title", title.slice(0, 100));

  const storeID = search.get("storeID")?.trim();
  if (storeID && /^\d+$/.test(storeID)) params.set("storeID", storeID);

  const upperPrice = Number(search.get("upperPrice"));
  if (Number.isFinite(upperPrice) && upperPrice > 0) {
    params.set("upperPrice", String(Math.min(500, Math.max(0.01, upperPrice))));
  }

  const pageNumber = Number(search.get("pageNumber"));
  if (Number.isInteger(pageNumber) && pageNumber > 0) {
    params.set("pageNumber", String(Math.min(50, pageNumber)));
  }

  try {
    const res = await fetch(`${CHEAPSHARK_API}/deals?${params.toString()}`, {
      headers: { Accept: "application/json", "User-Agent": USER_AGENT },
      next: { revalidate: 1800 },
    });
    if (!res.ok) return offline();

    const raw: unknown = await res.json();
    if (!Array.isArray(raw)) return offline();

    const normalized = (raw as CheapSharkDeal[]).map((row) => ({
      dealID: String(row.dealID ?? ""),
      title: String(row.title ?? "Untitled"),
      storeID: String(row.storeID ?? ""),
      storeName: "",
      salePrice: toNumber(row.salePrice),
      normalPrice: toNumber(row.normalPrice),
      savings: Math.round(toNumber(row.savings)),
      metacriticScore: toNumber(row.metacriticScore),
      thumb: typeof row.thumb === "string" ? row.thumb.replace(/^http:\/\//, "https://") : "",
      steamAppID: row.steamAppID ? String(row.steamAppID) : "",
      releaseDate: toNumber(row.releaseDate),
      dealRating: toNumber(row.dealRating),
    }));

    // CheapShark lists the same game once per store. Keep the first (best-ranked) row per title.
    const seen = new Set<string>();
    const deals = normalized.filter((deal) => {
      const key = deal.title.trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    return NextResponse.json({ deals, offline: false, hasMore: raw.length >= PAGE_SIZE });
  } catch {
    return offline();
  }
}
