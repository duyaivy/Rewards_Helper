## Rewards Helper — Copilot instructions

This file gives concise, actionable guidance for AI coding agents working on the Rewards Helper Chrome extension (Manifest V3).

Keep edits minimal and focused: the extension is pure Vanilla JS/HTML/CSS with zero external dependencies and is centralized around a single service-worker background script (`background.js`), a 3-tab popup (`popup.*`), and a left-sidebar Dashboard (`options.*`).

- Project shape / important files
  - `manifest.json` — Manifest V3; background runs as `service_worker: background.js`; uses PNG icons (`icons/icon16.png`, `icons/icon48.png`, `icons/icon128.png`), `"permissions": ["storage", "scripting"]` (no `"tabs"`, no `"alarms"`), and strictly scoped `"host_permissions"` for `https://rewards.bing.com/*` plus the 5 official RSS feeds (`trends.google.com`, `news.google.com`, `vnexpress.net`, `tuoitre.vn`, `dantri.com.vn`).
  - `background.js` — Core orchestrator. Handles real-tab DOM/Shadow DOM + timed `/api/getuserinfo?type=1` extraction on `https://rewards.bing.com/earn` (`extractRewardsFromEarnPage`, `normalizeDailySet`, `normalizeKeepEarning`, `normalizeVisualSearch`, `sanitizeDailySetUrl`, `scrapeRewardsDesktopFromTab` with SSO redirect retry loop, `checkRewardsDesktopInBackgroundTab`), direct Desktop remaining count (`max - progress`, no division by 3), priority task runners (`runActivityTasksOnTab`, `runVisualSearchOnTab`, `runManualWithDailySetFirst`), auto-complete loop (`runAutoDesktopSession` with `MAX_AUTO_TOPUP_ROUNDS = 3`), shared single-tab navigation (`navigateSearchBatch`), daily trending RSS title + image fetching/caching (`NEWS_SOURCES`, `parseRssTitles`, `parseRssImages`, `getTrendingNewsTopics`, `getNewsImageUrlForVisualSearch`, `buildBingVisualSearchUrl`), seeding 20 sample custom topics (`DEFAULT_CUSTOM_TOPICS`), memoized `topics.json`, settings sanitization (`getSettings`), Fisher-Yates unseen selection, MV3 `chrome.storage.session` reconciliation, and sender-validated message handling + `rewardsUpdated` broadcasts.
  - `topics.json` — Canonical fallback search-topic pool when trending topics and `customTopics` are unavailable or empty.
  - `popup.html` / `popup.js` — Warm Minimal (`#FAF7F2` / `#FFFFFF` / `#1A1A1A` / `#F59E0B`) 3-tab mini-app (`by duyaivy`) with tabs `Điều khiển`, `Tùy chọn`, and `Tin hot & Chủ đề`, plus `Dashboard ↗` (`#optionsBtn` calling `chrome.runtime.openOptionsPage()`). Displays **Desktop Bing search**, **Daily Set Streak** (`renderDailySetStatus`), **Keep earning** & **Visual Search** (`renderBonusTasksStatus`), unified `startOpeningTabs` (prioritizing Daily Set -> Keep earning -> Visual Search -> Desktop/manual searches), `stopOpeningTabs`, inline settings/trending/custom-topics persistence, status polling + `status`/`rewardsUpdated` listeners, and `pagehide` cleanup (zero `innerHTML`).
  - `options.html` / `options.js` — Warm Minimal full-height left-sidebar Dashboard (`by duyaivy`) with `UI`, `Storage`, and `App` modules. `UI.renderLogs` and `UI.renderTrendingPreview` use DOM creation + `textContent` strictly (never `innerHTML`), `UI.populateSettings` validates `runMode`/`delayMode` against allowlists without selector interpolation, `Storage` rejects on `chrome.runtime.lastError`, and `App` manages `runMode`, `prioritizeDailySet`, `autoKeepEarning`, `autoVisualSearch`, `useTrendingTopics`, `trendingSources`, `DEFAULT_CUSTOM_TOPICS`, integer bounds (`tabsToOpen`: `1`–`100`, `fixedDelaySeconds`: `1`–`25`), and `.txt` upload limits (`1 MB`, `5000` topics).
  - `scripts/playwright-rewards.mjs` — Standalone Playwright inspector (`--inspect`) and persistent-profile runner (`--run`) implementing the same priority order and RSS image Visual Search flow.

- Key runtime patterns (do not change without good reason)
  - Manual-only execution: never add automatic daily scheduling or auto-start on browser startup. Sessions start strictly when the user clicks Start in the popup.
  - Single-tab low-RAM sequential searches: the extension intentionally creates strictly 1 tab (`chrome.tabs.create` once, `chrome.tabs.update` thereafter — including navigating from `rewards.bing.com/earn` into Bing searches and back in `auto_desktop` mode) and cleans up all per-session listeners (`onUpdated`, `onRemoved`) and timers immediately in `finally`.
  - Storage keys used in `chrome.storage.local`: `runMode`, `tabsToOpen`, `delayMode`, `fixedDelaySeconds`, `prioritizeDailySet`, `autoKeepEarning`, `autoVisualSearch`, `runInBackground`, `autoCloseTab`, `useTrendingTopics`, `trendingSources`, `trendingTopicsCache`, `customTopics`, `customTopicsSeeded`, `lastRewardsStatus`, `seenTopics`, `runLogs`. Session state key in `chrome.storage.session`: `sessionState`.
  - Message actions accepted by `background.js`: `startOpeningTabs`, `stopOpeningTabs`, `getStatus`, `getRewardsStatus`, `startRemainingDesktop`, `getTrendingTopics`, `refreshTrendingTopics`. Status broadcasts use `{ type: 'status', isRunning, openedTabs, totalTabs, phase, phaseLabel }`.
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
