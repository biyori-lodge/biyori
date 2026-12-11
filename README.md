# biyori

**A quiet, lightweight weather & info companion for small independent lodges.**

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL%20v3-blue.svg)](./LICENSE)
[![Deploy: Cloudflare Pages](https://img.shields.io/badge/Deploy-Cloudflare%20Pages-F38020?logo=cloudflare&logoColor=white)](https://pages.cloudflare.com/)
[![Zero Build](https://img.shields.io/badge/Build-Zero%20Build%20(Static%20HTML%2FJS)-10B981)](#5-minute-deployment-cloudflare-pages)
[![Live Demo](https://img.shields.io/badge/Demo-biyori.pages.dev-0284C7)](https://biyori.pages.dev/m/demo/?lang=en)

[🇯🇵 日本語版 README はこちら (README.ja.md)](./README.ja.md)

---

## 🌐 Live Demo

Try it directly in your browser — no installation required:

| Mode | Region | Demo Link |
| :--- | :--- | :--- |
| **Front-Desk Signage (16:9)** | Japan Full-Spec (Shirakaba Highland, 1,450m) | [Open Monitor Demo](https://biyori.pages.dev/m/demo/?lang=en) / [日本語](https://biyori.pages.dev/m/demo/?lang=ja) |
| **Guest Mobile PWA** | Japan Full-Spec (Radar, Himawari, JMA Maps) | [Open JP Mobile Demo](https://biyori.pages.dev/p/demo/?lang=en) / [日本語](https://biyori.pages.dev/p/demo/?lang=ja) |
| **Guest Mobile PWA** | Global Auto-Minimal (Zermatt Valley, 1,620m) | [Open Global Demo](https://biyori.pages.dev/p/demo-global/?lang=en) |

---

## 🎥 In Action (10-Second Demos)

### Front-Desk Digital Signage — Live Radar, Himawari, Weather Maps & Instant EN/JA Toggle

https://github.com/user-attachments/assets/3d64f988-7782-405f-9460-cc91e2db7e28

### 10-Second Host Note — AI Drafts & Auto-Translation to English

https://github.com/user-attachments/assets/718287f5-ee98-44d3-a5c6-dd7c0fc40a99

---

## 📸 Screenshots

### Front-Desk Digital Signage (16:9 / No-Camera Auto-Layout)

![Front-Desk Signage Demo](docs/monitor-demo.png)

### Guest Mobile PWA & Owner Micro-Post UI

<table>
  <tr>
    <th width="33%">Japan Full-Spec (Mobile)</th>
    <th width="33%">Global Minimal (Zermatt)</th>
    <th width="33%">Owner 10-Sec Post UI</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/mobile-jp.png" alt="Japan Mobile Demo" width="260" /></td>
    <td align="center"><img src="docs/mobile-global.png" alt="Global Mobile Demo" width="260" /></td>
    <td align="center"><img src="docs/owner-demo.png" alt="Owner Post Demo" width="260" /></td>
  </tr>
</table>

---

## Why biyori?

For 25 years, I have returned to the same ski mountain every winter. Over those years, I watched two beloved family-run lodges—places that always greeted me with a warm *"welcome back"*—quietly turn off their lights for good.

Small independent lodges offer something no big chain can replace: a second home you long to return to each season. Yet behind that warmth, solo hosts carry endless daily tasks, weather questions, and language barriers.

**biyori** (*日和* — "a good day for the mountain") was built to sit quietly by the front desk of such lodges:

- **The lodge is the hero; technology stays backstage.** No ads, no user accounts, no app store installs.
- **Kind to busy hands.** Hosts can post a daily note from their phone in one tap—even on a simple smartphone—with optional automatic translation into natural English.
- **Light enough to run for years at near-zero cost.** Pure HTML/CSS/JS + Cloudflare Pages Functions & KV. No build step required.

---

## Features & Views

A single JSON file (`sites/<slug>.json`) powers all views:

| Path | Role | Highlights |
| :--- | :--- | :--- |
| **`/p/{slug}/`** | **Guest Mobile PWA** | Elevation-aware hourly & 14-day forecast, **same day last year**, live cams, offline QR code sharing, local-only 1-tap driving directions, and weak-signal local cache. |
| **`/m/{slug}/`** | **Front-Desk Widescreen Signage** | Scroll-free 16:9 display for lobby TVs or side monitors. Auto-adapts layout with or without live cams, refreshes weather every 30 min, and polls host notes every 5 min. |
| **`/owner/{slug}/?k={token}`** | **10-Second Host Note** | Bookmarkable private URL (no login form). 1-tap quick updates, voice-input friendly form, and optional AI draft suggestions. |
| **`/about/`** | **Colophon / Story** | Minimal project philosophy page linked quietly from `Powered by biyori`. |

### Automatic Regional Adaptation (Japan / Worldwide)

- **Inside Japan:** Automatically enables JMA Rain/Snow Radar (100km radius), Himawari infrared satellite loop, JMA surface weather maps (Now / +24h / +48h), official JMA weather warnings, Japanese holidays, and JARTIC road info.
- **Outside Japan:** Cleanly hides Japan-specific panels and switches automatically to local timezone (`timezone=auto`) and Southern Hemisphere snow seasons where applicable.

---

## 5-Minute Deployment (Cloudflare Pages)

No Node.js build pipeline is needed.

### 1. Fork & Connect to Cloudflare Pages

1. Fork this repository on GitHub.
2. In the Cloudflare Dashboard, go to **Workers & Pages → Create → Pages → Connect to Git** and select your forked repository.
3. Build settings:
   - **Framework preset:** `None`
   - **Build command:** *(leave empty)*
   - **Build output directory:** `/` *(or leave empty)*
4. Deploy. Once live, open `/p/demo/` (Japan demo) or `/p/demo-global/` (Worldwide demo) to verify.

### 2. Add Your Lodge (`sites/<slug>.json`)

Duplicate `sites/demo.json` (or `sites/demo-global.json`) to `sites/<your-slug>.json` and edit the fields:

```json
{
  "name": "Your Lodge Name",
  "name_en": "Your Lodge Name",
  "app_short_name": "Lodge Name",
  "area_name": "Mountain Area",
  "area_name_en": "Mountain Area",
  "elevation": 1450,
  "lat": 36.115,
  "lon": 138.245,
  "tel": "",
  "email": "",
  "homepage_url": "[https://example.com](https://example.com)",
  "note_title": "Host's Note",
  "note_title_en": "Host's Note",
  "owner_token_hash": "",
  "mobile_options": {
    "show_qr_card": true,
    "en_hide_tel": true,
    "en_show_email": false
  },
  "jma_area": {},
  "cameras": []
}
```

- **Custom PWA icons (optional):** Place square `512x512` PNGs at `sites/<slug>.png` (guests) and `sites/<slug>_owner.png` (host). Otherwise `biyori` falls back to `/icon-512.png`.
- **Custom quick-post buttons (optional):** Add a `"quick_stamps": [{"label": "❄️ Powder!", "text": "Fresh snow this morning!"}]` array (up to 4 items) to override the defaults in `/owner/{slug}/`.

### 3. Enable Host's Note (Optional — Cloudflare KV)

If you want to use `/owner/{slug}/`:

1. In Cloudflare Dashboard, create a KV namespace (e.g., `PENSION_NOTES`).
2. Go to your Pages project → **Settings → Bindings → Add → KV namespace**:
   - **Variable name:** `PENSION_NOTES`
   - **KV namespace:** select the namespace you created
3. Generate a random secret token (at least 16 characters) and compute its SHA-256 hex digest:
   ```bash
   # Example using Python
   python -c "import secrets, hashlib; t=secrets.token_urlsafe(18); print('Token:', t); print('SHA-256:', hashlib.sha256(t.encode()).hexdigest())"
   ```
4. Paste the **SHA-256 hash** into `"owner_token_hash"` in `sites/<slug>.json` and push to GitHub *(never commit the raw secret token)*.
5. Open `/owner/<slug>/?k=<your-secret-token>` on the host's smartphone and tap **Add to Home Screen**.

### 4. Optional Environment Variables (BYOK)

All AI features are **strictly optional**—biyori works cleanly without any API keys.

| Variable | Required | Description |
| :--- | :---: | :--- |
| `GEMINI_API_KEY` | No | Enables automatic Japanese→English translation of host notes and AI draft suggestions in `/owner/`. If omitted, translation is silently skipped and built-in fallback drafts are used. |
| `GEMINI_MODEL_NAME` | No | Overrides the default Gemini model (`gemini-3.5-flash-lite`). |
| `OWNER_TOKENS` | No | Optional JSON map (e.g., `{"demo":"your-token"}`) if you prefer managing host tokens via environment variables instead of `owner_token_hash` in JSON. |

*(Optional: If you hold a commercial Open-Meteo API key, you can set `"open_meteo_api_key"` inside `sites/<slug>.json`.)*

---

## Privacy & Security

- **Zero tracking:** No Google Analytics, no cookies, no user accounts.
- **On-device storage only:** A guest's saved "Next Stop / Home" destination stays strictly inside their own phone's `localStorage` and is never sent to any server.
- **Search-engine opt-out:** All lodge pages send `X-Robots-Tag: noindex, nofollow` by default so small lodges stay out of search spam.

---

## Data Credits

- Weather & Historical Archive: [Open-Meteo](https://open-meteo.com/)
- Japan Radar, Himawari Satellite, Weather Maps & Warnings: Japan Meteorological Agency (JMA)
- Japan Base Map Tiles: Geospatial Information Authority of Japan (GSI)
- Japan Holidays: [Holidays JP API](https://holidays-jp.github.io/)

---

## License & Disclaimer

Licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)** — see the [LICENSE](./LICENSE) file for details.

**Disclaimer:** This software is provided completely free and **AS-IS**, without warranty of any kind. Because this is a personal project born out of gratitude for small mountain lodges, individual installation assistance or technical support is not provided. Feel free to fork and adapt it for your favorite lodge.