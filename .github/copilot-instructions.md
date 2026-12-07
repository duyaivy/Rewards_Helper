## Rewards Helper — Copilot instructions

This file gives concise, actionable guidance for AI coding agents working on the Rewards Helper Chrome extension (Manifest V3).

Keep edits minimal and focused: the extension is pure Vanilla JS/HTML/CSS with zero external dependencies and is centralized around a single service-worker background script (`background.js`), a popup (`popup.*`), and an options/settings page (`options.*`).

- Project shape / important files
  - `manifest.json` — Manifest V3; background runs as `service_worker: background.js`; uses PNG icons (`icons/icon16.png`, `icons/icon48.png`, `icons/icon128.png`) and least-privilege `"permissions": ["storage"]` (no `"tabs"`, no `"alarms"`).
  - `background.js` — Core orchestrator. Handles memoized loading/validation of `topics.json` (`ensureTopicsLoaded`), sanitizing settings (`getSettings`), selecting/shuffling unseen topics (`selectSearchTopics` using Fisher-Yates and null-prototype / `Object.hasOwn` lookups), building Bing URLs (`buildBingUrl`), sequentially updating a single tab (`runSearchSession` with `immediate` load-wait via `chrome.tabs.onUpdated`, `abortableSleep`, and `chrome.tabs.onRemoved` handling), MV3 `chrome.storage.session` reconciliation (`sessionState`), runtime message validation (`sender.id === chrome.runtime.id`), and status broadcasts.
  - `topics.json` — Canonical search-topic pool. `background.js` fetches it with `chrome.runtime.getURL('topics.json')`.
  - `popup.html` / `popup.js` — Small UI that polls the background for status (because the service worker may be inactive), guards null/invalid responses, listens for `{ type: 'status' }` broadcasts, and cleans up polling on `pagehide`.
  - `options.html` / `options.js` — Settings UI with three logical modules: `UI`, `Storage`, `App`. `UI.renderLogs` uses DOM creation + `textContent` strictly (never `innerHTML`), `UI.populateSettings` validates `delayMode` against an allowlist without selector interpolation, `Storage` rejects on `chrome.runtime.lastError`, and `App` enforces integer bounds (`tabsToOpen`: `1`–`100`, `fixedDelaySeconds`: `1`–`25`) and `.txt` upload limits (`1 MB`, `5000` topics).

- Key runtime patterns (do not change without good reason)
  - Single-tab sequential searches: the extension intentionally creates one tab and navigates it sequentially for `tabsToOpen` searches (see `runSearchSession`). Avoid reintroducing concurrent tab logic unless you update UI and badge semantics.
  - Storage keys used in `chrome.storage.local`: `customTopics`, `tabsToOpen`, `delayMode`, `fixedDelaySeconds`, `seenTopics`, `runLogs`. Session state key in `chrome.storage.session`: `sessionState`.
  - Message actions accepted by `background.js`: `startOpeningTabs`, `stopOpeningTabs`, `getStatus`. Status broadcasts use `{ type: 'status', isRunning, openedTabs, totalTabs }`. Keep these names and shapes for backward compatibility.
  - UI polling: popup polls every second while open to work around MV3 service worker lifecycle. Keep that polling behavior alongside push updates.
  - MV3 delay bound: `fixedDelaySeconds` is capped at `1`–`25` seconds to remain safely below the MV3 30-second service worker idle timeout.

- Development & debugging notes
  - Install / load locally: open `chrome://extensions` (Chrome) or `edge://extensions` (Edge), enable Developer mode, and click "Load unpacked" on the repository root.
  - Reload after edits: MV3 service worker may be inactive — open `chrome://extensions` (or `edge://extensions`), click the "service worker" link to inspect, and reload the extension to pick up changes.
  - Popup/options logs: right-click the popup/options window and choose "Inspect" to open DevTools for those contexts.

- Safety and behavioral expectations
  - The extension emulates user searches on `https://www.bing.com/search?...` only. Do not add network calls to any other domain, telemetry, or analytics.
  - Validate runtime messages (`sender.id === chrome.runtime.id`), avoid `innerHTML` and CSS selector interpolation, and keep `seenTopics` immune to `Object.prototype` key collisions.
  - Scheduling via `chrome.alarms` (`scheduleRun` / `cancelSchedule` / `scheduleTime`) was intentionally removed and is not supported.

- Quality gates & verification
  - Syntax checks: run `node --check background.js options.js popup.js` and parse `manifest.json` + `topics.json` with `JSON.parse`.
  - Manual smoke test: load unpacked extension, set `tabsToOpen=3`, start, and confirm one tab is opened and navigated sequentially through 3 queries from `topics.json` or `customTopics`, that closing the tab mid-run stops cleanly without logging unexecuted topics, and that clicking Stop aborts any active delay immediately.
