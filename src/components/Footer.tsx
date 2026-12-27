"use client";

import { useRef } from "react";
import { Download, HardDrive, Upload } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";

interface FooterProps {
  t: Dictionary;
  onExport: () => void;
  onImport: (file: File) => void;
}

export default function Footer({ t, onExport, onImport }: FooterProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
        <p className="flex max-w-md items-start gap-2.5 text-sm leading-relaxed text-muted">
          <HardDrive size={17} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0 text-faint" />
          <span>{t.footerNote}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" onClick={onExport}>
            <Download size={16} strokeWidth={1.75} aria-hidden="true" />
            {t.exportJson}
          </button>
          <button type="button" className="btn-secondary" onClick={() => fileRef.current?.click()}>
            <Upload size={16} strokeWidth={1.75} aria-hidden="true" />
            {t.importJson}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            tabIndex={-1}
            aria-label={t.importJson}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onImport(file);
              event.target.value = "";
            }}
          />
        </div>
      </div>
    </footer>
  );
}
