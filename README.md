# Rewards Helper

> 🇻🇳 **Tiếng Việt:** Xem hướng dẫn cài đặt & sử dụng chi tiết tại [**README.vi.md**](README.vi.md).

A lightweight Chrome / Edge browser extension (Manifest V3) + optional standalone Playwright runner that automates Microsoft Rewards daily tasks and Bing searches efficiently. Built with pure Vanilla JS/HTML/CSS and zero external dependencies, it uses a **Warm Minimal** UI inspired by Microsoft Rewards, runs strictly on manual trigger (**Bắt đầu**), prioritizes completing **Daily Set Streak (3 activities)** → **Keep earning (point-giving offers)** → **Visual Search Streak (using live Vietnamese RSS news images)** → **Desktop Bing search** (exact remaining count on `rewards.bing.com/earn`), pulls daily trending topics & images from official Vietnamese news RSS feeds, and uses a low-memory single-tab sequential architecture (`"permissions": ["storage", "scripting"]`).

## 📸 Demo Screenshots

### 3-Tab Popup Mini-App (`380px`)

|                                                                              Control (`Điều khiển`)                                                                              |                                                                                Settings (`Tùy chọn`)                                                                                |                                                   Hot Topics (`Tin hot & Chủ đề`)                                                   |
| :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/popup-control.png" alt="Popup Control Tab showing Desktop Bing search 87/90, Daily Set Streak, Keep earning, and Visual Search status" width="260" /> | <img src="docs/screenshots/popup-settings.png" alt="Popup Settings Tab showing Auto Desktop, Random Delay 5-20s, Daily Set, Keep earning, and Visual Search toggles" width="260" /> | <img src="docs/screenshots/popup-topics.png" alt="Popup Topics Tab showing Vietnamese RSS sources and custom topics" width="260" /> |

### Full Left-Sidebar Dashboard (`options.html`)

![Rewards Helper Full Dashboard](docs/screenshots/dashboard.png)

## ✨ Key Features

- **Anti-Detection · Human Behavior Simulation Engine (v1.4.1, Enabled by Default):**
  - **3 Protection Levels (`light`, `balanced`, `strict`)** + granular toggles in Dashboard (`antiDetectionEnabled`, `stealthLevel`, `humanTyping`, `humanScroll`, `humanClickResult`, `humanMicroBreaks`, `naturalizeQueries`).
  - **Real Search Box Typing (`#sb_form_q`):** Types queries character-by-character directly into Bing's search box (with background-tab throttling protection and clean URL fallback) so Bing itself generates authentic `cvid`, `FORM`, `qs`, `pq`, and `Referer` values.
  - **Organic On-Page Reading & Result Clicks:** Performs initial reading pauses, multi-step smooth scrolling (`wheel` events), occasional scroll-back-up, pointer hovers over results, and randomly clicks a non-ad organic result (`#b_results li.b_algo h2 a`), dwells naturally on the page, and returns cleanly to Bing.
  - **Human Pacing & Query Naturalization:** Uses bell-skewed random delays, automatic MV3 keep-alive micro-breaks every few searches to avoid 15-minute cooldowns, and shortens/lowercases overly long RSS headlines naturally.
- **Priority Rewards Tasks Before Free Searches (Enabled by Default):**
  1. **Daily Set Streak (`prioritizeDailySet: true`):** Reads today's 3 Daily Set activities directly from `https://rewards.bing.com/earn` Next.js RSC data (plus `/api/getuserinfo?type=1` supplement). On **Google Chrome**, completes uncompleted cards by invoking the same-origin Next.js `reportActivity` Server Action directly on `rewards.bing.com/earn` (**without redirecting the tab to destination links**). On **Microsoft Edge** (which blocks extension scripting on `rewards.bing.com`), displays a clear on-screen manual notice with a quick-open button and proceeds straight to Visual Search & Desktop Bing search.
  2. **Keep earning (`autoKeepEarning: true`):** Scans the **Keep earning** `activityCards` and completes uncompleted, unlocked **point-giving** offers via in-page `reportActivity` on Chrome (strictly skipping 0-point promotional cards like Bing Wallpaper or Referrals; manual notice on Edge).
  3. **Visual Search Streak (`autoVisualSearch: true`):** Detects if the account has an uncompleted **Visual Search Streak** (`Activity: 0/1`), extracts a real HTTPS image URL from the configured Vietnamese news RSS feeds (`VnExpress`, `Tuổi Trẻ`, `Dân Trí`, `Google Trends VN`, `Google News VN`), and executes a Bing Visual Search on the single tab (works on both Chrome & Edge).
- **Auto-Complete Desktop Searches by Exact Remaining Points (`runMode: 'auto_desktop'`):**
  - Reads **Desktop Bing search** points (e.g. `21/90` or `25/150`) directly via `fetch('https://rewards.bing.com/earn', { credentials: 'include' })` Next.js RSC parsing (`pointbreakdown`) for fast, flicker-free checks on both **Chrome and Edge** (with Chrome DOM fallback if needed).
  - Computes remaining searches from remaining points (`ceil((max - progress) / pointsPerSearch)` using `3` points/search for `90`/`30`-point markets or `5` points/search for `150`/`50`-point markets, e.g. `21/90` = `69` pts = `23` remaining searches), runs them on that same single tab, re-verifies up to 3 rounds, or keeps the tab open if Microsoft Rewards sign-in is required.
  - Optionally switch to **Chạy theo số lượt tự nhập** (`runMode: 'manual'`) in **Tùy chọn** / Dashboard if you prefer a fixed free-search count (`1`–`100`).
- **Automatic Daily Trending News Topics & Images (RSS):**
  - Automatically fetches fresh hot headlines and news image URLs every day from 5 official RSS feeds (`useTrendingTopics`, enabled by default):
    1. **Google Trends VN** (`https://trends.google.com/trending/rss?geo=VN`)
    2. **VnExpress** (`https://vnexpress.net/rss/tin-moi-nhat.rss`)
    3. **Tuổi Trẻ** (`https://tuoitre.vn/rss/tin-moi-nhat.rss`)
    4. **Dân Trí** (`https://dantri.com.vn/rss/home.rss`)
    5. **Google News VN** (`https://news.google.com/rss?hl=vi&gl=VN&ceid=VN:vi`)
  - Caches merged keywords and `images` for up to 4 hours per calendar day (`trendingTopicsCache`), survives partial source outages, and falls back gracefully to your custom topics or `topics.json`.
- **Standalone Playwright Runner & Inspector (`scripts/playwright-rewards.mjs`):**
  - Prefer running in a persistent Playwright Chromium profile (sign in once, reuse session anytime) or inspecting live `rewards.bing.com/earn` DOM/API structure:
    - `node scripts/playwright-rewards.mjs --inspect` — Opens `rewards.bing.com/earn`, waits for sign-in if needed, and writes a redacted DOM/API report to `scripts/rewards-debug-report.json`.
    - `node scripts/playwright-rewards.mjs --run [--stealth=light|balanced|strict] [--no-stealth]` — Runs the full priority workflow (`Daily Set` → `Keep earning` → `Visual Search` → `Desktop Bing search`) with human-like typing, scrolling, organic result clicks, and micro-breaks enabled by default (`balanced`).
- **Manual Execution Only & Low-Memory Single-Tab Design:** No automatic daily scheduling or auto-start on browser launch; creates **only 1 tab** per session and cleans up all event listeners/timers promptly.
- **Background Tab, Random Delay & Auto-Close Defaults:**
  - `runInBackground` (enabled by default): Opens the session tab with `active: false`.
  - `delayMode: 'random'` (default `5`–`20`s random delay between searches; or switch to `immediate` or `fixed` `1`–`25`s).
  - `autoCloseTab` (enabled by default): Waits for the final search page to finish loading and automatically closes the tab when finished.
- **Pre-Seeded & Custom Topics + 7-Day Logs:**
  - Pre-populates **20 ready-to-use Vietnamese sample topics** (`DEFAULT_CUSTOM_TOPICS`), accepts `.txt` uploads (`1 MB` / `5,000` topics), tracks `seenTopics` (skipping `[Daily] `, `[Keep] `, `[Visual] ` log entries), and keeps 7-day activity logs.
- **Privacy & Least Privilege:** Requests only `"permissions": ["storage", "scripting"]` and strictly scoped `"host_permissions"` for `rewards.bing.com`, `bing.com` / `www.bing.com` (for in-page human search simulation), and the 5 official RSS hosts (no `"tabs"`, no `"alarms"`, no `<all_urls>`), restricts task links to official Microsoft Rewards HTTPS domains (`bing.com`, `msn.com`, `microsoft.com`, `microsoftstart.com`), and collects zero telemetry.

## 🚀 Installation

1. **Download the source code:** Click `Code` > `Download ZIP` and extract it to a local folder.
2. **Load into Chrome or Edge:**
   - **Chrome:** Open `chrome://extensions`
   - **Edge:** Open `edge://extensions`
   - Enable **Developer mode**, click **Load unpacked**, and select the extracted folder.
3. **Done:** Pin **Rewards Helper** to your browser toolbar.

## 📖 Usage Guide

_(Note: The extension UI is in Vietnamese.)_

1. **All-in-One 3-Tab Popup Mini-App (`380px`):**
   - **Tab 1 (`Điều khiển`):** Shows **Desktop Bing search** (`pointProgress/pointProgressMax`, `↻` live check button), **Daily Set Streak** (`completed/total` + 3-task checklist), compact **Keep earning** & **Visual Search** status cards, live phase progress, and the single **Bắt đầu** button.
   - **Tab 2 (`Tùy chọn`):** Switch between `auto_desktop` and `manual`, choose delay mode (`immediate`, `fixed` `1`–`25`s, `random` `5`–`20`s), toggle **Anti-Detection** (`antiDetectionEnabled`) and its protection level (`light`, `balanced`, `strict`), and toggle `prioritizeDailySet`, `autoKeepEarning`, `autoVisualSearch`, `useTrendingTopics`, `runInBackground`, and `autoCloseTab`.
   - **Tab 3 (`Tin hot & Chủ đề`):** Toggle the 5 official RSS sources, refresh/preview hot topics, edit custom topics, or restore the 20 sample topics.
   - Click **Dashboard ↗** in the header anytime to open the full left-sidebar Dashboard (`options.html`).

2. **Full Left-Sidebar Dashboard (`options.html`):**
   - **Cài đặt chung:** Full-width configuration for run mode, delays, Anti-Detection stealth levels & granular toggles (`humanTyping`, `humanScroll`, `humanClickResult`, `humanMicroBreaks`, `naturalizeQueries`), Daily Set / Keep earning / Visual Search priority, trending news, background tab, and auto-close.
   - **Tin hot & Chủ đề:** Manage RSS sources, preview/copy trending keywords, edit custom topics, or upload a `.txt` file.
   - **Nhật ký:** Inspect 7-day run history (including `[Daily]`, `[Keep]`, `[Visual]`, and free searches), clear logs, or reset used topics.
   - **Giới thiệu:** View extension version, author (`duyaivy`), and changelog.

## 🛠️ Development

- **`manifest.json`**: Manifest V3 configuration using PNG icons, `"permissions": ["storage", "scripting"]`, and scoped `"host_permissions"` for `rewards.bing.com`, `www.bing.com` / `bing.com`, and the 5 RSS feeds.
- **`background.js`**: Service worker handling direct `/earn` Next.js RSC fetch & parsing (`parseEarnHtmlRsc`, `fetchRewardsStatusDirectly`, `fetchRewardsApiSupplemental`, `normalizeDailySet`, `normalizeKeepEarning`, `normalizeVisualSearch`, plus Chrome DOM fallback `extractRewardsFromEarnPage`), dynamic Next-Action discovery & Chrome in-page activity reporting (`discoverReportActivityActionId`, `reportRewardsActivityInPage`, `runActivityTasksOnTab` without link redirects, with Edge manual skipping), Visual Search & auto-topup loops (`runVisualSearchOnTab`, `runAutoDesktopSession`, `runManualWithDailySetFirst`), shared navigation (`navigateSearchBatch`), RSS title + image fetching/caching (`getTrendingNewsTopics`, `parseRssTitles`, `parseRssImages`, `getNewsImageUrlForVisualSearch`), MV3 `chrome.storage.session` reconciliation, and sender-validated message handling.
- **`options.js` / `options.html`**: Warm Minimal left-sidebar Dashboard (`UI`, `Storage`, `App`) using strict `document.createElement` + `textContent` (zero `innerHTML`), `chrome.runtime.lastError` rejections, and integer validation.
- **`popup.js` / `popup.html`**: Warm Minimal 3-tab mini-app (`Điều khiển`, `Tùy chọn`, `Tin hot & Chủ đề`) with Desktop Bing search, Daily Set Streak, Keep earning, Visual Search cards, `Dashboard ↗` launcher, status polling, `rewardsUpdated` live refresh, and `pagehide` cleanup (zero `innerHTML`).
- **`scripts/playwright-rewards.mjs`**: Standalone Playwright script supporting `--inspect` (live `/earn` DOM/API diagnostic dump) and `--run` (priority automation in a persistent browser profile).

### Debugging

- **Service worker:** Open `chrome://extensions` (or `edge://extensions`), locate **Rewards Helper**, and click **service worker**.
- **Popup / Dashboard:** Right-click and select **Inspect**.
- **Playwright Live Inspector:** Run `node scripts/playwright-rewards.mjs --inspect`.

## 📄 License

Licensed under the [MIT License](LICENSE). Original project by **minibom4** (2024); redesigned and extended by **duyaivy** (2026).

---

<p align="center">Rewards Helper ©2026 · by duyaivy · Version 1.3.0</p>
