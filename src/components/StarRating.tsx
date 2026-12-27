"use client";

import { useRef, type KeyboardEvent } from "react";
import { Star } from "lucide-react";
import { fill, type Dictionary } from "@/lib/i18n";

interface StarRatingProps {
  value: number;
  onChange: (value: number) => void;
  t: Dictionary;
}

export default function StarRating({ value, onChange, t }: StarRatingProps) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  // One tab stop per rating; arrows move between stars.
  const tabStop = value > 0 ? value - 1 : 0;

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, star: number) => {
    let next = star;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next = star === 5 ? 1 : star + 1;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = star === 1 ? 5 : star - 1;
    else if (event.key === "Home") next = 1;
    else if (event.key === "End") next = 5;
    else return;
    event.preventDefault();
    buttons.current[next - 1]?.focus();
    if (next !== value) onChange(next);
  };

  return (
    <div role="group" aria-label={fill(t.ratingSummary, { n: value })} className="flex items-center">
      {[1, 2, 3, 4, 5].map((n) => {
        const active = n <= value;
        return (
          <button
            key={n}
            ref={(node) => {
              buttons.current[n - 1] = node;
            }}
            type="button"
            tabIndex={n - 1 === tabStop ? 0 : -1}
            onClick={() => onChange(value === n ? 0 : n)}
            onKeyDown={(event) => handleKeyDown(event, n)}
            aria-label={fill(t.rateStar, { n })}
            aria-pressed={active}
            title={fill(t.rateStar, { n })}
            className="flex h-11 w-11 items-center justify-center rounded-full text-faint transition-[transform,color] duration-150 hover:text-star active:scale-90"
          >
            <Star size={20} strokeWidth={1.75} aria-hidden="true" className={active ? "fill-star text-star" : ""} />
          </button>
        );
      })}
      <span className="ml-1 text-xs tabular-nums text-muted">{value}/5</span>
    </div>
  );
}
