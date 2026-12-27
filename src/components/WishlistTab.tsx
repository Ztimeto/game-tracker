"use client";

import { useMemo } from "react";
import { Bell, ExternalLink, Pencil, Search, Store, Trash2 } from "lucide-react";
import Cover from "./Cover";
import { dealUrl, formatUsd, type BacklogItem } from "@/lib/games";
import { fill, type Dictionary } from "@/lib/i18n";

interface WishlistTabProps {
  t: Dictionary;
  items: BacklogItem[];
  onEdit: (item: BacklogItem) => void;
  onRemove: (id: string) => void;
  onCheckDeals: (title: string, targetPrice?: number) => void;
  onBrowseDeals: () => void;
}

export default function WishlistTab({ t, items, onEdit, onRemove, onCheckDeals, onBrowseDeals }: WishlistTabProps) {
  const wishlist = useMemo(
    () => items.filter((item) => item.status === "wishlist").sort((a, b) => b.addedAt - a.addedAt),
    [items],
  );

  return (
    <section aria-label={t.tabWishlist}>
      <div>
        <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">{t.wishlistTitle}</h1>
        <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">{t.wishlistSubtitle}</p>
      </div>

      {wishlist.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center px-6 py-14 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-surface-2 text-muted">
            <Bell size={26} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold tracking-tight">{t.wishlistEmptyTitle}</h2>
          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{t.wishlistEmptyBody}</p>
          <button type="button" className="btn-primary mt-6" onClick={onBrowseDeals}>
            {t.browseDeals}
          </button>
        </div>
      ) : (
        <>
          <p className="mt-4 text-sm tabular-nums text-muted">{fill(t.wishlistCount, { n: wishlist.length })}</p>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {wishlist.map((item) => {
              const removeLabel = fill(t.removeItemAria, { title: item.title });
              const savedPrice = item.salePrice !== undefined && item.salePrice !== "" ? Number(item.salePrice) : NaN;
              const hasSaved = Number.isFinite(savedPrice);
              const hasTarget = typeof item.targetPrice === "number";
              const belowTarget = hasTarget && hasSaved && savedPrice <= (item.targetPrice as number);

              return (
                <article key={item.id} className="card flex flex-col gap-4 p-4 sm:flex-row">
                  <div className="relative aspect-[460/215] w-full shrink-0 overflow-hidden rounded-2xl bg-surface-2 sm:w-44">
                    <Cover src={item.thumb} />
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        {item.storeName ? (
                          <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
                            <Store size={13} strokeWidth={1.75} aria-hidden="true" />
                            <span className="truncate">{item.storeName}</span>
                          </p>
                        ) : null}
                        <h2
                          className={`${item.storeName ? "mt-1" : ""} line-clamp-2 text-base font-semibold leading-snug tracking-[-0.01em]`}
                          title={item.title}
                        >
                          {item.title}
                        </h2>
                      </div>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => onRemove(item.id)}
                        aria-label={removeLabel}
                        title={removeLabel}
                      >
                        <Trash2 size={17} strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {hasTarget ? (
                        <>
                          <span className="inline-flex items-baseline gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium text-muted">
                            {t.targetPrice}
                            <strong className="text-sm font-semibold tabular-nums text-ink">
                              {formatUsd(item.targetPrice as number)}
                            </strong>
                          </span>
                          {hasSaved ? (
                            <span
                              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                                belowTarget ? "bg-good/15 text-good" : "bg-surface-2 text-muted"
                              }`}
                            >
                              {belowTarget ? t.belowTargetSaved : t.aboveTargetSaved}
                            </span>
                          ) : null}
                        </>
                      ) : (
                        <span className="text-sm text-faint">{t.noTarget}</span>
                      )}
                    </div>

                    {hasSaved ? (
                      <p className="mt-2 text-xs tabular-nums text-muted">
                        {fill(t.priceWhenSaved, { price: formatUsd(savedPrice) })}
                      </p>
                    ) : null}

                    {item.notes ? (
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{item.notes}</p>
                    ) : null}

                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                      <button
                        type="button"
                        className="btn-primary px-3.5"
                        onClick={() => onCheckDeals(item.title, hasTarget ? (item.targetPrice as number) : undefined)}
                      >
                        <Search size={15} strokeWidth={1.75} aria-hidden="true" />
                        {t.checkDeals}
                      </button>
                      {item.dealID ? (
                        <a
                          href={dealUrl(item.dealID)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-secondary px-3.5"
                        >
                          <ExternalLink size={15} strokeWidth={1.75} aria-hidden="true" />
                          {t.openStore}
                        </a>
                      ) : null}
                      <button type="button" className="btn-secondary px-3.5" onClick={() => onEdit(item)}>
                        <Pencil size={15} strokeWidth={1.75} aria-hidden="true" />
                        {t.editItem}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
