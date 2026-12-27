"use client";

import { useMemo, useState } from "react";
import { Library, Plus } from "lucide-react";
import BacklogCard from "./BacklogCard";
import { BACKLOG_STATUSES, statusLabel, type BacklogItem, type BacklogStatus } from "@/lib/games";
import type { Dictionary, Language } from "@/lib/i18n";

type StatusFilter = "all" | BacklogStatus;

interface BacklogTabProps {
  lang: Language;
  t: Dictionary;
  items: BacklogItem[];
  onAddManual: () => void;
  onChangeStatus: (id: string, status: BacklogStatus) => void;
  onChangeRating: (id: string, rating: number) => void;
  onEdit: (item: BacklogItem) => void;
  onRemove: (id: string) => void;
  onBrowseDeals: () => void;
}

export default function BacklogTab({
  lang,
  t,
  items,
  onAddManual,
  onChangeStatus,
  onChangeRating,
  onEdit,
  onRemove,
  onBrowseDeals,
}: BacklogTabProps) {
  const [filter, setFilter] = useState<StatusFilter>("all");

  const shelf = useMemo(
    () => items.filter((item) => item.status !== "wishlist").sort((a, b) => b.addedAt - a.addedAt),
    [items],
  );

  const visible = filter === "all" ? shelf : shelf.filter((item) => item.status === filter);

  const stats = [
    { label: t.statTotal, value: shelf.length },
    { label: t.statPlaying, value: shelf.filter((item) => item.status === "playing").length },
    { label: t.statCompleted, value: shelf.filter((item) => item.status === "completed").length },
  ];

  const filters: { value: StatusFilter; label: string; count: number }[] = [
    { value: "all", label: t.filterAll, count: shelf.length },
    ...BACKLOG_STATUSES.map((status) => ({
      value: status as StatusFilter,
      label: statusLabel(lang, status),
      count: shelf.filter((item) => item.status === status).length,
    })),
  ];

  return (
    <section aria-label={t.tabBacklog}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">{t.backlogTitle}</h1>
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">{t.backlogSubtitle}</p>
        </div>
        <button type="button" className="btn-primary self-start sm:self-auto" onClick={onAddManual}>
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
          {t.addGame}
        </button>
      </div>

      <div className="card mt-6 grid grid-cols-3 divide-x divide-line">
        {stats.map((stat) => (
          <div key={stat.label} className="px-3 py-4 sm:px-6 sm:py-5">
            <p className="text-xs font-medium leading-tight text-muted sm:text-[13px]">{stat.label}</p>
            <p className="mt-1.5 text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">{stat.value}</p>
          </div>
        ))}
      </div>

      {shelf.length === 0 ? (
        <div className="card mt-4 flex flex-col items-center px-6 py-14 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-surface-2 text-muted">
            <Library size={26} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold tracking-tight">{t.backlogEmptyTitle}</h2>
          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{t.backlogEmptyBody}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button type="button" className="btn-primary" onClick={onAddManual}>
              <Plus size={17} strokeWidth={2} aria-hidden="true" />
              {t.addGame}
            </button>
            <button type="button" className="btn-secondary" onClick={onBrowseDeals}>
              {t.browseDeals}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div
            role="group"
            aria-label={t.statusFilterAria}
            className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
          >
            {filters.map((option) => (
              <button
                key={option.value}
                type="button"
                className="chip"
                aria-pressed={filter === option.value}
                onClick={() => setFilter(option.value)}
              >
                {option.label}
                <span className="text-xs font-medium tabular-nums">{option.count}</span>
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <div className="card mt-5 flex flex-col items-center px-6 py-12 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-surface-2 text-muted">
                <Library size={26} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-semibold tracking-tight">{t.backlogFilterEmptyTitle}</h2>
              <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{t.backlogFilterEmptyBody}</p>
              <button type="button" className="btn-secondary mt-6" onClick={() => setFilter("all")}>
                {t.showAll}
              </button>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((item) => (
                <BacklogCard
                  key={item.id}
                  item={item}
                  lang={lang}
                  t={t}
                  onChangeStatus={onChangeStatus}
                  onChangeRating={onChangeRating}
                  onEdit={onEdit}
                  onRemove={onRemove}
                />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
