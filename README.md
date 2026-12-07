# Rewards Helper

A lightweight Chrome / Edge browser extension (Manifest V3) that automates Bing searches to help earn Microsoft Rewards points efficiently. Built with pure Vanilla JS/HTML/CSS and zero external dependencies, it runs strictly on manual trigger (**Chạy đủ Desktop** or **Chạy thủ công**), automatically pulls fresh daily trending topics from reputable Vietnamese news RSS feeds, uses a low-memory single-tab sequential architecture, and follows the principle of least privilege (`"permissions": ["storage"]`).

## ✨ Key Features

- **Automatic Daily Trending News Topics (RSS):**
  - Automatically fetches fresh hot topics and headlines every day from curated reputable official RSS feeds (`useTrendingTopics`, enabled by default):
    1. **Google Trends VN** (`https://trends.google.com/trending/rss?geo=VN`)
    2. **VnExpress** (`https://vnexpress.net/rss/tin-moi-nhat.rss`)
    3. **Tuổi Trẻ** (`https://tuoitre.vn/rss/tin-moi-nhat.rss`)
    4. **Dân Trí** (`https://dantri.com.vn/rss/home.rss`)
    5. **Google News VN** (`https://news.google.com/rss?hl=vi&gl=VN&ceid=VN:vi`)
  - Caches merged keywords for up to 4 hours per calendar day (`trendingTopicsCache`), survives partial source outages, and falls back gracefully to your custom topics or `topics.json` if offline.
  - Toggle individual sources, preview live hot keywords, refresh on demand, or copy them into your custom list inside **Options → Chủ đề tùy chỉnh**.
- **Microsoft Rewards Desktop Progress & Auto-Complete:**
  - Checks your logged-in Microsoft Rewards Desktop search progress (`rewards.bing.com/api/getuserinfo?type=1`) right inside the popup.
  - Displays current vs. maximum daily Desktop points and estimated remaining searches, with a one-click **Chạy đủ Desktop** button to automatically run only the exact remaining searches needed for the day.
  - Also supports manual runs (**Chạy thủ công**) using your configured search count.
- **Manual Execution Only:** No automatic daily scheduling or auto-start on browser launch — searches only start when you click a run button in the popup.
- **Low-Memory Single-Tab Design:** Creates **only 1 tab** per session and navigates that same tab sequentially through all selected topics, promptly cleaning up event listeners and timers when finished.
- **Background Tab & Auto-Close Options:**
  - **Open search tab in background** (`runInBackground`, enabled by default): Opens the search tab with `active: false` so it never steals focus while you work.
  - **Auto-close tab after completion** (`autoCloseTab`, enabled by default): Waits for the final search page to finish loading and then automatically closes the search tab.
- **Pre-Seeded & Custom Topics:**
  - Pre-populates **20 ready-to-use Vietnamese sample topics** (`DEFAULT_CUSTOM_TOPICS`) on first install, with a one-click **Nạp 20 chủ đề mẫu** restore button and live topic counter badge.
  - Includes a rich built-in topic pool in `topics.json` (used as fallback) or accepts `.txt` uploads (up to 1 MB / 5,000 topics).
  - Tracks previously used topics (`seenTopics`) and automatically rotates the pool once all unseen topics are exhausted.
- **Flexible Delay & 7-Day Activity Logs:**
  - Choose immediate (waits for page load completion), fixed delay (`1`–`25` seconds), or random delay (`5`–`20` seconds).
  - Review recent session timestamps, search counts, and executed topics over the last 7 days, with controls to clear logs or reset seen topics.
- **Privacy & Least Privilege:** Requests only `"permissions": ["storage"]` and strictly scoped `"host_permissions"` for `rewards.bing.com` and the 5 official RSS hosts (no `"tabs"` or `"alarms"`), navigates search tabs only to `https://www.bing.com/search`, and collects zero telemetry or analytics.

## 🚀 Installation

Since this extension is not published on the Chrome Web Store or Edge Add-ons, install it manually as an unpacked extension:

1. **Download the source code:**
   - Click `Code` > `Download ZIP` and extract the archive to a local folder.

2. **Load into Chrome or Edge:**
   - **Chrome:** Open `chrome://extensions`.
   - **Edge:** Open `edge://extensions`.
   - Enable **Developer mode**.
   - Click **Load unpacked** and select the extracted project folder.

3. **Done:**
   - The **Rewards Helper** icon will appear in your browser toolbar (pin it for quick access).

## 📖 Usage Guide

*(Note: The extension UI is in Vietnamese.)*

1. **Open the All-in-One Popup Mini-App:** Click the extension icon in the toolbar (`390px` tabbed popup with a **Dashboard ↗** button in the header to open `options.html` anytime).
   - **Tab 1 (`Điều khiển`):**
     - **Microsoft Rewards · Desktop card:** Shows current Desktop search points and remaining searches (click `↻` to refresh, or **Mở Microsoft Rewards để đăng nhập** if not signed in).
     - **Chạy đủ Desktop:** Checks your Desktop search quota and automatically runs the exact remaining searches needed.
     - **Chạy thủ công (N lượt):** Starts a manual session using your configured `tabsToOpen` setting.
     - **Stop:** Immediately aborts an in-progress session.
   - **Tab 2 (`Tùy chọn`):** Configure manual search count (`1`–`100`), delay mode (`immediate`, `fixed` `1`–`25`s, or `random` `5`–`20`s), and toggles (`useTrendingTopics`, `runInBackground`, `autoCloseTab`) right inside the popup.
   - **Tab 3 (`Tin hot & Chủ đề`):** Toggle the 5 official RSS sources, refresh/preview today's hot topics, edit custom topics, or restore the 20 sample topics.

2. **Full Left-Sidebar Dashboard (`options.html` via `Dashboard ↗`):**
   - **General Settings (`Cài đặt chung`):** Full-width configuration for search counts, delays, trending news, background tab, and auto-close.
   - **Trending & Custom Topics (`Tin hot & Chủ đề`):** Manage RSS sources, preview/copy trending keywords, edit custom topics, or upload a `.txt` file.
   - **Activity Logs (`Nhật ký`):** Inspect the last 7 days of run history, clear logs, or reset used topics.
   - **About (`Giới thiệu`):** View the extension version, author (`duyaivy`), and changelog.

## 🛠️ Development

Pure Vanilla JS/HTML/CSS with zero external dependencies:

- **`manifest.json`**: Manifest V3 configuration using PNG icons (`icons/icon16.png`, `icons/icon48.png`, `icons/icon128.png`), `"permissions": ["storage"]`, and scoped `"host_permissions"` for `rewards.bing.com` and the 5 RSS news domains.
- **`background.js`**: Service worker orchestrator:
  - Pure-JS XML/RSS parser (`parseRssTitles()`, `normalizeHeadlineToQuery()`, `decodeXmlEntities()`) + 4-hour/daily cache (`getTrendingNewsTopics()`).
  - Seeds 20 default sample custom topics (`ensureDefaultCustomTopicsSeeded()`), memoizes `topics.json` (`ensureTopicsLoaded()`), and sanitizes settings (`getSettings()`).
  - Fetches and parses Desktop Rewards quota (`fetchRewardsDesktopStatus()`, `parseRewardsDesktopStatus()`).
  - Unbiased Fisher-Yates topic selection (`selectSearchTopics()`) with prototype-safe `seenTopics` lookup.
  - Single-tab sequential execution (`runSearchSession()`) using `waitForTabComplete()`, `abortableSleep()`, `runInBackground` / `autoCloseTab` support, and per-session `chrome.tabs.onRemoved` cleanup in `finally`.
  - Session state persistence and stale-badge reconciliation via `chrome.storage.session` (`sessionState`).
  - Runtime message sender validation (`sender.id === chrome.runtime.id`).
- **`options.js` / `options.html`**: Left-sidebar Dark Slate & Emerald Teal Dashboard structured into `UI`, `Storage`, and `App` modules, using DOM element creation + `textContent` (no `innerHTML`), `chrome.runtime.lastError` rejection handling, strict integer validation, and upload limits.
- **`popup.js` / `popup.html`**: All-in-one 3-tab popup mini-app (`Điều khiển`, `Tùy chọn`, `Tin hot & Chủ đề`) with a `Dashboard ↗` launcher (`chrome.runtime.openOptionsPage()`), Desktop Rewards progress, inline settings/topic editing, runtime message syncing + polling, and `pagehide` timer cleanup.

### Debugging

- **Service worker:** Open `chrome://extensions` (or `edge://extensions`), locate **Rewards Helper**, and click the **service worker** inspect link.
- **Popup / Options page:** Right-click the popup or options page and select **Inspect**.

## 🤝 Contributing

Contributions are welcome. Feel free to open an Issue to discuss major changes or submit a Pull Request for bug fixes and improvements.

---

<p align="center">Rewards Helper ©2026 · by duyaivy · Version 1.0</p>
