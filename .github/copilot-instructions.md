## Rewards Helper — Copilot instructions

This file gives concise, actionable guidance for AI coding agents working on the Rewards Helper Chrome extension (Manifest V3).

Keep edits minimal and focused: the extension is pure Vanilla JS/HTML/CSS with zero external dependencies and is centralized around a single service-worker background script (`background.js`), a 3-tab popup (`popup.*`), and a left-sidebar Dashboard (`options.*`).

- Project shape / important files
  - `manifest.json` — Manifest V3; background runs as `service_worker: background.js`; uses PNG icons (`icons/icon16.png`, `icons/icon48.png`, `icons/icon128.png`), `"permissions": ["storage", "scripting"]` (no `"tabs"`, no `"alarms"`), and strictly scoped `"host_permissions"` for `https://rewards.bing.com/*` plus the 5 official RSS feeds (`trends.google.com`, `news.google.com`, `vnexpress.net`, `tuoitre.vn`, `dantri.com.vn`).
  - `background.js` — Core orchestrator. Handles real-tab DOM extraction on `https://rewards.bing.com/earn` (`extractRewardsFromEarnPage` via `chrome.scripting.executeScript`, `scrapeRewardsDesktopFromTab`, `checkRewardsDesktopInBackgroundTab`), auto-complete Desktop search loop (`runAutoDesktopSession` with `MAX_AUTO_TOPUP_ROUNDS = 3`, cooldown protection, and keeping the tab active/open if unauthenticated), shared single-tab navigation (`navigateSearchBatch` with `active: !runInBackground`, optional `autoCloseTab`, `waitForTabComplete(tabId, timeoutMs)`, `abortableSleep`, and temporary per-session `chrome.tabs.onRemoved` cleanup in `finally`), daily trending RSS fetching/parsing/caching (`NEWS_SOURCES`, `parseRssTitles`, `normalizeHeadlineToQuery`, `getTrendingNewsTopics`), seeding 20 sample custom topics (`DEFAULT_CUSTOM_TOPICS`, `ensureDefaultCustomTopicsSeeded`), memoized `topics.json` (`ensureTopicsLoaded`), settings sanitization (`getSettings`), Fisher-Yates unseen selection (`selectSearchTopics` with null-prototype / `Object.hasOwn`), MV3 `chrome.storage.session` reconciliation (`sessionState`), runtime message validation (`sender.id === chrome.runtime.id`), and status broadcasts.
  - `topics.json` — Canonical fallback search-topic pool when trending topics and `customTopics` are unavailable or empty.
  - `popup.html` / `popup.js` — Warm Minimal (`#FAF7F2` / `#FFFFFF` / `#1A1A1A` / `#F59E0B`) 3-tab mini-app (`by duyaivy`) with tabs `Điều khiển`, `Tùy chọn`, and `Tin hot & Chủ đề`, plus `Dashboard ↗` (`#optionsBtn` calling `chrome.runtime.openOptionsPage()`). Supports cached + live `getRewardsStatus`, unified `startOpeningTabs` (auto-desktop by default via `runMode`), `stopOpeningTabs`, inline settings/trending/custom-topics persistence, status polling + `{ type: 'status' }` broadcasts, null/object response guards, and `pagehide` cleanup (zero `innerHTML`).
  - `options.html` / `options.js` — Warm Minimal full-height left-sidebar Dashboard (`by duyaivy`) with `UI`, `Storage`, and `App` modules. `UI.renderLogs` and `UI.renderTrendingPreview` use DOM creation + `textContent` strictly (never `innerHTML`), `UI.populateSettings` validates `runMode`/`delayMode` against allowlists without selector interpolation, `Storage` rejects on `chrome.runtime.lastError`, and `App` manages `runMode`, `useTrendingTopics`, `trendingSources`, `DEFAULT_CUSTOM_TOPICS` seeding/restoration, integer bounds (`tabsToOpen`: `1`–`100`, `fixedDelaySeconds`: `1`–`25`), defaults (`runMode: 'auto_desktop'`, `delayMode: 'random'`, `runInBackground: true`, `autoCloseTab: true`, `useTrendingTopics: true`), and `.txt` upload limits (`1 MB`, `5000` topics).

- Key runtime patterns (do not change without good reason)
  - Manual-only execution: never add automatic daily scheduling or auto-start on browser startup. Sessions start strictly when the user clicks Start in the popup.
  - Single-tab low-RAM sequential searches: the extension intentionally creates strictly 1 tab (`chrome.tabs.create` once, `chrome.tabs.update` thereafter — including navigating from `rewards.bing.com/earn` into Bing searches and back in `auto_desktop` mode) and cleans up all per-session listeners (`onUpdated`, `onRemoved`) and timers immediately in `finally`.
  - Storage keys used in `chrome.storage.local`: `runMode`, `tabsToOpen`, `delayMode`, `fixedDelaySeconds`, `runInBackground`, `autoCloseTab`, `useTrendingTopics`, `trendingSources`, `trendingTopicsCache`, `customTopics`, `customTopicsSeeded`, `lastRewardsStatus`, `seenTopics`, `runLogs`. Session state key in `chrome.storage.session`: `sessionState`.
  - Message actions accepted by `background.js`: `startOpeningTabs`, `stopOpeningTabs`, `getStatus`, `getRewardsStatus`, `startRemainingDesktop`, `getTrendingTopics`, `refreshTrendingTopics`. Status broadcasts use `{ type: 'status', isRunning, openedTabs, totalTabs }`.
  - UI polling: popup polls every second while open to work around MV3 service worker lifecycle.
  - MV3 delay bound: `fixedDelaySeconds` is capped at `1`–`25` seconds to stay safely below Chrome's 30-second service worker idle timeout.

- Development & debugging notes
  - Install / load locally: open `chrome://extensions` (Chrome) or `edge://extensions` (Edge), enable Developer mode, and click "Load unpacked" on the repository root.
  - Reload after edits: open `chrome://extensions` (or `edge://extensions`), reload the extension, and inspect the `service worker`, popup, or options page DevTools as needed.

- Safety and behavioral expectations
  - Network calls are strictly limited to local `topics.json`, `https://rewards.bing.com/*` (`rewards.bing.com/earn` tab + same-origin fallback), the 5 allowlisted official RSS feeds (`NEWS_SOURCES`), and `https://www.bing.com/search?...` search navigations. Do not add telemetry or analytics.
  - Validate runtime messages (`sender.id === chrome.runtime.id`), avoid `innerHTML` and CSS selector interpolation, and keep `seenTopics` immune to `Object.prototype` key collisions.

- Quality gates & verification
  - Syntax checks: run `node --check background.js options.js popup.js` and parse `manifest.json` + `topics.json` with `JSON.parse`.
  - Manual smoke test: load unpacked extension, click `Bắt đầu` in popup, verify it opens `rewards.bing.com/earn`, reads `Desktop Bing search`, performs remaining Bing searches on that single tab, re-verifies completion, and auto-closes cleanly.
