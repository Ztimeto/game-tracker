"use client";

import { useCallback, useEffect, useState } from "react";
import { TriangleAlert } from "lucide-react";
import BacklogTab from "./BacklogTab";
import DealsTab from "./DealsTab";
import Footer from "./Footer";
import Header, { type MainTab } from "./Header";
import ItemSheet, { type NewItemInput } from "./ItemSheet";
import Toast, { type ToastData } from "./Toast";
import WishlistTab from "./WishlistTab";
import {
  dealToItem,
  sameTitle,
  uid,
  type BacklogItem,
  type BacklogStatus,
  type DealItem,
} from "@/lib/games";
import { fill, translations, type Language } from "@/lib/i18n";
import {
  STORAGE_KEYS,
  buildBackup,
  isLanguage,
  isTheme,
  mergeItems,
  parseBackup,
  readStoredItems,
  type Theme,
} from "@/lib/storage";

type SheetState = { mode: "add" } | { mode: "edit"; id: string };

export default function GameTracker() {
  const [lang, setLang] = useState<Language>("id");
  const [theme, setTheme] = useState<Theme>("dark");
  const [tab, setTab] = useState<MainTab>("deals");
  const [items, setItems] = useState<BacklogItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [storageFailed, setStorageFailed] = useState(false);
  const [searchSignal, setSearchSignal] = useState<{
    title: string;
    targetPrice?: number;
    at: number;
  } | null>(null);

  const t = translations[lang];

  // Local storage is only read after mount so server and client markup match.
  useEffect(() => {
    try {
      const storedLang = localStorage.getItem(STORAGE_KEYS.lang);
      const storedTheme = localStorage.getItem(STORAGE_KEYS.theme);
      const storedItems = localStorage.getItem(STORAGE_KEYS.items);
      if (isLanguage(storedLang)) setLang(storedLang);
      if (isTheme(storedTheme)) setTheme(storedTheme);
      setItems(readStoredItems(storedItems, uid));
    } catch {
      // Storage can be blocked (private mode, sandboxed iframe). The app still works in memory.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.items, JSON.stringify(items));
      setStorageFailed(false);
    } catch {
      // Quota or blocked storage: tell the user instead of losing data silently.
      setStorageFailed(true);
    }
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.lang, lang);
    } catch {
      // Ignore blocked storage.
    }
  }, [lang, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // Ignore blocked storage.
    }
  }, [theme, hydrated]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (!toast) return;
    const duration = toast.error ? 4500 : toast.undo ? 5000 : 2800;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, duration);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notify = useCallback((text: string, options?: { undo?: () => void; error?: boolean }) => {
    setToast({ id: Date.now() + Math.random(), text, ...options });
  }, []);

  const closeSheet = useCallback(() => setSheet(null), []);

  const changeTab = useCallback((next: MainTab) => {
    setTab(next);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const removeItem = useCallback(
    (id: string) => {
      const target = items.find((item) => item.id === id);
      if (!target) return;
      setItems((prev) => prev.filter((item) => item.id !== id));
      notify(fill(t.toastRemoved, { title: target.title }), {
        undo: () => setItems((prev) => (prev.some((item) => item.id === target.id) ? prev : [target, ...prev])),
      });
    },
    [items, notify, t],
  );

  const toggleDeal = useCallback(
    (deal: DealItem, where: "backlog" | "wishlist") => {
      const existing = items.find(
        (item) =>
          (where === "wishlist" ? item.status === "wishlist" : item.status !== "wishlist") &&
          (item.dealID === deal.dealID || sameTitle(item.title, deal.title)),
      );
      if (existing) {
        removeItem(existing.id);
        return;
      }
      const item = dealToItem(deal, where === "wishlist" ? "wishlist" : "on_hold");
      setItems((prev) => [item, ...prev]);
      notify(fill(where === "wishlist" ? t.toastAddedWishlist : t.toastAddedBacklog, { title: deal.title }), {
        undo: () => setItems((prev) => prev.filter((entry) => entry.id !== item.id)),
      });
    },
    [items, notify, removeItem, t],
  );

  const changeStatus = useCallback(
    (id: string, status: BacklogStatus) => {
      const previous = items.find((item) => item.id === id)?.status;
      if (previous === undefined || previous === status) return;
      setItems((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
      notify(t.toastSaved, {
        undo: () =>
          setItems((prev) => prev.map((item) => (item.id === id ? { ...item, status: previous } : item))),
      });
    },
    [items, notify, t],
  );

  const changeRating = useCallback(
    (id: string, rating: number) => {
      const previous = items.find((item) => item.id === id)?.rating;
      if (previous === undefined || previous === rating) return;
      setItems((prev) => prev.map((item) => (item.id === id ? { ...item, rating } : item)));
      notify(t.toastSaved, {
        undo: () =>
          setItems((prev) => prev.map((item) => (item.id === id ? { ...item, rating: previous } : item))),
      });
    },
    [items, notify, t],
  );

  const openEdit = useCallback((item: BacklogItem) => setSheet({ mode: "edit", id: item.id }), []);

  const createItem = useCallback(
    (input: NewItemInput) => {
      const item: BacklogItem = {
        id: uid(),
        title: input.title,
        thumb: input.thumb,
        status: input.status,
        rating: input.rating,
        notes: input.notes,
        addedAt: Date.now(),
        ...(input.targetPrice !== undefined ? { targetPrice: input.targetPrice } : {}),
      };
      setItems((prev) => [item, ...prev]);
      setSheet(null);
      notify(fill(t.toastManualAdded, { title: item.title }));
    },
    [notify, t],
  );

  const updateItem = useCallback(
    (id: string, patch: Partial<BacklogItem>) => {
      setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
      setSheet(null);
      notify(t.toastSaved);
    },
    [notify, t],
  );

  const deleteFromSheet = useCallback(
    (item: BacklogItem) => {
      removeItem(item.id);
      setSheet(null);
    },
    [removeItem],
  );

  const checkDealsFor = useCallback((title: string, targetPrice?: number) => {
    setSearchSignal({
      title,
      ...(typeof targetPrice === "number" ? { targetPrice } : {}),
      at: Date.now(),
    });
    setTab("deals");
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const handleExport = useCallback(() => {
    const blob = new Blob([buildBackup(items)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `backlog-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify(fill(t.exportedToast, { n: items.length }));
  }, [items, notify, t]);

  const handleImport = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const incoming = parseBackup(text, uid);
        if (incoming.length === 0) {
          notify(t.importEmpty, { error: true });
          return;
        }
        const merged = mergeItems(items, incoming);
        if (merged.length === items.length) {
          notify(t.importNoneNew);
          return;
        }
        setItems(merged);
        notify(fill(t.importedToast, { n: merged.length - items.length }));
      } catch {
        notify(t.importFailed, { error: true });
      }
    },
    [items, notify, t],
  );

  const sheetItem = sheet?.mode === "edit" ? items.find((item) => item.id === sheet.id) ?? null : null;
  const sheetOpen = sheet !== null && (sheet.mode === "add" || sheetItem !== null);

  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <div aria-hidden="true" className="ambient pointer-events-none fixed inset-0 -z-10" />

      <Header
        lang={lang}
        t={t}
        tab={tab}
        onTabChange={changeTab}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
        onLangChange={setLang}
      />

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 pt-7 sm:px-6 sm:pt-10">
        {storageFailed ? (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-2xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm leading-relaxed text-ink"
          >
            <TriangleAlert size={18} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0 text-bad" />
            <p>{t.storageError}</p>
          </div>
        ) : null}

        <div hidden={tab !== "deals"}>
          <DealsTab lang={lang} t={t} items={items} onToggleDeal={toggleDeal} searchSignal={searchSignal} />
        </div>
        <div hidden={tab !== "backlog"}>
          <BacklogTab
            lang={lang}
            t={t}
            items={items}
            onAddManual={() => setSheet({ mode: "add" })}
            onChangeStatus={changeStatus}
            onChangeRating={changeRating}
            onEdit={openEdit}
            onRemove={removeItem}
            onBrowseDeals={() => changeTab("deals")}
          />
        </div>
        <div hidden={tab !== "wishlist"}>
          <WishlistTab
            t={t}
            items={items}
            onEdit={openEdit}
            onRemove={removeItem}
            onCheckDeals={checkDealsFor}
            onBrowseDeals={() => changeTab("deals")}
          />
        </div>
      </main>

      <Footer t={t} onExport={handleExport} onImport={handleImport} />

      {sheetOpen ? (
        <ItemSheet
          key={sheet?.mode === "edit" ? sheet.id : "add"}
          item={sheetItem}
          lang={lang}
          t={t}
          onClose={closeSheet}
          onCreate={createItem}
          onUpdate={updateItem}
          onDelete={deleteFromSheet}
        />
      ) : null}

      {toast ? (
        <Toast toast={toast} t={t} onDismiss={() => setToast(null)} top={sheetOpen} />
      ) : null}
    </div>
  );
}
