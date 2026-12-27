"use client";

import { Gamepad2, Moon, Sun } from "lucide-react";
import SegmentedControl, { type SegmentOption } from "./SegmentedControl";
import type { Dictionary, Language } from "@/lib/i18n";
import type { Theme } from "@/lib/storage";

export type MainTab = "deals" | "backlog" | "wishlist";

const LANGUAGE_OPTIONS: SegmentOption<Language>[] = [
  { value: "id", label: "ID" },
  { value: "en", label: "EN" },
];

interface HeaderProps {
  lang: Language;
  t: Dictionary;
  tab: MainTab;
  onTabChange: (tab: MainTab) => void;
  theme: Theme;
  onToggleTheme: () => void;
  onLangChange: (lang: Language) => void;
}

export default function Header({
  lang,
  t,
  tab,
  onTabChange,
  theme,
  onToggleTheme,
  onLangChange,
}: HeaderProps) {
  const tabOptions: SegmentOption<MainTab>[] = [
    { value: "deals", label: t.tabDeals },
    { value: "backlog", label: t.tabBacklog },
    { value: "wishlist", label: t.tabWishlist },
  ];
  const themeLabel = theme === "dark" ? t.themeToLight : t.themeToDark;

  return (
    <header className="z-40 border-b border-line bg-canvas/95 backdrop-blur-md sm:sticky sm:top-0">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-3 px-4 py-3 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl"
            style={{
              background: "linear-gradient(135deg, var(--accent), var(--violet))",
              color: "var(--accent-ink)",
            }}
          >
            <Gamepad2 size={21} strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <p className="text-[17px] font-semibold leading-none tracking-tight">{t.brand}</p>
            <p className="mt-1 hidden text-xs leading-tight text-muted sm:block">{t.tagline}</p>
          </div>
        </div>

        <div className="order-3 w-full lg:order-none lg:w-[368px] lg:justify-self-center">
          <SegmentedControl options={tabOptions} value={tab} onChange={onTabChange} label={t.navLabel} />
        </div>

        <div className="ml-auto flex items-center gap-2 lg:ml-0 lg:justify-self-end">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={themeLabel}
            title={themeLabel}
          >
            {theme === "dark" ? (
              <Sun size={18} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Moon size={18} strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
          <SegmentedControl
            options={LANGUAGE_OPTIONS}
            value={lang}
            onChange={onLangChange}
            label={t.languageLabel}
            className="w-[96px]"
          />
        </div>
      </div>
    </header>
  );
}
