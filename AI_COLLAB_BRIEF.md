# AI_COLLAB_BRIEF — Station Test PWA

Shared source of truth for Codex + Claude. **Read this before editing. Append a changelog entry after every completed work item.** Do not overwrite the other agent's changes without first inspecting the working tree.

---

## 1. What this is

Offline-first static **PWA** for Tomorrowland Thailand RF/network field collection. Plain HTML/CSS/JS — **no build step, no framework, no package.json**. Open `index.html` over HTTP (or GitHub Pages) and it runs.

Two independent data sets:
- **21 Station Test points** — Pass / No Pass / N/A for VoL, VoNR, VoLTE, CSFB across 5G / 4G / 3G, plus a mandatory real-location photo and 3 Ookla screenshots per RAT.
- **26 Tower sites** (`Site.kml`) — one tower photo each. Kept deliberately separate from the 21 stations.

Rounds **R1 / R2 / R3** can be created and compared; an English **PPTX** report is exported client-side via `pptxgenjs` (CDN).

## 2. File map

| File | Role |
|------|------|
| `index.html` | App shell, sidebar nav, settings + new-round dialogs. Loads 3 CSS files **in order: styles → map → professional** (later wins). |
| `app.js` | All logic: state, rendering, IndexedDB media, PPTX export, Google sync. ~single file, terse. |
| `styles.css` | Core/desktop styles + base `@media(max-width:900px)`. |
| `map.css` | Station map + the **mobile bottom-nav** `@media(max-width:900px)` block. |
| `professional.css` | Visual tuning + extra mobile `@media` + the new **mobile-hardening** block. |
| `sw.js` | Service worker, cache-first. Bump `CACHE` const on every asset change. |
| `manifest.webmanifest` | PWA manifest. |
| `apps_script/Code.gs` | Google Apps Script Web App backend (Sheets + Drive). |
| `assets/` | `icon.svg`, `station-test-map-21.png`. |

## 3. Data storage & flow

- **Test data / results** → `localStorage` key `station-test-state-v1` (JSON `state`).
- **Photos / screenshots (blobs)** → **IndexedDB** db `station-test-media`, store `media`. Only the media **id** (a `crypto.randomUUID()`) is kept in `state`. This is why photos survive reloads and are not in localStorage.
- **Sync** → `state` + blobs are POSTed to a Google **Apps Script Web App** (`fetch` with `mode:'no-cors'`), which writes rows to the Google Sheet and uploads photos to the private Drive folder.

State keys: `${activeRound}:station:${index}` and `${activeRound}:tower:${index}`. `state.uploaded[mediaId] = timestamp` marks a photo as already uploaded (de-dupe).

## 4. Google backend config (IMPORTANT for Codex)

- **Google Sheet ID** (hardcoded default in `app.js` `defaultState()` and backfilled on load): `1yoJWwv9-KYJFLLilRZ9SkWh19TGvkt1jLfVci8IsyLE`
- **Private Drive folder ID**: `1DtzDd3UBNFGFmbhv7f-EjJqkzTA9Yjhl`
- **Apps Script Web App URL**: **SET** as default in `app.js` (deployed 2026-12-08): `https://script.google.com/macros/s/AKfycbwxeSe4CUN9jXkMJFlbfPqrwuqJ9f6Tu8m-mR9HH5P7DxjDBHeOEoEG2Wk3FCPX1xBd0A/exec`. The app can sync out of the box. If the script is re-deployed as a *new* deployment, this URL changes and must be updated in `defaultState()` + the backfill block (and users clear old localStorage or re-enter it in Settings).
- Sheet tabs created on first sync: `Station Results`, `Tower Photos`, `Photo Register`. Drive photos go to `Station_Test/<round>/<entityType>/<entityName>/`. No public links are ever created.

> **Known limitation:** `mode:'no-cors'` means the client **cannot read the Apps Script response**, so a server-side failure is invisible to the UI (the Sync button still shows success). A private "Execute as me" deployment cannot return readable CORS headers to the browser, so this is a deliberate trade-off. Don't "fix" it by making the deployment public.

## 5. Mobile notes

Mobile layout is handled across all three CSS files via `@media(max-width:900px)` (bottom tab-bar nav, sticky Finish button, single-column RAT grid, horizontal-scroll tables). `index.html` viewport uses `viewport-fit=cover` so `env(safe-area-inset-bottom)` works on notched phones. Form fields are forced to `16px` on mobile to stop iOS focus-zoom. The 3 media-query blocks overlap — when changing mobile layout, check all three and remember **professional.css wins last**.

## 6. Conventions

- HTML is built with template strings; **always run user text through `esc()`** before interpolating.
- After mutating `state`, call `save()` (persists + refreshes sync indicator).
- Keep it dependency-free. Only external script is `pptxgenjs` from CDN (also needs network for export).
- Bump `sw.js` `CACHE` version whenever any cached asset changes, or clients keep the stale copy.

---

## Changelog

### 2026-12-08 (4) — Claude (Opus 4.8): minimal theme + sync endpoint test
**Scope/decision:** Added a minimal flat theme and tested the Google backend endpoint.

**Files changed:**
- `minimal.css` (new) — loaded **last** in `index.html` (after `professional.css`), so it wins. Flattens the UI: neutral greys + one muted teal accent (`#0f766e`), no gradients, 1px borders, minimal shadows. Overrides only; the 3 existing CSS files are untouched. To revert the look, remove the `<link>` to it.
- `index.html` — link `minimal.css`.
- `sw.js` — precache `minimal.css`; `CACHE` v8 → v9.

**Sync test (IMPORTANT, unresolved):** POSTed a test payload to the deployed `/exec` with `curl` → **HTTP 401** + Google Drive "cannot open file" page. The Web App is deployed with access **"Only myself"**, so the PWA on field devices **cannot write** to Sheet/Drive, and because the client uses `mode:'no-cors'` the failure is **silent** (Sync button still looks successful). **Fix:** re-deploy the Apps Script Web App with **Who has access: Anyone** (New version). The script still runs as the owner and never sets public permissions, so the Drive folder/files stay private — only the endpoint becomes callable without a Google login. After the user redeploys, re-run the curl test; a working deploy returns `200 {"ok":true}` and a row appears in the sheet.

### 2026-12-08 (3) — Claude (Opus 4.8): real site data for the 26-site photo register
**Scope/decision:** User clarified the two jobs are distinct — **26 = installation sites (team photographs the towers)**, **21 = Stationary test points**. Loaded real site data from `Tomorrow LAND Config.xlsx` (SiteData sheet) into the 26-site register. 21 stations untouched.

**Files changed:**
- `app.js` — `SITES` rebuilt as 26 real installation sites, ordered TL01–TL25 + Hall. New format **`[SiteID, lon, lat, nameEng]`** (was `[name, lon, lat]`; the 4th element is additive so old 3-way destructures still work). 22 sites have real coords/names from the config; **TL06M, TL07M, TL17M, TL18M are not in the config file → coords `null`** and render as "รอพิกัด".
  - `sites()` table now has a **ชื่อ** column and guards null coords.
  - `exportPptx` tower slide: added name column, guards null coords, updated caption ("ไซต์ติดตั้ง 26 จุด … แยกจากจุด Stationary 21 จุด").
  - `syncGoogle` upsertTower now sends `siteNameEng`.
- `apps_script/Code.gs` — `Tower Photos` sheet: `KML Site` → `Site ID` + new `Site Name` column.
- `sw.js` — `CACHE` v7 → v8.

**Validation:** `node --check` passes; 26 SITES rows confirmed.

**Limitations / open items:**
- **Need coords for TL06M, TL07M, TL17M, TL18M** (absent from the config export) — user to supply.
- SITES order changed, and tower records are keyed by array index (`${round}:tower:${i}`). No field data exists yet, so no migration needed; if any tower photos were already captured they would re-map — re-capture after this change.

### 2026-12-08 (2) — Claude (Opus 4.8): Thai UI localization + live Apps Script URL
**Scope/decision:** Translated all on-screen UI to Thai and wired the deployed Apps Script URL so sync works out of the box.

**Files changed:**
- `app.js` — translated to Thai: `stations`, `stationMap`, `stationDetail`, `ratSection`, `fileBox`, `sites`, `compare`, `compareTable`, `report`, all `setTitle()` calls, `alert()`s, `postGoogle` error, and the Sync button states (`กำลังซิงก์…` / `ส่งซิงก์แล้ว` / `ซิงก์ Google`).
  - **Important:** stored result values stay the raw strings `'Pass' | 'No Pass' | 'N/A'` (`data-value`); only the visible button label is Thai via the `LBL` map in `ratSection`. Do not translate the stored values — stats/compare logic matches on them.
  - Station/Site proper names (West Entrance, site.1 …) kept as-is (field identifiers).
  - Default `settings.scriptUrl` set to the deployed `/exec` URL + backfilled on load.
- `sw.js` — `CACHE` bumped `v5 → v6`.

**Validation:** `node --check` passes on `app.js` + `sw.js`. Not run live (localhost server blocked by environment).

**PPTX:** the exported deck is now **Thai** too (`exportPptx`): all titles, table headers, labels and notes translated; font switched `Aptos → Tahoma` (both `addText` and every `addTable`) so Thai glyphs render in PowerPoint. Stored `Pass/No Pass/N/A` conventions are still shown literally in the "นิยามสถานะ" legend. Station/site proper names kept as-is.

---

### 2026-12-08 — Claude (Opus 4.8): bug fixes, mobile hardening, backend wiring
**Scope/decision:** Fixed correctness bugs, hardened mobile, wired the target Google Sheet, made sync de-dupe idempotent (client + server). No framework/architecture change.

**Files changed:**
- `app.js`
  - Dashboard "รูป Station x/21" count was computed with the active-round key regardless of each record's real round → over-counted across rounds. Now reuses the correctly round-scoped `resultStats().complete`.
  - Added `state.uploaded` map + backfill of missing `state` fields on load (old localStorage safe).
  - `uploadMedia()` now skips any `mediaId` already in `state.uploaded`, sends `mediaId` to the backend, and marks it uploaded → re-sync no longer re-uploads / duplicates photos.
  - Default `settings.sheetId` set to the project Sheet `1yoJWwv9-…IsyLE`; folder id backfilled.
- `apps_script/Code.gs` — `Photo Register` now has a leading `Media ID` column; `uploadPhoto_` checks it and skips a duplicate `mediaId` (server-side idempotency even if client flag is lost).
- `sw.js` — `activate` now deletes old caches; `CACHE` bumped `v4 → v5`.
- `index.html` — viewport `viewport-fit=cover`.
- `professional.css` — added mobile-hardening block (`touch-action:manipulation`, 16px form fields on mobile, safe-area-aware sticky Finish button, non-interactive map image so taps hit pins).

**Validation:** `node --check` passes on `app.js` and `sw.js`. Rendered as a static snapshot in the preview pane (title/layout OK). A live localhost server run was **blocked by the environment**, so service-worker/offline behaviour and the full interactive flow were **not** exercised end-to-end this session. Google sync not tested (needs a deployed Apps Script URL).

**Limitations / not done:**
- No live/offline runtime test; no real Google sync test (no Apps Script Web App URL configured).
- `no-cors` sync still cannot surface server errors (by design — see §4).
- The 3 overlapping mobile media queries were not consolidated (left as-is to avoid regressions).

**Next open items:**
1. User deploys `apps_script/Code.gs` and pastes the `/exec` URL in Settings, then do one real end-to-end sync and confirm rows/photos land in the Sheet + Drive folder.
2. Run the app on a real phone (or localhost) to verify offline install + bottom-nav + photo capture.
3. Consider consolidating the 3 mobile `@media` blocks into one place.
4. Consider a "re-upload / force sync" affordance given `no-cors` can't confirm success.
