# Backlog — Game Backlog & Deal Tracker

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)

A personal game companion built with Next.js: catch live discounts, keep a shelf of what you are playing (and what you dropped), and watch wishlist titles against a target price.

> Track what you're playing. Catch what's on sale.

## Features

**Deals**

- Live discounts from the CheapShark API, refreshed every 30 minutes.
- Search by title, filter by store (Steam, Epic Games Store, GOG, Fanatical, Uplay, Gamesplanet, and more), and set a maximum price in USD.
- Sort by **Best deal**, **Lowest price**, **Biggest cut**, or **Newest drops**.
- Paginated results (24 per page) with one card per game; when a title is listed in several stores, only the best-ranked row is kept.
- Add any deal to your Backlog or Wishlist in one click, or open the offer on the store.
- Clear loading, empty, and offline states with a retry action.

**Backlog**

- Add games by hand (consoles, mobile, or anything missing from the deals feed) with title, cover URL, status, rating, and notes.
- Track each game as **Playing**, **Completed**, **On Hold**, or **Dropped**; rate it from 1 to 5 stars (tap the same star again to clear it); keep notes about progress or that boss you are stuck on.
- Summary counters (total, playing, completed) and a status filter.
- Detail sheet for editing every field. Removing an item is immediate and offers an undo toast.

**Wishlist**

- Save deals or add titles manually with an optional **target price** in USD.
- Each card shows the price when the game was saved, whether it was at or below your target, and links back to the store when it came from a CheapShark deal.
- **Check deals** opens the Deals tab with the title searched and a target bar that compares the cheapest current offer with your target.

**Experience**

- Dark and light themes; the saved theme is applied before first paint.
- Indonesian and English interface.
- JSON export and import for backups. Imports accept a full backup file or a bare array, are validated and sanitized, and merge by ID without creating duplicates.
- Toast notifications with undo, a warning banner if the browser refuses to persist data, and a responsive, accessible layout.

## Public APIs

Deal and store data comes from the free [CheapShark API](https://www.cheapshark.com/api) (`https://www.cheapshark.com/api/1.0`). The app proxies every request through Next.js Route Handlers, normalizes the responses, and caches upstream calls for 30 minutes.

| App route | CheapShark endpoint | Purpose | Response |
| --- | --- | --- | --- |
| `GET /api/deals` | `GET /deals` | Discounted games (`onSale=1`), 24 per page | `{ deals, offline, hasMore }` |
| `GET /api/stores` | `GET /stores` | Store ID to store name map | `{ stores, offline }` |

`/api/deals` query parameters:

| Parameter | Notes |
| --- | --- |
| `title` | Optional title search, trimmed to 100 characters |
| `storeID` | Optional numeric CheapShark store ID |
| `upperPrice` | Optional max price in USD, clamped to `0.01–500` |
| `sortBy` | One of `DealRating` (default), `Price`, `Savings`, or `Recent` |
| `pageNumber` | Optional positive page number, capped at `50` |

- Both routes return `offline: true` with empty data when CheapShark is unreachable, so the interface shows a retry state instead of failing.
- Deal links open `https://www.cheapshark.com/redirect?dealID={dealID}`.
- Optional environment variable: `CHEAPSHARK_USER_AGENT` overrides the `User-Agent` header sent to CheapShark. No API key is required.

## Tech Stack

- [Next.js 16](https://nextjs.org) (App Router, Route Handlers, `next/font`)
- [React 19](https://react.dev) and [TypeScript 5](https://www.typescriptlang.org)
- [Tailwind CSS 4](https://tailwindcss.com)
- [Lucide](https://lucide.dev) icons
- `localStorage` for persistence

## Quick Start

Requires Node.js 20.9 or newer (the minimum for Next.js 16) and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No environment variables or API keys are needed; `CHEAPSHARK_USER_AGENT` is optional.

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |

## Folder Structure

```text
game-tracker/
├─ src/
│  ├─ app/
│  │  ├─ api/
│  │  │  ├─ deals/route.ts      # CheapShark deals proxy
│  │  │  └─ stores/route.ts     # CheapShark store directory proxy
│  │  ├─ globals.css            # Tailwind import, theme tokens, components
│  │  ├─ layout.tsx             # Metadata, font, pre-paint theme script
│  │  └─ page.tsx               # Renders <GameTracker />
│  ├─ components/
│  │  ├─ GameTracker.tsx        # App state, persistence, tabs, backup
│  │  ├─ DealsTab.tsx / DealCard.tsx
│  │  ├─ BacklogTab.tsx / BacklogCard.tsx
│  │  ├─ WishlistTab.tsx
│  │  ├─ ItemSheet.tsx          # Add/edit detail sheet
│  │  ├─ Header.tsx / Footer.tsx
│  │  └─ Cover.tsx, StarRating.tsx, StatusSelect.tsx, Toast.tsx, SegmentedControl.tsx
│  └─ lib/
│     ├─ games.ts               # Types, CheapShark client, formatters
│     ├─ storage.ts             # Storage keys, validation, backup/merge helpers
│     └─ i18n.ts                # Indonesian and English dictionaries
├─ next.config.ts
├─ package.json
└─ ...
```

## Data and `localStorage`

Backlog is a client-side app with no database, accounts, or sync server. Backlog items, wishlist entries, and preferences live in the browser's `localStorage` under three keys.

| Key | Contents |
| --- | --- |
| `backlog.items.v1` | JSON array of backlog and wishlist items: `id`, `title`, `thumb`, `status`, `rating`, `notes`, `addedAt`, plus optional `targetPrice`, `storeName`, `salePrice`, and `dealID` |
| `backlog.lang` | Interface language (`id` or `en`) |
| `backlog.theme` | `dark` or `light` |

Notes:

- Data is scoped to the current browser profile and device; it is not synchronized between devices.
- Stored items are sanitized on read: titles are trimmed to 200 characters, ratings clamped to `0–5`, notes capped at 4000 characters, and cover URLs limited to `http(s)`.
- If `localStorage` is blocked or full, the app continues in memory for the session, shows a warning banner, and reminds you to export a backup.
- Clearing site data erases your collection. Use **Export JSON** in the footer regularly. **Import JSON** accepts a full backup file or a bare array, merges items by `id`, and skips duplicates.

## Credits

Deal data and store metadata are provided by [CheapShark](https://www.cheapshark.com). Prices and availability belong to the respective stores.
