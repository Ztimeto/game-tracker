"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Trash2, X } from "lucide-react";
import SegmentedControl, { type SegmentOption } from "./SegmentedControl";
import StarRating from "./StarRating";
import StatusSelect from "./StatusSelect";
import type { BacklogItem, BacklogStatus } from "@/lib/games";
import { fill, type Dictionary, type Language } from "@/lib/i18n";

type Destination = "collection" | "wishlist";

export interface NewItemInput {
  title: string;
  thumb: string;
  status: BacklogStatus;
  rating: number;
  notes: string;
  targetPrice?: number;
}

interface ItemSheetProps {
  item: BacklogItem | null;
  lang: Language;
  t: Dictionary;
  onClose: () => void;
  onCreate: (input: NewItemInput) => void;
  onUpdate: (id: string, patch: Partial<BacklogItem>) => void;
  onDelete: (item: BacklogItem) => void;
}

interface FormErrors {
  title?: string;
  cover?: string;
  target?: string;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const targetToInput = (item: BacklogItem | null) =>
  item?.targetPrice !== undefined ? String(item.targetPrice) : "";

export default function ItemSheet({ item, lang, t, onClose, onCreate, onUpdate, onDelete }: ItemSheetProps) {
  const isEdit = item !== null;
  const initialStatus: BacklogStatus = item && item.status !== "wishlist" ? item.status : "on_hold";

  const [title, setTitle] = useState(item?.title ?? "");
  const [cover, setCover] = useState(item?.thumb ?? "");
  const [where, setWhere] = useState<Destination>("collection");
  const [status, setStatus] = useState<BacklogStatus>(initialStatus);
  const [rating, setRating] = useState(item?.rating ?? 0);
  const [notes, setNotes] = useState(item?.notes ?? "");
  const [targetInput, setTargetInput] = useState(() => targetToInput(item));
  const [errors, setErrors] = useState<FormErrors>({});

  const panelRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);
  const targetRef = useRef<HTMLInputElement>(null);

  const isWishlist = isEdit ? item.status === "wishlist" : where === "wishlist";

  const dirty = isEdit
    ? title !== (item?.title ?? "") ||
      cover !== (item?.thumb ?? "") ||
      notes !== (item?.notes ?? "") ||
      (isWishlist
        ? targetInput !== targetToInput(item)
        : rating !== (item?.rating ?? 0) || status !== initialStatus)
    : title !== "" ||
      cover !== "" ||
      notes !== "" ||
      rating !== 0 ||
      targetInput !== "" ||
      where !== "collection" ||
      status !== initialStatus;

  const requestClose = () => {
    if (dirty && !window.confirm(t.discardConfirm)) return;
    onClose();
  };
  const closeRef = useRef(requestClose);
  useEffect(() => {
    closeRef.current = requestClose;
  });

  // Focus moves into the dialog, stays trapped, and returns to the trigger on close.
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    titleRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    const previousOverflow = document.body.style.overflow;
    const previousPadding = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPadding;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  const trapTab = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const root = panelRef.current;
    if (!root) return;
    const focusable = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (el) => el.getClientRects().length > 0,
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey) {
      if (active === first || !root.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !root.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  };

  const destinationOptions: SegmentOption<Destination>[] = [
    { value: "collection", label: t.whereCollection },
    { value: "wishlist", label: t.whereWishlist },
  ];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    const cleanTitle = title.trim();
    const cleanCover = cover.trim();

    if (!cleanTitle) nextErrors.title = t.errorTitleRequired;
    if (cleanCover && !/^https?:\/\/\S+$/i.test(cleanCover)) nextErrors.cover = t.errorCoverUrl;

    let targetPrice: number | undefined;
    if (isWishlist && targetInput.trim() !== "") {
      const parsed = Number(targetInput.replace(",", "."));
      if (!Number.isFinite(parsed) || parsed < 0) nextErrors.target = t.errorTargetPrice;
      else targetPrice = Math.round(parsed * 100) / 100;
    }

    setErrors(nextErrors);
    if (nextErrors.title) {
      titleRef.current?.focus();
      return;
    }
    if (nextErrors.cover) {
      coverRef.current?.focus();
      return;
    }
    if (nextErrors.target) {
      targetRef.current?.focus();
      return;
    }

    const cleanNotes = notes.trim();

    if (item) {
      if (isWishlist) {
        onUpdate(item.id, { title: cleanTitle, thumb: cleanCover, notes: cleanNotes, rating: 0, targetPrice });
      } else {
        onUpdate(item.id, { title: cleanTitle, thumb: cleanCover, notes: cleanNotes, rating, status });
      }
      return;
    }

    onCreate({
      title: cleanTitle,
      thumb: cleanCover,
      status: isWishlist ? "wishlist" : status,
      rating: isWishlist ? 0 : rating,
      notes: cleanNotes,
      targetPrice: isWishlist ? targetPrice : undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div
        aria-hidden="true"
        onClick={requestClose}
        className="animate-fade-in absolute inset-0 bg-black/55 backdrop-blur-md"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-heading"
        onKeyDown={trapTab}
        className="animate-sheet-in relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-2xl sm:max-w-lg sm:rounded-3xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 id="sheet-heading" className="text-[17px] font-semibold tracking-tight">
            {isEdit ? t.editSheetTitle : t.addSheetTitle}
          </h2>
          <button type="button" className="icon-btn" onClick={requestClose} aria-label={t.close} title={t.close}>
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
            <div>
              <label htmlFor="sheet-game-title" className="label">
                {t.fieldTitle}
              </label>
              <input
                ref={titleRef}
                id="sheet-game-title"
                type="text"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
                }}
                placeholder={t.fieldTitlePlaceholder}
                maxLength={160}
                autoComplete="off"
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? "sheet-title-error" : undefined}
                className="field"
              />
              {errors.title ? (
                <p id="sheet-title-error" role="alert" className="mt-1.5 text-xs font-medium text-bad">
                  {errors.title}
                </p>
              ) : null}
            </div>

            {!isEdit ? (
              <div>
                <span className="label">{t.fieldWhere}</span>
                <SegmentedControl
                  options={destinationOptions}
                  value={where}
                  onChange={setWhere}
                  label={t.fieldWhere}
                  className="w-full"
                />
              </div>
            ) : null}

            {!isWishlist ? (
              <div>
                <span className="label">{t.fieldStatus}</span>
                <StatusSelect
                  value={status}
                  onChange={setStatus}
                  lang={lang}
                  t={t}
                  ariaLabel={t.fieldStatus}
                  className="w-full"
                />
              </div>
            ) : null}

            {isWishlist ? (
              <div>
                <label htmlFor="sheet-game-target" className="label">
                  {t.fieldTarget}
                </label>
                <span className="relative block">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted"
                  >
                    $
                  </span>
                  <input
                    ref={targetRef}
                    id="sheet-game-target"
                    type="text"
                    inputMode="decimal"
                    value={targetInput}
                    onChange={(event) => {
                      setTargetInput(event.target.value.replace(/[^\d.,]/g, "").slice(0, 9));
                      if (errors.target) setErrors((prev) => ({ ...prev, target: undefined }));
                    }}
                    placeholder={t.fieldTargetPlaceholder}
                    aria-invalid={Boolean(errors.target)}
                    aria-describedby={errors.target ? "sheet-target-error" : "sheet-target-hint"}
                    className="field pl-8 tabular-nums"
                  />
                </span>
                {errors.target ? (
                  <p id="sheet-target-error" role="alert" className="mt-1.5 text-xs font-medium text-bad">
                    {errors.target}
                  </p>
                ) : (
                  <p id="sheet-target-hint" className="mt-1.5 text-xs text-faint">
                    {t.fieldTargetHint}
                  </p>
                )}
              </div>
            ) : (
              <div>
                <span className="label">{t.fieldRating}</span>
                <StarRating value={rating} onChange={setRating} t={t} />
              </div>
            )}

            <div>
              <label htmlFor="sheet-game-notes" className="label">
                {t.fieldNotes}
              </label>
              <textarea
                id="sheet-game-notes"
                rows={4}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder={t.fieldNotesPlaceholder}
                maxLength={4000}
                className="field resize-none"
              />
            </div>

            <div>
              <label htmlFor="sheet-game-cover" className="label">
                {t.fieldCover}
              </label>
              <input
                ref={coverRef}
                id="sheet-game-cover"
                type="url"
                inputMode="url"
                value={cover}
                onChange={(event) => {
                  setCover(event.target.value);
                  if (errors.cover) setErrors((prev) => ({ ...prev, cover: undefined }));
                }}
                placeholder={t.fieldCoverPlaceholder}
                autoComplete="off"
                aria-invalid={Boolean(errors.cover)}
                aria-describedby={errors.cover ? "sheet-cover-error" : "sheet-cover-hint"}
                className="field"
              />
              {errors.cover ? (
                <p id="sheet-cover-error" role="alert" className="mt-1.5 text-xs font-medium text-bad">
                  {errors.cover}
                </p>
              ) : (
                <p id="sheet-cover-hint" className="mt-1.5 text-xs text-faint">
                  {t.fieldCoverHint}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-line px-5 py-4">
            {item ? (
              <button
                type="button"
                className="icon-btn text-bad"
                onClick={() => onDelete(item)}
                aria-label={fill(t.removeItemAria, { title: item.title })}
                title={t.deleteItem}
              >
                <Trash2 size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            ) : null}
            <button type="button" className="btn-secondary flex-1" onClick={requestClose}>
              {t.cancel}
            </button>
            <button type="submit" className="btn-primary flex-1">
              {isEdit ? t.saveChanges : t.saveItem}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
