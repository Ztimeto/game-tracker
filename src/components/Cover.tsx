"use client";

import { useState } from "react";
import { Gamepad2 } from "lucide-react";

interface CoverProps {
  src?: string;
  className?: string;
}

/** Landscape capsule art with a quiet fallback when the CDN image is missing. */
export default function Cover({ src, className = "" }: CoverProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;

  if (showImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(src ?? null)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`grid h-full w-full place-items-center bg-[radial-gradient(120%_120%_at_20%_0%,var(--accent-soft),transparent_60%),var(--surface-2)] ${className}`}
    >
      <span className="grid h-12 w-12 place-items-center rounded-2xl border border-line bg-surface/70 text-muted">
        <Gamepad2 size={24} strokeWidth={1.75} />
      </span>
    </div>
  );
}
