"use client";

import { Pencil, Trash2 } from "lucide-react";
import Cover from "./Cover";
import StarRating from "./StarRating";
import StatusSelect from "./StatusSelect";
import { formatDate, type BacklogItem, type BacklogStatus } from "@/lib/games";
import { fill, type Dictionary, type Language } from "@/lib/i18n";

interface BacklogCardProps {
  item: BacklogItem;
  lang: Language;
  t: Dictionary;
  onChangeStatus: (id: string, status: BacklogStatus) => void;
  onChangeRating: (id: string, rating: number) => void;
  onEdit: (item: BacklogItem) => void;
  onRemove: (id: string) => void;
}

export default function BacklogCard({
  item,
  lang,
  t,
  onChangeStatus,
  onChangeRating,
  onEdit,
  onRemove,
}: BacklogCardProps) {
  const removeLabel = fill(t.removeItemAria, { title: item.title });

  return (
    <article className="card flex flex-col overflow-hidden">
      <div className="relative aspect-[460/215] overflow-hidden bg-surface-2">
        <Cover src={item.thumb} />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <StatusSelect
            value={item.status}
            onChange={(status) => onChangeStatus(item.id, status)}
            lang={lang}
            t={t}
            ariaLabel={fill(t.statusAria, { title: item.title })}
          />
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

        <h2 className="mt-3 line-clamp-2 text-base font-semibold leading-snug tracking-[-0.01em]" title={item.title}>
          {item.title}
        </h2>

        <div className="mt-2.5">
          <StarRating value={item.rating} onChange={(rating) => onChangeRating(item.id, rating)} t={t} />
        </div>

        <p className={`mt-2.5 line-clamp-3 text-sm leading-relaxed ${item.notes ? "text-muted" : "text-faint"}`}>
          {item.notes || t.noNotes}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <span className="text-xs tabular-nums text-faint">
            {fill(t.addedOn, { date: formatDate(item.addedAt, lang) })}
          </span>
          <button
            type="button"
            className="btn-secondary px-3.5"
            onClick={() => onEdit(item)}
            aria-label={fill(t.editItemAria, { title: item.title })}
          >
            <Pencil size={15} strokeWidth={1.75} aria-hidden="true" />
            {t.editItem}
          </button>
        </div>
      </div>
    </article>
  );
}
