# Rewards Helper

A lightweight Chrome / Edge browser extension (Manifest V3) that automates Microsoft Rewards daily tasks and Bing searches efficiently. Built with pure Vanilla JS/HTML/CSS and zero external dependencies, it uses a **Warm Minimal** UI inspired by Microsoft Rewards, runs strictly on manual trigger (**Bắt đầu**), prioritizes completing your **3 Daily Set Streak activities first** before running free searches on `rewards.bing.com/earn` (auto-completing Desktop Bing search until full!), pulls daily trending topics from official Vietnamese news RSS feeds, and uses a low-memory single-tab sequential architecture (`"permissions": ["storage", "scripting"]`).

## 📸 Demo Screenshots

### 3-Tab Popup Mini-App (`380px`)

| Control (`Điều khiển`) | Settings (`Tùy chọn`) | Hot Topics (`Tin hot & Chủ đề`) |
| :---: | :---: | :---: |
| <img src="docs/screenshots/popup-control.png" alt="Popup Control Tab showing Desktop Bing search and Daily Set Streak checklist" width="260" /> | <img src="docs/screenshots/popup-settings.png" alt="Popup Settings Tab showing Auto Desktop, Random Delay 5-20s, and Prioritize Daily Set toggle" width="260" /> | <img src="docs/screenshots/popup-topics.png" alt="Popup Topics Tab showing Vietnamese RSS sources and custom topics" width="260" /> |

### Full Left-Sidebar Dashboard (`options.html`)

![Rewards Helper Full Dashboard](docs/screenshots/dashboard.png)

## ✨ Key Features

- **Priority Daily Set Streak Execution (`prioritizeDailySet: true` by default):**
  - Before starting free Bing searches, the extension inspects `https://rewards.bing.com/earn` (via same-origin `/api/getuserinfo?type=1` `dailySetPromotions` plus live **Daily Set Streak** DOM drawer extraction) to find today's **3 Daily Set activities**.
  - Any uncompleted Daily Set tasks are executed **first** sequentially on the single tab (opening each HTTPS `bing.com` task URL or falling back to a Bing search for the task title, waiting cleanly so Rewards registers completion), then the extension re-checks `rewards.bing.com/earn` before moving on to free searches.
  - Works in both `auto_desktop` and `manual` run modes, and can be toggled anytime via **Ưu tiên làm 3 nhiệm vụ Daily Set trước** in **Tùy chọn** or the Dashboard.
- **Auto-Complete Desktop Searches by Default (`runMode: 'auto_desktop'`):**
  - After Daily Set priority tasks finish (or if all 3 are already completed), the extension reads **Desktop Bing search** (e.g. `60/90`) directly from the live `rewards.bing.com/earn` **Points breakdown** DOM via `chrome.scripting.executeScript`.
  - Automatically calculates and runs the exact remaining free searches needed on that same single tab, then re-checks the Rewards page (up to 3 verification rounds, stopping cleanly on cooldowns) until today's Desktop target is complete.
  - If you are not signed in to Microsoft Rewards, it activates the tab (`active: true`) and leaves it open so you can log in right away.
  - Optionally switch to **Chạy theo số lượt tự nhập** (`runMode: 'manual'`) in **Tùy chọn** / Dashboard if you prefer a fixed free-search count (`1`–`100`).
- **Automatic Daily Trending News Topics (RSS):**
  - Automatically fetches fresh hot topics and headlines every day from curated reputable official RSS feeds (`useTrendingTopics`, enabled by default):
    1. **Google Trends VN** (`https://trends.google.com/trending/rss?geo=VN`)
    2. **VnExpress** (`https://vnexpress.net/rss/tin-moi-nhat.rss`)
    3. **Tuổi Trẻ** (`https://tuoitre.vn/rss/tin-moi-nhat.rss`)
    4. **Dân Trí** (`https://dantri.com.vn/rss/home.rss`)
    5. **Google News VN** (`https://news.google.com/rss?hl=vi&gl=VN&ceid=VN:vi`)
  - Caches merged keywords for up to 4 hours per calendar day (`trendingTopicsCache`), survives partial source outages, and falls back gracefully to your custom topics or `topics.json`.
- **Manual Execution Only & Low-Memory Single-Tab Design:** No automatic daily scheduling or auto-start on browser launch; creates **only 1 tab** per session and cleans up all event listeners/timers promptly.
- **Background Tab, Random Delay & Auto-Close Defaults:**
  - `runInBackground` (enabled by default): Opens the session tab with `active: false`.
  - `delayMode: 'random'` (default `5`–`20`s random delay between searches; or switch to `immediate` or `fixed` `1`–`25`s).
  - `autoCloseTab` (enabled by default): Waits for the final search page to finish loading and automatically closes the tab when the session finishes.
- **Pre-Seeded & Custom Topics + 7-Day Logs:**
  - Pre-populates **20 ready-to-use Vietnamese sample topics** (`DEFAULT_CUSTOM_TOPICS`), accepts `.txt` uploads (`1 MB` / `5,000` topics), tracks `seenTopics` with smart pool rotation (skipping `[Daily]` log entries so they never pollute your search topic pool), and keeps 7-day activity logs.
- **Privacy & Least Privilege:** Requests only `"permissions": ["storage", "scripting"]` and strictly scoped `"host_permissions"` for `rewards.bing.com` and the 5 official RSS hosts (no `"tabs"` or `"alarms"`), restricts Daily Set task links to HTTPS `bing.com` / `*.bing.com` and free searches to `https://www.bing.com/search`, and collects zero telemetry.

## 🚀 Installation

1. **Download the source code:** Click `Code` > `Download ZIP` and extract it to a local folder.
2. **Load into Chrome or Edge:**
   - **Chrome:** Open `chrome://extensions`
   - **Edge:** Open `edge://extensions`
   - Enable **Developer mode**, click **Load unpacked**, and select the extracted folder.
3. **Done:** Pin **Rewards Helper** to your browser toolbar.

## 📖 Usage Guide

*(Note: The extension UI is in Vietnamese.)*

1. **All-in-One 3-Tab Popup Mini-App (`380px`):**
   - **Tab 1 (`Điều khiển`):** Shows both the **Desktop Bing search** card (`pointProgress/pointProgressMax`, `↻` live check button, login link if unauthenticated) and the **Daily Set Streak** checklist card (`completed/total`, individual task status + points), plus live phase progress and the single **Bắt đầu** button.
   - **Tab 2 (`Tùy chọn`):** Switch between `Tự động tìm cho đến khi đủ Desktop` (`auto_desktop`) and `Chạy theo số lượt tự nhập` (`manual`), choose delay mode (`immediate`, `fixed` `1`–`25`s, `random` `5`–`20`s), and toggle `prioritizeDailySet`, `useTrendingTopics`, `runInBackground`, and `autoCloseTab`.
   - **Tab 3 (`Tin hot & Chủ đề`):** Toggle the 5 official RSS sources, refresh/preview hot topics, edit custom topics, or restore the 20 sample topics.
   - Click **Dashboard ↗** in the header anytime to open the full left-sidebar Dashboard (`options.html`).

2. **Full Left-Sidebar Dashboard (`options.html`):**
   - **Cài đặt chung:** Full-width configuration for run mode, delays, Daily Set priority, trending news, background tab, and auto-close.
   - **Tin hot & Chủ đề:** Manage RSS sources, preview/copy trending keywords, edit custom topics, or upload a `.txt` file.
   - **Nhật ký:** Inspect 7-day run history (including `[Daily]` tasks and free searches), clear logs, or reset used topics.
   - **Giới thiệu:** View extension version, author (`duyaivy`), and changelog.

## 🛠️ Development

- **`manifest.json`**: Manifest V3 configuration using PNG icons, `"permissions": ["storage", "scripting"]`, and scoped `"host_permissions"` for `rewards.bing.com` and the 5 RSS feeds.
- **`background.js`**: Service worker handling real-tab DOM + API extraction (`extractRewardsFromEarnPage`, `normalizeDailySet`, `sanitizeDailySetUrl`, `scrapeRewardsDesktopFromTab`, `checkRewardsDesktopInBackgroundTab`), priority Daily Set execution (`runDailySetTasksOnTab`, `runManualWithDailySetFirst`), auto-topup single-tab loop (`runAutoDesktopSession`), shared navigation (`navigateSearchBatch`), RSS fetching/caching (`getTrendingNewsTopics`, `parseRssTitles`), 20 default topic seeding, MV3 `chrome.storage.session` reconciliation (including `phase` and `phaseLabel`), and sender-validated message handling.
- **`options.js` / `options.html`**: Warm Minimal left-sidebar Dashboard (`UI`, `Storage`, `App`) using strict `document.createElement` + `textContent` (zero `innerHTML`), `chrome.runtime.lastError` rejections, and integer validation.
- **`popup.js` / `popup.html`**: Warm Minimal 3-tab mini-app (`Điều khiển`, `Tùy chọn`, `Tin hot & Chủ đề`) with Desktop Bing search & Daily Set Streak cards, `Dashboard ↗` launcher, status polling, and `pagehide` cleanup (zero `innerHTML`).

### Debugging

- **Service worker:** Open `chrome://extensions` (or `edge://extensions`), locate **Rewards Helper**, and click **service worker**.
- **Popup / Dashboard:** Right-click and select **Inspect**.

---

<p align="center">Rewards Helper ©2026 · by duyaivy · Version 1.0</p>
