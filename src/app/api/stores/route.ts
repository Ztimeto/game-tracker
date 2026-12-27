import { NextResponse } from "next/server";

const CHEAPSHARK_API = "https://www.cheapshark.com/api/1.0";
const USER_AGENT = process.env.CHEAPSHARK_USER_AGENT ?? "GameBacklogTracker/1.0 (Next.js personal backlog app)";

interface CheapSharkStore {
  storeID?: string | number;
  storeName?: string;
}

export async function GET() {
  try {
    const res = await fetch(`${CHEAPSHARK_API}/stores`, {
      headers: { Accept: "application/json", "User-Agent": USER_AGENT },
      next: { revalidate: 1800 },
    });
    if (!res.ok) return NextResponse.json({ stores: {}, offline: true });

    const raw: unknown = await res.json();
    if (!Array.isArray(raw)) return NextResponse.json({ stores: {}, offline: true });

    const stores: Record<string, string> = {};
    for (const row of raw as CheapSharkStore[]) {
      if (row.storeID === undefined || !row.storeName) continue;
      stores[String(row.storeID)] = String(row.storeName);
    }

    return NextResponse.json({ stores, offline: false });
  } catch {
    return NextResponse.json({ stores: {}, offline: true });
  }
}
