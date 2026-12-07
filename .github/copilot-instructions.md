## Rewards Helper — Copilot instructions

This file gives concise, actionable guidance for AI coding agents working on the Rewards Helper Chrome extension (Manifest V3).

Keep edits minimal and focused: the extension is pure Vanilla JS/HTML/CSS with zero external dependencies and is centralized around a single service-worker background script (`background.js`), a popup (`popup.*`), and an options/settings page (`options.*`).

- Project shape / important files
  - `manifest.json` — Manifest V3; background runs as `service_worker: background.js`; uses PNG icons (`icons/icon16.png`, `icons/icon48.png`, `icons/icon128.png`), least-privilege `"permissions": ["storage"]` (no `"tabs"`, no `"alarms"`), and strictly scoped `"host_permissions"` for `https://rewards.bing.com/*` plus the 5 official RSS feeds (`trends.google.com`, `news.google.com`, `vnexpress.net`, `tuoitre.vn`, `dantri.com.vn`).
  - `background.js` — Core orchestrator. Handles daily trending RSS fetching/parsing/caching (`NEWS_SOURCES`, `parseRssTitles`, `normalizeHeadlineToQuery`, `getTrendingNewsTopics`), seeding 20 default sample custom topics (`DEFAULT_CUSTOM_TOPICS`, `ensureDefaultCustomTopicsSeeded`), memoized loading/validation of `topics.json` (`ensureTopicsLoaded`), sanitizing settings (`getSettings`), fetching/parsing Desktop search progress (`fetchRewardsDesktopStatus` / `parseRewardsDesktopStatus` via `https://rewards.bing.com/api/getuserinfo?type=1`), selecting/shuffling unseen topics (`selectSearchTopics` using Fisher-Yates and null-prototype / `Object.hasOwn` lookups), building Bing URLs (`buildBingUrl`), sequentially updating a single tab (`runSearchSession` with `active: !runInBackground`, optional `autoCloseTab` via `chrome.tabs.remove`, `waitForTabComplete(tabId, timeoutMs)` via `chrome.tabs.onUpdated`, `abortableSleep`, and temporary per-session `chrome.tabs.onRemoved` cleanup in `finally`), MV3 `chrome.storage.session` reconciliation (`sessionState`), runtime message validation (`sender.id === chrome.runtime.id`), and status broadcasts.
  - `topics.json` — Canonical fallback search-topic pool when trending topics and `customTopics` are unavailable or empty. `background.js` fetches it with `chrome.runtime.getURL('topics.json')`.
  - `popup.html` / `popup.js` — All-in-one 3-tab Dark Slate & Emerald Teal mini-app (`by duyaivy`) with tabs `Điều khiển`, `Tùy chọn`, and `Tin hot & Chủ đề`, plus a `Dashboard ↗` button (`#optionsBtn` calling `chrome.runtime.openOptionsPage()`). Handles Microsoft Rewards Desktop progress (`getRewardsStatus`), `startRemainingDesktop`, `startOpeningTabs`, `stopOpeningTabs`, inline settings/trending/custom-topics persistence (with strict positive integer bounds and `chrome.runtime.lastError` checks), status polling (`getStatus` + `{ type: 'status' }` broadcasts), null/object response guards, and `pagehide` cleanup (zero `innerHTML`).
  - `options.html` / `options.js` — Full-height left-sidebar Dark Slate & Emerald Teal Dashboard (`by duyaivy`) with three logical modules: `UI`, `Storage`, `App`. `UI.renderLogs` and `UI.renderTrendingPreview` use DOM creation + `textContent` strictly (never `innerHTML`), `UI.populateSettings` validates `delayMode` against an allowlist without selector interpolation, `Storage` rejects on `chrome.runtime.lastError`, and `App` manages `useTrendingTopics` + `trendingSources`, seeds/restores the 20 default custom topics (`customTopicsSeeded`), updates the live topic count badge, enforces integer bounds (`tabsToOpen`: `1`–`100`, `fixedDelaySeconds`: `1`–`25`), boolean defaults (`runInBackground: true`, `autoCloseTab: true`, `useTrendingTopics: true`), and `.txt` upload limits (`1 MB`, `5000` topics).

- Key runtime patterns (do not change without good reason)
  - Manual-only execution: never add automatic daily scheduling or auto-start on browser startup. Sessions start strictly when the user clicks a start button in the popup.
  - Single-tab low-RAM sequential searches: the extension intentionally creates strictly 1 tab (`chrome.tabs.create` once, `chrome.tabs.update` thereafter) and cleans up all per-session listeners (`onUpdated`, `onRemoved`) and timers immediately in `finally`. Avoid concurrent tabs.
  - Storage keys used in `chrome.storage.local`: `customTopics`, `customTopicsSeeded`, `useTrendingTopics`, `trendingSources`, `trendingTopicsCache`, `tabsToOpen`, `delayMode`, `fixedDelaySeconds`, `runInBackground`, `autoCloseTab`, `seenTopics`, `runLogs`. Session state key in `chrome.storage.session`: `sessionState`.
  - Message actions accepted by `background.js`: `startOpeningTabs`, `stopOpeningTabs`, `getStatus`, `getRewardsStatus`, `startRemainingDesktop`, `getTrendingTopics`, `refreshTrendingTopics`. Status broadcasts use `{ type: 'status', isRunning, openedTabs, totalTabs }`. Keep these names and shapes for backward compatibility.
  - UI polling: popup polls every second while open to work around MV3 service worker lifecycle. Keep that polling behavior alongside push updates.
  - MV3 delay bound: `fixedDelaySeconds` is capped at `1`–`25` seconds to remain safely below the MV3 30-second service worker idle timeout.

- Development & debugging notes
  - Install / load locally: open `chrome://extensions` (Chrome) or `edge://extensions` (Edge), enable Developer mode, and click "Load unpacked" on the repository root.
  - Reload after edits: MV3 service worker may be inactive — open `chrome://extensions` (or `edge://extensions`), click the "service worker" link to inspect, and reload the extension to pick up changes.
  - Popup/options logs: right-click the popup/options window and choose "Inspect" to open DevTools for those contexts.

- Safety and behavioral expectations
  - Network calls are strictly limited to local `topics.json`, `https://rewards.bing.com/api/getuserinfo?type=1` (read-only Desktop progress check), the 5 allowlisted official RSS feeds (`NEWS_SOURCES`), and `https://www.bing.com/search?...` search navigations. Do not add telemetry or analytics.
  - Validate runtime messages (`sender.id === chrome.runtime.id`), avoid `innerHTML` and CSS selector interpolation, and keep `seenTopics` immune to `Object.prototype` key collisions.
  - Daily scheduling via `chrome.alarms` (`scheduleRun` / `cancelSchedule` / `scheduleTime`) is intentionally unsupported.

- Quality gates & verification
  - Syntax checks: run `node --check background.js options.js popup.js` and parse `manifest.json` + `topics.json` with `JSON.parse`.
  - Manual smoke test: load unpacked extension, confirm hot news keywords load in Options, verify Desktop Rewards progress card in popup, test `Chạy đủ Desktop` and manual `Chạy thủ công`, verify `runInBackground` + `autoCloseTab`, mid-run tab closure, and immediate Stop.
