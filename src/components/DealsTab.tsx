"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, RotateCcw, Search, SearchX, WifiOff, X } from "lucide-react";
import DealCard from "./DealCard";
import {
  DEAL_SORTS,
  QUICK_STORE_IDS,
  countLabel,
  fetchDeals,
  fetchStores,
  formatUsd,
  sameTitle,
  storeLabel,
  type BacklogItem,
  type DealItem,
  type DealSort,
  type StoreMap,
} from "@/lib/games";
import { fill, type Dictionary, type Language, type TranslationKey } from "@/lib/i18n";

const PAGE_SIZE = 24;

const SORT_KEYS: Record<DealSort, TranslationKey> = {
  DealRating: "sortDealRating",
  Price: "sortPrice",
  Savings: "sortSavings",
  Recent: "sortRecent",
};

interface RequestState {
  title: string;
  storeID: string;
  upperPrice: string;
  sortBy: DealSort;
  page: number;
}

const INITIAL_REQUEST: RequestState = {
  title: "",
  storeID: "all",
  upperPrice: "",
  sortBy: "DealRating",
  page: 0,
};

interface DealsTabProps {
  lang: Language;
  t: Dictionary;
  items: BacklogItem[];
  onToggleDeal: (deal: DealItem, where: "backlog" | "wishlist") => void;
  searchSignal: { title: string; targetPrice?: number; at: number } | null;
}

function parsePrice(value: string): number | undefined {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function cleanPriceInput(raw: string): string {
  return raw.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1").slice(0, 7);
}

export default function DealsTab({ lang, t, items, onToggleDeal, searchSignal }: DealsTabProps) {
  const [queryInput, setQueryInput] = useState("");
  const [request, setRequest] = useState<RequestState>(INITIAL_REQUEST);
  const [deals, setDeals] = useState<DealItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [stores, setStores] = useState<StoreMap>({});
  const [retryKey, setRetryKey] = useState(0);
  const [targetContext, setTargetContext] = useState<{ title: string; targetPrice: number } | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    fetchStores().then((map) => {
      if (alive) setStores(map);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Debounce typing before it becomes a request.
  useEffect(() => {
    const title = queryInput.trim();
    if (title === request.title) return;
    const timer = setTimeout(() => {
      setRequest((prev) => ({ ...prev, title, page: 0 }));
    }, 350);
    return () => clearTimeout(timer);
  }, [queryInput, request.title]);

  // "Check deals" from the wishlist jumps here with a title and target to compare against.
  useEffect(() => {
    if (!searchSignal) return;
    const title = searchSignal.title.trim();
    setQueryInput(title);
    setRequest({ ...INITIAL_REQUEST, title });
    setTargetContext(
      typeof searchSignal.targetPrice === "number" ? { title, targetPrice: searchSignal.targetPrice } : null,
    );
  }, [searchSignal]);

  useEffect(() => {
    if (targetContext && request.title !== targetContext.title) setTargetContext(null);
  }, [request.title, targetContext]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetchDeals(
      {
        title: request.title || undefined,
        storeID: request.storeID,
        upperPrice: parsePrice(request.upperPrice),
        sortBy: request.sortBy,
        pageNumber: request.page,
      },
      controller.signal,
    )
      .then((result) => {
        if (controller.signal.aborted) return;
        setDeals(result.deals);
        setHasMore(result.hasMore);
        setOffline(result.offline);
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        setDeals([]);
        setHasMore(false);
        setOffline(true);
        setLoading(false);
      });
    return () => controller.abort();
  }, [request, retryKey]);

  const chipStores = useMemo(() => {
    const ids = Array.from(
      new Set([...QUICK_STORE_IDS, ...(request.storeID !== "all" ? [request.storeID] : [])]),
    );
    return ids.map((id) => ({ id, name: storeLabel(stores, id) }));
  }, [stores, request.storeID]);

  const hasFilters =
    request.title !== "" || request.storeID !== "all" || request.upperPrice !== "" || request.sortBy !== "DealRating";

  const setFilter = (patch: Partial<RequestState>) => {
    setRequest((prev) => ({ ...prev, ...patch, page: 0 }));
  };

  const resetFilters = () => {
    setQueryInput("");
    setRequest(INITIAL_REQUEST);
  };

  const clearSearch = () => {
    setQueryInput("");
    setRequest((prev) => ({ ...prev, title: "", page: 0 }));
  };

  const goToPage = (page: number) => {
    setRequest((prev) => ({ ...prev, page }));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultsRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  const inWishlist = (deal: DealItem) =>
    items.some(
      (item) =>
        item.status === "wishlist" && (item.dealID === deal.dealID || sameTitle(item.title, deal.title)),
    );
  const inBacklog = (deal: DealItem) =>
    items.some(
      (item) =>
        item.status !== "wishlist" && (item.dealID === deal.dealID || sameTitle(item.title, deal.title)),
    );

  const resultsLabel = loading
    ? t.loadingDeals
    : offline || deals.length === 0
      ? null
      : deals.length === 1
        ? t.dealsCountOne
        : countLabel(lang, t.dealsCount, deals.length);

  // Only deals whose title matches the target exactly count; search also returns loose matches.
  const matchingDeals =
    targetContext === null ? [] : deals.filter((deal) => sameTitle(deal.title, targetContext.title));
  const cheapest = matchingDeals.length > 0 ? Math.min(...matchingDeals.map((deal) => deal.salePrice)) : null;
  const targetMet = targetContext !== null && cheapest !== null && cheapest <= targetContext.targetPrice;

  return (
    <section aria-label={t.tabDeals}>
      <div>
        <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">{t.dealsTitle}</h1>
        <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">{t.dealsSubtitle}</p>
      </div>

      <div className="mt-7 space-y-4">
        <div className="relative">
          <Search
            size={18}
            strokeWidth={1.75}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint"
          />
          <input
            type="search"
            value={queryInput}
            onChange={(event) => setQueryInput(event.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchLabel}
            autoComplete="off"
            enterKeyHint="search"
            className="field h-12 pl-11 pr-12 text-base"
          />
          {queryInput ? (
            <button
              type="button"
              onClick={clearSearch}
              aria-label={t.clearSearch}
              title={t.clearSearch}
              className="absolute right-1.5 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors duration-150 hover:bg-surface hover:text-ink active:scale-95"
            >
              <X size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div
          role="group"
          aria-label={t.storeFilterAria}
          className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
        >
          <button
            type="button"
            className="chip"
            aria-pressed={request.storeID === "all"}
            onClick={() => setFilter({ storeID: "all" })}
          >
            {t.allStores}
          </button>
          {chipStores.map((store) => (
            <button
              key={store.id}
              type="button"
              className="chip"
              aria-pressed={request.storeID === store.id}
              onClick={() => setFilter({ storeID: store.id })}
            >
              {store.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="block w-[8.25rem] min-w-0 sm:w-40">
            <span className="label">{t.filterMaxPrice}</span>
            <span className="relative block">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted"
              >
                $
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={request.upperPrice}
                onChange={(event) => setFilter({ upperPrice: cleanPriceInput(event.target.value) })}
                placeholder={t.maxPricePlaceholder}
                className="field pl-8 text-sm tabular-nums sm:text-[15px]"
              />
            </span>
          </label>

          <label className="block min-w-0 flex-1 sm:w-52 sm:flex-none">
            <span className="label">{t.sortLabel}</span>
            <span className="relative block">
              <select
                value={request.sortBy}
                onChange={(event) => setFilter({ sortBy: event.target.value as DealSort })}
                className="field appearance-none pr-8 pl-3.5 text-sm sm:pr-9 sm:pl-4 sm:text-[15px]"
              >
                {DEAL_SORTS.map((sort) => (
                  <option key={sort} value={sort}>
                    {t[SORT_KEYS[sort]]}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={16}
                strokeWidth={1.75}
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted sm:right-3"
              />
            </span>
          </label>

          {hasFilters ? (
            <button type="button" className="btn-secondary w-full sm:w-auto" onClick={resetFilters}>
              <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
              {t.resetFilters}
            </button>
          ) : null}
        </div>
      </div>

      {targetContext ? (
        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-line bg-surface px-4 py-3 text-sm">
          <span className="font-semibold tabular-nums text-ink">
            {fill(t.targetBarLabel, { price: formatUsd(targetContext.targetPrice) })}
          </span>
          {!loading && !offline && cheapest !== null ? (
            <>
              <span className="tabular-nums text-muted">{fill(t.cheapestNow, { price: formatUsd(cheapest) })}</span>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  targetMet ? "bg-good/15 text-good" : "bg-surface-2 text-muted"
                }`}
              >
                {targetMet ? t.belowTarget : t.aboveTarget}
              </span>
            </>
          ) : null}
        </div>
      ) : null}

      <div
        ref={resultsRef}
        className={`${targetContext ? "mt-4" : "mt-7"} mb-4 flex scroll-mt-28 items-center justify-between gap-3`}
      >
        {resultsLabel ? <p className="text-sm tabular-nums text-muted">{resultsLabel}</p> : <span />}
        <span role="status" aria-live="polite" className="sr-only">
          {resultsLabel ?? ""}
        </span>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-hidden="true">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="card overflow-hidden">
              <div className="skeleton aspect-[460/215] rounded-none" />
              <div className="space-y-3 p-4">
                <div className="skeleton h-3 w-20 rounded-full" />
                <div className="skeleton h-4 w-full rounded-full" />
                <div className="skeleton h-4 w-2/3 rounded-full" />
                <div className="skeleton h-6 w-24 rounded-full" />
                <div className="skeleton h-11 w-full rounded-2xl" />
              </div>
            </div>
          ))}
        </div>
      ) : offline ? (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-bad/10 text-bad">
            <WifiOff size={26} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold tracking-tight">{t.offlineTitle}</h2>
          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{t.offlineBody}</p>
          <button type="button" className="btn-primary mt-6" onClick={() => setRetryKey((key) => key + 1)}>
            {t.retry}
          </button>
        </div>
      ) : deals.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-surface-2 text-muted">
            <SearchX size={26} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold tracking-tight">{t.dealsEmptyTitle}</h2>
          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{t.dealsEmptyBody}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {request.page > 0 ? (
              <button type="button" className="btn-primary" onClick={() => goToPage(0)}>
                {t.backToFirstPage}
              </button>
            ) : null}
            {hasFilters ? (
              <button type="button" className="btn-secondary" onClick={resetFilters}>
                <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
                {t.resetFilters}
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {deals.map((deal) => (
              <DealCard
                key={deal.dealID}
                deal={deal}
                t={t}
                inBacklog={inBacklog(deal)}
                inWishlist={inWishlist(deal)}
                onToggleBacklog={(item) => onToggleDeal(item, "backlog")}
                onToggleWishlist={(item) => onToggleDeal(item, "wishlist")}
              />
            ))}
          </div>

          <nav className="mt-8 flex items-center justify-between gap-3" aria-label={fill(t.pageNumber, { n: request.page + 1 })}>
            <button
              type="button"
              className="btn-secondary w-11 px-0 sm:w-auto sm:px-4"
              disabled={request.page === 0 || loading}
              onClick={() => goToPage(request.page - 1)}
              aria-label={t.prevPageAria}
            >
              <ChevronLeft size={17} strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden sm:inline">{t.previousPage}</span>
            </button>
            <span className="text-sm tabular-nums text-muted">
              {fill(t.pageNumber, { n: request.page + 1 })}
            </span>
            <button
              type="button"
              className="btn-secondary w-11 px-0 sm:w-auto sm:px-4"
              disabled={!hasMore || loading}
              onClick={() => goToPage(request.page + 1)}
              aria-label={t.nextPageAria}
            >
              <span className="hidden sm:inline">{t.nextPage}</span>
              <ChevronRight size={17} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </nav>
        </>
      )}
    </section>
  );
}
