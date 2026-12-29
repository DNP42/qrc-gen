# qrc-gen

> QR codes from the void. Free, no accounts, no tracking, no bullshit.

A static, single-page QR code generator with a SpectreHawk-flavored dark UI.
Encode URLs, Wi-Fi networks, or vCards. Drop in a logo or a few characters
of center text — error correction auto-bumps so the result still scans.
PNG and SVG export, all client-side.

## Features

- **3 content types** — URL/text, Wi-Fi network (WPA / WEP / open), vCard contact
- **Optional center overlay** — image upload (logo) or short text (1–6 chars)
- **Auto error-correction bump** — switches to level H whenever an overlay is on, so the QR stays scannable through ~30% occlusion
- **Style controls** — foreground/background colors, six color presets, six dot styles, three corner-square styles, two corner-dot styles, quiet-zone padding, optional two-color gradient (linear or radial), logo margin
- **PNG + SVG export** — vector output is a first-class citizen
- **Printed-sign caption** — optional text above or below the code, as plain text or a bar in a rounded frame. Five self-hosted open fonts (`public/fonts`, SIL OFL), č/š/ž supported. The SVG embeds its font, so it looks the same everywhere.
- **English + Slovenian** — `/en` and `/sl`, statically built; `/` picks one from the browser language
- **Zero backend** — no API routes, no database, no telemetry. Everything runs in the browser.

## Amazon affiliate slots

1. Open `src/config/affiliates.json`. Each item has `id`, `url`, `image`, `enabled`. Its name and note live under `affiliates.items.<id>` in every dictionary in `src/i18n/dictionaries/`.
2. Set `url` to the product link with your Associates tag: `https://www.amazon.com/dp/<ASIN>?tag=<store-id>`. Use plain links only, no Amazon scripts or iframes.
3. Set `image` to a path under `public/` (for example `/affiliates/stand.jpg`), or leave it empty.
4. Set `enabled` to `true`. Items with `enabled: false` never render.
5. The "As an Amazon Associate we earn from qualifying purchases." line shows only when at least one item is enabled.

The ranked list at `/<lang>/top` is in `src/config/top-picks.json`, with names and notes under `top.items.<id>` in each dictionary. Thumbnails in `public/affiliates/` are our own drawings: do not copy or hotlink Amazon product images.

## Stack

- Next.js 16 (App Router, Turbopack, fully static build)
- TypeScript
- Tailwind CSS v4 (CSS-first config in `globals.css`)
- [`qr-code-styling`](https://github.com/kozakdenys/qr-code-styling) — the QR engine

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
```

```bash
npm run build    # static production build
npm run start    # serve the built site
npm run lint     # ESLint
```

## Deploy

The entire app builds to static HTML/JS — drops cleanly onto Vercel,
GitHub Pages, Cloudflare Pages, or any static host.

```bash
vercel              # preview deploy
vercel --prod       # production
```

## Project shape

```
src/
  app/
    [lang]/layout.tsx → fonts, per-language metadata, <html lang>
    [lang]/page.tsx   → loads the EN or SL dictionary
    global-not-found.tsx → 404 page (EN + SL)
    fonts.ts          → Geist fonts shared by the layout and the 404 page
    globals.css       → Tailwind + design tokens
  components/
    Generator.tsx     → the single page (state + composition)
    LanguageSwitch.tsx → EN | SL links
    ContentTabs.tsx   → URL / Wi-Fi / vCard inputs
    StylePanel.tsx    → colors, dot styles, padding, overlay controls
    QRPreview.tsx     → mounts qr-code-styling, redraws on config change
    CaptionPanel.tsx / CaptionedPreview.tsx → caption controls + preview layer (layout in lib/caption.ts)
    DownloadBar.tsx   → PNG + SVG download
  i18n/               → EN/SL dictionaries, locale config, plural helper
  lib/
    qr.ts             → QRConfig + buildOptions() + textToImage()
    formatters.ts     → encodeUrl / encodeWifi / encodeVCard
```

## License

MIT.
