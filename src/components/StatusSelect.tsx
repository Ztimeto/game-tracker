"use client";

import { ChevronDown } from "lucide-react";
import { ALL_STATUSES, BACKLOG_STATUSES, statusLabel, type BacklogStatus } from "@/lib/games";
import type { Dictionary, Language } from "@/lib/i18n";

export const STATUS_DOT: Record<BacklogStatus, string> = {
  playing: "bg-violet",
  completed: "bg-good",
  on_hold: "bg-warn",
  dropped: "bg-bad",
  wishlist: "bg-accent",
};

interface StatusSelectProps {
  value: BacklogStatus;
  onChange: (value: BacklogStatus) => void;
  lang: Language;
  t: Dictionary;
  ariaLabel: string;
  includeWishlist?: boolean;
  className?: string;
}

/** iOS-style pill that keeps the native select underneath for touch and keyboard. */
export default function StatusSelect({
  value,
  onChange,
  lang,
  t,
  ariaLabel,
  includeWishlist = false,
  className = "",
}: StatusSelectProps) {
  const options = includeWishlist ? ALL_STATUSES : BACKLOG_STATUSES;

  return (
    <div
      className={`status-select relative inline-flex h-11 max-w-full items-center rounded-full border border-line bg-surface-2 pl-3 pr-8 text-sm font-medium text-ink transition-colors duration-150 hover:border-line-strong ${className}`}
    >
      <span aria-hidden="true" className={`mr-2 h-2 w-2 shrink-0 rounded-full ${STATUS_DOT[value]}`} />
      <span className="truncate">{statusLabel(lang, value)}</span>
      <ChevronDown
        aria-hidden="true"
        size={15}
        strokeWidth={1.75}
        className="pointer-events-none absolute right-2.5 text-muted"
      />
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as BacklogStatus)}
        aria-label={ariaLabel || t.fieldStatus}
        className="absolute -inset-px cursor-pointer appearance-none rounded-full opacity-0"
      >
        {options.map((status) => (
          <option key={status} value={status}>
            {statusLabel(lang, status)}
          </option>
        ))}
      </select>
    </div>
  );
}
