"use client";

import { ArrowUpRight, BookmarkCheck, BookmarkPlus, Heart, Store } from "lucide-react";
import Cover from "./Cover";
import { dealUrl, formatUsd, type DealItem } from "@/lib/games";
import { fill, type Dictionary } from "@/lib/i18n";

interface DealCardProps {
  deal: DealItem;
  t: Dictionary;
  inBacklog: boolean;
  inWishlist: boolean;
  onToggleBacklog: (deal: DealItem) => void;
  onToggleWishlist: (deal: DealItem) => void;
}

export default function DealCard({
  deal,
  t,
  inBacklog,
  inWishlist,
  onToggleBacklog,
  onToggleWishlist,
}: DealCardProps) {
  const discount = Math.max(0, Math.round(deal.savings));
  const metacritic = deal.metacriticScore;
  const metacriticTone =
    metacritic >= 75 ? "text-good" : metacritic >= 50 ? "text-warn" : "text-bad";
  const href = dealUrl(deal.dealID);

  const wishlistLabel = inWishlist ? t.removeFromWishlist : t.addToWishlist;
  const backlogLabel = inBacklog ? t.removeFromBacklog : t.addToBacklog;

  return (
    <article className="card group flex flex-col overflow-hidden transition-[transform,border-color] duration-150 hover:-translate-y-0.5 hover:border-line-strong">
      <div className="relative aspect-[460/215] overflow-hidden bg-surface-2">
        <Cover src={deal.thumb} className="transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none" />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          {discount > 0 ? (
            <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-bold tabular-nums text-accent-ink">
              -{discount}%
            </span>
          ) : (
            <span />
          )}
          {metacritic > 0 ? (
            <span
              className={`rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-semibold tabular-nums ${metacriticTone}`}
              aria-label={fill(t.metacriticLabel, { n: metacritic })}
              title={fill(t.metacriticLabel, { n: metacritic })}
            >
              MC {metacritic}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
          <Store size={13} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
          <span className="truncate">{deal.storeName}</span>
        </p>
        <h2
          className="mt-1.5 line-clamp-2 text-[15px] font-semibold leading-snug tracking-[-0.01em]"
          title={deal.title}
        >
          {deal.title}
        </h2>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div className="min-w-0">
            <p className="text-[22px] font-semibold leading-none tracking-tight tabular-nums text-ink">
              {formatUsd(deal.salePrice)}
            </p>
            {deal.normalPrice > deal.salePrice ? (
              <p className="mt-1.5 text-xs tabular-nums text-muted line-through">{formatUsd(deal.normalPrice)}</p>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleWishlist(deal)}
              aria-pressed={inWishlist}
              aria-label={wishlistLabel}
              title={wishlistLabel}
              className={`icon-btn ${inWishlist ? "border-transparent bg-accent-soft text-accent-text" : ""}`}
            >
              <Heart size={18} strokeWidth={1.75} fill={inWishlist ? "currentColor" : "none"} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onToggleBacklog(deal)}
              aria-pressed={inBacklog}
              aria-label={backlogLabel}
              title={backlogLabel}
              className={`icon-btn ${inBacklog ? "border-transparent bg-accent-soft text-accent-text" : ""}`}
            >
              {inBacklog ? (
                <BookmarkCheck size={18} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <BookmarkPlus size={18} strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <a href={href} target="_blank" rel="noopener noreferrer" className="btn-tinted mt-3 w-full">
          {t.viewDeal}
          <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
