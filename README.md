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

1. Open `src/config/affiliates.json`. Each item has `name`, `url`, `image`, `note`, `enabled`.
2. Use plain product links: `https://www.amazon.com/dp/<ASIN>?tag=dnp0c-20`.
3. Set `image` to a path under `public/` (for example `/affiliates/stand.jpg`), or leave it empty.
4. Set `enabled` to `true`. Items with `enabled: false` never render.
5. The "As an Amazon Associate we earn from qualifying purchases." line shows only when at least one item is enabled.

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

## Print kit

`/en/print` makes files for stickers, table cards, business cards, T-shirts, hoodies, tote bags and caps. Each rule (letter height, distance to the cut, contrast, QR square size) is checked before you can save. Paper gets a CMYK PDF with bleed and an optional `CutContour` line, a 600 dpi PNG and an SVG. Clothing gets a transparent 300 dpi PNG and an SVG at real size, and no PDF: white must be printed on fabric, and in CMYK white means no ink. Rules, sizes and colours are data in `src/lib/print/templates.ts`.

Letters are outlines from [Nunito](https://github.com/googlefonts/nunito) (SIL Open Font License 1.1).

## Project shape

```
src/
  app/
    [lang]/layout.tsx → fonts, per-language metadata, <html lang>
    [lang]/page.tsx   → loads the EN or SL dictionary
    [lang]/print/     → the Print tab
    global-not-found.tsx → 404 page (EN + SL)
    fonts.ts          → Geist fonts shared by the layout and the 404 page
    globals.css       → Tailwind + design tokens
  components/
    Generator.tsx     → the single page (state + composition)
    SiteHeader.tsx    → wordmark, languages, QR code | Print tabs
    LanguageSwitch.tsx → EN | SL links
    print/            → Print tab: settings, preview, print rules, files
    ContentTabs.tsx   → URL / Wi-Fi / vCard inputs
    StylePanel.tsx    → colors, dot styles, padding, overlay controls
    QRPreview.tsx     → mounts qr-code-styling, redraws on config change
    CaptionPanel.tsx / CaptionedPreview.tsx → caption controls + preview layer (layout in lib/caption.ts)
    DownloadBar.tsx   → PNG + SVG download
  i18n/               → EN/SL dictionaries, locale config, plural helper
  lib/
    qr.ts             → QRConfig + buildOptions() + textToImage()
    formatters.ts     → encodeUrl / encodeWifi / encodeVCard
    print/            → print kit in mm: templates → build → output / mockup
```

## License

MIT.
