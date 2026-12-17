if (typeof importScripts === 'function' && !globalThis.RewardsUpdateUtils) {
  importScripts('update-utils.js');
}

const ALLOWED_DELAY_MODES = new Set(['immediate', 'fixed', 'random']);
const ALLOWED_RUN_MODES = new Set(['auto_desktop', 'manual']);
const ALLOWED_STEALTH_LEVELS = new Set(['light', 'balanced', 'strict']);
const BING_HOME_URL = 'https://www.bing.com/';
const BING_VISUAL_SEARCH_URL = 'https://www.bing.com/visualsearch';
const BING_HP_IMAGE_ARCHIVE_URL = 'https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n=8&mkt=vi-VN';
const MAX_VISUAL_IMAGE_BYTES = 2 * 1024 * 1024;
const STEALTH_PROFILES = {
  light: {
    typingMinMs: 25,
    typingMaxMs: 70,
    wordPauseMinMs: 60,
    wordPauseMaxMs: 160,
    typoChance: 0.04,
    thinkPauseChance: 0.12,
    thinkPauseMinMs: 260,
    thinkPauseMaxMs: 620,
    midWordPauseChance: 0.03,
    midWordPauseMinMs: 150,
    midWordPauseMaxMs: 320,
    maxThinkPauses: 1,
    typingDeadlineMs: 8000,
    submitPauseMinMs: 250,
    submitPauseMaxMs: 650,
    initialReadMinMs: 700,
    initialReadMaxMs: 1500,
    scrollStepsMin: 1,
    scrollStepsMax: 2,
    scrollPxMin: 180,
    scrollPxMax: 420,
    scrollPauseMinMs: 500,
    scrollPauseMaxMs: 1200,
    scrollBackChance: 0.15,
    hoverChance: 0.45,
    paaClickChance: 0.08,
    clickResultChance: 0.22,
    dwellMinMs: 2500,
    dwellMaxMs: 4800,
    postReturnMinMs: 600,
    postReturnMaxMs: 1200,
    breakEveryMin: 6,
    breakEveryMax: 8,
    breakMinMs: 8000,
    breakMaxMs: 16000,
    randomDelayMinMs: 3500,
    randomDelayMaxMs: 11000,
  },
  balanced: {
    typingMinMs: 40,
    typingMaxMs: 115,
    wordPauseMinMs: 90,
    wordPauseMaxMs: 240,
    typoChance: 0.08,
    thinkPauseChance: 0.22,
    thinkPauseMinMs: 380,
    thinkPauseMaxMs: 950,
    midWordPauseChance: 0.05,
    midWordPauseMinMs: 200,
    midWordPauseMaxMs: 460,
    maxThinkPauses: 2,
    typingDeadlineMs: 11000,
    submitPauseMinMs: 450,
    submitPauseMaxMs: 1150,
    initialReadMinMs: 1200,
    initialReadMaxMs: 2800,
    scrollStepsMin: 2,
    scrollStepsMax: 4,
    scrollPxMin: 200,
    scrollPxMax: 520,
    scrollPauseMinMs: 750,
    scrollPauseMaxMs: 2100,
    scrollBackChance: 0.3,
    hoverChance: 0.7,
    paaClickChance: 0.15,
    clickResultChance: 0.45,
    dwellMinMs: 3800,
    dwellMaxMs: 8200,
    postReturnMinMs: 900,
    postReturnMaxMs: 2000,
    breakEveryMin: 4,
    breakEveryMax: 6,
    breakMinMs: 15000,
    breakMaxMs: 32000,
    randomDelayMinMs: 5000,
    randomDelayMaxMs: 16000,
  },
  strict: {
    typingMinMs: 55,
    typingMaxMs: 145,
    wordPauseMinMs: 130,
    wordPauseMaxMs: 340,
    typoChance: 0.11,
    thinkPauseChance: 0.32,
    thinkPauseMinMs: 520,
    thinkPauseMaxMs: 1450,
    midWordPauseChance: 0.07,
    midWordPauseMinMs: 260,
    midWordPauseMaxMs: 600,
    maxThinkPauses: 3,
    typingDeadlineMs: 14500,
    submitPauseMinMs: 650,
    submitPauseMaxMs: 1600,
    initialReadMinMs: 1800,
    initialReadMaxMs: 4000,
    scrollStepsMin: 3,
    scrollStepsMax: 5,
    scrollPxMin: 180,
    scrollPxMax: 480,
    scrollPauseMinMs: 1100,
    scrollPauseMaxMs: 2800,
    scrollBackChance: 0.4,
    hoverChance: 0.85,
    paaClickChance: 0.22,
    clickResultChance: 0.65,
    dwellMinMs: 5200,
    dwellMaxMs: 11500,
    postReturnMinMs: 1200,
    postReturnMaxMs: 2800,
    breakEveryMin: 3,
    breakEveryMax: 4,
    breakMinMs: 25000,
    breakMaxMs: 52000,
    randomDelayMinMs: 8000,
    randomDelayMaxMs: 22000,
  },
};
const MIN_TABS = 1;
const MAX_TABS = 100;
const MIN_FIXED_DELAY = 1;
const MAX_FIXED_DELAY = 25;
const RANDOM_DELAY_MIN_MS = 5000;
const RANDOM_DELAY_MAX_MS = 20000;
const IMMEDIATE_LOAD_TIMEOUT_MS = 15000;
const FINAL_LOAD_TIMEOUT_MS = 8000;
const REWARDS_EARN_URL = 'https://rewards.bing.com/earn';
const REWARDS_USERINFO_URL = 'https://rewards.bing.com/api/getuserinfo?type=1';
const REWARDS_FETCH_TIMEOUT_MS = 10000;
const REWARDS_SCRAPE_DEADLINE_MS = 14000;
const LAST_REWARDS_KEY = 'lastRewardsStatus';
const MAX_AUTO_TOPUP_ROUNDS = 3;
const DAILY_TASK_SETTLE_MS = 2500;
const MAX_DAILY_SET_ITEMS = 5;
const MAX_KEEP_EARNING_ITEMS = 12;
const SESSION_STATE_KEY = 'sessionState';
const UPDATE_CACHE_KEY = 'updateStatusCache';
const DISMISSED_UPDATE_KEY = 'dismissedUpdateVersion';
const UPDATE_FETCH_TIMEOUT_MS = 8000;
let pendingUpdateCheckPromise = null;
const TRENDING_CACHE_KEY = 'trendingTopicsCache';
const TRENDING_CACHE_TTL_MS = 4 * 60 * 60 * 1000;
const RSS_FETCH_TIMEOUT_MS = 8000;
const MAX_RSS_BYTES = 512 * 1024;
const MAX_ITEMS_PER_SOURCE = 25;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const NEWS_SOURCES = [
  { id: 'google_trends', name: 'Google Trends VN', url: 'https://trends.google.com/trending/rss?geo=VN' },
  { id: 'vnexpress', name: 'VnExpress', url: 'https://vnexpress.net/rss/tin-moi-nhat.rss' },
  { id: 'tuoitre', name: 'Tuổi Trẻ', url: 'https://tuoitre.vn/rss/tin-moi-nhat.rss' },
  { id: 'dantri', name: 'Dân Trí', url: 'https://dantri.com.vn/rss/home.rss' },
  { id: 'google_news', name: 'Google News VN', url: 'https://news.google.com/rss?hl=vi&gl=VN&ceid=VN:vi' },
];
const ALLOWED_NEWS_SOURCE_IDS = new Set(NEWS_SOURCES.map((s) => s.id));

const DEFAULT_CUSTOM_TOPICS = [
  'Thời tiết Hà Nội hôm nay',
  'Giá vàng SJC mới nhất',
  'Lịch thi đấu bóng đá Ngoại Hạng Anh',
  'Cách nấu phở bò chuẩn vị Hà Nội',
  'Tin tức công nghệ AI mới nhất',
  'Top địa điểm du lịch Đà Lạt đẹp',
  'Tỷ giá USD ngân hàng hôm nay',
  'Hướng dẫn pha cà phê phin ngon',
  'Lịch sử các triều đại Việt Nam',
  'Mẹo tối ưu pin laptop Windows',
  'Phim chiếu rạp hay nhất tháng này',
  'Cách trồng cây trầu bà thủy sinh',
  'Công thức làm bánh mì tại nhà',
  'Kinh nghiệm du lịch Phú Quốc tự túc',
  'Lợi ích của việc chạy bộ mỗi sáng',
  'Các phím tắt hữu ích trên Chrome',
  'Sách hay nên đọc về tài chính cá nhân',
  'Cách chọn bàn phím cơ cho người mới',
  'Những kỳ quan thiên nhiên thế giới',
  'Món ăn ngon đặc sản miền Trung',
];

let topics = null;
let topicsLoadPromise = null;
let isRunning = false;
let stopRequested = false;
let openedTabs = 0;
let totalTabs = 0;
let sessionPhase = '';
let sessionPhaseLabel = '';
let activeTabId = null;
let tabClosedMidSession = false;
let badgeClearTimer = null;
let activeAbortController = null;
let reconcilePromise = null;
let cachedReportActivityAction = { dplId: '', actionId: '' };
let lastEarnHtmlMeta = { dplId: '', scriptUrls: [] };
const LIVE_REFRESH_MIN_INTERVAL_MS = 5000;
let liveRefreshPromise = null;
let lastLiveRefreshAt = 0;

function isEdgeBrowser() {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.userAgent === 'string' &&
    /\bEdg(?:A|iOS)?\//i.test(navigator.userAgent)
  );
}

function cleanRscString(val) {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed || trimmed === '$undefined' || trimmed.startsWith('$')) return '';
  return trimmed;
}

function extractReportActivityActionIdFromJs(jsText) {
  const src = typeof jsText === 'string' ? jsText : '';
  if (!src) return '';
  const primary = src.match(/createServerReference\)\(["']([0-9a-f]{32,64})["'][^)]{0,160}["']reportActivity["']\)/);
  if (primary && primary[1]) return primary[1];
  const fallback = src.match(/["']([0-9a-f]{32,64})["'][^)]{0,160}["']reportActivity["']/);
  return fallback && fallback[1] ? fallback[1] : '';
}

function extractEarnHtmlMeta(html) {
  const source = typeof html === 'string' ? html : '';
  const dplMatch = source.match(/data-dpl-id=["']([^"']+)["']/i);
  const dplId = dplMatch && dplMatch[1] ? dplMatch[1].trim() : '';
  const scriptUrls = [];
  const seen = new Set();
  const re = /src=["'](\/_next\/static\/chunks\/[^"']+\.js[^"']*)["']/g;
  let m;
  while ((m = re.exec(source)) !== null) {
    const full = `https://rewards.bing.com${m[1]}`;
    if (!seen.has(full)) {
      seen.add(full);
      scriptUrls.push(full);
    }
  }
  return { dplId, scriptUrls };
}

// --- Helpers to build realistic Bing search URLs & human-like timing/queries ---
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randHex = (len = 8) => {
  let s = '';
  const hex = '0123456789abcdef';
  for (let i = 0; i < len; i++) s += hex[Math.floor(Math.random() * hex.length)];
  return s;
};

/**
 * Generates a bell-shaped, slightly right-skewed integer in [min, max]
 * to avoid flat uniform mechanical timing distributions.
 */
function humanSkewedRandInt(min, max) {
  if (max <= min) return min;
  const bell = (Math.random() + Math.random()) / 2;
  const skewed = Math.pow(bell, 1.15);
  return Math.max(min, Math.min(max, Math.round(min + skewed * (max - min))));
}

function isBingHostUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'www.bing.com' || host === 'bing.com';
  } catch (_err) {
    return false;
  }
}

/**
 * Lightly naturalizes a search query so long RSS headlines resemble how real users type.
 */
function naturalizeSearchQuery(rawQuery) {
  const original = String(rawQuery || '').trim();
  if (original.length < 4) return original;

  let q = original
    .replace(/^(?:\[[^\]]{1,24}\]|\([^)]{1,24}\))\s*/g, '')
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (q.length > 45) {
    const sepMatch = q.match(/^(.+?)(?::\s+|\s+[–—-]\s+)(.+)$/);
    if (sepMatch && Math.random() < 0.55) {
      const left = sepMatch[1].trim();
      const right = sepMatch[2].trim();
      const candidate = right.length >= 14 && right.length <= 58
        ? right
        : (left.length >= 14 ? left : q);
      q = candidate;
    }
  }

  if (q.length > 55) {
    const words = q.split(/\s+/).filter(Boolean);
    if (words.length > 6) {
      const targetWords = Math.max(3, Math.min(words.length, randInt(5, 9)));
      const trimmed = words.slice(0, targetWords).join(' ').replace(/[,:;–—-]+$/, '').trim();
      if (trimmed.length >= 12) {
        q = trimmed;
      }
    }
  }

  const caseRoll = Math.random();
  if (caseRoll < 0.35) {
    q = q.toLowerCase();
  } else if (caseRoll < 0.55 && q.length > 1) {
    q = q.charAt(0).toLowerCase() + q.slice(1);
  }

  return q.length >= 3 ? q : original;
}

function buildBingUrl(query, opts = {}) {
  const q = encodeURIComponent(query);
  const forms = ['QBLH', 'QBRE', 'HDRSC1'];
  const form = opts.FORM || forms[randInt(0, forms.length - 1)];
  const pq = encodeURIComponent(String(opts.pq || query).toLowerCase());
  const sc = opts.sc || `0-${Math.min(String(query || '').length, 30)}`;
  const cvid = String(opts.cvid || randHex(32)).toUpperCase();

  const params = [
    `q=${q}`,
    `form=${form}`,
    'sp=-1',
    'lq=0',
    `pq=${pq}`,
    `sc=${sc}`,
    'qs=n',
    'sk=',
    `cvid=${cvid}`,
  ];

  return `https://www.bing.com/search?${params.join('&')}`;
}

/**
 * Builds a Bing Visual Search URL from an HTTPS news image URL.
 * @param {string} imageUrl - Validated HTTPS image URL.
 * @returns {string} Bing Visual Search URL or empty string if invalid.
 */
function buildBingVisualSearchUrl(imageUrl) {
  const safe = sanitizeNewsImageUrl(imageUrl);
  if (!safe) return '';
  return `https://www.bing.com/images/search?view=detailv2&iss=sbi&form=SBIVSP&sbisrc=UrlPaste&q=imgurl:${encodeURIComponent(safe)}`;
}

function isValidInt(value, min, max) {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

function isValidTopicsObject(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  return Object.values(data).some((list) => Array.isArray(list) && list.length > 0);
}

/**
 * Loads and caches topics.json using a single shared in-flight Promise.
 * Clears the in-flight reference on completion so transient failures can be retried.
 * @returns {Promise<object>} The validated topics map.
 */
async function ensureTopicsLoaded() {
  if (topics) return topics;
  if (topicsLoadPromise) return topicsLoadPromise;

  topicsLoadPromise = (async () => {
    const response = await fetch(chrome.runtime.getURL('topics.json'));
    if (!response.ok) {
      throw new Error(`Failed to fetch topics: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    if (!isValidTopicsObject(data)) {
      throw new Error('Invalid topics.json structure.');
    }
    topics = data;
    console.log('Topics loaded successfully.');
    return topics;
  })();

  try {
    return await topicsLoadPromise;
  } finally {
    topicsLoadPromise = null;
  }
}

/**
 * Copies seenTopics into a null-prototype object so prototype keys cannot collide.
 * @param {unknown} raw - Value loaded from storage.
 * @returns {Record<string, number>} Sanitized null-prototype lookup map.
 */
function normalizeSeenTopics(raw) {
  const safeMap = Object.create(null);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return safeMap;
  }
  for (const key of Object.keys(raw)) {
    const val = raw[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      safeMap[key] = val;
    }
  }
  return safeMap;
}

/**
 * Serializes a null-prototype seenTopics map to a plain object for storage.
 * Preserves literal keys such as "__proto__" without mutating prototypes.
 * @param {Record<string, number>} map - The null-prototype map.
 * @returns {object} Plain object ready for chrome.storage.local.
 */
function serializeSeenTopics(map) {
  return Object.fromEntries(Object.entries(map));
}

/**
 * Returns an unbiased Fisher-Yates shuffled shallow copy of an array.
 * @param {Array} array - Input items.
 * @returns {Array} Shuffled copy.
 */
function fisherYatesShuffle(array) {
  const copy = array.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Resolves after `ms` milliseconds or immediately when `signal` aborts.
 * @param {number} ms - Delay duration in milliseconds.
 * @param {AbortSignal} [signal] - Optional abort signal.
 * @returns {Promise<void>}
 */
function abortableSleep(ms, signal) {
  if (signal && signal.aborted) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timerId);
      if (signal) {
        signal.removeEventListener('abort', finish);
      }
      resolve();
    };
    const timerId = setTimeout(finish, ms);
    if (signal) {
      signal.addEventListener('abort', finish, { once: true });
    }
  });
}

/**
 * MV3-safe sleep for longer waits (e.g. micro-breaks or page dwell).
 * Wakes in short chunks to ping chrome.tabs.get(tabId) so Chrome's 30s service-worker
 * idle timer does not terminate the worker and tab closure is noticed promptly.
 */
async function keepAliveAbortableSleep(tabId, totalMs, signal, onTick = null) {
  if (totalMs <= 0 || stopRequested || tabClosedMidSession || (signal && signal.aborted)) {
    return;
  }
  const endTime = Date.now() + totalMs;
  const chunkMs = typeof onTick === 'function' ? 2000 : 5000;
  let lastPingAt = Date.now();

  while (Date.now() < endTime) {
    if (stopRequested || tabClosedMidSession || (signal && signal.aborted)) {
      return;
    }
    const remainingMs = endTime - Date.now();
    if (remainingMs <= 0) break;

    if (typeof onTick === 'function') {
      try {
        onTick(Math.max(1, Math.ceil(remainingMs / 1000)));
      } catch (_err) {
        // Ignore tick callback errors
      }
    }

    await abortableSleep(Math.min(chunkMs, remainingMs), signal);

    if (stopRequested || tabClosedMidSession || (signal && signal.aborted)) {
      return;
    }

    if (typeof tabId === 'number' && Date.now() - lastPingAt >= 8000) {
      lastPingAt = Date.now();
      try {
        await chrome.tabs.get(tabId);
      } catch (_err) {
        tabClosedMidSession = true;
        activeTabId = null;
        return;
      }
    }
  }
}

/**
 * Tracks a tab navigation that begins after a script-initiated action (form submit or link click).
 * Exposes `waitForStart(ms)` so callers quickly detect whether navigation actually started,
 * and `promise` which resolves once the new page reaches `status === 'complete'`.
 */
function createNavigationWaiter(tabId, timeoutMs, signal) {
  let settled = false;
  let sawLoading = false;
  let timerId = null;
  let resolveComplete = null;
  let resolveStart = null;

  const startPromise = new Promise((resolve) => {
    resolveStart = resolve;
  });

  const cleanup = () => {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
    chrome.tabs.onUpdated.removeListener(onUpdated);
    if (signal) {
      signal.removeEventListener('abort', onAbort);
    }
  };

  const finish = (completed) => {
    if (settled) return;
    settled = true;
    cleanup();
    if (resolveStart) resolveStart(sawLoading);
    if (resolveComplete) resolveComplete({ navigated: sawLoading, completed: Boolean(completed) });
  };

  const onUpdated = (updatedTabId, changeInfo) => {
    if (updatedTabId !== tabId || !changeInfo) return;
    if (changeInfo.status === 'loading' || typeof changeInfo.url === 'string') {
      if (!sawLoading) {
        sawLoading = true;
        if (resolveStart) resolveStart(true);
      }
    }
    if (sawLoading && changeInfo.status === 'complete') {
      finish(true);
    }
  };

  const onAbort = () => {
    finish(false);
  };

  const promise = new Promise((resolve) => {
    resolveComplete = resolve;
    if (signal && signal.aborted) {
      settled = true;
      if (resolveStart) resolveStart(false);
      resolve({ navigated: false, completed: false });
      return;
    }
    chrome.tabs.onUpdated.addListener(onUpdated);
    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true });
    }
    timerId = setTimeout(() => finish(false), timeoutMs);
  });

  const waitForStart = (startTimeoutMs = 3000) => {
    if (sawLoading) return Promise.resolve(true);
    if (settled || (signal && signal.aborted)) return Promise.resolve(false);
    return new Promise((resolve) => {
      let done = false;
      const doneWith = (val) => {
        if (done) return;
        done = true;
        clearTimeout(t);
        resolve(val);
      };
      const t = setTimeout(() => doneWith(sawLoading), startTimeoutMs);
      startPromise.then((val) => doneWith(Boolean(val)));
    });
  };

  return {
    promise,
    waitForStart,
    cancel: () => finish(false),
  };
}

/**
 * Waits for a specific tab to reach `status === 'complete'`, bounded by timeout and abort signal.
 * @param {number} tabId - Target tab ID.
 * @param {number} timeoutMs - Fallback timeout in milliseconds.
 * @param {AbortSignal} [signal] - Optional abort signal.
 * @returns {{ promise: Promise<void>, cancel: () => void }}
 */
function createTabLoadWaiter(tabId, timeoutMs, signal) {
  let settled = false;
  let timerId = null;
  let resolveFn = null;

  const cleanup = () => {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
    chrome.tabs.onUpdated.removeListener(onUpdated);
    if (signal) {
      signal.removeEventListener('abort', onAbort);
    }
  };

  const settle = () => {
    if (settled) return;
    settled = true;
    cleanup();
    if (resolveFn) resolveFn();
  };

  const onUpdated = (updatedTabId, changeInfo) => {
    if (updatedTabId === tabId && changeInfo && changeInfo.status === 'complete') {
      settle();
    }
  };

  const onAbort = () => {
    settle();
  };

  const promise = new Promise((resolve) => {
    resolveFn = resolve;
    if (signal && signal.aborted) {
      settled = true;
      resolve();
      return;
    }
    chrome.tabs.onUpdated.addListener(onUpdated);
    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true });
    }
    timerId = setTimeout(settle, timeoutMs);
  });

  return { promise, cancel: settle };
}

/**
 * Waits for a tab to finish loading (`status === 'complete'`), bounded by timeout and abort signal.
 * Checks current tab state to avoid missing fast loads and always cleans up listeners/timers.
 * @param {number} tabId - Target tab ID.
 * @param {number} [timeoutMs=IMMEDIATE_LOAD_TIMEOUT_MS] - Fallback timeout in milliseconds.
 * @param {AbortSignal} [signal] - Optional abort signal.
 */
async function waitForTabComplete(tabId, timeoutMs = IMMEDIATE_LOAD_TIMEOUT_MS, signal) {
  if (signal && signal.aborted) return;
  const waiter = createTabLoadWaiter(tabId, timeoutMs, signal);
  try {
    const currentTab = await chrome.tabs.get(tabId);
    if (currentTab && currentTab.status === 'complete') {
      waiter.cancel();
      return;
    }
  } catch (_err) {
    waiter.cancel();
    return;
  }
  await waiter.promise;
}

function sendStatus() {
  try {
    const maybePromise = chrome.runtime.sendMessage({
      type: 'status',
      isRunning,
      openedTabs,
      totalTabs,
      phase: sessionPhase,
      phaseLabel: sessionPhaseLabel,
    });
    if (maybePromise && typeof maybePromise.catch === 'function') {
      maybePromise.catch(() => {});
    }
  } catch (_e) {
    // Popup or options listener may not be open
  }
}

async function persistSessionState() {
  if (!chrome.storage || !chrome.storage.session) return;
  try {
    await chrome.storage.session.set({
      [SESSION_STATE_KEY]: {
        isRunning,
        openedTabs,
        totalTabs,
        phase: sessionPhase,
        phaseLabel: sessionPhaseLabel,
        tabId: activeTabId,
      },
    });
  } catch (error) {
    console.error('Failed to persist session state:', error);
  }
}

/**
 * Reconciles stale session state after unexpected MV3 Service Worker termination.
 * If this worker instance has no active run in memory but session storage still marks
 * a session as running, resets the stale state and clears the extension badge.
 */
function reconcileSessionState() {
  if (isRunning) return Promise.resolve();
  if (reconcilePromise) return reconcilePromise;

  reconcilePromise = (async () => {
    if (!chrome.storage || !chrome.storage.session) return;
    try {
      const data = await chrome.storage.session.get(SESSION_STATE_KEY);
      const stored = data && data[SESSION_STATE_KEY];
      if (!isRunning && stored && stored.isRunning) {
        isRunning = false;
        stopRequested = false;
        openedTabs = 0;
        totalTabs = 0;
        sessionPhase = '';
        sessionPhaseLabel = '';
        activeTabId = null;
        tabClosedMidSession = false;
        await chrome.storage.session.set({
          [SESSION_STATE_KEY]: {
            isRunning: false,
            openedTabs: 0,
            totalTabs: 0,
            phase: '',
            phaseLabel: '',
            tabId: null,
          },
        });
        await chrome.action.setBadgeText({ text: '' }).catch(() => {});
      }
    } catch (error) {
      console.error('Failed to reconcile session state:', error);
    } finally {
      reconcilePromise = null;
    }
  })();

  return reconcilePromise;
}

function clearPendingBadgeTimer() {
  if (badgeClearTimer !== null) {
    clearTimeout(badgeClearTimer);
    badgeClearTimer = null;
  }
}

function requestStop() {
  stopRequested = true;
  if (activeAbortController) {
    activeAbortController.abort('stop');
  }
}

async function resetState() {
  isRunning = false;
  stopRequested = false;
  openedTabs = 0;
  totalTabs = 0;
  sessionPhase = '';
  sessionPhaseLabel = '';
  activeTabId = null;
  tabClosedMidSession = false;
  activeAbortController = null;

  await persistSessionState();

  clearPendingBadgeTimer();
  badgeClearTimer = setTimeout(() => {
    badgeClearTimer = null;
    if (!isRunning) {
      chrome.action.setBadgeText({ text: '' }).catch(() => {});
    }
  }, 2000);

  sendStatus();
}

/**
 * Seeds 20 default mock custom topics once if the user has not configured customTopics yet.
 */
async function ensureDefaultCustomTopicsSeeded() {
  try {
    const data = await chrome.storage.local.get(['customTopics', 'customTopicsSeeded']);
    if (!data.customTopicsSeeded) {
      if (!Array.isArray(data.customTopics) || data.customTopics.length === 0) {
        await chrome.storage.local.set({
          customTopics: DEFAULT_CUSTOM_TOPICS.slice(),
          customTopicsSeeded: true,
        });
      } else {
        await chrome.storage.local.set({ customTopicsSeeded: true });
      }
    }
  } catch (error) {
    console.error('Failed to seed default custom topics:', error);
  }
}

/**
 * Sanitizes a Rewards activity destination URL, restricting it to HTTPS on
 * official Microsoft Rewards destination domains (bing.com, msn.com, microsoft.com, microsoftstart.com).
 * @param {unknown} rawUrl - Raw URL or relative path from Rewards page/API.
 * @returns {string} Sanitized HTTPS URL or empty string if disallowed.
 */
function sanitizeDailySetUrl(rawUrl) {
  const str = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!str) return '';
  try {
    const parsed = new URL(str, 'https://rewards.bing.com');
    if (parsed.protocol !== 'https:') return '';
    const host = parsed.hostname.toLowerCase();
    const allowedDomains = ['bing.com', 'msn.com', 'microsoft.com', 'microsoftstart.com'];
    if (allowedDomains.some((d) => host === d || host.endsWith(`.${d}`))) {
      return parsed.href;
    }
    return '';
  } catch (_e) {
    return '';
  }
}

/**
 * Normalizes extracted Daily Set Streak data into a clean, bounded structure.
 * @param {unknown} rawDailySet - Raw dailySet object from DOM/API extraction.
 * @returns {{ total: number, completed: number, remaining: number, items: Array<object> } | null}
 */
function normalizeDailySet(rawDailySet) {
  if (!rawDailySet || typeof rawDailySet !== 'object') return null;

  const rawItems = Array.isArray(rawDailySet.items) ? rawDailySet.items : [];
  const items = [];
  const seenKeys = new Set();

  for (const entry of rawItems) {
    if (!entry || typeof entry !== 'object') continue;
    const title = typeof entry.title === 'string' ? entry.title.trim() : '';
    const description = typeof entry.description === 'string' ? entry.description.trim() : '';
    const destinationUrl = sanitizeDailySetUrl(entry.destinationUrl);
    if (!title && !destinationUrl) continue;

    const dedupeKey = `${title.toLowerCase()}||${destinationUrl.toLowerCase()}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    const points = typeof entry.points === 'number' && Number.isFinite(entry.points) && entry.points > 0
      ? Math.floor(entry.points)
      : null;

    items.push({
      title: title || 'Daily Set activity',
      description,
      destinationUrl,
      complete: Boolean(entry.complete),
      points,
      promotionType: typeof entry.promotionType === 'string' ? entry.promotionType.trim() : '',
      offerId: cleanRscString(entry.offerId),
      hash: cleanRscString(entry.hash),
      isPromotional: typeof entry.isPromotional === 'boolean' ? entry.isPromotional : null,
      isLocked: entry.isLocked === true,
      activityType: typeof entry.activityType === 'number' && Number.isFinite(entry.activityType) ? entry.activityType : null,
    });

    if (items.length >= MAX_DAILY_SET_ITEMS) break;
  }

  const rawTotal = typeof rawDailySet.total === 'number' && Number.isFinite(rawDailySet.total)
    ? Math.max(0, Math.floor(rawDailySet.total))
    : 0;
  const rawCompleted = typeof rawDailySet.completed === 'number' && Number.isFinite(rawDailySet.completed)
    ? Math.max(0, Math.floor(rawDailySet.completed))
    : 0;

  const total = items.length > 0 ? items.length : rawTotal;
  const completed = items.length > 0
    ? items.filter((item) => item.complete).length
    : Math.min(total, rawCompleted);
  const remaining = Math.max(0, total - completed);

  if (total === 0 && items.length === 0) return null;
  return { total, completed, remaining, items };
}

/**
 * Extracts today's Daily Set promotions from a getuserinfo dashboard payload.
 * @param {object} dashboard - `data.dashboard` from getuserinfo.
 * @returns {object|null}
 */
function extractDailySetFromDashboardApi(dashboard) {
  const promos = dashboard && dashboard.dailySetPromotions;
  if (!promos || typeof promos !== 'object') return null;

  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const yyyy = now.getFullYear();
  const mRaw = String(now.getMonth() + 1);
  const dRaw = String(now.getDate());
  const umm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const udd = String(now.getUTCDate()).padStart(2, '0');
  const uyyyy = now.getUTCFullYear();

  const candidateKeys = [
    `${mm}/${dd}/${yyyy}`,
    `${mRaw}/${dRaw}/${yyyy}`,
    `${yyyy}-${mm}-${dd}`,
    `${dd}/${mm}/${yyyy}`,
    `${umm}/${udd}/${uyyyy}`,
    `${uyyyy}-${umm}-${udd}`,
    `${udd}/${umm}/${uyyyy}`,
  ];

  let list = null;
  for (const k of candidateKeys) {
    if (Array.isArray(promos[k]) && promos[k].length > 0) {
      list = promos[k];
      break;
    }
  }

  if (!list) {
    const todayMid = new Date(yyyy, now.getMonth(), now.getDate()).getTime();
    let bestDiff = Infinity;
    for (const k of Object.keys(promos)) {
      if (!Array.isArray(promos[k]) || promos[k].length === 0) continue;
      let dTime = NaN;
      let m = k.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (m) {
        dTime = new Date(Number(m[3]), Number(m[1]) - 1, Number(m[2])).getTime();
      } else {
        m = k.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
        if (m) {
          dTime = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
        }
      }
      if (!Number.isFinite(dTime)) continue;
      const diff = Math.abs(dTime - todayMid);
      if (diff <= 24 * 60 * 60 * 1000 && diff < bestDiff) {
        bestDiff = diff;
        list = promos[k];
      }
    }
  }

  if (!list) {
    const nonEmptyKeys = Object.keys(promos).filter((k) => Array.isArray(promos[k]) && promos[k].length > 0);
    if (nonEmptyKeys.length === 1) {
      list = promos[nonEmptyKeys[0]];
    }
  }

  if (!Array.isArray(list) || list.length === 0) return null;

  const items = list.map((item) => {
    const attrs = (item && item.attributes && typeof item.attributes === 'object') ? item.attributes : {};
    const maxPts = typeof item?.pointProgressMax === 'number'
      ? item.pointProgressMax
      : (typeof item?.pointValue === 'number'
        ? item.pointValue
        : (Number.isFinite(Number(attrs.max)) ? Number(attrs.max) : null));
    const progPts = typeof item?.pointProgress === 'number' ? item.pointProgress : 0;
    const isDone = Boolean(
      item?.complete ||
      String(attrs.complete || '').toLowerCase() === 'true' ||
      (typeof maxPts === 'number' && maxPts > 0 && progPts >= maxPts)
    );
    return {
      title: String(item?.title || attrs.title || '').trim(),
      description: String(item?.description || attrs.description || '').trim(),
      destinationUrl: String(item?.destinationUrl || attrs.destination || '').trim(),
      complete: isDone,
      points: maxPts,
      promotionType: String(item?.promotionType || attrs.type || '').trim(),
      offerId: String(item?.name || item?.offerId || attrs.offerid || '').trim(),
      hash: String(item?.hash || attrs.hash || '').trim(),
      isPromotional: typeof item?.isPromotional === 'boolean' ? item.isPromotional : null,
      isLocked: item?.isLocked === true || String(attrs.is_locked || '').toLowerCase() === 'true',
      activityType: typeof item?.type === 'number' && Number.isFinite(item.type) ? item.type : null,
    };
  });

  return normalizeDailySet({ items });
}

/**
 * Normalizes extracted Keep earning offers (strictly keeping point-giving offers only).
 * @param {unknown} rawKeepEarning - Raw keepEarning object from DOM/API extraction.
 * @returns {object|null}
 */
function normalizeKeepEarning(rawKeepEarning) {
  if (!rawKeepEarning || typeof rawKeepEarning !== 'object') return null;

  const rawItems = Array.isArray(rawKeepEarning.items) ? rawKeepEarning.items : [];
  const items = [];
  const seenKeys = new Set();

  for (const entry of rawItems) {
    if (!entry || typeof entry !== 'object') continue;
    const title = typeof entry.title === 'string' ? entry.title.trim() : '';
    const description = typeof entry.description === 'string' ? entry.description.trim() : '';
    const destinationUrl = sanitizeDailySetUrl(entry.destinationUrl);
    const points = typeof entry.points === 'number' && Number.isFinite(entry.points) && entry.points > 0
      ? Math.floor(entry.points)
      : null;

    // Exclude 0-point promotional cards (Bing Wallpaper, Referrals, EPL guide, etc.)
    if (!points || (!title && !destinationUrl)) continue;

    const dedupeKey = `${title.toLowerCase()}||${destinationUrl.toLowerCase()}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    items.push({
      title: title || 'Keep earning activity',
      description,
      destinationUrl,
      complete: Boolean(entry.complete),
      points,
      promotionType: typeof entry.promotionType === 'string' ? entry.promotionType.trim() : '',
      offerId: cleanRscString(entry.offerId),
      hash: cleanRscString(entry.hash),
      isPromotional: typeof entry.isPromotional === 'boolean' ? entry.isPromotional : null,
      isLocked: entry.isLocked === true,
      activityType: typeof entry.activityType === 'number' && Number.isFinite(entry.activityType) ? entry.activityType : null,
    });

    if (items.length >= MAX_KEEP_EARNING_ITEMS) break;
  }

  const total = items.length > 0
    ? items.length
    : (typeof rawKeepEarning.total === 'number' && Number.isFinite(rawKeepEarning.total)
      ? Math.max(0, Math.floor(rawKeepEarning.total))
      : 0);
  const completed = items.length > 0
    ? items.filter((i) => i.complete).length
    : (typeof rawKeepEarning.completed === 'number' && Number.isFinite(rawKeepEarning.completed)
      ? Math.min(total, Math.max(0, Math.floor(rawKeepEarning.completed)))
      : 0);
  const totalPoints = items.length > 0
    ? items.reduce((acc, i) => acc + (i.points || 0), 0)
    : (typeof rawKeepEarning.totalPoints === 'number' && Number.isFinite(rawKeepEarning.totalPoints)
      ? Math.max(0, Math.floor(rawKeepEarning.totalPoints))
      : 0);
  const earnedPoints = items.length > 0
    ? items.reduce((acc, i) => acc + (i.complete ? (i.points || 0) : 0), 0)
    : (typeof rawKeepEarning.earnedPoints === 'number' && Number.isFinite(rawKeepEarning.earnedPoints)
      ? Math.min(totalPoints, Math.max(0, Math.floor(rawKeepEarning.earnedPoints)))
      : 0);
  const remaining = Math.max(0, total - completed);

  if (total === 0 && totalPoints === 0 && items.length === 0 && rawKeepEarning.known !== true) return null;
  const out = { totalPoints, earnedPoints, total, completed, remaining, items };
  if (rawKeepEarning.known === true) out.known = true;
  return out;
}

/**
 * Normalizes Bing Search Streak status (`Chuỗi tìm kiếm Bing`, e.g. `0/1` for +3 pts).
 * @param {unknown} rawSearchStreak - Raw searchStreak status.
 * @returns {object|null}
 */
function normalizeSearchStreak(rawSearchStreak) {
  if (!rawSearchStreak || typeof rawSearchStreak !== 'object' || !rawSearchStreak.available) {
    return null;
  }
  const total = typeof rawSearchStreak.total === 'number' && Number.isFinite(rawSearchStreak.total) && rawSearchStreak.total > 0
    ? Math.floor(rawSearchStreak.total)
    : 1;
  const completed = typeof rawSearchStreak.completed === 'number' && Number.isFinite(rawSearchStreak.completed)
    ? Math.min(total, Math.max(0, Math.floor(rawSearchStreak.completed)))
    : 0;
  const totalDays = typeof rawSearchStreak.totalDays === 'number' && Number.isFinite(rawSearchStreak.totalDays) && rawSearchStreak.totalDays > 0
    ? Math.floor(rawSearchStreak.totalDays)
    : 7;
  const completedDays = typeof rawSearchStreak.completedDays === 'number' && Number.isFinite(rawSearchStreak.completedDays)
    ? Math.min(totalDays, Math.max(0, Math.floor(rawSearchStreak.completedDays)))
    : 0;
  const todayPoints = typeof rawSearchStreak.todayPoints === 'number' && Number.isFinite(rawSearchStreak.todayPoints) && rawSearchStreak.todayPoints > 0
    ? Math.floor(rawSearchStreak.todayPoints)
    : 3;
  const bonusPoints = typeof rawSearchStreak.bonusPoints === 'number' && Number.isFinite(rawSearchStreak.bonusPoints) && rawSearchStreak.bonusPoints > 0
    ? Math.floor(rawSearchStreak.bonusPoints)
    : 100;
  return {
    available: true,
    total,
    completed,
    remaining: Math.max(0, total - completed),
    completedDays,
    totalDays,
    todayPoints,
    bonusPoints,
    isEnabled: rawSearchStreak.isEnabled !== false,
    destinationUrl: sanitizeDailySetUrl(rawSearchStreak.destinationUrl) || 'https://www.bing.com/?form=ML2PCO',
  };
}

/**
 * Normalizes Visual Search Streak status.
 * @param {unknown} rawVisualSearch - Raw visualSearch status.
 * @returns {{ available: boolean, total: number, completed: number, remaining: number, destinationUrl: string }|null}
 */
function normalizeVisualSearch(rawVisualSearch) {
  if (!rawVisualSearch || typeof rawVisualSearch !== 'object' || !rawVisualSearch.available) {
    return null;
  }
  const total = typeof rawVisualSearch.total === 'number' && Number.isFinite(rawVisualSearch.total) && rawVisualSearch.total > 0
    ? Math.floor(rawVisualSearch.total)
    : 1;
  const completed = typeof rawVisualSearch.completed === 'number' && Number.isFinite(rawVisualSearch.completed)
    ? Math.min(total, Math.max(0, Math.floor(rawVisualSearch.completed)))
    : 0;
  return {
    available: true,
    total,
    completed,
    remaining: Math.max(0, total - completed),
    destinationUrl: sanitizeDailySetUrl(rawVisualSearch.destinationUrl),
  };
}

/**
 * Extracts point-giving Keep earning offers from `dashboard.morePromotions`.
 * @param {object} dashboard - `data.dashboard` from getuserinfo.
 * @returns {object|null}
 */
function extractKeepEarningFromDashboardApi(dashboard) {
  const promos = dashboard && dashboard.morePromotions;
  if (!Array.isArray(promos) || promos.length === 0) return null;

  const items = [];
  for (const item of promos) {
    if (!item || typeof item !== 'object') continue;
    const attrs = (item.attributes && typeof item.attributes === 'object') ? item.attributes : {};
    const maxPts = typeof item.pointProgressMax === 'number'
      ? item.pointProgressMax
      : (typeof item.pointValue === 'number'
        ? item.pointValue
        : (Number.isFinite(Number(attrs.max)) ? Number(attrs.max) : null));
    if (!maxPts || maxPts <= 0) continue;

    const title = String(item.title || attrs.title || '').trim();
    const offerName = String(item.name || item.offerId || '').trim();
    const promoType = String(item.promotionType || attrs.type || '').trim();
    if (/(referral|wallpaper|appdownload|bingapp)/i.test(`${offerName} ${title} ${promoType}`)) {
      continue;
    }

    const progPts = typeof item.pointProgress === 'number' ? item.pointProgress : 0;
    const isDone = Boolean(
      item.complete ||
      String(attrs.complete || '').toLowerCase() === 'true' ||
      progPts >= maxPts
    );
    items.push({
      title,
      description: String(item.description || attrs.description || '').trim(),
      destinationUrl: String(item.destinationUrl || attrs.destination || '').trim(),
      complete: isDone,
      points: maxPts,
      promotionType: promoType,
      offerId: String(item.name || item.offerId || attrs.offerid || '').trim(),
      hash: String(item.hash || attrs.hash || '').trim(),
      isPromotional: typeof item.isPromotional === 'boolean' ? item.isPromotional : null,
      isLocked: item.isLocked === true || String(attrs.is_locked || '').toLowerCase() === 'true',
      activityType: typeof item.type === 'number' && Number.isFinite(item.type) ? item.type : null,
    });
  }

  return normalizeKeepEarning({ items });
}

/**
 * Normalizes Desktop search points progress and computes remaining search count
 * (3 points/search for 90/30-point caps, 5 points/search for 150/50-point caps).
 * @param {number} pointProgress - Current Desktop search points earned today.
 * @param {number} pointProgressMax - Daily Desktop search points cap.
 * @param {object} [extra] - Optional metadata (`pointsPerSearch`, `todayPoints`, `availablePoints`, `dailySet`, `keepEarning`, `visualSearch`, `diag`).
 * @returns {object} Normalized status payload.
 */
function buildRewardsStatus(pointProgress, pointProgressMax, extra = {}) {
  const safeProgress = typeof pointProgress === 'number' && Number.isFinite(pointProgress)
    ? Math.max(0, Math.floor(pointProgress))
    : 0;
  const safeMax = typeof pointProgressMax === 'number' && Number.isFinite(pointProgressMax)
    ? Math.max(0, Math.floor(pointProgressMax))
    : 0;

  let pointsPerSearch = isValidInt(extra.pointsPerSearch, 2, 10) ? extra.pointsPerSearch : null;
  if (!pointsPerSearch) {
    if (
      safeMax === 150 ||
      safeMax === 50 ||
      (safeMax > 0 && safeMax % 5 === 0 && safeMax % 3 !== 0)
    ) {
      pointsPerSearch = 5;
    } else {
      pointsPerSearch = 3;
    }
  }

  const remainingPoints = Math.max(0, safeMax - safeProgress);
  const remainingSearches = remainingPoints > 0
    ? Math.min(MAX_TABS, Math.ceil(remainingPoints / pointsPerSearch))
    : 0;
  const isCompleted = safeMax > 0 && remainingPoints === 0;

  return {
    ok: true,
    isEdge: isEdgeBrowser(),
    isCompleted,
    pointProgress: safeProgress,
    pointProgressMax: safeMax,
    remainingPoints,
    remainingSearches,
    pointsPerSearch,
    todayPoints: typeof extra.todayPoints === 'number' && Number.isFinite(extra.todayPoints) ? extra.todayPoints : null,
    availablePoints: typeof extra.availablePoints === 'number' && Number.isFinite(extra.availablePoints) ? extra.availablePoints : null,
    dailySet: normalizeDailySet(extra.dailySet),
    keepEarning: normalizeKeepEarning(extra.keepEarning),
    visualSearch: normalizeVisualSearch(extra.visualSearch),
    searchStreak: normalizeSearchStreak(extra.searchStreak),
    diag: extra.diag && typeof extra.diag === 'object' ? extra.diag : null,
    checkedAt: Date.now(),
  };
}

/**
 * Parses Microsoft Rewards getuserinfo payload and calculates Desktop search progress.
 * @param {unknown} data - Parsed JSON response from rewards.bing.com.
 * @returns {object} Normalized status object.
 */
function parseRewardsDesktopStatus(data) {
  const dashboard = data && data.dashboard;
  const userStatus = (dashboard && dashboard.userStatus) || (data && data.userStatus);
  const pcSearch = userStatus && userStatus.counters && userStatus.counters.pcSearch;
  if (!userStatus || !Array.isArray(pcSearch) || pcSearch.length === 0) {
    return {
      ok: false,
      reason: 'not_logged_in',
      error: 'Chưa đăng nhập Microsoft Rewards.',
    };
  }

  let pointProgress = 0;
  let pointProgressMax = 0;
  let detectedPointsPerSearch = null;

  for (const entry of pcSearch) {
    if (!entry || typeof entry !== 'object') continue;
    const progress = typeof entry.pointProgress === 'number' && Number.isFinite(entry.pointProgress)
      ? Math.max(0, Math.floor(entry.pointProgress))
      : 0;
    const max = typeof entry.pointProgressMax === 'number' && Number.isFinite(entry.pointProgressMax)
      ? Math.max(0, Math.floor(entry.pointProgressMax))
      : 0;
    pointProgress += progress;
    pointProgressMax += max;

    if (detectedPointsPerSearch === null) {
      const desc = String(
        entry.description || (entry.attributes && entry.attributes.description) || ''
      );
      const match = desc.match(/\b([35])\s*(?:points?|pts?|điểm)/i);
      if (match) {
        detectedPointsPerSearch = Number(match[1]);
      }
    }
  }

  return buildRewardsStatus(pointProgress, pointProgressMax, {
    pointsPerSearch: detectedPointsPerSearch,
    availablePoints: userStatus.availablePoints,
    dailySet: extractDailySetFromDashboardApi(dashboard),
    keepEarning: extractKeepEarningFromDashboardApi(dashboard),
  });
}

/**
 * Self-contained DOM extractor injected into `https://rewards.bing.com/earn`.
 * Matches the live Next.js / React Aria (`data-rac=""`) DOM structure for:
 * - Points breakdown -> Desktop Bing search (`X/Y`)
 * - Daily Set Streak -> `section[role="dialog"]` `a[href]` cards
 * - Keep earning -> point-giving `a[href]` cards (excluding 0-point promos)
 * - Visual Search Streak -> optional Streak button (`Activity: X/Y`)
 * Falls back to `/api/getuserinfo?type=1` only if DOM yields nothing.
 * @returns {Promise<object>}
 */
async function extractRewardsFromEarnPage() {
  const sleepLocal = (ms) => new Promise((r) => setTimeout(r, ms));
  if (!location.hostname.endsWith('rewards.bing.com')) {
    return { ok: false, reason: 'sso_redirect', host: location.hostname };
  }

  const normText = (el) => ((el && (el.innerText || el.textContent)) || '').replace(/\s+/g, ' ').trim();

  const isNotHidden = (el) => {
    if (!el) return false;
    try {
      const st = window.getComputedStyle(el);
      if (st && (st.display === 'none' || st.visibility === 'hidden')) return false;
    } catch (_e) {
      // Ignore computedStyle errors
    }
    return true;
  };

  const isVisibleBox = (el) => {
    if (!isNotHidden(el) || typeof el.getBoundingClientRect !== 'function') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  const getDialogs = () =>
    Array.from(document.querySelectorAll('[role="dialog"], [aria-modal="true"]')).filter(isNotHidden);

  const findReactAriaButton = (regex, maxLen = 320) => {
    const allBtns = Array.from(document.querySelectorAll('button[data-rac], button, [role="button"]')).filter(
      (el) => !(el.closest && el.closest('[role="dialog"], [aria-modal="true"]'))
    );

    const pick = (requireBox) => {
      let best = null;
      let bestLen = Infinity;
      for (const btn of allBtns) {
        if (requireBox ? !isVisibleBox(btn) : !isNotHidden(btn)) continue;
        const txt = normText(btn);
        if (!txt || txt.length > maxLen || !regex.test(txt)) continue;
        if (txt.length < bestLen) {
          bestLen = txt.length;
          best = btn;
        }
      }
      return best;
    };

    return pick(true) || pick(false);
  };

  const openDialogAndWait = async (btn, checkFn, timeoutMs = 5000, allowBodyFallback = false) => {
    if (!btn) return null;
    try {
      if (typeof btn.scrollIntoView === 'function') {
        btn.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    } catch (_e) {
      // Ignore scroll error
    }

    // Check if an already-open dialog already satisfies checkFn
    for (const dlg of getDialogs()) {
      const existing = checkFn(dlg);
      if (existing) return existing;
    }

    let lastClickAt = 0;
    const clickOnceIfClosed = () => {
      if (
        btn.getAttribute('aria-expanded') !== 'true' &&
        !btn.disabled &&
        getDialogs().length === 0 &&
        typeof btn.click === 'function'
      ) {
        btn.click();
        lastClickAt = Date.now();
      }
    };

    clickOnceIfClosed();

    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      await sleepLocal(150);
      for (const dlg of getDialogs()) {
        const res = checkFn(dlg);
        if (res) return res;
      }
      if (allowBodyFallback) {
        const bodyRes = checkFn(document.body);
        if (bodyRes) return bodyRes;
      }
      // Retry click if Next.js SSR had not hydrated the click handler yet
      if (Date.now() - lastClickAt >= 700) {
        clickOnceIfClosed();
      }
    }
    return null;
  };

  const closeDialogAndWait = async (timeoutMs = 1500) => {
    const dialogs = getDialogs();
    if (dialogs.length === 0) return;

    const closeBtn = document.querySelector(
      '[role="dialog"] button[aria-label*="close" i], [role="dialog"] button[aria-label*="đóng" i], [aria-modal="true"] button[aria-label*="close" i], [aria-modal="true"] button[aria-label*="đóng" i]'
    );
    if (closeBtn && typeof closeBtn.click === 'function') {
      closeBtn.click();
    } else {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    }

    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      await sleepLocal(100);
      if (getDialogs().length === 0) return;
    }
  };

  const extractCardPoints = (anchorEl, fullText) => {
    const leafEls = Array.from(anchorEl.querySelectorAll('span, div, p')).filter((e) => e.children.length === 0);
    for (const el of leafEls) {
      const t = (el.textContent || '').trim();
      const m = t.match(/^[✓✔+]?\s*(5|10|15|20|25|30|40|50|100)$/);
      if (m) return Number(m[1]);
    }
    const plusMatch = fullText.match(/(?:^|\s)[✓✔+]\s*(5|10|15|20|25|30|40|50|100)\b/);
    if (plusMatch) return Number(plusMatch[1]);
    const compMatch = fullText.match(/(?:^|\s)(5|10|15|20|25|30|40|50|100)\s+(?:completed|đã hoàn thành|hoàn tất)\b/i);
    if (compMatch) return Number(compMatch[1]);
    return null;
  };

  const extractCardTitleDesc = (anchorEl, fullText) => {
    const isMetaLine = (l) =>
      /^(?:[✓✔+]?\s*\d{1,3}\s*)?(?:completed|đã hoàn thành|hoàn tất)?$/i.test(l) ||
      /^\+\d{1,3}$/.test(l);

    const rawLines = (anchorEl.innerText || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !isMetaLine(l));

    if (rawLines.length > 0) {
      return {
        title: rawLines[0],
        description: rawLines.length > 1 ? rawLines[1] : '',
      };
    }

    const textEls = Array.from(anchorEl.querySelectorAll('h1, h2, h3, h4, p, div'))
      .filter((e) => e.children.length === 0)
      .map((e) => (e.textContent || '').trim())
      .filter((t) => t.length >= 3 && !isMetaLine(t));

    if (textEls.length > 0) {
      return {
        title: textEls[0],
        description: textEls.length > 1 ? textEls[1] : '',
      };
    }

    const cleaned = fullText
      .replace(/(?:[✓✔+]?\s*\d{1,3}\s*)?(?:completed|đã hoàn thành|hoàn tất)\s*$/i, '')
      .trim();
    return { title: cleaned, description: '' };
  };

  const findDesktopInRoot = (rootEl) => {
    if (!rootEl) return null;
    const text = normText(rootEl);
    const desktopMatch = text.match(
      /(?:Desktop\s+Bing\s+search|PC\s+search|Tìm\s+kiếm\s+(?:trên\s+)?Bing\s+trên\s+(?:máy\s+tính|PC)|Tìm\s+kiếm\s+(?:Bing\s+)?trên\s+(?:máy\s+tính|PC))[\s\S]{0,60}?(\d+)\s*\/\s*(\d+)/i
    );
    const m = desktopMatch || text.match(
      /(?<!mobile\s)(?<!di\sđộng\s)(?:Bing\s+search(?!\s*streak)|Search\s+on\s+Bing(?!\s*streak)|Tìm\s+kiếm(?:\s+trên)?\s+Bing(?!\s*trong))[\s\S]{0,60}?(\d+)\s*\/\s*(\d+)/i
    );
    if (!m) return null;
    const progress = Number(m[1]);
    const max = Number(m[2]);
    if (!Number.isFinite(max) || max < 0) return null;

    let todayPoints = null;
    const todayMatch = (document.body ? document.body.innerText : '').match(
      /(?:Today['’]s\s+points|Điểm\s+hôm\s+nay)[\s\S]{0,40}?([\d,]+)/i
    );
    if (todayMatch) {
      const parsed = Number(todayMatch[1].replace(/,/g, ''));
      if (Number.isFinite(parsed)) todayPoints = parsed;
    }

    return { ok: true, pointProgress: progress, pointProgressMax: max, todayPoints };
  };

  // Wait for Next.js / React Aria hydration
  const markerRegex = /points?\s*breakdown|daily\s*set\s*streak|keep\s+earning|today['’]s\s*points|phân\s*tích\s*điểm|chuỗi\s*bộ/i;
  const deadlineHydrate = Date.now() + 7000;
  while (Date.now() < deadlineHydrate) {
    const bodyTxt = document.body ? document.body.innerText : '';
    if (document.querySelector('button[data-rac]') && markerRegex.test(bodyTxt)) {
      await sleepLocal(200);
      break;
    }
    if (markerRegex.test(bodyTxt) && bodyTxt.trim().length > 80) {
      await sleepLocal(250);
      break;
    }
    await sleepLocal(250);
  }

  // Phase A: Desktop Bing search (Points breakdown)
  let desktopSource = 'dom';
  let desktop = findDesktopInRoot(document.body);
  let pbTriggerFound = false;

  const tryReadDesktopViaBreakdown = async () => {
    let pbBtn = null;
    const findDeadline = Date.now() + 3000;
    while (Date.now() < findDeadline) {
      pbBtn = findReactAriaButton(/points?\s*breakdown|phân\s*tích\s*điểm|chi\s*tiết\s*điểm/i, 120);
      if (pbBtn && !pbBtn.disabled) break;
      const direct = findDesktopInRoot(document.body);
      if (direct) return direct;
      await sleepLocal(200);
    }
    pbTriggerFound = pbTriggerFound || Boolean(pbBtn);
    if (!pbBtn) return null;
    const found = await openDialogAndWait(pbBtn, findDesktopInRoot, 5000, true);
    await closeDialogAndWait(1500);
    return found;
  };

  if (!desktop) {
    desktop = await tryReadDesktopViaBreakdown();
  }
  if (!desktop) desktopSource = 'none';

  // Phase B: Daily Set Streak
  let dailySource = 'dom';
  let dailySet = null;
  const dsBtn = findReactAriaButton(/daily\s*set\s*streak|chuỗi\s*bộ\s*h[aàằ]ng\s*ngày/i, 320);
  const dsTriggerFound = Boolean(dsBtn);

  if (dsBtn) {
    const btnText = normText(dsBtn);
    const ratioMatch = btnText.match(/(?:Activity|Hoạt\s*động)\s*:\s*(\d+)\s*\/\s*(\d+)/i);
    const summaryCompleted = ratioMatch ? Number(ratioMatch[1]) : 0;
    const summaryTotal = ratioMatch ? Number(ratioMatch[2]) : 0;

    const dlg = await openDialogAndWait(
      dsBtn,
      (d) => (d.querySelectorAll('a[href]').length > 0 ? d : null),
      4500
    );

    if (dlg) {
      const anchors = Array.from(dlg.querySelectorAll('a[href]'));
      const items = [];
      const seen = new Set();

      for (const a of anchors) {
        const href = a.href || '';
        const text = normText(a);
        if (!href || text.length < 3) continue;
        const { title, description } = extractCardTitleDesc(a, text);
        if (!title || seen.has(title.toLowerCase())) continue;
        seen.add(title.toLowerCase());

        const points = extractCardPoints(a, text);
        const complete =
          /(?:\b|\d)completed\b|đã hoàn thành|hoàn tất/i.test(text) ||
          (summaryTotal > 0 && summaryCompleted >= summaryTotal);

        items.push({
          title,
          description,
          destinationUrl: href,
          complete,
          points,
          promotionType: 'daily_set_dom',
        });
        if (items.length >= 5) break;
      }

      if (items.length > 0) {
        dailySet = {
          total: items.length,
          completed: items.filter((i) => i.complete).length,
          items,
        };
      }
      await closeDialogAndWait(1500);
    }

    if (!dailySet && summaryTotal > 0) {
      dailySource = 'summary';
      dailySet = { total: summaryTotal, completed: summaryCompleted, items: [] };
    }
  }
  if (!dailySet) dailySource = 'none';

  // Second-chance Desktop read after Daily Set confirms client-side React hydration
  if (!desktop) {
    desktop = await tryReadDesktopViaBreakdown();
    if (desktop) desktopSource = 'dom_retry';
  }

  // Phase C: Keep earning (point-giving <a> cards only)
  let keepEarning = null;
  let keepSource = 'none';
  const keHeading = Array.from(document.querySelectorAll('h1, h2, h3, h4')).find((el) =>
    /^(?:keep\s+earning|tiếp\s+tục\s+kiếm\s+điểm)$/i.test((el.textContent || '').trim())
  );

  if (keHeading) {
    const headingRatio = normText(keHeading.parentElement).match(/(?:Keep\s+earning|Tiếp\s+tục\s+kiếm\s+điểm)\s+(\d+)\s*\/\s*(\d+)/i);
    let keSection = keHeading.parentElement;
    for (let depth = 0; depth < 5 && keSection && keSection !== document.body; depth++) {
      if (keSection.querySelectorAll('a[href]').length > 0) break;
      const toggleBtn = keSection.querySelector('button[aria-label*="keep earning" i], button[aria-expanded="false"]');
      if (toggleBtn && toggleBtn.getAttribute('aria-expanded') === 'false') {
        toggleBtn.click();
        await sleepLocal(350);
        if (keSection.querySelectorAll('a[href]').length > 0) break;
      }
      keSection = keSection.parentElement;
    }

    const headerRatio = headingRatio || (
      keSection && keSection !== document.body
        ? normText(keSection).match(/(?:Keep\s+earning|Tiếp\s+tục\s+kiếm\s+điểm)\s+(\d+)\s*\/\s*(\d+)/i)
        : null
    );
    const items = [];
    const seen = new Set();

    if (keSection && keSection !== document.body) {
      const anchors = Array.from(keSection.querySelectorAll('a[href]'));
      for (const a of anchors) {
        const text = normText(a);
        const points = extractCardPoints(a, text);
        if (!points || points <= 0) continue; // Strictly exclude 0-point promos (Wallpaper, Referrals, etc.)

        const { title, description } = extractCardTitleDesc(a, text);
        if (!title || seen.has(title.toLowerCase())) continue;
        seen.add(title.toLowerCase());

        const complete = /(?:\b|\d)completed\b|đã hoàn thành|hoàn tất/i.test(text);
        items.push({
          title,
          description,
          destinationUrl: a.href || '',
          complete,
          points,
          promotionType: 'keep_earning_dom',
        });
        if (items.length >= 12) break;
      }
    }

    keepSource = 'dom';
    keepEarning = {
      totalPoints: items.length > 0
        ? items.reduce((acc, i) => acc + (i.points || 0), 0)
        : (headerRatio ? Number(headerRatio[2]) : 0),
      earnedPoints: items.length > 0
        ? items.reduce((acc, i) => acc + (i.complete ? (i.points || 0) : 0), 0)
        : (headerRatio ? Number(headerRatio[1]) : 0),
      total: items.length,
      completed: items.filter((i) => i.complete).length,
      items,
      known: true,
    };
  }

  // Phase D: Visual Search Streak (optional per account)
  let visualSearch = null;
  const vsBtn = findReactAriaButton(/visual\s+search(?:\s+streak)?|tìm\s+kiếm\s+(?:bằng\s+)?hình\s+ảnh/i, 320);
  if (vsBtn) {
    const txt = normText(vsBtn);
    const ratio = txt.match(/(?:Activity|Hoạt\s*động)\s*:\s*(\d+)\s*\/\s*(\d+)/i) || txt.match(/(\d+)\s*\/\s*(\d+)/);
    const isDone = /\bcompleted\b|đã hoàn thành/i.test(txt);
    visualSearch = {
      available: true,
      completed: ratio ? Number(ratio[1]) : (isDone ? 1 : 0),
      total: ratio ? Number(ratio[2]) : 1,
      destinationUrl: vsBtn.href || '',
    };
  }

  // Phase E: Bing Search Streak (e.g. "Chuỗi tìm kiếm Bing ... Tìm kiếm: 0/1")
  let searchStreak = null;
  const ssBtn = findReactAriaButton(/bing\s*search\s*streak|chuỗi\s*tìm\s*kiếm\s*bing/i, 320);
  if (ssBtn) {
    const txt = normText(ssBtn);
    const ratio = txt.match(/(?:Search(?:es)?|Tìm\s*kiếm)\s*:\s*(\d+)\s*\/\s*(\d+)/i);
    const dayMatch = txt.match(/(?:Day|Ngày)\s*(\d+)\s*\/\s*(\d+)/i);
    const ptsMatch = txt.match(/\+(\d+)\b|\b(\d+)\s*(?:points?|điểm)/i);
    const bonusMatch = txt.match(/\b(100|50)\b(?=\s*(?:Day|Ngày)\s*\d)/i);
    const total = ratio ? Math.max(1, Number(ratio[2])) : 1;
    const isDone = /\bcompleted\b|đã hoàn thành|hoàn tất/i.test(txt);
    const completed = ratio ? Number(ratio[1]) : (isDone ? total : 0);
    const totalDays = dayMatch ? Math.max(1, Number(dayMatch[2])) : 7;
    const currentDayNum = dayMatch ? Number(dayMatch[1]) : 1;
    searchStreak = {
      available: true,
      completed,
      total,
      completedDays: completed >= total ? Math.min(totalDays, currentDayNum) : Math.max(0, currentDayNum - 1),
      totalDays,
      todayPoints: ptsMatch ? Number(ptsMatch[1] || ptsMatch[2]) : 3,
      bonusPoints: bonusMatch ? Number(bonusMatch[1]) : 100,
      isEnabled: true,
      destinationUrl: ssBtn.href || '',
    };
  }

  // Classic dashboard API fallback (only if DOM found neither Desktop nor Daily Set)
  if (!desktop && !dailySet) {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const tid = ctrl ? setTimeout(() => ctrl.abort(), 2500) : null;
    try {
      const apiRes = await fetch('/api/getuserinfo?type=1', {
        method: 'GET',
        credentials: 'same-origin',
        redirect: 'manual',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        signal: ctrl ? ctrl.signal : undefined,
      });
      const ctype = (apiRes.headers.get('content-type') || '').toLowerCase();
      if (apiRes.type !== 'opaqueredirect' && apiRes.ok && ctype.includes('json')) {
        const json = await apiRes.json();
        const uStatus = (json && json.dashboard && json.dashboard.userStatus) || (json && json.userStatus);
        const pc = uStatus && uStatus.counters && uStatus.counters.pcSearch;
        if (Array.isArray(pc) && pc.length > 0) {
          let p = 0;
          let m = 0;
          for (const item of pc) {
            if (item && typeof item.pointProgress === 'number') p += item.pointProgress;
            if (item && typeof item.pointProgressMax === 'number') m += item.pointProgressMax;
          }
          if (m > 0) {
            desktop = { ok: true, pointProgress: p, pointProgressMax: m, todayPoints: null };
            desktopSource = 'api';
          }
        }
      }
    } catch (_e) {
      // Ignore fallback API errors
    } finally {
      if (tid !== null) clearTimeout(tid);
    }
  }

  const diag = {
    desktopSource,
    desktopKnown: Boolean(desktop),
    dailySource,
    keepSource,
    visualFound: Boolean(visualSearch),
    searchStreakFound: Boolean(searchStreak),
    pbTriggerFound,
    dsTriggerFound,
  };

  if (desktop) {
    return { ...desktop, dailySet, keepEarning, visualSearch, searchStreak, diag };
  }

  if (
    (dailySet && (dailySet.total > 0 || (dailySet.items && dailySet.items.length > 0))) ||
    (keepEarning && (keepEarning.total > 0 || keepEarning.known)) ||
    Boolean(visualSearch) ||
    Boolean(searchStreak)
  ) {
    return {
      ok: true,
      pointProgress: 0,
      pointProgressMax: 0,
      todayPoints: null,
      dailySet,
      keepEarning,
      visualSearch,
      searchStreak,
      diag,
    };
  }

  return {
    ok: false,
    reason: 'not_logged_in',
    error: 'Chưa đăng nhập Microsoft Rewards.',
    diag: {
      ...diag,
      path: location.pathname,
      textLen: (document.body ? document.body.innerText : '').trim().length,
    },
  };
}

async function saveLastRewardsStatus(status) {
  try {
    await chrome.storage.local.set({ [LAST_REWARDS_KEY]: status });
    const maybePromise = chrome.runtime.sendMessage({ type: 'rewardsUpdated', status });
    if (maybePromise && typeof maybePromise.catch === 'function') {
      maybePromise.catch(() => {});
    }
  } catch (error) {
    console.error('Failed to persist lastRewardsStatus:', error);
  }
}

async function getCachedRewardsStatusToday() {
  try {
    const stored = await chrome.storage.local.get(LAST_REWARDS_KEY);
    const cached = stored && stored[LAST_REWARDS_KEY];
    if (cached && typeof cached === 'object' && typeof cached.checkedAt === 'number') {
      if (getLocalDateKey(cached.checkedAt) === getLocalDateKey()) {
        if (cached.ok === true) {
          const normalized = buildRewardsStatus(cached.pointProgress, cached.pointProgressMax, {
            pointsPerSearch: isValidInt(cached.pointsPerSearch, 2, 10) ? cached.pointsPerSearch : null,
            todayPoints: cached.todayPoints,
            availablePoints: cached.availablePoints,
            dailySet: cached.dailySet,
            keepEarning: cached.keepEarning,
            visualSearch: cached.visualSearch,
            searchStreak: cached.searchStreak,
            diag: cached.diag,
          });
          normalized.checkedAt = cached.checkedAt;
          return normalized;
        }
        return { ...cached, isEdge: isEdgeBrowser() };
      }
    }
  } catch (_e) {
    // Ignore storage read errors
  }
  return {
    ok: false,
    isEdge: isEdgeBrowser(),
    reason: 'not_checked',
    error: 'Chưa kiểm tra hôm nay. Bấm "Bắt đầu" hoặc "↻" để kiểm tra.',
  };
}

/**
 * Selects today's Daily Set array from a date-keyed map (supporting local/UTC MM/DD/YYYY,
 * YYYY-MM-DD, DD/MM/YYYY, closest date within 24h, or a single available date group).
 * @param {Record<string, Array<object>>} groupedByDate - Date-keyed Daily Set map.
 * @returns {Array<object>|null}
 */
function pickDailySetListForToday(groupedByDate) {
  if (!groupedByDate || typeof groupedByDate !== 'object') return null;

  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const yyyy = now.getFullYear();
  const mRaw = String(now.getMonth() + 1);
  const dRaw = String(now.getDate());
  const umm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const udd = String(now.getUTCDate()).padStart(2, '0');
  const uyyyy = now.getUTCFullYear();

  const candidateKeys = [
    `${mm}/${dd}/${yyyy}`,
    `${mRaw}/${dRaw}/${yyyy}`,
    `${yyyy}-${mm}-${dd}`,
    `${dd}/${mm}/${yyyy}`,
    `${umm}/${udd}/${uyyyy}`,
    `${uyyyy}-${umm}-${udd}`,
    `${udd}/${umm}/${uyyyy}`,
  ];

  for (const k of candidateKeys) {
    if (Array.isArray(groupedByDate[k]) && groupedByDate[k].length > 0) {
      return groupedByDate[k];
    }
  }

  const todayMid = new Date(yyyy, now.getMonth(), now.getDate()).getTime();
  let bestDiff = Infinity;
  let bestList = null;
  for (const k of Object.keys(groupedByDate)) {
    const arr = groupedByDate[k];
    if (!Array.isArray(arr) || arr.length === 0) continue;
    let dTime = NaN;
    let m = k.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) {
      dTime = new Date(Number(m[3]), Number(m[1]) - 1, Number(m[2])).getTime();
    } else {
      m = k.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      if (m) {
        dTime = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
      }
    }
    if (!Number.isFinite(dTime)) continue;
    const diff = Math.abs(dTime - todayMid);
    if (diff <= 24 * 60 * 60 * 1000 && diff < bestDiff) {
      bestDiff = diff;
      bestList = arr;
    }
  }
  if (bestList) return bestList;

  const nonEmptyKeys = Object.keys(groupedByDate).filter(
    (k) => Array.isArray(groupedByDate[k]) && groupedByDate[k].length > 0
  );
  if (nonEmptyKeys.length === 1) {
    return groupedByDate[nonEmptyKeys[0]];
  }
  return null;
}

/**
 * Parses Next.js RSC (`self.__next_f.push([1,"..."])`) payloads embedded in
 * `https://rewards.bing.com/earn` HTML without needing DOM scripting.
 * Extracts Desktop Bing search (`pointbreakdown`), Daily Set Streak, Keep earning
 * (`activityCards` with points > 0), and Visual Search Streak (when rendered).
 * @param {string} html - Raw HTML response from `https://rewards.bing.com/earn`.
 * @returns {{ desktop: object|null, dailySet: object|null, keepEarning: object|null, visualSearch: object|null, chunkCount: number }}
 */
function parseEarnHtmlRsc(html) {
  const source = typeof html === 'string' ? html : '';
  const chunks = [];
  const pushRe = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g;
  let match;
  while ((match = pushRe.exec(source)) !== null) {
    try {
      chunks.push(JSON.parse(`"${match[1]}"`));
    } catch (_e) {
      // Ignore malformed chunk
    }
  }

  const joined = chunks.join('');
  const lines = joined.split('\n');

  let desktop = null;
  const dailyByDate = Object.create(null);
  const dailySeenByDate = Object.create(null);
  const keepItems = [];
  const keepSeen = new Set();
  let hasKeepEarningCards = false;
  let visualMatch = null;
  let bestVisualLen = Infinity;
  let visualFallback = null;
  let searchStreak = null;

  const collectRscChildrenText = (node, maxLen = 500) => {
    const parts = [];
    let len = 0;

    const visit = (cur, depth) => {
      if (depth > 25 || len > maxLen || cur === null || cur === undefined) return;
      if (typeof cur === 'string') {
        const trimmed = cur.trim();
        if (!trimmed || trimmed.startsWith('$')) return;
        parts.push(trimmed);
        len += trimmed.length + 1;
        return;
      }
      if (typeof cur === 'number') {
        const s = String(cur);
        parts.push(s);
        len += s.length + 1;
        return;
      }
      if (Array.isArray(cur)) {
        if (cur[0] === '$' && cur.length >= 4 && cur[3] && typeof cur[3] === 'object') {
          if (cur[3].children !== undefined) {
            visit(cur[3].children, depth + 1);
          }
          return;
        }
        for (let i = 0; i < cur.length; i++) {
          visit(cur[i], depth + 1);
          if (len > maxLen) return;
        }
      }
    };

    visit(node, 0);
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  };

  const walk = (node, depth) => {
    if (depth > 40 || node === null || node === undefined || typeof node !== 'object') return;

    if (Array.isArray(node)) {
      // Check rendered React element subtrees for Visual Search Streak card
      if (node[0] === '$' && node.length >= 4 && node[3] && typeof node[3] === 'object') {
        const txt = collectRscChildrenText(node, 480);
        if (
          txt &&
          txt.length <= 450 &&
          /Visual\s+Search\s+Streak|Tìm\s+kiếm\s+(?:bằng\s+)?hình\s+ảnh/i.test(txt)
        ) {
          const ratio = txt.match(/(?:Activity|Hoạt\s*động)\s*:\s*(\d+)\s*\/\s*(\d+)/i);
          if (ratio && txt.length < bestVisualLen) {
            bestVisualLen = txt.length;
            visualMatch = {
              available: true,
              completed: Number(ratio[1]),
              total: Number(ratio[2]),
              destinationUrl: '',
            };
          } else if (!visualFallback && /(?:\b|\d)completed\b|đã hoàn thành|hoàn tất/i.test(txt)) {
            visualFallback = {
              available: true,
              completed: 1,
              total: 1,
              destinationUrl: '',
            };
          }
        }
      }

      for (let i = 0; i < node.length; i++) {
        walk(node[i], depth + 1);
      }
      return;
    }

    // 1) Points breakdown -> Desktop Bing search
    const counters =
      (node.type === 'pointbreakdown' && node.model && node.model.pointsCounters) ||
      node.pointsCounters;
    if (
      (!desktop || desktop.pointProgressMax === 0) &&
      counters &&
      typeof counters === 'object' &&
      counters.pc &&
      typeof counters.pc === 'object' &&
      typeof counters.pc.max === 'number' &&
      Number.isFinite(counters.pc.max) &&
      counters.pc.max >= 0
    ) {
      desktop = {
        ok: true,
        pointProgress: typeof counters.pc.progress === 'number' ? counters.pc.progress : 0,
        pointProgressMax: counters.pc.max,
        todayPoints: typeof counters.totalPoints === 'number' ? counters.totalPoints : null,
      };
    }

    // 1b) Bing Search Streak widget (`partner === 'bing'`)
    if (
      !searchStreak &&
      node.type === 'streak' &&
      node.model &&
      node.model.streak &&
      typeof node.model.streak === 'object' &&
      node.model.streak.partner === 'bing'
    ) {
      const s = node.model.streak;
      const total = typeof s.activitiesTotal === 'number' && Number.isFinite(s.activitiesTotal) && s.activitiesTotal > 0
        ? Math.floor(s.activitiesTotal)
        : 1;
      const completed = s.isCurrentDayCompleted
        ? total
        : (typeof s.activitiesCompleted === 'number' && Number.isFinite(s.activitiesCompleted)
          ? Math.min(total, Math.max(0, Math.floor(s.activitiesCompleted)))
          : 0);
      const dp = Array.isArray(s.dailyPoints) ? s.dailyPoints : [];
      const dayIdx = typeof s.currentDay === 'number' && Number.isFinite(s.currentDay)
        ? Math.min(Math.max(0, dp.length - 1), Math.max(0, Math.floor(s.currentDay)))
        : 0;
      searchStreak = {
        available: true,
        completed,
        total,
        completedDays: typeof s.completedDays === 'number' && Number.isFinite(s.completedDays) ? s.completedDays : 0,
        totalDays: typeof s.totalDays === 'number' && Number.isFinite(s.totalDays) && s.totalDays > 0 ? s.totalDays : 7,
        todayPoints: typeof dp[dayIdx] === 'number' ? dp[dayIdx] : 3,
        bonusPoints: dp.length > 0 && typeof dp[dp.length - 1] === 'number' ? dp[dp.length - 1] : 100,
        isEnabled: s.isEnabled !== false,
        destinationUrl: cleanRscString(s.destinationUrl) || cleanRscString(s.sidePanelCtaUrl),
      };
    }

    // 2) Daily Set offer object
    if (
      typeof node.title === 'string' &&
      typeof node.destination === 'string' &&
      ((typeof node.offerId === 'string' && /dailyset/i.test(node.offerId)) ||
        (typeof node.date === 'string' && /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(node.date)))
    ) {
      const dateKey = typeof node.date === 'string' && node.date.trim() ? node.date.trim() : 'today';
      if (!dailyByDate[dateKey]) {
        dailyByDate[dateKey] = [];
        dailySeenByDate[dateKey] = new Set();
      }
      const dedupeKey = String(node.offerId || node.title).trim().toLowerCase();
      if (dedupeKey && !dailySeenByDate[dateKey].has(dedupeKey)) {
        dailySeenByDate[dateKey].add(dedupeKey);
        dailyByDate[dateKey].push({
          title: node.title.trim(),
          description: typeof node.description === 'string' ? node.description.trim() : '',
          destinationUrl: node.destination.trim(),
          complete: Boolean(node.isCompleted),
          points: typeof node.points === 'number' && Number.isFinite(node.points) ? node.points : null,
          promotionType: 'daily_set_rsc',
          offerId: cleanRscString(node.offerId),
          hash: cleanRscString(node.hash),
          isPromotional: typeof node.isPromotional === 'boolean' ? node.isPromotional : null,
          isLocked: node.isLocked === true,
          activityType: typeof node.type === 'number' && Number.isFinite(node.type) ? node.type : null,
        });
      }
    }

    // 3) Keep earning activityCards (strictly point-giving, non-DailySet)
    if (Array.isArray(node.activityCards)) {
      hasKeepEarningCards = true;
      for (const card of node.activityCards) {
        if (!card || typeof card !== 'object') continue;
        if (typeof card.title !== 'string' || typeof card.destination !== 'string') continue;
        if (typeof card.points !== 'number' || !Number.isFinite(card.points) || card.points <= 0) continue;
        if (typeof card.offerId === 'string' && /dailyset/i.test(card.offerId)) continue;
        const dedupeKey = String(card.offerId || card.title).trim().toLowerCase();
        if (!dedupeKey || keepSeen.has(dedupeKey)) continue;
        keepSeen.add(dedupeKey);
        keepItems.push({
          title: card.title.trim(),
          description: typeof card.description === 'string' ? card.description.trim() : '',
          destinationUrl: card.destination.trim(),
          complete: Boolean(card.isCompleted),
          points: card.points,
          promotionType: 'keep_earning_rsc',
          offerId: cleanRscString(card.offerId || card.name),
          hash: cleanRscString(card.hash),
          isPromotional: typeof card.isPromotional === 'boolean' ? card.isPromotional : null,
          isLocked: card.isLocked === true,
          activityType: typeof card.type === 'number' && Number.isFinite(card.type) ? card.type : null,
        });
        if (keepItems.length >= 12) break;
      }
    }

    for (const key of Object.keys(node)) {
      if (key === 'messages') continue; // Skip i18n dictionary to prevent false positives
      walk(node[key], depth + 1);
    }
  };

  for (const line of lines) {
    const colonIdx = line.indexOf(':');
    if (colonIdx <= 0) continue;
    const prefix = line.slice(0, colonIdx);
    if (!/^[0-9a-f]+$/i.test(prefix)) continue;
    const payload = line.slice(colonIdx + 1);
    if (!payload || (payload[0] !== '[' && payload[0] !== '{')) continue;
    try {
      const parsed = JSON.parse(payload);
      walk(parsed, 0);
    } catch (_e) {
      // Ignore non-JSON flight payload
    }
  }

  let dailySet = null;
  const todayDailyList = pickDailySetListForToday(dailyByDate);
  if (Array.isArray(todayDailyList) && todayDailyList.length > 0) {
    dailySet = {
      total: todayDailyList.length,
      completed: todayDailyList.filter((i) => i.complete).length,
      items: todayDailyList,
    };
  }

  let keepEarning = null;
  if (keepItems.length > 0) {
    keepEarning = {
      totalPoints: keepItems.reduce((acc, i) => acc + (i.points || 0), 0),
      earnedPoints: keepItems.reduce((acc, i) => acc + (i.complete ? (i.points || 0) : 0), 0),
      total: keepItems.length,
      completed: keepItems.filter((i) => i.complete).length,
      items: keepItems,
      known: true,
    };
  } else if (hasKeepEarningCards) {
    keepEarning = { totalPoints: 0, earnedPoints: 0, total: 0, completed: 0, items: [], known: true };
  }

  return {
    desktop,
    dailySet,
    keepEarning,
    visualSearch: visualMatch || visualFallback,
    searchStreak,
    chunkCount: chunks.length,
  };
}

/**
 * Fetches `/api/getuserinfo?type=1` directly from the service worker (parsing raw text as JSON
 * even when Microsoft returns `Content-Type: text/plain; charset=utf-8`) to supplement any
 * missing sections from `/earn` RSC.
 * @param {AbortSignal} [signal] - Optional abort signal.
 * @returns {Promise<{ desktop: object|null, dailySet: object|null, keepEarning: object|null, availablePoints: number|null }|null>}
 */
async function fetchRewardsApiSupplemental(signal) {
  const ctrl = new AbortController();
  const onParentAbort = () => ctrl.abort();
  if (signal) {
    if (signal.aborted) return null;
    signal.addEventListener('abort', onParentAbort, { once: true });
  }
  const timer = setTimeout(() => ctrl.abort(), 6000);

  try {
    const res = await fetch('https://rewards.bing.com/api/getuserinfo?type=1', {
      method: 'GET',
      credentials: 'include',
      redirect: 'manual',
      cache: 'no-store',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
      signal: ctrl.signal,
    });
    if (res.type === 'opaqueredirect' || (res.status >= 300 && res.status < 400) || !res.ok) return null;
    const text = await res.text();
    const json = JSON.parse(text);
    const dashboard = json && json.dashboard;
    if (!dashboard || typeof dashboard !== 'object') return null;

    let desktop = null;
    const uStatus = dashboard.userStatus || (json && json.userStatus);
    const pc = uStatus && uStatus.counters && uStatus.counters.pcSearch;
    if (Array.isArray(pc) && pc.length > 0) {
      let p = 0;
      let m = 0;
      for (const item of pc) {
        if (item && typeof item.pointProgress === 'number') p += item.pointProgress;
        if (item && typeof item.pointProgressMax === 'number') m += item.pointProgressMax;
      }
      if (m > 0) {
        desktop = { ok: true, pointProgress: p, pointProgressMax: m, todayPoints: null };
      }
    }

    return {
      desktop,
      dailySet: extractDailySetFromDashboardApi(dashboard),
      keepEarning: extractKeepEarningFromDashboardApi(dashboard),
      availablePoints:
        uStatus && typeof uStatus.availablePoints === 'number' ? uStatus.availablePoints : null,
    };
  } catch (_e) {
    return null;
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onParentAbort);
  }
}

/**
 * Fetches `https://rewards.bing.com/earn` directly from the service worker (using existing
 * `https://rewards.bing.com/*` host permission) and parses Next.js RSC data without tab scripting.
 * Works identically on both Microsoft Edge and Google Chrome.
 * @param {AbortSignal} [signal] - Optional abort signal.
 * @returns {Promise<object>}
 */
async function fetchRewardsStatusDirectly(signal) {
  const ctrl = new AbortController();
  const onParentAbort = () => ctrl.abort();
  if (signal) {
    if (signal.aborted) {
      return { ok: false, reason: 'aborted', error: 'Phiên đã dừng.' };
    }
    signal.addEventListener('abort', onParentAbort, { once: true });
  }
  const timer = setTimeout(() => ctrl.abort(), 10000);

  try {
    const res = await fetch(REWARDS_EARN_URL, {
      method: 'GET',
      credentials: 'include',
      redirect: 'manual',
      cache: 'no-store',
      signal: ctrl.signal,
    });

    if (res.type === 'opaqueredirect' || (res.status >= 300 && res.status < 400)) {
      return {
        ok: false,
        reason: 'not_logged_in',
        error: 'Chưa đăng nhập Microsoft Rewards.',
      };
    }

    let finalHost = '';
    try {
      finalHost = new URL(res.url).hostname.toLowerCase();
    } catch (_e) {
      finalHost = '';
    }

    if (!res.ok || !finalHost.endsWith('rewards.bing.com')) {
      return {
        ok: false,
        reason: 'not_logged_in',
        error: 'Chưa đăng nhập Microsoft Rewards.',
      };
    }

    const html = await res.text();
    lastEarnHtmlMeta = extractEarnHtmlMeta(html);
    const parsed = parseEarnHtmlRsc(html);

    let desktop = parsed.desktop;
    let dailySet = parsed.dailySet;
    let keepEarning = parsed.keepEarning;
    const visualSearch = parsed.visualSearch;
    const searchStreak = parsed.searchStreak;
    let availablePoints = null;

    if (!desktop || !dailySet || !keepEarning) {
      const sup = await fetchRewardsApiSupplemental(signal);
      if (sup) {
        if (!desktop && sup.desktop) desktop = sup.desktop;
        if (!dailySet && sup.dailySet) dailySet = sup.dailySet;
        if (!keepEarning && sup.keepEarning) keepEarning = sup.keepEarning;
        if (typeof sup.availablePoints === 'number') availablePoints = sup.availablePoints;
      }
    }

    const hasAny =
      Boolean(desktop) ||
      Boolean(dailySet && (dailySet.total > 0 || (dailySet.items && dailySet.items.length > 0))) ||
      Boolean(keepEarning && (keepEarning.total > 0 || keepEarning.known)) ||
      Boolean(visualSearch) ||
      Boolean(searchStreak);

    if (!hasAny) {
      return {
        ok: false,
        reason: 'parse_empty',
        error: 'Chưa đọc được dữ liệu Rewards.',
        diag: { source: 'direct_fetch', chunkCount: parsed.chunkCount, htmlLen: html.length },
      };
    }

    const diag = {
      source: 'direct_fetch',
      chunkCount: parsed.chunkCount,
      hasDesktop: Boolean(desktop),
      desktopKnown: Boolean(desktop),
      hasDailySet: Boolean(dailySet),
      hasKeepEarning: Boolean(keepEarning),
      hasVisualSearch: Boolean(visualSearch),
      hasSearchStreak: Boolean(searchStreak),
    };

    const normalized = buildRewardsStatus(
      desktop ? desktop.pointProgress : 0,
      desktop ? desktop.pointProgressMax : 0,
      {
        todayPoints: desktop ? desktop.todayPoints : null,
        availablePoints,
        dailySet,
        keepEarning,
        visualSearch,
        searchStreak,
        diag,
      }
    );
    await saveLastRewardsStatus(normalized);
    console.log('[Rewards Helper] direct fetch OK:', diag);
    return normalized;
  } catch (err) {
    if (signal && signal.aborted) {
      return { ok: false, reason: 'aborted', error: 'Phiên đã dừng.' };
    }
    return {
      ok: false,
      reason: 'not_logged_in',
      error: 'Không thể kết nối trực tiếp Microsoft Rewards.',
      diag: { source: 'direct_fetch_error', message: err && err.message ? err.message : String(err) },
    };
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onParentAbort);
  }
}

function hasDesktopQuota(status) {
  return Boolean(
    status &&
    status.ok &&
    (status.pointProgressMax > 0 || (status.diag && status.diag.desktopKnown === true))
  );
}

/**
 * Reads Rewards status using direct `fetch` first (Edge & Chrome safe), falling back to
 * waiting on the `rewards.bing.com/earn` tab for silent SSO and Chrome DOM scripting if needed.
 * @param {number} tabId - Open tab ID.
 * @param {AbortSignal} [signal] - Optional abort signal.
 * @returns {Promise<object>}
 */
async function scrapeRewardsDesktopFromTab(tabId, signal) {
  const directFirst = await fetchRewardsStatusDirectly(signal);
  if (hasDesktopQuota(directFirst)) {
    return directFirst;
  }
  if ((signal && signal.aborted) || tabClosedMidSession || stopRequested) {
    return { ok: false, reason: 'aborted', error: 'Phiên đã dừng.' };
  }

  let bestPartial = directFirst && directFirst.ok ? directFirst : null;
  const deadline = Date.now() + REWARDS_SCRAPE_DEADLINE_MS;
  await waitForTabComplete(tabId, 5000, signal);

  let lastErrMsg = '';
  let scriptingBlocked = false;

  while (Date.now() < deadline) {
    if ((signal && signal.aborted) || tabClosedMidSession || stopRequested) {
      return { ok: false, reason: 'aborted', error: 'Phiên đã dừng.' };
    }

    // Re-try direct fetch first on every iteration (succeeds immediately once tab finishes silent SSO)
    const direct = await fetchRewardsStatusDirectly(signal);
    if (hasDesktopQuota(direct)) {
      return direct;
    }
    if (direct && direct.ok) {
      bestPartial = direct;
    }
    if ((signal && signal.aborted) || tabClosedMidSession || stopRequested) {
      return { ok: false, reason: 'aborted', error: 'Phiên đã dừng.' };
    }

    let isTabOnRewards = false;
    try {
      const tab = await chrome.tabs.get(tabId);
      if (tab && typeof tab.url === 'string' && tab.url) {
        isTabOnRewards = new URL(tab.url).hostname.toLowerCase().endsWith('rewards.bing.com');
      }
    } catch (_tabErr) {
      // Tab may still be initializing or navigating
    }

    // Fallback to DOM extraction whenever the tab is on rewards.bing.com (even if direct fetch
    // hit a 307 redirect or missed pc quota) or direct fetch returned parse_empty.
    if (!scriptingBlocked && (isTabOnRewards || (direct && direct.reason === 'parse_empty'))) {
      try {
        const results = await chrome.scripting.executeScript({
          target: { tabId },
          func: extractRewardsFromEarnPage,
        });
        const raw = results && results[0] && results[0].result;

        if (raw && raw.ok) {
          const normalized = buildRewardsStatus(raw.pointProgress, raw.pointProgressMax, {
            todayPoints: raw.todayPoints,
            dailySet: raw.dailySet,
            keepEarning: raw.keepEarning,
            visualSearch: raw.visualSearch,
            searchStreak: raw.searchStreak,
            diag: raw.diag,
          });
          if (hasDesktopQuota(normalized)) {
            await saveLastRewardsStatus(normalized);
            console.log('[Rewards Helper] scrape OK:', raw.diag || {});
            return normalized;
          }
          bestPartial = normalized;
        } else if (raw && raw.reason === 'sso_redirect') {
          await abortableSleep(800, signal);
          await waitForTabComplete(tabId, 3000, signal);
          continue;
        } else if (raw) {
          lastErrMsg = (raw.diag && JSON.stringify(raw.diag)) || raw.error || raw.reason || '';
        }
      } catch (scriptErr) {
        lastErrMsg = scriptErr && scriptErr.message ? scriptErr.message : String(scriptErr || '');
        if (/cannot be scripted|extensions gallery/i.test(lastErrMsg)) {
          scriptingBlocked = true;
          console.warn('[Rewards Helper] Tab scripting restricted by browser; using direct fetch only.');
        }
      }
    }

    const remainingMs = deadline - Date.now();
    if (remainingMs <= 800) break;
    await abortableSleep(Math.min(1000, remainingMs - 200), signal);
    await waitForTabComplete(tabId, 3000, signal);
  }

  if (bestPartial) {
    await saveLastRewardsStatus(bestPartial);
    console.warn('[Rewards Helper] Partial Rewards status only (no Desktop quota):', bestPartial.diag || {});
    return bestPartial;
  }

  console.warn('[Rewards Helper] scrape timed out / SSO required:', lastErrMsg || 'deadline exceeded');
  return {
    ok: false,
    reason: 'not_logged_in',
    error: 'Vui lòng đăng nhập Microsoft Rewards trên tab vừa mở rồi bấm Bắt đầu lại.',
  };
}

/**
 * Checks Desktop search, Daily Set, Keep earning, and Visual Search progress directly via `fetch`
 * first (no tab needed when already signed in); only opens a temporary background tab to
 * `rewards.bing.com/earn` if silent SSO refresh or fallback is required.
 * @returns {Promise<object>}
 */
async function checkRewardsDesktopInBackgroundTab() {
  const direct = await fetchRewardsStatusDirectly();
  if (hasDesktopQuota(direct)) {
    return direct;
  }

  let tempTab = null;
  try {
    tempTab = await chrome.tabs.create({ url: REWARDS_EARN_URL, active: false });
    if (!tempTab || typeof tempTab.id !== 'number') {
      return direct && direct.ok
        ? direct
        : { ok: false, reason: 'network_error', error: 'Không thể mở trang Microsoft Rewards.' };
    }
    const status = await scrapeRewardsDesktopFromTab(tempTab.id);
    if (!status.ok && status.reason === 'not_logged_in') {
      await saveLastRewardsStatus({ ...status, checkedAt: Date.now() });
    }
    return status;
  } catch (_err) {
    return direct && direct.ok
      ? direct
      : { ok: false, reason: 'network_error', error: 'Không thể kết nối Microsoft Rewards.' };
  } finally {
    if (tempTab && typeof tempTab.id === 'number') {
      await chrome.tabs.remove(tempTab.id).catch(() => {});
    }
  }
}

/**
 * Fetch-only, throttled live Rewards refresh safe to call while a search session is running
 * (never opens tabs). Prefers lightweight `/api/getuserinfo?type=1` JSON and preserves
 * cached sections (e.g. `visualSearch`) not returned by that endpoint, falling back to
 * `fetchRewardsStatusDirectly()` and finally today's cache on transient network errors.
 * @param {{ force?: boolean }} [opts]
 * @returns {Promise<object>}
 */
function refreshRewardsStatusSilently({ force = false } = {}) {
  if (liveRefreshPromise) {
    return liveRefreshPromise;
  }
  if (!force && Date.now() - lastLiveRefreshAt < LIVE_REFRESH_MIN_INTERVAL_MS) {
    return getCachedRewardsStatusToday();
  }

  liveRefreshPromise = (async () => {
    const cached = await getCachedRewardsStatusToday();

    const sup = await fetchRewardsApiSupplemental();
    if (sup && sup.desktop && sup.desktop.pointProgressMax > 0) {
      const hasSupDaily = Boolean(
        sup.dailySet &&
        (sup.dailySet.total > 0 || (Array.isArray(sup.dailySet.items) && sup.dailySet.items.length > 0))
      );
      const hasSupKeep = Boolean(sup.keepEarning && sup.keepEarning.total > 0);
      const dailySet = hasSupDaily
        ? sup.dailySet
        : (cached && cached.ok ? cached.dailySet : null);
      const keepEarning = hasSupKeep
        ? sup.keepEarning
        : (cached && cached.ok ? cached.keepEarning : null);
      const visualSearch = cached && cached.ok ? cached.visualSearch : null;
      const searchStreak = cached && cached.ok ? cached.searchStreak : null;
      const pointsPerSearch = cached && cached.ok && cached.pointsPerSearch
        ? cached.pointsPerSearch
        : undefined;

      const normalized = buildRewardsStatus(
        sup.desktop.pointProgress,
        sup.desktop.pointProgressMax,
        {
          pointsPerSearch,
          availablePoints: sup.availablePoints,
          dailySet,
          keepEarning,
          visualSearch,
          searchStreak,
          diag: { source: 'live_api_poll' },
        }
      );
      lastLiveRefreshAt = Date.now();
      await saveLastRewardsStatus(normalized);
      return normalized;
    }

    const direct = await fetchRewardsStatusDirectly();
    if (direct && direct.ok && (hasDesktopQuota(direct) || !hasDesktopQuota(cached))) {
      lastLiveRefreshAt = Date.now();
      return direct;
    }

    return cached;
  })().finally(() => {
    liveRefreshPromise = null;
  });

  return liveRefreshPromise;
}

/**
 * Decodes common XML/HTML entities safely without DOM parsing.
 * @param {string} str - Raw XML string.
 * @returns {string} Decoded text.
 */
function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return code >= 0x20 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = parseInt(hex, 16);
      return code >= 0x20 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    });
}

/**
 * Normalizes a raw RSS item title into a clean Bing search query.
 * @param {string} rawTitle - Raw XML `<title>` inner content.
 * @param {string} sourceId - Source identifier.
 * @returns {string} Normalized search query or empty string if unusable.
 */
function normalizeHeadlineToQuery(rawTitle, sourceId) {
  let text = String(rawTitle || '').trim();
  const cdataMatch = text.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/i);
  if (cdataMatch) {
    text = cdataMatch[1];
  }

  text = decodeXmlEntities(text)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (sourceId === 'google_news' || /\s[-–—|]\s[^-–—|]{2,40}$/.test(text)) {
    const stripped = text.replace(/\s[-–—|]\s[^-–—|]{2,40}$/, '').trim();
    if (stripped.length >= 12) {
      text = stripped;
    }
  }

  if (/^["'“‘].*["'”’]$/.test(text)) {
    text = text.slice(1, -1).trim();
  }
  if (text.length < 3) {
    return '';
  }

  if (text.length > 85) {
    const cut = text.slice(0, 85);
    const lastSpace = cut.lastIndexOf(' ');
    text = (lastSpace >= 20 ? cut.slice(0, lastSpace) : cut).trim();
  }

  return text;
}

/**
 * Parses `<item><title>` elements from an RSS XML document without DOM APIs.
 * Ignores channel-level `<title>` tags.
 * @param {string} xmlText - Raw XML feed body.
 * @param {string} sourceId - Source identifier.
 * @returns {string[]} Deduplicated normalized query titles.
 */
function parseRssTitles(xmlText, sourceId) {
  if (typeof xmlText !== 'string' || !xmlText) return [];
  const itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  const titleRegex = /<title\b[^>]*>([\s\S]*?)<\/title>/i;
  const seen = new Set();
  const results = [];

  let match;
  while ((match = itemRegex.exec(xmlText)) !== null) {
    const titleMatch = match[1].match(titleRegex);
    if (!titleMatch) continue;
    const normalized = normalizeHeadlineToQuery(titleMatch[1], sourceId);
    if (!normalized) continue;
    const key = normalized.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    results.push(normalized);
    if (results.length >= MAX_ITEMS_PER_SOURCE) break;
  }

  return results;
}

/**
 * Validates and normalizes an RSS news image URL to a clean HTTPS image URL.
 * Rejects tiny tracking pixels, favicons, and SVG assets.
 * @param {string} rawUrl - Raw image URL from XML/HTML.
 * @returns {string} Clean HTTPS image URL or empty string.
 */
function sanitizeNewsImageUrl(rawUrl) {
  const decoded = decodeXmlEntities(String(rawUrl || '')).trim();
  if (!decoded) return '';
  try {
    const parsed = new URL(decoded);
    if (parsed.protocol !== 'https:') return '';
    if (/(\.svg(\?|$)|favicon|pixel|1x1|blank\.gif|spacer\.gif)/i.test(parsed.href)) {
      return '';
    }
    return parsed.href;
  } catch (_e) {
    return '';
  }
}

/**
 * Extracts deduplicated HTTPS news image URLs from RSS XML `<item>` entries.
 * Supports `<ht:picture>`, `<enclosure>`, `<media:content/thumbnail>`, and `<img src>` in `<description>`.
 * @param {string} xmlText - Raw XML feed body.
 * @returns {string[]} Deduplicated HTTPS image URLs.
 */
function parseRssImages(xmlText) {
  if (typeof xmlText !== 'string' || !xmlText) return [];
  const itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  const seen = new Set();
  const images = [];

  const addCandidate = (raw) => {
    const safe = sanitizeNewsImageUrl(raw);
    if (!safe) return;
    const key = safe.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    images.push(safe);
  };

  let match;
  while ((match = itemRegex.exec(xmlText)) !== null) {
    const block = match[1];

    const htPic = block.match(/<ht:picture\b[^>]*>([\s\S]*?)<\/ht:picture>/i);
    if (htPic) {
      addCandidate(htPic[1].replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/i, '$1'));
    }

    const encMatch = block.match(/<enclosure\b[^>]*\burl=["']([^"']+)["'][^>]*>/i);
    if (encMatch) {
      addCandidate(encMatch[1]);
    }

    const mediaMatch = block.match(/<media:(?:content|thumbnail)\b[^>]*\burl=["']([^"']+)["'][^>]*>/i);
    if (mediaMatch) {
      addCandidate(mediaMatch[1]);
    }

    const descMatch = block.match(/<description\b[^>]*>([\s\S]*?)<\/description>/i);
    if (descMatch) {
      const descDecoded = decodeXmlEntities(
        descMatch[1].replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/i, '$1')
      );
      const imgMatch = descDecoded.match(/<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/i);
      if (imgMatch) {
        addCandidate(imgMatch[1]);
      }
    }

    if (images.length >= MAX_ITEMS_PER_SOURCE) break;
  }

  return images;
}

function getLocalDateKey(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function sanitizeTrendingSourceIds(rawIds) {
  const defaultIds = NEWS_SOURCES.map((s) => s.id);
  if (!Array.isArray(rawIds)) return defaultIds;
  const filtered = [];
  const seen = new Set();
  for (const id of rawIds) {
    if (typeof id === 'string' && ALLOWED_NEWS_SOURCE_IDS.has(id) && !seen.has(id)) {
      seen.add(id);
      filtered.push(id);
    }
  }
  return filtered.length > 0 ? filtered : defaultIds;
}

async function fetchSingleNewsSource(source) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), RSS_FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(source.url, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!response.ok) {
      return { id: source.id, name: source.name, ok: false, titles: [], images: [] };
    }
    const rawText = await response.text();
    const boundedText = rawText.length > MAX_RSS_BYTES ? rawText.slice(0, MAX_RSS_BYTES) : rawText;
    const titles = parseRssTitles(boundedText, source.id);
    const images = parseRssImages(boundedText);
    return { id: source.id, name: source.name, ok: titles.length > 0 || images.length > 0, titles, images };
  } catch (_err) {
    return { id: source.id, name: source.name, ok: false, titles: [], images: [] };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Retrieves daily trending/hot news keywords and image URLs from curated official RSS feeds with caching.
 * @param {{ forceRefresh?: boolean, sourceIds?: string[], needImages?: boolean }} [options]
 * @returns {Promise<object>}
 */
async function getTrendingNewsTopics(options = {}) {
  const forceRefresh = Boolean(options && options.forceRefresh);
  const needImages = Boolean(options && options.needImages);
  const sourceIds = sanitizeTrendingSourceIds(options && options.sourceIds);
  const sortedSourceKey = sourceIds.slice().sort().join(',');
  const todayKey = getLocalDateKey();

  let cached = null;
  try {
    const stored = await chrome.storage.local.get(TRENDING_CACHE_KEY);
    const entry = stored && stored[TRENDING_CACHE_KEY];
    if (entry && typeof entry === 'object' && Array.isArray(entry.topics)) {
      cached = entry;
    }
  } catch (_e) {
    cached = null;
  }

  const cachedImages = cached && Array.isArray(cached.images) ? cached.images : [];
  if (
    !forceRefresh &&
    cached &&
    cached.dateKey === todayKey &&
    typeof cached.fetchedAt === 'number' &&
    Date.now() - cached.fetchedAt < TRENDING_CACHE_TTL_MS &&
    Array.isArray(cached.sourceIds) &&
    cached.sourceIds.slice().sort().join(',') === sortedSourceKey &&
    cached.topics.length >= 10 &&
    (!needImages || cachedImages.length > 0)
  ) {
    return {
      ok: true,
      fromCache: true,
      fetchedAt: cached.fetchedAt,
      dateKey: cached.dateKey,
      sourceIds: cached.sourceIds,
      topics: cached.topics,
      images: cachedImages,
      sourcesSucceeded: cached.sourcesSucceeded || [],
      sourcesFailed: cached.sourcesFailed || [],
    };
  }

  const activeSources = NEWS_SOURCES.filter((s) => sourceIds.includes(s.id));
  const settled = await Promise.allSettled(activeSources.map((src) => fetchSingleNewsSource(src)));

  const perSourceLists = [];
  const perSourceImageLists = [];
  const sourcesSucceeded = [];
  const sourcesFailed = [];

  for (let i = 0; i < settled.length; i++) {
    const res = settled[i];
    const src = activeSources[i];
    if (res.status === 'fulfilled' && res.value.ok) {
      if (res.value.titles.length > 0) perSourceLists.push(res.value.titles);
      if (res.value.images.length > 0) perSourceImageLists.push(res.value.images);
      sourcesSucceeded.push(src.id);
    } else {
      sourcesFailed.push(src.id);
    }
  }

  const interleaveUnique = (lists) => {
    const merged = [];
    const seen = new Set();
    let idx = 0;
    let hasMore = true;
    while (hasMore) {
      hasMore = false;
      for (const list of lists) {
        if (idx < list.length) {
          hasMore = true;
          const item = list[idx];
          const key = item.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            merged.push(item);
          }
        }
      }
      idx++;
    }
    return merged;
  };

  const merged = interleaveUnique(perSourceLists);
  const mergedImages = interleaveUnique(perSourceImageLists);

  if (merged.length > 0 || mergedImages.length > 0) {
    const cacheEntry = {
      fetchedAt: Date.now(),
      dateKey: todayKey,
      sourceIds,
      topics: merged,
      images: mergedImages,
      sourcesSucceeded,
      sourcesFailed,
    };
    try {
      await chrome.storage.local.set({ [TRENDING_CACHE_KEY]: cacheEntry });
    } catch (persistErr) {
      console.error('Failed to cache trending topics:', persistErr);
    }
    return {
      ok: true,
      fromCache: false,
      ...cacheEntry,
    };
  }

  if (cached && cached.topics.length > 0) {
    return {
      ok: false,
      staleFallback: true,
      fetchedAt: cached.fetchedAt || null,
      dateKey: cached.dateKey || todayKey,
      sourceIds: cached.sourceIds || sourceIds,
      topics: cached.topics,
      images: cachedImages,
      sourcesSucceeded: [],
      sourcesFailed,
      error: 'Không thể cập nhật tin mới; đang dùng dữ liệu đã lưu trước đó.',
    };
  }

  return {
    ok: false,
    fromCache: false,
    fetchedAt: null,
    dateKey: todayKey,
    sourceIds,
    topics: [],
    images: [],
    sourcesSucceeded: [],
    sourcesFailed,
    error: 'Không thể tải tin tức từ các nguồn báo chí.',
  };
}

/**
 * Picks a random validated HTTPS news image URL from configured RSS sources for Bing Visual Search.
 * @param {object} settings - Extension settings.
 * @returns {Promise<string>} HTTPS image URL or empty string if unavailable.
 */
async function getNewsImageUrlForVisualSearch(settings) {
  let trending = await getTrendingNewsTopics({
    sourceIds: settings && settings.trendingSources,
    needImages: true,
  });
  let pool = trending && Array.isArray(trending.images) ? trending.images : [];
  if (pool.length === 0) {
    trending = await getTrendingNewsTopics({
      forceRefresh: true,
      sourceIds: settings && settings.trendingSources,
      needImages: true,
    });
    pool = trending && Array.isArray(trending.images) ? trending.images : [];
  }
  if (pool.length === 0) return '';
  return pool[randInt(0, pool.length - 1)];
}

function uint8ToBase64(bytes) {
  const chunkSize = 8192;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode.apply(null, slice);
  }
  return btoa(binary);
}

async function fetchImageBytesAsBase64(imageUrl, signal) {
  if (!imageUrl || (signal && signal.aborted)) return null;
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  let timeoutId = null;
  const onOuterAbort = () => {
    if (ctrl) ctrl.abort();
  };
  if (signal && ctrl) {
    signal.addEventListener('abort', onOuterAbort, { once: true });
  }
  if (ctrl) {
    timeoutId = setTimeout(() => ctrl.abort(), 6000);
  }
  try {
    const res = await fetch(imageUrl, {
      method: 'GET',
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined,
    });
    if (!res || !res.ok) return null;
    const rawType = (res.headers.get('content-type') || '').toLowerCase().split(';')[0].trim();
    if (!rawType.startsWith('image/')) return null;
    const buf = await res.arrayBuffer();
    if (!buf || buf.byteLength < 1024 || buf.byteLength > MAX_VISUAL_IMAGE_BYTES) return null;
    const bytes = new Uint8Array(buf);
    const ext = rawType.includes('png') ? 'png' : (rawType.includes('webp') ? 'webp' : 'jpg');
    return {
      imageBase64: uint8ToBase64(bytes),
      mimeType: rawType,
      fileName: `visual-search-${Date.now() % 100000}.${ext}`,
    };
  } catch (_err) {
    return null;
  } finally {
    if (timeoutId !== null) clearTimeout(timeoutId);
    if (signal && ctrl) signal.removeEventListener('abort', onOuterAbort);
  }
}

async function getBingWallpaperImageUrl(signal) {
  if (signal && signal.aborted) return '';
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  let timeoutId = null;
  const onOuterAbort = () => {
    if (ctrl) ctrl.abort();
  };
  if (signal && ctrl) {
    signal.addEventListener('abort', onOuterAbort, { once: true });
  }
  if (ctrl) {
    timeoutId = setTimeout(() => ctrl.abort(), 6000);
  }
  try {
    const res = await fetch(BING_HP_IMAGE_ARCHIVE_URL, {
      method: 'GET',
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined,
    });
    if (!res || !res.ok) return '';
    const data = await res.json();
    const list = data && Array.isArray(data.images) ? data.images : [];
    if (list.length === 0) return '';
    const picked = list[randInt(0, list.length - 1)];
    if (!picked || typeof picked !== 'object') return '';
    const rawPath = typeof picked.urlbase === 'string' && picked.urlbase.startsWith('/')
      ? `${picked.urlbase}_800x480.jpg`
      : (typeof picked.url === 'string' && picked.url.startsWith('/') ? picked.url : '');
    if (!rawPath) return '';
    return sanitizeNewsImageUrl(`https://www.bing.com${rawPath}`);
  } catch (_err) {
    return '';
  } finally {
    if (timeoutId !== null) clearTimeout(timeoutId);
    if (signal && ctrl) signal.removeEventListener('abort', onOuterAbort);
  }
}

function isWhitelistedFetchHost(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'www.bing.com' ||
      host === 'bing.com' ||
      host === 'vnexpress.net' ||
      host === 'tuoitre.vn' ||
      host === 'dantri.com.vn'
    );
  } catch (_e) {
    return false;
  }
}

async function prepareVisualSearchImagePayload(settings, signal) {
  const rssImageUrl = await getNewsImageUrlForVisualSearch(settings);
  if (signal && signal.aborted) return null;

  let binary = rssImageUrl && isWhitelistedFetchHost(rssImageUrl)
    ? await fetchImageBytesAsBase64(rssImageUrl, signal)
    : null;
  let bingImageUrl = '';

  if (!binary && !(signal && signal.aborted)) {
    bingImageUrl = await getBingWallpaperImageUrl(signal);
    if (bingImageUrl) {
      binary = await fetchImageBytesAsBase64(bingImageUrl, signal);
    }
  }

  const imageUrl = rssImageUrl || bingImageUrl;
  if (!imageUrl && !binary) return null;

  let imageHost = 'bing.com';
  if (imageUrl) {
    try {
      imageHost = new URL(imageUrl).hostname;
    } catch (_e) {
      // Ignore parse error
    }
  }

  return {
    imageUrl,
    imageBase64: binary ? binary.imageBase64 : '',
    mimeType: binary ? binary.mimeType : 'image/jpeg',
    fileName: binary ? binary.fileName : 'visual-search.jpg',
    imageHost,
  };
}

/**
 * Fetches and sanitizes settings from chrome.storage.local with safe defaults.
 * @returns {Promise<object>} Sanitized settings object.
 */
async function getSettings() {
  const defaults = {
    runMode: 'auto_desktop',
    tabsToOpen: 1,
    delayMode: 'random',
    fixedDelaySeconds: 5,
    prioritizeDailySet: true,
    autoKeepEarning: true,
    autoVisualSearch: true,
    runInBackground: true,
    autoCloseTab: true,
    useTrendingTopics: true,
    trendingSources: NEWS_SOURCES.map((s) => s.id),
    customTopics: undefined,
    customTopicsSeeded: false,
    antiDetectionEnabled: true,
    stealthLevel: 'balanced',
    humanTyping: true,
    humanScroll: true,
    humanClickResult: true,
    humanMicroBreaks: true,
    naturalizeQueries: true,
  };
  const raw = await chrome.storage.local.get(defaults);

  const runMode = ALLOWED_RUN_MODES.has(raw.runMode)
    ? raw.runMode
    : defaults.runMode;
  const tabsToOpen = isValidInt(raw.tabsToOpen, MIN_TABS, MAX_TABS)
    ? raw.tabsToOpen
    : defaults.tabsToOpen;
  const delayMode = ALLOWED_DELAY_MODES.has(raw.delayMode)
    ? raw.delayMode
    : defaults.delayMode;
  const fixedDelaySeconds = isValidInt(raw.fixedDelaySeconds, MIN_FIXED_DELAY, MAX_FIXED_DELAY)
    ? raw.fixedDelaySeconds
    : defaults.fixedDelaySeconds;
  const prioritizeDailySet = typeof raw.prioritizeDailySet === 'boolean'
    ? raw.prioritizeDailySet
    : defaults.prioritizeDailySet;
  const autoKeepEarning = typeof raw.autoKeepEarning === 'boolean'
    ? raw.autoKeepEarning
    : defaults.autoKeepEarning;
  const autoVisualSearch = typeof raw.autoVisualSearch === 'boolean'
    ? raw.autoVisualSearch
    : defaults.autoVisualSearch;
  const runInBackground = typeof raw.runInBackground === 'boolean'
    ? raw.runInBackground
    : defaults.runInBackground;
  const autoCloseTab = typeof raw.autoCloseTab === 'boolean'
    ? raw.autoCloseTab
    : defaults.autoCloseTab;
  const useTrendingTopics = typeof raw.useTrendingTopics === 'boolean'
    ? raw.useTrendingTopics
    : defaults.useTrendingTopics;
  const trendingSources = sanitizeTrendingSourceIds(raw.trendingSources);
  const antiDetectionEnabled = typeof raw.antiDetectionEnabled === 'boolean'
    ? raw.antiDetectionEnabled
    : defaults.antiDetectionEnabled;
  const stealthLevel = ALLOWED_STEALTH_LEVELS.has(raw.stealthLevel)
    ? raw.stealthLevel
    : defaults.stealthLevel;
  const humanTyping = typeof raw.humanTyping === 'boolean'
    ? raw.humanTyping
    : defaults.humanTyping;
  const humanScroll = typeof raw.humanScroll === 'boolean'
    ? raw.humanScroll
    : defaults.humanScroll;
  const humanClickResult = typeof raw.humanClickResult === 'boolean'
    ? raw.humanClickResult
    : defaults.humanClickResult;
  const humanMicroBreaks = typeof raw.humanMicroBreaks === 'boolean'
    ? raw.humanMicroBreaks
    : defaults.humanMicroBreaks;
  const naturalizeQueries = typeof raw.naturalizeQueries === 'boolean'
    ? raw.naturalizeQueries
    : defaults.naturalizeQueries;

  let customTopics;
  if (raw.customTopics === undefined && !raw.customTopicsSeeded) {
    customTopics = DEFAULT_CUSTOM_TOPICS.slice();
  } else {
    customTopics = Array.isArray(raw.customTopics)
      ? raw.customTopics.map((t) => (typeof t === 'string' ? t.trim() : String(t ?? '').trim())).filter(Boolean)
      : [];
  }

  return {
    runMode,
    tabsToOpen,
    delayMode,
    fixedDelaySeconds,
    prioritizeDailySet,
    autoKeepEarning,
    autoVisualSearch,
    runInBackground,
    autoCloseTab,
    useTrendingTopics,
    trendingSources,
    customTopics,
    antiDetectionEnabled,
    stealthLevel,
    humanTyping,
    humanScroll,
    humanClickResult,
    humanMicroBreaks,
    naturalizeQueries,
  };
}

/**
 * Selects and shuffles unseen topics for the search session, rotating if needed.
 * @param {object} settings - Sanitized extension settings.
 * @param {object} allTopics - Loaded topics.json categories object.
 * @param {object} seenTopics - Persisted seenTopics map.
 * @returns {{ selectedTopics: string[], rotated: boolean }}
 */
function selectSearchTopics(settings, allTopics, seenTopics = {}) {
  const { tabsToOpen: numToOpen, customTopics = [] } = settings;
  const builtInPool = allTopics && typeof allTopics === 'object'
    ? Object.values(allTopics).filter(Array.isArray).flat()
    : [];
  const rawPool = customTopics.length > 0 ? customTopics : builtInPool;

  if (!rawPool || rawPool.length === 0) {
    return { selectedTopics: [], rotated: false };
  }

  const uniquePool = Array.from(
    new Set(
      rawPool
        .map((t) => (t === null || t === undefined ? '' : String(t).trim()))
        .filter(Boolean)
    )
  );

  if (uniquePool.length === 0) {
    return { selectedTopics: [], rotated: false };
  }

  const safeSeen = normalizeSeenTopics(seenTopics);
  let available = uniquePool.filter((t) => !Object.hasOwn(safeSeen, t));
  let rotated = false;

  if (available.length < numToOpen) {
    console.log('Not enough unseen topics, clearing seenTopics to rotate pool.');
    rotated = true;
    available = uniquePool.slice();
  }

  const shuffled = fisherYatesShuffle(available);
  return {
    selectedTopics: shuffled.slice(0, numToOpen),
    rotated,
  };
}

async function resolveTopicPoolSettings(settings, targetCount) {
  let effectiveSettings = { ...settings, tabsToOpen: targetCount };
  if (settings.useTrendingTopics) {
    const trending = await getTrendingNewsTopics({ sourceIds: settings.trendingSources });
    if (trending && Array.isArray(trending.topics) && trending.topics.length > 0) {
      const combinedPool = trending.topics.length >= targetCount
        ? trending.topics
        : trending.topics.concat(settings.customTopics || []);
      effectiveSettings = { ...effectiveSettings, customTopics: combinedPool };
    }
  }
  return effectiveSettings;
}

/**
 * Self-contained page function injected into `https://www.bing.com/*` via
 * `chrome.scripting.executeScript`. Types `query` into Bing's search box with
 * human-like cadence (adapting automatically to background-tab timer throttling)
 * and submits the real search form so Bing generates authentic query parameters.
 * Zero outer-scope references allowed.
 */
async function typeAndSubmitBingSearchInPage(query, cfg) {
  const sleepLocal = (ms) => new Promise((r) => setTimeout(r, ms));
  const randLocal = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const skewedRandLocal = (min, max) => {
    if (max <= min) return min;
    const bell = (Math.random() + Math.random()) / 2;
    const skewed = Math.pow(bell, 1.15);
    return Math.max(min, Math.min(max, Math.round(min + skewed * (max - min))));
  };

  const input =
    document.querySelector('#sb_form_q') ||
    document.querySelector('form#sb_form textarea[name="q"], form#sb_form input[name="q"]') ||
    document.querySelector('textarea[name="q"], input[name="q"]');

  if (!input || input.disabled || input.readOnly) {
    return { ok: false, reason: 'no_input' };
  }

  const typingMin = Math.max(15, Number(cfg && cfg.typingMinMs) || 40);
  const typingMax = Math.max(typingMin, Number(cfg && cfg.typingMaxMs) || 115);
  const wordPauseMin = Math.max(30, Number(cfg && cfg.wordPauseMinMs) || 90);
  const wordPauseMax = Math.max(wordPauseMin, Number(cfg && cfg.wordPauseMaxMs) || 240);
  const typoChance = typeof (cfg && cfg.typoChance) === 'number' ? cfg.typoChance : 0.08;
  const thinkPauseChance = typeof (cfg && cfg.thinkPauseChance) === 'number' ? cfg.thinkPauseChance : 0.22;
  const thinkPauseMin = Math.max(120, Number(cfg && cfg.thinkPauseMinMs) || 380);
  const thinkPauseMax = Math.max(thinkPauseMin, Number(cfg && cfg.thinkPauseMaxMs) || 950);
  const midWordPauseChance = typeof (cfg && cfg.midWordPauseChance) === 'number' ? cfg.midWordPauseChance : 0.05;
  const midWordPauseMin = Math.max(100, Number(cfg && cfg.midWordPauseMinMs) || 200);
  const midWordPauseMax = Math.max(midWordPauseMin, Number(cfg && cfg.midWordPauseMaxMs) || 460);
  const maxThinkPauses = Math.max(0, Number.isFinite(Number(cfg && cfg.maxThinkPauses)) ? Number(cfg.maxThinkPauses) : 2);
  const typingDeadlineMs = Math.max(4000, Number(cfg && cfg.typingDeadlineMs) || 11000);
  const submitPauseMin = Math.max(150, Number(cfg && cfg.submitPauseMinMs) || 450);
  const submitPauseMax = Math.max(submitPauseMin, Number(cfg && cfg.submitPauseMaxMs) || 1150);

  if (window.scrollY > 120) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    await sleepLocal(randLocal(180, 320));
  }

  const rect = input.getBoundingClientRect();
  const cx = Math.max(10, Math.round(rect.left + Math.min(rect.width * 0.4, 180) + randLocal(-12, 12)));
  const cy = Math.max(10, Math.round(rect.top + rect.height * 0.5 + randLocal(-4, 4)));
  const mouseOpts = { bubbles: true, cancelable: true, clientX: cx, clientY: cy, view: window };

  try {
    input.dispatchEvent(new PointerEvent('pointermove', mouseOpts));
    input.dispatchEvent(new MouseEvent('mousemove', mouseOpts));
    input.dispatchEvent(new PointerEvent('pointerdown', mouseOpts));
    input.dispatchEvent(new MouseEvent('mousedown', mouseOpts));
    input.focus();
    input.dispatchEvent(new PointerEvent('pointerup', mouseOpts));
    input.dispatchEvent(new MouseEvent('mouseup', mouseOpts));
    input.dispatchEvent(new MouseEvent('click', mouseOpts));
  } catch (_e) {
    input.focus();
  }

  const proto = input.tagName === 'TEXTAREA'
    ? window.HTMLTextAreaElement.prototype
    : window.HTMLInputElement.prototype;
  const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  const setInputValue = (val) => {
    if (nativeSetter) {
      nativeSetter.call(input, val);
    } else {
      input.value = val;
    }
  };

  if (input.value) {
    try {
      input.select();
    } catch (_e) {
      // Ignore selection failure
    }
    await sleepLocal(randLocal(90, 210));
    setInputValue('');
    try {
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward', data: null }));
    } catch (_e) {
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    await sleepLocal(randLocal(120, 260));
  } else {
    await sleepLocal(randLocal(120, 340));
  }

  const chars = Array.from(String(query || ''));
  const deadline = Date.now() + typingDeadlineMs;
  const adjacentKeys = {
    a: 'sq', b: 'vn', c: 'xv', d: 'sf', e: 'wr', f: 'dg', g: 'fh', h: 'gj',
    i: 'uo', j: 'hk', k: 'jl', l: 'k', m: 'n', n: 'bm', o: 'ip', p: 'o',
    q: 'wa', r: 'et', s: 'ad', t: 'ry', u: 'yi', v: 'cb', w: 'qe', x: 'zc',
    y: 'tu', z: 'x',
  };
  let current = '';
  let madeTypo = false;
  let throttled = false;
  let idx = 0;
  let burstCharsLeft = randLocal(3, 7);
  let burstSpeedFactor = 0.8 + Math.random() * 0.45;
  let thinkPausesUsed = 0;
  let midWordPausesUsed = 0;
  let wordsTyped = 0;

  while (idx < chars.length) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) {
      const rest = chars.slice(idx).join('');
      current += rest;
      setInputValue(current);
      try {
        input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: rest }));
      } catch (_e) {
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      break;
    }

    const chunkSize = throttled ? randLocal(2, 6) : 1;
    const chunk = chars.slice(idx, idx + chunkSize).join('');
    idx += chunk.length;
    if (!throttled) {
      burstCharsLeft--;
      if (burstCharsLeft <= 0) {
        burstCharsLeft = randLocal(3, 7);
        burstSpeedFactor = 0.78 + Math.random() * 0.5;
      }
    }

    // Optional single realistic typo + backspace on plain ASCII lowercase letters
    if (
      !throttled &&
      !madeTypo &&
      chunk.length === 1 &&
      idx > 2 &&
      idx < chars.length - 1 &&
      /^[a-z]$/.test(chunk) &&
      adjacentKeys[chunk] &&
      Math.random() < typoChance
    ) {
      madeTypo = true;
      const nearby = adjacentKeys[chunk];
      const wrongChar = nearby[randLocal(0, nearby.length - 1)];
      current += wrongChar;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: wrongChar, bubbles: true }));
      setInputValue(current);
      try {
        input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: wrongChar }));
      } catch (_e) {
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      input.dispatchEvent(new KeyboardEvent('keyup', { key: wrongChar, bubbles: true }));
      await sleepLocal(randLocal(110, 240));

      current = current.slice(0, -1);
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', code: 'Backspace', bubbles: true }));
      setInputValue(current);
      try {
        input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward', data: null }));
      } catch (_e) {
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Backspace', code: 'Backspace', bubbles: true }));
      await sleepLocal(randLocal(80, 170));
    }

    const keyLabel = chunk.length === 1 ? chunk : chunk[chunk.length - 1];
    input.dispatchEvent(new KeyboardEvent('keydown', { key: keyLabel, bubbles: true }));
    current += chunk;
    setInputValue(current);
    try {
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: chunk }));
    } catch (_e) {
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    input.dispatchEvent(new KeyboardEvent('keyup', { key: keyLabel, bubbles: true }));

    if (idx < chars.length) {
      const minCharWait = Math.max(15, Math.round(typingMin * 0.7));
      const maxCharWait = Math.round(typingMax * 1.45);
      let baseWait;
      if (chunk === ' ') {
        wordsTyped++;
        baseWait = skewedRandLocal(wordPauseMin, wordPauseMax);
      } else {
        baseWait = Math.max(
          minCharWait,
          Math.min(maxCharWait, Math.round(skewedRandLocal(typingMin, typingMax) * burstSpeedFactor))
        );
      }

      const charsLeft = chars.length - idx;
      const msLeft = deadline - Date.now();
      if (
        !throttled &&
        chunk === ' ' &&
        wordsTyped >= 1 &&
        charsLeft >= 3 &&
        thinkPausesUsed < maxThinkPauses &&
        msLeft > thinkPauseMax + 1200 &&
        Math.random() < thinkPauseChance
      ) {
        thinkPausesUsed++;
        baseWait += skewedRandLocal(thinkPauseMin, thinkPauseMax);
      } else if (
        !throttled &&
        chunk !== ' ' &&
        idx >= 3 &&
        charsLeft >= 3 &&
        midWordPausesUsed < 2 &&
        msLeft > midWordPauseMax + 1200 &&
        Math.random() < midWordPauseChance
      ) {
        midWordPausesUsed++;
        baseWait += skewedRandLocal(midWordPauseMin, midWordPauseMax);
      } else if (
        throttled &&
        thinkPausesUsed < 1 &&
        charsLeft >= 4 &&
        msLeft > thinkPauseMax + 1500 &&
        Math.random() < thinkPauseChance
      ) {
        thinkPausesUsed++;
        baseWait += randLocal(thinkPauseMin, thinkPauseMax);
      }

      const t0 = Date.now();
      await sleepLocal(baseWait);
      const actualWait = Date.now() - t0;
      if (actualWait > Math.max(300, baseWait * 2.5)) {
        throttled = true;
      }
    }
  }

  const pauseBeforeSubmit = Date.now() < deadline
    ? randLocal(submitPauseMin, submitPauseMax)
    : 120;
  await sleepLocal(pauseBeforeSubmit);

  const form = input.form || document.querySelector('form#sb_form');
  const submitBtn =
    document.querySelector('#search_icon') ||
    document.querySelector('#sb_form_go') ||
    (form ? form.querySelector('button[type="submit"], input[type="submit"]') : null);

  if (submitBtn) {
    try {
      const bRect = submitBtn.getBoundingClientRect();
      const bx = Math.round(bRect.left + bRect.width * 0.5);
      const by = Math.round(bRect.top + bRect.height * 0.5);
      const btnOpts = { bubbles: true, cancelable: true, clientX: bx, clientY: by, view: window };
      submitBtn.dispatchEvent(new PointerEvent('pointerdown', btnOpts));
      submitBtn.dispatchEvent(new MouseEvent('mousedown', btnOpts));
      submitBtn.dispatchEvent(new PointerEvent('pointerup', btnOpts));
      submitBtn.dispatchEvent(new MouseEvent('mouseup', btnOpts));
      submitBtn.click();
      return { ok: true, submittedBy: 'button' };
    } catch (_e) {
      // Fall through to Enter/form submit
    }
  }

  const enterOpts = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true };
  input.dispatchEvent(new KeyboardEvent('keydown', enterOpts));
  input.dispatchEvent(new KeyboardEvent('keyup', enterOpts));

  if (form) {
    if (typeof form.requestSubmit === 'function') {
      form.requestSubmit();
    } else {
      form.submit();
    }
  }
  return { ok: true, submittedBy: 'form' };
}

/**
 * Self-contained page function injected into `https://www.bing.com/*` to perform
 * one organic smooth-scroll burst, optional pointer hover over visible results,
 * and occasional non-navigating FAQ/PAA expansion. Zero outer-scope references allowed.
 */
async function performHumanScrollBurstInPage(cfg) {
  const sleepLocal = (ms) => new Promise((r) => setTimeout(r, ms));
  const randLocal = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

  const docEl = document.documentElement || document.body;
  const maxScrollY = Math.max(0, (docEl ? docEl.scrollHeight : 0) - window.innerHeight);
  const requestedDelta = Number(cfg && cfg.deltaY) || 260;

  let remainingDelta = requestedDelta;
  if (requestedDelta > 0) {
    remainingDelta = Math.min(requestedDelta, Math.max(0, maxScrollY - window.scrollY));
  } else {
    remainingDelta = -Math.min(Math.abs(requestedDelta), window.scrollY);
  }

  if (Math.abs(remainingDelta) >= 12) {
    const steps = randLocal(4, 6);
    const deadline = Date.now() + 1500;
    let moved = 0;

    for (let s = 0; s < steps; s++) {
      const isLast = s === steps - 1 || Date.now() >= deadline;
      const stepPx = isLast
        ? Math.round(remainingDelta - moved)
        : Math.round((remainingDelta - moved) / (steps - s) + randLocal(-14, 14));

      if (stepPx !== 0) {
        try {
          window.dispatchEvent(new WheelEvent('wheel', {
            deltaY: stepPx,
            deltaMode: 0,
            bubbles: true,
            cancelable: true,
          }));
        } catch (_e) {
          // Ignore WheelEvent construction failure
        }
        window.scrollBy(0, stepPx);
        moved += stepPx;
      }

      if (isLast) break;
      await sleepLocal(randLocal(35, 75));
    }
  }

  if (cfg && cfg.doHover) {
    const links = Array.from(document.querySelectorAll('#b_results li.b_algo h2 a[href]')).filter((el) => {
      if (el.closest('.b_ad, .b_adTop, .b_adBottom, [data-ad]')) return false;
      const r = el.getBoundingClientRect();
      return r.width > 12 && r.height > 8 && r.top >= 40 && r.bottom <= window.innerHeight - 20;
    });

    const target = links.length > 0 ? links[randLocal(0, Math.min(links.length - 1, 4))] : null;
    if (target) {
      const r = target.getBoundingClientRect();
      const hx = Math.round(r.left + Math.max(8, Math.min(r.width - 8, r.width * (0.2 + Math.random() * 0.6))));
      const hy = Math.round(r.top + Math.max(4, Math.min(r.height - 4, r.height * (0.3 + Math.random() * 0.4))));
      const opts = { bubbles: true, cancelable: true, clientX: hx, clientY: hy, view: window };
      try {
        target.dispatchEvent(new PointerEvent('pointermove', opts));
        target.dispatchEvent(new MouseEvent('mousemove', opts));
        target.dispatchEvent(new PointerEvent('pointerover', opts));
        target.dispatchEvent(new MouseEvent('mouseover', opts));
        target.dispatchEvent(new MouseEvent('mouseenter', { ...opts, bubbles: false }));
      } catch (_e) {
        // Ignore hover errors
      }
    } else {
      const rx = randLocal(160, Math.max(200, Math.min(window.innerWidth - 80, 960)));
      const ry = randLocal(120, Math.max(160, Math.min(window.innerHeight - 80, 680)));
      try {
        document.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: rx, clientY: ry, view: window }));
      } catch (_e) {
        // Ignore mousemove errors
      }
    }
  }

  if (cfg && cfg.allowPaaClick) {
    const paaBtns = Array.from(
      document.querySelectorAll('#b_results button[aria-expanded="false"], #b_results .b_expansion_chevron')
    ).filter((el) => {
      if (el.tagName === 'A' || el.hasAttribute('href') || el.closest('a[href]')) return false;
      if (el.closest('.b_ad, .b_adTop, .b_adBottom, [data-ad]')) return false;
      const r = el.getBoundingClientRect();
      return r.width > 8 && r.height > 8 && r.top >= 40 && r.bottom <= window.innerHeight - 20;
    });
    if (paaBtns.length > 0) {
      try {
        paaBtns[randLocal(0, Math.min(paaBtns.length - 1, 2))].click();
      } catch (_e) {
        // Ignore non-critical FAQ click errors
      }
    }
  }

  return { ok: true, scrollY: window.scrollY, maxScrollY };
}

/**
 * Self-contained page function injected into `https://www.bing.com/search?...`
 * to scroll to, hover over, and click a safe organic search result (excluding ads,
 * downloads, and account/login links) in the same tab so Bing registers real clicks.
 * Zero outer-scope references allowed.
 */
async function clickOrganicResultInPage() {
  const sleepLocal = (ms) => new Promise((r) => setTimeout(r, ms));
  const randLocal = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

  const blockedHosts = new Set([
    'login.live.com',
    'login.microsoftonline.com',
    'account.microsoft.com',
    'rewards.bing.com',
  ]);
  const downloadRe = /\.(?:pdf|zip|rar|7z|exe|dmg|msi|apk|docx?|xlsx?|pptx?)($|\?)/i;

  const rawAnchors = Array.from(
    document.querySelectorAll('#b_results li.b_algo h2 a[href], #b_results li.b_algo .b_title a[href]')
  );

  const candidates = [];
  const seenHrefs = new Set();
  for (const a of rawAnchors) {
    if (a.closest('.b_ad, .b_adTop, .b_adBottom, .b_adSlug, [data-ad]')) continue;
    const rawHref = (a.getAttribute('href') || '').trim();
    if (!rawHref || rawHref.startsWith('#') || /^(?:javascript|mailto|tel):/i.test(rawHref)) continue;

    let parsed;
    try {
      parsed = new URL(a.href);
    } catch (_e) {
      continue;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') continue;
    const host = parsed.hostname.toLowerCase();
    if (blockedHosts.has(host)) continue;
    if (downloadRe.test(parsed.pathname + parsed.search)) continue;

    const r = a.getBoundingClientRect();
    if (r.width < 10 || r.height < 8) continue;

    const key = parsed.href;
    if (seenHrefs.has(key)) continue;
    seenHrefs.add(key);
    candidates.push(a);
    if (candidates.length >= 6) break;
  }

  if (candidates.length === 0) {
    return { clicked: false, reason: 'no_candidates' };
  }

  const weights = [35, 25, 18, 10, 7, 5].slice(0, candidates.length);
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  let pick = Math.random() * totalWeight;
  let chosen = candidates[0];
  for (let i = 0; i < candidates.length; i++) {
    pick -= weights[i];
    if (pick <= 0) {
      chosen = candidates[i];
      break;
    }
  }

  try {
    chosen.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (_e) {
    // Ignore scrollIntoView errors
  }
  await sleepLocal(randLocal(320, 620));

  const rect = chosen.getBoundingClientRect();
  const cx = Math.round(rect.left + Math.max(8, Math.min(rect.width - 8, rect.width * (0.2 + Math.random() * 0.55))));
  const cy = Math.round(rect.top + Math.max(4, Math.min(rect.height - 4, rect.height * (0.3 + Math.random() * 0.4))));
  const opts = { bubbles: true, cancelable: true, clientX: cx, clientY: cy, view: window };

  try {
    chosen.dispatchEvent(new PointerEvent('pointermove', opts));
    chosen.dispatchEvent(new MouseEvent('mousemove', opts));
    chosen.dispatchEvent(new PointerEvent('pointerover', opts));
    chosen.dispatchEvent(new MouseEvent('mouseover', opts));
    chosen.dispatchEvent(new MouseEvent('mouseenter', { ...opts, bubbles: false }));
  } catch (_e) {
    // Ignore hover errors
  }

  await sleepLocal(randLocal(220, 460));

  // Force same-tab navigation so single-tab & background-tab behavior is preserved
  chosen.setAttribute('target', '_self');

  try {
    chosen.dispatchEvent(new PointerEvent('pointerdown', opts));
    chosen.dispatchEvent(new MouseEvent('mousedown', opts));
    chosen.dispatchEvent(new PointerEvent('pointerup', opts));
    chosen.dispatchEvent(new MouseEvent('mouseup', opts));
  } catch (_e) {
    // Ignore mouse down/up errors
  }
  chosen.click();

  return {
    clicked: true,
    title: (chosen.textContent || '').trim().slice(0, 80),
    href: chosen.href,
  };
}

/**
 * Submits a Bing search using human typing on `www.bing.com` when enabled,
 * automatically falling back to clean URL navigation if injection or form submit fails.
 */
async function submitBingSearchWithStealth({
  tabId,
  displayQuery,
  previousTopic,
  profile,
  settings,
  signal,
  needsLoadWait,
  isLastTopic,
}) {
  if (settings.antiDetectionEnabled && settings.humanTyping) {
    try {
      let currentTab = await chrome.tabs.get(tabId);
      if (!currentTab || stopRequested || tabClosedMidSession) {
        return { ok: false, pendingLoadWaiter: null };
      }

      if (!isBingHostUrl(currentTab.url)) {
        const homeWaiter = createTabLoadWaiter(tabId, IMMEDIATE_LOAD_TIMEOUT_MS, signal);
        try {
          await chrome.tabs.update(tabId, { url: BING_HOME_URL });
          await homeWaiter.promise;
        } finally {
          homeWaiter.cancel();
        }
        if (stopRequested || tabClosedMidSession) {
          return { ok: false, pendingLoadWaiter: null };
        }
        await abortableSleep(randInt(450, 1100), signal);
        if (stopRequested || tabClosedMidSession) {
          return { ok: false, pendingLoadWaiter: null };
        }
      } else if (currentTab.status !== 'complete') {
        await waitForTabComplete(tabId, IMMEDIATE_LOAD_TIMEOUT_MS, signal);
        if (stopRequested || tabClosedMidSession) {
          return { ok: false, pendingLoadWaiter: null };
        }
      }

      const navWaiter = createNavigationWaiter(tabId, IMMEDIATE_LOAD_TIMEOUT_MS, signal);
      try {
        const execResults = await chrome.scripting.executeScript({
          target: { tabId },
          func: typeAndSubmitBingSearchInPage,
          args: [displayQuery, profile],
        });
        const typedRes = execResults && execResults[0] ? execResults[0].result : null;
        if (typedRes && typedRes.ok && !stopRequested && !tabClosedMidSession) {
          const started = await navWaiter.waitForStart(3000);
          if (started) {
            await navWaiter.promise;
            return { ok: true, pendingLoadWaiter: null, method: 'typed' };
          }
        }
      } catch (typeErr) {
        console.warn('[Stealth] Human typing failed, falling back to URL navigation:', typeErr);
      } finally {
        navWaiter.cancel();
      }
    } catch (tabErr) {
      console.warn('Tab unavailable during stealth typing:', tabErr);
      tabClosedMidSession = true;
      activeTabId = null;
      return { ok: false, pendingLoadWaiter: null };
    }
  }

  if (stopRequested || tabClosedMidSession) {
    return { ok: false, pendingLoadWaiter: null };
  }

  const url = buildBingUrl(displayQuery, previousTopic ? { pq: previousTopic } : {});
  const mustWait = settings.antiDetectionEnabled || needsLoadWait;
  let pendingLoadWaiter = null;

  if (mustWait) {
    pendingLoadWaiter = createTabLoadWaiter(
      tabId,
      isLastTopic && !settings.antiDetectionEnabled ? FINAL_LOAD_TIMEOUT_MS : IMMEDIATE_LOAD_TIMEOUT_MS,
      signal
    );
  }

  try {
    await chrome.tabs.update(tabId, { url });
  } catch (error) {
    if (pendingLoadWaiter) {
      pendingLoadWaiter.cancel();
      pendingLoadWaiter = null;
    }
    console.warn('Failed to update tab (tab may have been closed):', error);
    tabClosedMidSession = true;
    activeTabId = null;
    return { ok: false, pendingLoadWaiter: null };
  }

  if (tabClosedMidSession) {
    if (pendingLoadWaiter) {
      pendingLoadWaiter.cancel();
      pendingLoadWaiter = null;
    }
    return { ok: false, pendingLoadWaiter: null };
  }

  if (settings.antiDetectionEnabled && pendingLoadWaiter) {
    await pendingLoadWaiter.promise;
    pendingLoadWaiter.cancel();
    pendingLoadWaiter = null;
  }

  return { ok: true, pendingLoadWaiter, method: 'url' };
}

/**
 * Simulates human on-page reading on a Bing SERP:
 * initial reading pause -> smooth multi-step scrolling & hovering ->
 * optional organic result click, dwell on destination page, and clean return to Bing.
 */
async function engageWithSearchResults({ tabId, profile, settings, signal }) {
  if (
    !settings.antiDetectionEnabled ||
    (!settings.humanScroll && !settings.humanClickResult) ||
    stopRequested ||
    tabClosedMidSession
  ) {
    return;
  }

  let tab;
  try {
    tab = await chrome.tabs.get(tabId);
  } catch (_err) {
    tabClosedMidSession = true;
    activeTabId = null;
    return;
  }

  if (!tab || !isBingHostUrl(tab.url)) {
    return;
  }
  if (tab.status !== 'complete') {
    await waitForTabComplete(tabId, IMMEDIATE_LOAD_TIMEOUT_MS, signal);
    if (stopRequested || tabClosedMidSession) return;
  }

  const lastBingUrl = tab.url;

  // 1. Initial scan/reading pause before scrolling
  await abortableSleep(randInt(profile.initialReadMinMs, profile.initialReadMaxMs), signal);
  if (stopRequested || tabClosedMidSession) return;

  // 2. Smooth multi-step scrolling, hovering, and occasional FAQ/PAA expand
  if (settings.humanScroll) {
    sessionPhaseLabel = `Tìm kiếm tự do (${openedTabs}/${totalTabs}) · Đang cuộn đọc kết quả...`;
    sendStatus();

    const steps = randInt(profile.scrollStepsMin, profile.scrollStepsMax);
    for (let s = 0; s < steps; s++) {
      if (stopRequested || tabClosedMidSession) return;
      const burstCfg = {
        deltaY: randInt(profile.scrollPxMin, profile.scrollPxMax),
        doHover: Math.random() < profile.hoverChance,
        allowPaaClick: s === steps - 1 && Math.random() < profile.paaClickChance,
      };
      try {
        await chrome.scripting.executeScript({
          target: { tabId },
          func: performHumanScrollBurstInPage,
          args: [burstCfg],
        });
      } catch (_scrollErr) {
        break;
      }
      if (stopRequested || tabClosedMidSession) return;
      await abortableSleep(humanSkewedRandInt(profile.scrollPauseMinMs, profile.scrollPauseMaxMs), signal);
    }

    if (!stopRequested && !tabClosedMidSession && Math.random() < profile.scrollBackChance) {
      try {
        await chrome.scripting.executeScript({
          target: { tabId },
          func: performHumanScrollBurstInPage,
          args: [{ deltaY: -randInt(140, 360), doHover: Math.random() < profile.hoverChance, allowPaaClick: false }],
        });
      } catch (_scrollBackErr) {
        // Ignore non-critical scroll-back error
      }
      await abortableSleep(randInt(500, 1300), signal);
    }
  }

  if (stopRequested || tabClosedMidSession) return;

  // 3. Random organic result click + dwell + return to Bing
  if (settings.humanClickResult && Math.random() < profile.clickResultChance) {
    let childTabId = null;
    const onChildTabCreated = (created) => {
      if (created && created.openerTabId === tabId && typeof created.id === 'number' && childTabId === null) {
        childTabId = created.id;
      }
    };
    chrome.tabs.onCreated.addListener(onChildTabCreated);
    const navWaiter = createNavigationWaiter(tabId, 9000, signal);

    try {
      sessionPhaseLabel = `Tìm kiếm tự do (${openedTabs}/${totalTabs}) · Đang click 1 trang kết quả...`;
      sendStatus();

      let clickRes = null;
      try {
        const execResults = await chrome.scripting.executeScript({
          target: { tabId },
          func: clickOrganicResultInPage,
        });
        clickRes = execResults && execResults[0] ? execResults[0].result : null;
      } catch (_clickErr) {
        return;
      }

      if (!clickRes || !clickRes.clicked || stopRequested || tabClosedMidSession) {
        return;
      }

      // Wait briefly to see whether the click navigated same-tab or opened a child tab
      const navStarted = await navWaiter.waitForStart(3500);
      if (stopRequested || tabClosedMidSession) return;

      if (childTabId !== null) {
        navWaiter.cancel();
        await waitForTabComplete(childTabId, 8000, signal);
        if (stopRequested || tabClosedMidSession) return;

        sessionPhaseLabel = `Tìm kiếm tự do (${openedTabs}/${totalTabs}) · Đang đọc trang kết quả...`;
        sendStatus();

        const dwellMs = humanSkewedRandInt(profile.dwellMinMs, profile.dwellMaxMs);
        await keepAliveAbortableSleep(tabId, dwellMs, signal);

        const toClose = childTabId;
        childTabId = null;
        await chrome.tabs.remove(toClose).catch(() => {});
      } else if (navStarted) {
        await navWaiter.promise;
        if (stopRequested || tabClosedMidSession) return;

        sessionPhaseLabel = `Tìm kiếm tự do (${openedTabs}/${totalTabs}) · Đang đọc trang kết quả...`;
        sendStatus();

        const dwellMs = humanSkewedRandInt(profile.dwellMinMs, profile.dwellMaxMs);
        await keepAliveAbortableSleep(tabId, dwellMs, signal);
        if (stopRequested || tabClosedMidSession) return;

        // Return to Bing SERP cleanly via goBack (up to 2 attempts, then direct fallback)
        let returnedToBing = false;
        for (let attempt = 0; attempt < 2 && !returnedToBing; attempt++) {
          if (stopRequested || tabClosedMidSession) return;
          const backWaiter = createTabLoadWaiter(tabId, attempt === 0 ? 5000 : 3500, signal);
          try {
            await chrome.tabs.goBack(tabId);
            await backWaiter.promise;
          } catch (_backErr) {
            backWaiter.cancel();
            break;
          } finally {
            backWaiter.cancel();
          }
          try {
            const afterBack = await chrome.tabs.get(tabId);
            if (afterBack && isBingHostUrl(afterBack.url)) {
              returnedToBing = true;
            }
          } catch (_getErr) {
            tabClosedMidSession = true;
            activeTabId = null;
            return;
          }
        }

        if (!returnedToBing && !stopRequested && !tabClosedMidSession) {
          const recoverWaiter = createTabLoadWaiter(tabId, 6000, signal);
          try {
            await chrome.tabs.update(tabId, { url: lastBingUrl || BING_HOME_URL });
            await recoverWaiter.promise;
          } catch (_recoverErr) {
            tabClosedMidSession = true;
            activeTabId = null;
            return;
          } finally {
            recoverWaiter.cancel();
          }
        }

        if (!stopRequested && !tabClosedMidSession) {
          await abortableSleep(randInt(profile.postReturnMinMs, profile.postReturnMaxMs), signal);
        }
      }
    } finally {
      chrome.tabs.onCreated.removeListener(onChildTabCreated);
      navWaiter.cancel();
      if (childTabId !== null) {
        const leftover = childTabId;
        childTabId = null;
        chrome.tabs.remove(leftover).catch(() => {});
      }
    }
  }
}

/**
 * Navigates an existing search tab sequentially through `topicsBatch`.
 * Shares delay, immediate load-wait, stealth human simulation, and error handling across manual and auto modes.
 * @param {object} params
 * @returns {Promise<{ completedBatch: boolean, pendingLoadWaiter: object|null }>}
 */
async function navigateSearchBatch({
  tabId,
  topicsBatch,
  startIndex,
  initialTabStatus,
  previousTopic,
  settings,
  executedTopics,
  signal,
  waitFinalLoad,
}) {
  const { delayMode, fixedDelaySeconds } = settings;
  const stealthOn = Boolean(settings.antiDetectionEnabled);
  const profile = STEALTH_PROFILES[settings.stealthLevel] || STEALTH_PROFILES.balanced;
  let prevTopic = previousTopic;
  let pendingLoadWaiter = null;
  let searchesSinceBreak = 0;
  let nextBreakAfter = randInt(profile.breakEveryMin, profile.breakEveryMax);

  try {
    for (let i = startIndex; i < topicsBatch.length; i++) {
      if (stopRequested || tabClosedMidSession) {
        return { completedBatch: false, pendingLoadWaiter };
      }

      if (!stealthOn) {
        if (delayMode === 'immediate') {
          if (i === 0) {
            if (initialTabStatus && initialTabStatus !== 'complete') {
              await waitForTabComplete(tabId, IMMEDIATE_LOAD_TIMEOUT_MS, signal);
            }
          } else if (i === 1 && startIndex === 1) {
            if (initialTabStatus !== 'complete') {
              await waitForTabComplete(tabId, IMMEDIATE_LOAD_TIMEOUT_MS, signal);
            }
          } else if (pendingLoadWaiter) {
            await pendingLoadWaiter.promise;
            pendingLoadWaiter = null;
          }
        } else if (!(i === 0 && startIndex === 0)) {
          const delayMs = delayMode === 'fixed'
            ? fixedDelaySeconds * 1000
            : randInt(RANDOM_DELAY_MIN_MS, RANDOM_DELAY_MAX_MS);
          await abortableSleep(delayMs, signal);
        }
      }

      if (stopRequested || tabClosedMidSession) {
        return { completedBatch: false, pendingLoadWaiter };
      }

      const topic = topicsBatch[i];
      const displayQuery = stealthOn && settings.naturalizeQueries
        ? naturalizeSearchQuery(topic)
        : topic;
      const isLastTopic = i === topicsBatch.length - 1;
      const needsLoadWait = (delayMode === 'immediate' && !isLastTopic) || (isLastTopic && waitFinalLoad);

      if (stealthOn && settings.humanTyping) {
        sessionPhase = 'searching';
        sessionPhaseLabel = `Tìm kiếm tự do (${openedTabs + 1}/${totalTabs}) · Đang gõ từ khóa...`;
        sendStatus();
      }

      const submitRes = await submitBingSearchWithStealth({
        tabId,
        displayQuery,
        previousTopic: prevTopic,
        profile,
        settings,
        signal,
        needsLoadWait,
        isLastTopic,
      });

      if (!submitRes.ok || tabClosedMidSession) {
        return { completedBatch: false, pendingLoadWaiter: null };
      }
      pendingLoadWaiter = submitRes.pendingLoadWaiter;

      openedTabs++;
      prevTopic = displayQuery;
      executedTopics.push(topic);
      sessionPhase = 'searching';
      sessionPhaseLabel = `Tìm kiếm tự do (${openedTabs}/${totalTabs})`;

      await chrome.action.setBadgeText({ text: `${openedTabs}/${totalTabs}` }).catch(() => {});
      await persistSessionState();
      sendStatus();

      if (stealthOn) {
        const engageStart = Date.now();
        await engageWithSearchResults({ tabId, profile, settings, signal });
        if (stopRequested || tabClosedMidSession) {
          return { completedBatch: false, pendingLoadWaiter: null };
        }

        if (!isLastTopic) {
          let tookMicroBreak = false;
          if (settings.humanMicroBreaks) {
            searchesSinceBreak++;
            if (searchesSinceBreak >= nextBreakAfter) {
              searchesSinceBreak = 0;
              nextBreakAfter = randInt(profile.breakEveryMin, profile.breakEveryMax);
              const breakMs = humanSkewedRandInt(profile.breakMinMs, profile.breakMaxMs);
              await keepAliveAbortableSleep(tabId, breakMs, signal, (remainSec) => {
                sessionPhaseLabel = `Tìm kiếm tự do (${openedTabs}/${totalTabs}) · Nghỉ giải lao tự nhiên (${remainSec}s)...`;
                sendStatus();
              });
              tookMicroBreak = true;
            }
          }

          if (!tookMicroBreak && !stopRequested && !tabClosedMidSession) {
            if (delayMode === 'fixed') {
              const elapsed = Date.now() - engageStart;
              const baseRemain = Math.max(500, fixedDelaySeconds * 1000 - elapsed);
              const jitter = Math.round(baseRemain * (Math.random() * 0.2 - 0.1));
              await keepAliveAbortableSleep(tabId, Math.max(400, baseRemain + jitter), signal);
            } else if (delayMode === 'random') {
              const delayMs = humanSkewedRandInt(profile.randomDelayMinMs, profile.randomDelayMaxMs);
              await keepAliveAbortableSleep(tabId, delayMs, signal);
            }
          }
        }
      }
    }

    return { completedBatch: true, pendingLoadWaiter };
  } catch (err) {
    if (pendingLoadWaiter) {
      pendingLoadWaiter.cancel();
    }
    throw err;
  }
}

/**
 * Executes the sequential search process in a single tab (manual mode).
 */
async function runSearchSession(selectedTopics, settings, executedTopics, signal) {
  if (stopRequested || tabClosedMidSession || selectedTopics.length === 0) {
    return;
  }

  const { runInBackground, autoCloseTab, antiDetectionEnabled } = settings;
  const firstTopic = selectedTopics[0];
  const initialUrl = antiDetectionEnabled ? BING_HOME_URL : buildBingUrl(firstTopic);

  let createdTab;
  try {
    createdTab = await chrome.tabs.create({ url: initialUrl, active: !runInBackground });
  } catch (error) {
    console.error('Could not create a new tab:', error);
    return;
  }

  if (!createdTab || typeof createdTab.id !== 'number') {
    console.error('Could not get created tab id.');
    return;
  }

  const tabId = createdTab.id;
  activeTabId = tabId;

  const onTabRemoved = (closedTabId) => {
    if (closedTabId === tabId) {
      tabClosedMidSession = true;
      activeTabId = null;
      if (activeAbortController) {
        activeAbortController.abort('tab_closed');
      }
    }
  };
  chrome.tabs.onRemoved.addListener(onTabRemoved);

  if (!antiDetectionEnabled) {
    openedTabs = 1;
    executedTopics.push(firstTopic);
    await chrome.action.setBadgeText({ text: `${openedTabs}/${totalTabs}` }).catch(() => {});
    await persistSessionState();
    sendStatus();
  }

  let pendingLoadWaiter = null;
  try {
    if (antiDetectionEnabled && createdTab.status !== 'complete') {
      await waitForTabComplete(tabId, IMMEDIATE_LOAD_TIMEOUT_MS, signal);
      if (stopRequested || tabClosedMidSession) return;
    }

    const batchRes = await navigateSearchBatch({
      tabId,
      topicsBatch: selectedTopics,
      startIndex: antiDetectionEnabled ? 0 : 1,
      initialTabStatus: antiDetectionEnabled ? 'complete' : createdTab.status,
      previousTopic: antiDetectionEnabled ? '' : firstTopic,
      settings,
      executedTopics,
      signal,
      waitFinalLoad: autoCloseTab,
    });
    pendingLoadWaiter = batchRes.pendingLoadWaiter;

    if (
      autoCloseTab &&
      batchRes.completedBatch &&
      !stopRequested &&
      !tabClosedMidSession &&
      executedTopics.length === selectedTopics.length
    ) {
      if (!antiDetectionEnabled && selectedTopics.length === 1) {
        if (createdTab.status !== 'complete') {
          await waitForTabComplete(tabId, FINAL_LOAD_TIMEOUT_MS, signal);
        }
      } else if (pendingLoadWaiter) {
        await pendingLoadWaiter.promise;
        pendingLoadWaiter = null;
      }

      if (!stopRequested && !tabClosedMidSession) {
        chrome.tabs.onRemoved.removeListener(onTabRemoved);
        activeTabId = null;
        try {
          await chrome.tabs.remove(tabId);
        } catch (_removeError) {
          // Tab may already have been closed by the user
        }
      }
    }
  } finally {
    chrome.tabs.onRemoved.removeListener(onTabRemoved);
    if (pendingLoadWaiter) {
      pendingLoadWaiter.cancel();
      pendingLoadWaiter = null;
    }
  }
}

/**
 * Dynamically discovers the Next.js Server Action ID for `reportActivity` from
 * `/_next/static/chunks/*.js` referenced by `https://rewards.bing.com/earn`, caching per `data-dpl-id`.
 * @param {AbortSignal} [signal]
 * @returns {Promise<string>}
 */
async function discoverReportActivityActionId(signal) {
  if (signal && signal.aborted) return '';

  if (
    cachedReportActivityAction.actionId &&
    (!lastEarnHtmlMeta.dplId || cachedReportActivityAction.dplId === lastEarnHtmlMeta.dplId)
  ) {
    return cachedReportActivityAction.actionId;
  }

  try {
    if (!lastEarnHtmlMeta.scriptUrls || lastEarnHtmlMeta.scriptUrls.length === 0) {
      const res = await fetch(REWARDS_EARN_URL, {
        method: 'GET',
        credentials: 'include',
        redirect: 'manual',
        cache: 'no-store',
        signal,
      });
      if (res.type === 'opaqueredirect' || (res.status >= 300 && res.status < 400) || !res.ok) return '';
      const html = await res.text();
      lastEarnHtmlMeta = extractEarnHtmlMeta(html);
    }

    if (
      cachedReportActivityAction.actionId &&
      lastEarnHtmlMeta.dplId &&
      cachedReportActivityAction.dplId === lastEarnHtmlMeta.dplId
    ) {
      return cachedReportActivityAction.actionId;
    }

    const urls = Array.isArray(lastEarnHtmlMeta.scriptUrls) ? lastEarnHtmlMeta.scriptUrls : [];
    const batchSize = 6;
    for (let i = 0; i < urls.length; i += batchSize) {
      if (signal && signal.aborted) return '';
      const slice = urls.slice(i, i + batchSize);
      const settled = await Promise.allSettled(
        slice.map(async (u) => {
          const r = await fetch(u, { credentials: 'include', signal });
          if (!r.ok) return '';
          const js = await r.text();
          return extractReportActivityActionIdFromJs(js);
        })
      );
      for (const entry of settled) {
        if (entry.status === 'fulfilled' && entry.value) {
          cachedReportActivityAction = {
            dplId: lastEarnHtmlMeta.dplId || '',
            actionId: entry.value,
          };
          return entry.value;
        }
      }
    }
  } catch (err) {
    if (!(signal && signal.aborted)) {
      console.warn('[Rewards Helper] Could not discover reportActivity actionId:', err);
    }
  }

  return '';
}

/**
 * Self-contained page function injected into `https://rewards.bing.com/earn` (Chrome)
 * to invoke the same-origin Next.js Server Action `reportActivity` without redirecting the tab.
 * @param {{ actionId: string, offerId: string, hash: string, activityType?: number|null, isPromotional?: boolean|null }} payload
 * @returns {Promise<object>}
 */
async function reportRewardsActivityInPage(payload) {
  if (typeof location === 'undefined' || !location.hostname.endsWith('rewards.bing.com')) {
    return {
      ok: false,
      reason: 'wrong_origin',
      host: typeof location !== 'undefined' ? location.hostname : '',
    };
  }

  const { actionId, offerId, hash, activityType, isPromotional } = payload || {};
  if (!actionId || !offerId || !hash) {
    return { ok: false, reason: 'missing_fields' };
  }

  const meta = {
    offerid: offerId,
    timezoneOffset: String(new Date().getTimezoneOffset()),
  };
  if (typeof isPromotional === 'boolean') {
    meta.isPromotional = String(isPromotional);
  }

  try {
    const res = await fetch('/earn', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        Accept: 'text/x-component',
        'Content-Type': 'text/plain;charset=UTF-8',
        'Next-Action': actionId,
      },
      body: JSON.stringify([hash, typeof activityType === 'number' ? activityType : 11, meta]),
    });
    const text = await res.text();
    if (!res.ok) {
      return {
        ok: false,
        reason: 'http_error',
        status: res.status,
        preview: text.slice(0, 160),
      };
    }
    if (/(?:^|\n)\d+:E\{/.test(text)) {
      return {
        ok: false,
        reason: 'action_error',
        status: res.status,
        preview: text.slice(0, 160),
      };
    }
    const accepted = /(?:^|\n)\d+:true\b/.test(text);
    return { ok: true, accepted, status: res.status };
  } catch (err) {
    return {
      ok: false,
      reason: 'fetch_error',
      error: err && err.message ? err.message : String(err),
    };
  }
}

/**
 * Executes uncompleted Rewards activities (Daily Set or Keep earning) directly via
 * same-origin `reportActivity` on the `rewards.bing.com/earn` tab (Chrome) WITHOUT redirecting
 * the tab to destination links. On Microsoft Edge, skips cleanly for manual completion.
 * @param {object} params
 * @returns {Promise<{ completedCount: number, skippedManualCount: number, manualRequired: boolean, stopped: boolean }>}
 */
async function runActivityTasksOnTab({
  tabId,
  pendingItems,
  settings,
  executedTopics,
  signal,
  plannedTotalCount,
  phase = 'daily_set',
  phaseTitle = 'Daily Set',
  badgePrefix = 'D',
  logPrefix = '[Daily]',
}) {
  let completedCount = 0;
  const items = (Array.isArray(pendingItems) ? pendingItems : []).filter(
    (item) => item && !item.complete && item.isLocked !== true
  );
  if (items.length === 0) {
    return { completedCount: 0, skippedManualCount: 0, manualRequired: false, stopped: false };
  }

  if (isEdgeBrowser()) {
    console.log(
      `[Rewards Helper] ${logPrefix} Microsoft Edge detected — skipping ${items.length} item(s) for manual click on rewards.bing.com/earn.`
    );
    return {
      completedCount: 0,
      skippedManualCount: items.length,
      manualRequired: true,
      stopped: false,
    };
  }

  const actionId = await discoverReportActivityActionId(signal);
  if (stopRequested || tabClosedMidSession) {
    return { completedCount: 0, skippedManualCount: 0, manualRequired: false, stopped: true };
  }
  if (!actionId) {
    console.warn(`[Rewards Helper] ${logPrefix} Không tìm thấy Next-Action reportActivity — bỏ qua.`);
    return {
      completedCount: 0,
      skippedManualCount: items.length,
      manualRequired: false,
      stopped: stopRequested || tabClosedMidSession,
    };
  }

  await waitForTabComplete(tabId, 5000, signal);
  if (stopRequested || tabClosedMidSession) {
    return { completedCount: 0, skippedManualCount: 0, manualRequired: false, stopped: true };
  }

  for (let idx = 0; idx < items.length; idx++) {
    if (stopRequested || tabClosedMidSession) {
      return { completedCount, skippedManualCount: 0, manualRequired: false, stopped: true };
    }

    const item = items[idx];
    const title = item && item.title ? String(item.title).trim() : `${phaseTitle} task`;
    const offerId = cleanRscString(item && item.offerId);
    const hash = cleanRscString(item && item.hash);

    if (!offerId || !hash) {
      console.warn(`${logPrefix} Bỏ qua "${title}" vì thiếu offerId/hash từ trang Rewards.`);
      continue;
    }

    const shortTitle = title.length > 28 ? `${title.slice(0, 28)}…` : title;
    sessionPhase = phase;
    sessionPhaseLabel = `${phaseTitle} (${idx + 1}/${items.length}): ${shortTitle}`;
    if (typeof plannedTotalCount === 'number' && plannedTotalCount > 0) {
      totalTabs = Math.max(totalTabs, plannedTotalCount);
    }

    await chrome.action.setBadgeText({ text: `${badgePrefix}${idx + 1}/${items.length}` }).catch(() => {});
    await persistSessionState();
    sendStatus();

    const invokePayload = {
      actionId,
      offerId,
      hash,
      activityType: typeof item.activityType === 'number' ? item.activityType : null,
      isPromotional: typeof item.isPromotional === 'boolean' ? item.isPromotional : null,
    };

    let reportRes = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const execResults = await chrome.scripting.executeScript({
          target: { tabId },
          func: reportRewardsActivityInPage,
          args: [invokePayload],
        });
        reportRes = execResults && execResults[0] ? execResults[0].result : null;
      } catch (scriptErr) {
        const errMsg = scriptErr && scriptErr.message ? scriptErr.message : String(scriptErr || '');
        if (/cannot be scripted|extensions gallery/i.test(errMsg)) {
          console.warn(
            `[Rewards Helper] ${logPrefix} Trình duyệt chặn scripting trên rewards.bing.com — chuyển sang chế độ thủ công.`
          );
          return {
            completedCount,
            skippedManualCount: items.length - idx,
            manualRequired: true,
            stopped: false,
          };
        }
        console.warn(`[Rewards Helper] ${logPrefix} executeScript failed for "${title}":`, errMsg);
        if (/no tab with id/i.test(errMsg)) {
          tabClosedMidSession = true;
          activeTabId = null;
          return { completedCount, skippedManualCount: 0, manualRequired: false, stopped: true };
        }
        break;
      }

      if (reportRes && reportRes.reason === 'wrong_origin' && attempt === 0) {
        await abortableSleep(1200, signal);
        await waitForTabComplete(tabId, 4000, signal);
        if (stopRequested || tabClosedMidSession) {
          return { completedCount, skippedManualCount: 0, manualRequired: false, stopped: true };
        }
        continue;
      }
      break;
    }

    if (stopRequested || tabClosedMidSession) {
      return { completedCount, skippedManualCount: 0, manualRequired: false, stopped: true };
    }

    if (reportRes && reportRes.ok && reportRes.accepted) {
      openedTabs++;
      completedCount++;
      executedTopics.push(`${logPrefix} ${title}`);
      await persistSessionState();
      sendStatus();
      console.log(`[Rewards Helper] ${logPrefix} reported OK: ${title}`);
    } else if (reportRes && reportRes.ok) {
      console.warn(
        `[Rewards Helper] ${logPrefix} server returned false (có thể là quiz/poll hoặc đã hoàn thành): ${title}`
      );
    } else {
      console.warn(`[Rewards Helper] ${logPrefix} reportActivity failed for "${title}":`, reportRes || 'no_result');
    }

    if (idx < items.length - 1 || (reportRes && reportRes.ok && reportRes.accepted)) {
      const settleMs = settings.delayMode === 'immediate'
        ? 1500
        : settings.delayMode === 'fixed'
          ? Math.max(1500, settings.fixedDelaySeconds * 1000)
          : randInt(2500, 5000);
      await abortableSleep(settleMs, signal);
    }
  }

  return {
    completedCount,
    skippedManualCount: 0,
    manualRequired: false,
    stopped: stopRequested || tabClosedMidSession,
  };
}

/**
 * Self-contained page function injected into `https://www.bing.com/visualsearch` (or Bing Images)
 * to trigger a real Bing Visual Search via file upload, URL paste, or sample image click.
 * Zero outer-scope references allowed.
 */
async function triggerVisualSearchInPage(payload) {
  const sleepLocal = (ms) => new Promise((r) => setTimeout(r, ms));
  const randLocal = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

  const collectRoots = () => {
    const roots = [document];
    try {
      const all = document.querySelectorAll('*');
      for (let i = 0; i < all.length && roots.length < 30; i++) {
        if (all[i] && all[i].shadowRoot) {
          roots.push(all[i].shadowRoot);
        }
      }
    } catch (_e) {
      // Ignore shadow root traversal errors
    }
    return roots;
  };

  const queryAllDeep = (selector) => {
    const out = [];
    const seen = new Set();
    const roots = collectRoots();
    for (let r = 0; r < roots.length; r++) {
      let found = [];
      try {
        found = roots[r].querySelectorAll(selector);
      } catch (_e) {
        continue;
      }
      for (let i = 0; i < found.length; i++) {
        const el = found[i];
        if (el && !seen.has(el)) {
          seen.add(el);
          out.push(el);
        }
      }
    }
    return out;
  };

  const isVisible = (el) => {
    if (!el || typeof el.getBoundingClientRect !== 'function') return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 8 && rect.height > 8;
  };

  const findFileInput = () => {
    const selectors = [
      'input#sb_fileinput',
      'input.sb_fileinput',
      'input[type="file"][accept*="image" i]',
      'input[type="file"]',
    ];
    for (let s = 0; s < selectors.length; s++) {
      const list = queryAllDeep(selectors[s]);
      for (let i = 0; i < list.length; i++) {
        const el = list[i];
        if (el && !el.disabled) return el;
      }
    }
    return null;
  };

  const findPasteInput = () => {
    const selectors = [
      '#sb_pastepn',
      'input#sb_sbiurl',
      'input[name="imgurl"]',
      'input[id*="paste" i]',
      'input[placeholder*="URL" i]',
      'input[placeholder*="dán" i]',
      'input[aria-label*="URL" i]',
      'input[aria-label*="paste" i]',
      'input[aria-label*="dán" i]',
    ];
    for (let s = 0; s < selectors.length; s++) {
      const list = queryAllDeep(selectors[s]);
      for (let i = 0; i < list.length; i++) {
        const el = list[i];
        if (!el || el.disabled || el.readOnly) continue;
        if (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') continue;
        if (el.type === 'file' || el.type === 'hidden') continue;
        if (isVisible(el)) return el;
      }
    }
    return null;
  };

  const clickElementLikeHuman = (el) => {
    const rect = el.getBoundingClientRect();
    const cx = Math.max(4, Math.round(rect.left + rect.width * (0.3 + Math.random() * 0.4)));
    const cy = Math.max(4, Math.round(rect.top + rect.height * (0.3 + Math.random() * 0.4)));
    const opts = { bubbles: true, cancelable: true, clientX: cx, clientY: cy, view: window };
    try {
      el.dispatchEvent(new PointerEvent('pointermove', opts));
      el.dispatchEvent(new MouseEvent('mousemove', opts));
      el.dispatchEvent(new PointerEvent('pointerdown', opts));
      el.dispatchEvent(new MouseEvent('mousedown', opts));
      el.dispatchEvent(new PointerEvent('pointerup', opts));
      el.dispatchEvent(new MouseEvent('mouseup', opts));
    } catch (_e) {
      // Ignore synthetic pointer error
    }
    el.click();
  };

  const ensureVisualSearchPanelOpen = async () => {
    if (findFileInput() || findPasteInput()) return;
    const triggerSelectors = [
      '#sb_sbi',
      '#sbi_b',
      '.sbi_b',
      '.sbiicon',
      '[id*="sbi" i][role="button"]',
      'button[aria-label*="visual search" i]',
      'button[aria-label*="hình ảnh" i]',
      'button[aria-label*="search using an image" i]',
      'div[aria-label*="search using an image" i]',
      '#vsk_btn',
      '.vs_icon',
    ];
    let clicked = false;
    for (let s = 0; s < triggerSelectors.length && !clicked; s++) {
      const list = queryAllDeep(triggerSelectors[s]);
      for (let i = 0; i < list.length; i++) {
        if (isVisible(list[i])) {
          clickElementLikeHuman(list[i]);
          clicked = true;
          break;
        }
      }
    }
    if (!clicked) return;
    const deadline = Date.now() + 2400;
    while (Date.now() < deadline) {
      await sleepLocal(200);
      if (findFileInput() || findPasteInput()) break;
    }
  };

  await ensureVisualSearchPanelOpen();

  const mode = payload && payload.mode ? String(payload.mode) : 'file_upload';

  if (mode === 'file_upload') {
    if (!payload || !payload.imageBase64 || typeof DataTransfer !== 'function' || typeof File !== 'function') {
      return { ok: false, reason: 'upload_unavailable' };
    }
    const fileInput = findFileInput();
    if (!fileInput) {
      return { ok: false, reason: 'no_file_input' };
    }
    try {
      const binaryStr = atob(payload.imageBase64);
      const bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
      const file = new File(
        [bytes],
        payload.fileName || 'visual-search.jpg',
        { type: payload.mimeType || 'image/jpeg' }
      );
      const dt = new DataTransfer();
      dt.items.add(file);
      fileInput.files = dt.files;
      fileInput.dispatchEvent(new Event('input', { bubbles: true }));
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      return { ok: true, method: 'file_upload' };
    } catch (_uploadErr) {
      return { ok: false, reason: 'upload_failed' };
    }
  }

  if (mode === 'url_paste') {
    if (!payload || !payload.imageUrl) {
      return { ok: false, reason: 'no_image_url' };
    }
    const pasteInput = findPasteInput();
    if (!pasteInput) {
      return { ok: false, reason: 'no_paste_input' };
    }
    clickElementLikeHuman(pasteInput);
    try {
      pasteInput.focus();
    } catch (_e) {
      // Ignore focus error
    }
    await sleepLocal(randLocal(150, 320));

    const proto = pasteInput.tagName === 'TEXTAREA'
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
    const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (nativeSetter) {
      nativeSetter.call(pasteInput, payload.imageUrl);
    } else {
      pasteInput.value = payload.imageUrl;
    }

    try {
      pasteInput.dispatchEvent(
        new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste', data: payload.imageUrl })
      );
    } catch (_e) {
      pasteInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
    pasteInput.dispatchEvent(new Event('change', { bubbles: true }));

    await sleepLocal(randLocal(350, 620));

    const enterOpts = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true };
    pasteInput.dispatchEvent(new KeyboardEvent('keydown', enterOpts));
    pasteInput.dispatchEvent(new KeyboardEvent('keypress', enterOpts));
    pasteInput.dispatchEvent(new KeyboardEvent('keyup', enterOpts));

    const container = pasteInput.closest('form') || pasteInput.parentElement;
    const goBtn =
      (container && container.querySelector('#sb_paste_go, #sb_sbi_go, button[type="submit"], input[type="submit"], [aria-label*="search" i], [aria-label*="tìm" i]')) ||
      document.querySelector('#sb_paste_go, #sb_sbi_go');
    if (goBtn && isVisible(goBtn)) {
      clickElementLikeHuman(goBtn);
    } else if (pasteInput.form) {
      try {
        if (typeof pasteInput.form.requestSubmit === 'function') {
          pasteInput.form.requestSubmit();
        } else {
          pasteInput.form.submit();
        }
      } catch (_e) {
        // Ignore form submit error
      }
    }

    return { ok: true, method: 'url_paste' };
  }

  if (mode === 'sample_click') {
    const sampleSelectors = [
      '#sbi_samples img',
      '.sbi_sample',
      '.vs_sample',
      '[data-tag*="Sample" i]',
      '[class*="sample" i] img',
      'main button img',
      'main a img[src*="th?id="]',
    ];
    const candidates = [];
    const seen = new Set();
    for (let s = 0; s < sampleSelectors.length; s++) {
      const list = queryAllDeep(sampleSelectors[s]);
      for (let i = 0; i < list.length; i++) {
        const el = list[i];
        if (!el || seen.has(el)) continue;
        if (el.closest('.b_ad, .b_adTop, .b_adBottom, [data-ad]')) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 48 || rect.height < 48) continue;
        const clickable = el.closest('button, a, [role="button"]') || el;
        if (clickable.tagName === 'A') {
          const href = (clickable.getAttribute('href') || '').toLowerCase();
          if (/login|account\.microsoft|rewards\.bing/.test(href)) continue;
        }
        seen.add(el);
        candidates.push(clickable);
        if (candidates.length >= 10) break;
      }
      if (candidates.length >= 10) break;
    }

    if (candidates.length === 0) {
      return { ok: false, reason: 'no_samples' };
    }

    const chosen = candidates[randLocal(0, candidates.length - 1)];
    try {
      chosen.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (_e) {
      // Ignore scrollIntoView error
    }
    await sleepLocal(randLocal(220, 420));
    if (chosen.tagName === 'A') {
      chosen.setAttribute('target', '_self');
    }
    clickElementLikeHuman(chosen);
    return { ok: true, method: 'sample_click' };
  }

  return { ok: false, reason: 'unknown_mode' };
}

/**
 * Self-contained page function injected into Bing Visual Search results page
 * to scroll and interact with a safe related visual result or tab.
 * Zero outer-scope references allowed.
 */
async function engageVisualSearchResultsInPage() {
  const sleepLocal = (ms) => new Promise((r) => setTimeout(r, ms));
  const randLocal = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

  const bursts = randLocal(1, 2);
  for (let b = 0; b < bursts; b++) {
    const dy = randLocal(160, 340);
    try {
      window.dispatchEvent(new WheelEvent('wheel', { deltaY: dy, deltaMode: 0, bubbles: true, cancelable: true }));
    } catch (_e) {
      // Ignore WheelEvent error
    }
    window.scrollBy(0, dy);
    await sleepLocal(randLocal(400, 850));
  }

  const downloadRe = /\.(?:pdf|zip|rar|7z|exe|dmg|msi|apk|docx?|xlsx?|pptx?)($|\?)/i;
  const blockedHosts = new Set([
    'login.live.com',
    'login.microsoftonline.com',
    'account.microsoft.com',
    'rewards.bing.com',
  ]);

  const rawTargets = Array.from(
    document.querySelectorAll('.vs_tab, [role="tab"], .richImgLnk, .imgpt a[href], .vsk_card a[href]')
  );
  const safeTargets = [];
  for (let i = 0; i < rawTargets.length; i++) {
    const el = rawTargets[i];
    if (!el || el.closest('.b_ad, .b_adTop, .b_adBottom, [data-ad]')) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 12 || rect.height < 10) continue;
    if (el.tagName === 'A') {
      const rawHref = (el.getAttribute('href') || '').trim();
      if (!rawHref || rawHref.startsWith('#') || /^(?:javascript|mailto|tel):/i.test(rawHref)) continue;
      try {
        const parsed = new URL(el.href);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') continue;
        if (blockedHosts.has(parsed.hostname.toLowerCase())) continue;
        if (downloadRe.test(parsed.pathname + parsed.search)) continue;
      } catch (_e) {
        continue;
      }
    }
    safeTargets.push(el);
    if (safeTargets.length >= 6) break;
  }

  if (safeTargets.length > 0) {
    const picked = safeTargets[randLocal(0, safeTargets.length - 1)];
    if (picked.tagName === 'A') {
      picked.setAttribute('target', '_self');
    }
    const r = picked.getBoundingClientRect();
    const opts = {
      bubbles: true,
      cancelable: true,
      clientX: Math.round(r.left + r.width * 0.5),
      clientY: Math.round(r.top + r.height * 0.5),
      view: window,
    };
    try {
      picked.dispatchEvent(new PointerEvent('pointermove', opts));
      picked.dispatchEvent(new MouseEvent('mousemove', opts));
      picked.dispatchEvent(new PointerEvent('pointerdown', opts));
      picked.dispatchEvent(new MouseEvent('mousedown', opts));
      picked.dispatchEvent(new PointerEvent('pointerup', opts));
      picked.dispatchEvent(new MouseEvent('mouseup', opts));
    } catch (_e) {
      // Ignore synthetic click events error
    }
    picked.click();
  }

  return { ok: true };
}

/**
 * Performs a real Bing Visual Search on the active single tab by opening Bing Visual Search,
 * uploading/pasting a real image via DOM controls (with sample-click and URL fallbacks),
 * and engaging briefly with the results page.
 * @param {object} params
 * @returns {Promise<{ completed: boolean, method?: string, stopped: boolean }>}
 */
async function runVisualSearchOnTab({ tabId, settings, executedTopics, signal, destinationUrl = '' }) {
  if (stopRequested || tabClosedMidSession) {
    return { completed: false, stopped: true };
  }

  const payload = await prepareVisualSearchImagePayload(settings, signal);
  if (!payload) {
    console.warn('[Rewards Helper] Visual Search skipped: no image payload available.');
    return { completed: false, stopped: stopRequested || tabClosedMidSession };
  }

  sessionPhase = 'visual_search';
  sessionPhaseLabel = `Visual Search (${payload.imageHost})`;
  totalTabs = Math.max(totalTabs, executedTopics.length + 1);
  await chrome.action.setBadgeText({ text: 'VS' }).catch(() => {});
  await persistSessionState();
  sendStatus();

  const entryUrl = isBingHostUrl(destinationUrl) ? destinationUrl : BING_VISUAL_SEARCH_URL;
  const entryWaiter = createTabLoadWaiter(tabId, IMMEDIATE_LOAD_TIMEOUT_MS, signal);
  try {
    await chrome.tabs.update(tabId, { url: entryUrl });
    await entryWaiter.promise;
  } catch (error) {
    console.warn('Failed to open Bing Visual Search page (tab may have been closed):', error);
    tabClosedMidSession = true;
    activeTabId = null;
    return { completed: false, stopped: true };
  } finally {
    entryWaiter.cancel();
  }

  if (stopRequested || tabClosedMidSession) {
    return { completed: false, stopped: true };
  }

  await abortableSleep(randInt(850, 1450), signal);
  if (stopRequested || tabClosedMidSession) {
    return { completed: false, stopped: true };
  }

  let usedMethod = '';
  const strategies = [];
  if (payload.imageBase64) {
    strategies.push({ mode: 'file_upload', waitMs: 4500 });
  }
  if (payload.imageUrl) {
    strategies.push({ mode: 'url_paste', waitMs: 4000 });
  }
  strategies.push({ mode: 'sample_click', waitMs: 4000 });

  for (const strat of strategies) {
    if (usedMethod || stopRequested || tabClosedMidSession) break;
    const navWaiter = createNavigationWaiter(tabId, IMMEDIATE_LOAD_TIMEOUT_MS, signal);
    try {
      const execResults = await chrome.scripting.executeScript({
        target: { tabId },
        func: triggerVisualSearchInPage,
        args: [{ ...payload, mode: strat.mode }],
      });
      const res = execResults && execResults[0] ? execResults[0].result : null;
      if (res && res.ok && !stopRequested && !tabClosedMidSession) {
        const started = await navWaiter.waitForStart(strat.waitMs);
        if (started) {
          await navWaiter.promise;
          usedMethod = strat.mode;
        }
      }
    } catch (vsErr) {
      console.warn(`[Rewards Helper] Visual Search strategy ${strat.mode} failed:`, vsErr);
    } finally {
      navWaiter.cancel();
    }
  }

  if (!usedMethod && payload.imageUrl && !stopRequested && !tabClosedMidSession) {
    const fallbackUrl = buildBingVisualSearchUrl(payload.imageUrl);
    if (fallbackUrl) {
      const fbWaiter = createTabLoadWaiter(tabId, IMMEDIATE_LOAD_TIMEOUT_MS, signal);
      try {
        await chrome.tabs.update(tabId, { url: fallbackUrl });
        await fbWaiter.promise;
        usedMethod = 'url_fallback';
      } catch (error) {
        console.warn('Failed to navigate Visual Search fallback (tab may have been closed):', error);
        tabClosedMidSession = true;
        activeTabId = null;
        return { completed: false, stopped: true };
      } finally {
        fbWaiter.cancel();
      }
    }
  }

  if (stopRequested || tabClosedMidSession) {
    return { completed: false, stopped: true };
  }

  if (!usedMethod) {
    return { completed: false, stopped: false };
  }

  sessionPhaseLabel = `Visual Search (${payload.imageHost}) · Đang xem kết quả...`;
  sendStatus();

  await abortableSleep(randInt(1400, 2600), signal);
  if (stopRequested || tabClosedMidSession) {
    return { completed: false, stopped: true };
  }

  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: engageVisualSearchResultsInPage,
    });
  } catch (_engageErr) {
    // Ignore non-critical engagement error
  }

  await abortableSleep(randInt(2500, 4200), signal);
  if (stopRequested || tabClosedMidSession) {
    return { completed: false, stopped: true };
  }

  openedTabs++;
  executedTopics.push(`[Visual] ${payload.imageHost}`);
  await persistSessionState();
  sendStatus();

  console.log(`[Rewards Helper] Visual Search completed via ${usedMethod}`);
  return { completed: true, method: usedMethod, stopped: stopRequested || tabClosedMidSession };
}

/**
 * Auto-completes pending Daily Set Streak, point-giving Keep earning offers, and Visual Search Streak
 * first (when enabled), then completes Desktop Bing searches in a single tab by inspecting
 * `rewards.bing.com/earn` DOM ("Points breakdown" -> "Desktop Bing search").
 */
async function runAutoDesktopSession(settings, seenTopicsInput, executedTopics, signal) {
  let createdTab;
  try {
    createdTab = await chrome.tabs.create({ url: REWARDS_EARN_URL, active: !settings.runInBackground });
  } catch (error) {
    console.error('Could not create Rewards check tab:', error);
    return { rotated: false };
  }

  if (!createdTab || typeof createdTab.id !== 'number') {
    return { rotated: false };
  }

  const tabId = createdTab.id;
  activeTabId = tabId;

  const onTabRemoved = (closedTabId) => {
    if (closedTabId === tabId) {
      tabClosedMidSession = true;
      activeTabId = null;
      if (activeAbortController) {
        activeAbortController.abort('tab_closed');
      }
    }
  };
  chrome.tabs.onRemoved.addListener(onTabRemoved);

  let rotated = false;
  let keepTabOpenForLogin = false;
  let keepTabOpenForManual = false;
  let edgeManualSkippedDaily = 0;
  let edgeManualSkippedKeep = 0;
  let previousPointProgress = -1;
  let hasRunFreeSearchBatch = false;
  const attemptedDailyKeys = new Set();
  const attemptedKeepKeys = new Set();
  let attemptedVisualSearch = false;
  let attemptedSearchStreak = false;
  let localSeen = normalizeSeenTopics(seenTopicsInput);
  let pendingLoadWaiter = null;

  try {
    for (let round = 0; round < MAX_AUTO_TOPUP_ROUNDS; round++) {
      if (stopRequested || tabClosedMidSession) break;

      sessionPhase = 'checking';
      sessionPhaseLabel = 'Đang kiểm tra Rewards, Daily Set & Streaks...';
      await persistSessionState();
      sendStatus();

      let rewards = null;
      if (round > 0) {
        await abortableSleep(1200, signal);
        if (stopRequested || tabClosedMidSession) break;
        rewards = await fetchRewardsStatusDirectly(signal);
        if (stopRequested || tabClosedMidSession) break;
        if (!hasDesktopQuota(rewards)) {
          try {
            await chrome.tabs.update(tabId, { url: REWARDS_EARN_URL });
          } catch (_navErr) {
            tabClosedMidSession = true;
            activeTabId = null;
            break;
          }
          rewards = await scrapeRewardsDesktopFromTab(tabId, signal);
        }
      } else {
        rewards = await scrapeRewardsDesktopFromTab(tabId, signal);
      }
      if (stopRequested || tabClosedMidSession) break;

      if (!rewards.ok) {
        keepTabOpenForLogin = true;
        if (rewards.reason === 'not_logged_in') {
          await saveLastRewardsStatus({
            ok: false,
            reason: 'not_logged_in',
            error: 'Vui lòng đăng nhập Microsoft Rewards trên tab vừa mở rồi bấm Bắt đầu lại.',
            checkedAt: Date.now(),
          });
          await chrome.tabs.update(tabId, { active: true }).catch(() => {});
        }
        break;
      }

      let ranPriorityTasks = false;

      // Phase 1: Prioritize uncompleted Daily Set Streak tasks first
      if (
        settings.prioritizeDailySet &&
        rewards.dailySet &&
        Array.isArray(rewards.dailySet.items) &&
        rewards.dailySet.items.length > 0
      ) {
        const pendingDaily = rewards.dailySet.items.filter((item) => {
          if (!item || item.complete || item.isLocked === true) return false;
          const key = (item.offerId || item.title || '').toLowerCase();
          return Boolean(key) && !attemptedDailyKeys.has(key);
        });

        if (pendingDaily.length > 0) {
          for (const item of pendingDaily) {
            const key = (item.offerId || item.title || '').toLowerCase();
            if (key) attemptedDailyKeys.add(key);
          }

          const plannedTotal = executedTopics.length + pendingDaily.length + Math.max(0, rewards.remainingSearches);
          const dailyRes = await runActivityTasksOnTab({
            tabId,
            pendingItems: pendingDaily,
            settings,
            executedTopics,
            signal,
            plannedTotalCount: plannedTotal,
            phase: 'daily_set',
            phaseTitle: 'Daily Set',
            badgePrefix: 'D',
            logPrefix: '[Daily]',
          });
          if (dailyRes.manualRequired) {
            edgeManualSkippedDaily += dailyRes.skippedManualCount || pendingDaily.length;
            sessionPhase = 'checking';
            sessionPhaseLabel = 'Edge: Daily Set cần bấm thủ công → Đang chạy mục tiếp theo...';
            await persistSessionState();
            sendStatus();
          }
          if (dailyRes.completedCount > 0) ranPriorityTasks = true;
          if (dailyRes.stopped || stopRequested || tabClosedMidSession) {
            break;
          }
        }
      }

      // Phase 2: Point-giving Keep earning offers
      if (
        settings.autoKeepEarning &&
        rewards.keepEarning &&
        Array.isArray(rewards.keepEarning.items) &&
        rewards.keepEarning.items.length > 0
      ) {
        const pendingKeep = rewards.keepEarning.items.filter((item) => {
          if (!item || item.complete || item.isLocked === true || !item.points || item.points <= 0) return false;
          const key = (item.offerId || item.title || '').toLowerCase();
          return Boolean(key) && !attemptedKeepKeys.has(key);
        });

        if (pendingKeep.length > 0) {
          for (const item of pendingKeep) {
            const key = (item.offerId || item.title || '').toLowerCase();
            if (key) attemptedKeepKeys.add(key);
          }

          const plannedTotal = executedTopics.length + pendingKeep.length + Math.max(0, rewards.remainingSearches);
          const keepRes = await runActivityTasksOnTab({
            tabId,
            pendingItems: pendingKeep,
            settings,
            executedTopics,
            signal,
            plannedTotalCount: plannedTotal,
            phase: 'keep_earning',
            phaseTitle: 'Keep earning',
            badgePrefix: 'K',
            logPrefix: '[Keep]',
          });
          if (keepRes.manualRequired) {
            edgeManualSkippedKeep += keepRes.skippedManualCount || pendingKeep.length;
            sessionPhase = 'checking';
            sessionPhaseLabel = 'Edge: Keep earning cần bấm thủ công → Đang chạy mục tiếp theo...';
            await persistSessionState();
            sendStatus();
          }
          if (keepRes.completedCount > 0) ranPriorityTasks = true;
          if (keepRes.stopped || stopRequested || tabClosedMidSession) {
            break;
          }
        }
      }

      // Phase 3: Visual Search Streak (using real online RSS news image URL)
      if (
        settings.autoVisualSearch &&
        !attemptedVisualSearch &&
        rewards.visualSearch &&
        rewards.visualSearch.available &&
        rewards.visualSearch.remaining > 0
      ) {
        attemptedVisualSearch = true;
        const vsRes = await runVisualSearchOnTab({
          tabId,
          settings,
          executedTopics,
          signal,
          destinationUrl: rewards.visualSearch.destinationUrl || '',
        });
        if (vsRes.completed) ranPriorityTasks = true;
        if (vsRes.stopped || stopRequested || tabClosedMidSession) {
          break;
        }
      }

      // Re-check Rewards status once after priority tasks to refresh statuses & Desktop count
      if (ranPriorityTasks) {
        sessionPhase = 'checking';
        sessionPhaseLabel = 'Đang xác nhận lại Rewards & Desktop...';
        await persistSessionState();
        sendStatus();
        await abortableSleep(1200, signal);
        if (stopRequested || tabClosedMidSession) break;
        const refreshed = await fetchRewardsStatusDirectly(signal);
        if (stopRequested || tabClosedMidSession) break;
        if (hasDesktopQuota(refreshed)) {
          rewards = refreshed;
        } else {
          try {
            await chrome.tabs.update(tabId, { url: REWARDS_EARN_URL });
          } catch (_reNavErr) {
            tabClosedMidSession = true;
            activeTabId = null;
            break;
          }
          rewards = await scrapeRewardsDesktopFromTab(tabId, signal);
          if (stopRequested || tabClosedMidSession || !rewards.ok) {
            if (!rewards.ok) keepTabOpenForLogin = true;
            break;
          }
        }
      }

      const streakSearchNeed =
        !attemptedSearchStreak &&
        rewards.searchStreak &&
        rewards.searchStreak.available &&
        rewards.searchStreak.isEnabled !== false &&
        rewards.searchStreak.remaining > 0
          ? Math.min(3, rewards.searchStreak.remaining)
          : 0;
      const searchCountNeeded = rewards.remainingSearches > 0
        ? rewards.remainingSearches
        : streakSearchNeed;

      // Guard: if Desktop search cap wasn't readable and nothing ran, leave tab open quietly
      if (rewards.pointProgressMax === 0 && streakSearchNeed === 0 && executedTopics.length === 0) {
        if (!(rewards.diag && rewards.diag.desktopKnown)) {
          keepTabOpenForLogin = true;
          console.warn('[Rewards Helper] Could not read Desktop search quota (diag):', rewards.diag || {});
        } else {
          console.log('[Rewards Helper] Desktop search quota is 0/0 today:', rewards.diag || {});
        }
        break;
      }

      // Phase 4: Free Bing searches until Desktop quota or Bing Search Streak is satisfied
      if ((rewards.remainingSearches <= 0 && streakSearchNeed <= 0) || searchCountNeeded <= 0) {
        if (edgeManualSkippedDaily > 0 || edgeManualSkippedKeep > 0) {
          keepTabOpenForManual = true;
          await chrome.tabs.update(tabId, { active: true }).catch(() => {});
        }
        break;
      }

      if (hasRunFreeSearchBatch && rewards.pointProgressMax > 0 && rewards.pointProgress <= previousPointProgress) {
        // Points did not advance (e.g. Bing search cooldown); avoid looping
        console.warn('[Rewards Helper] Điểm Desktop không tăng thêm (có thể đang bị Bing cooldown 15 phút). Dừng phiên an toàn.');
        sessionPhase = 'checking';
        sessionPhaseLabel = 'Bing có thể đang tạm nghỉ tính điểm (cooldown) — hãy thử lại sau 15 phút hoặc bật mức An toàn cao.';
        await persistSessionState();
        sendStatus();
        break;
      }
      previousPointProgress = rewards.pointProgress;

      if (rewards.remainingSearches <= 0 && streakSearchNeed > 0) {
        attemptedSearchStreak = true;
        const streakUrl = rewards.searchStreak && rewards.searchStreak.destinationUrl;
        if (streakUrl) {
          await chrome.tabs.update(tabId, { url: streakUrl }).catch(() => {});
          await waitForTabComplete(tabId, 4000, signal);
          if (stopRequested || tabClosedMidSession) break;
        }
      }

      const effectiveSettings = await resolveTopicPoolSettings(settings, searchCountNeeded);
      const selection = selectSearchTopics(effectiveSettings, topics || {}, localSeen);
      if (selection.rotated) {
        rotated = true;
        localSeen = Object.create(null);
      }
      const batch = selection.selectedTopics;
      if (batch.length === 0) break;

      const now = Date.now();
      for (const t of batch) {
        if (t) localSeen[t] = now;
      }

      sessionPhase = 'searching';
      sessionPhaseLabel = `Tìm kiếm tự do (${openedTabs}/${executedTopics.length + batch.length})`;
      totalTabs = executedTopics.length + batch.length;
      await chrome.action.setBadgeText({ text: `${openedTabs}/${totalTabs}` }).catch(() => {});
      await persistSessionState();
      sendStatus();

      hasRunFreeSearchBatch = true;
      const batchRes = await navigateSearchBatch({
        tabId,
        topicsBatch: batch,
        startIndex: 0,
        initialTabStatus: 'complete',
        previousTopic: executedTopics.length > 0 ? executedTopics[executedTopics.length - 1] : '',
        settings,
        executedTopics,
        signal,
        waitFinalLoad: true,
      });

      if (batchRes.pendingLoadWaiter) {
        await batchRes.pendingLoadWaiter.promise;
        batchRes.pendingLoadWaiter = null;
      }

      if (!batchRes.completedBatch || stopRequested || tabClosedMidSession) {
        break;
      }
    }

    if (
      settings.autoCloseTab &&
      !keepTabOpenForLogin &&
      !keepTabOpenForManual &&
      !stopRequested &&
      !tabClosedMidSession
    ) {
      chrome.tabs.onRemoved.removeListener(onTabRemoved);
      activeTabId = null;
      try {
        await chrome.tabs.remove(tabId);
      } catch (_removeError) {
        // Tab may already have been closed
      }
    }
  } finally {
    chrome.tabs.onRemoved.removeListener(onTabRemoved);
    if (pendingLoadWaiter) {
      pendingLoadWaiter.cancel();
      pendingLoadWaiter = null;
    }
  }

  return { rotated };
}

/**
 * Manual mode runner when any priority task toggle is enabled: opens 1 tab to `rewards.bing.com/earn`,
 * completes uncompleted Daily Set, Keep earning, and Visual Search tasks first, then runs manual searches
 * sequentially on that same tab.
 */
async function runManualWithDailySetFirst(selectedTopics, settings, executedTopics, signal) {
  if (stopRequested || tabClosedMidSession || selectedTopics.length === 0) {
    return;
  }

  let createdTab;
  try {
    createdTab = await chrome.tabs.create({ url: REWARDS_EARN_URL, active: !settings.runInBackground });
  } catch (error) {
    console.error('Could not create Rewards tab for manual run:', error);
    return;
  }

  if (!createdTab || typeof createdTab.id !== 'number') {
    return;
  }

  const tabId = createdTab.id;
  activeTabId = tabId;

  const onTabRemoved = (closedTabId) => {
    if (closedTabId === tabId) {
      tabClosedMidSession = true;
      activeTabId = null;
      if (activeAbortController) {
        activeAbortController.abort('tab_closed');
      }
    }
  };
  chrome.tabs.onRemoved.addListener(onTabRemoved);

  let pendingLoadWaiter = null;
  try {
    sessionPhase = 'checking';
    sessionPhaseLabel = 'Đang kiểm tra Daily Set & Streaks...';
    totalTabs = selectedTopics.length;
    await chrome.action.setBadgeText({ text: '...' }).catch(() => {});
    await persistSessionState();
    sendStatus();

    const rewards = await scrapeRewardsDesktopFromTab(tabId, signal);
    if (stopRequested || tabClosedMidSession) return;

    if (rewards.ok) {
      if (settings.prioritizeDailySet && rewards.dailySet && Array.isArray(rewards.dailySet.items)) {
        const pendingDaily = rewards.dailySet.items.filter(
          (item) => item && !item.complete && item.isLocked !== true
        );
        if (pendingDaily.length > 0) {
          totalTabs = pendingDaily.length + selectedTopics.length;
          const dailyRes = await runActivityTasksOnTab({
            tabId,
            pendingItems: pendingDaily,
            settings,
            executedTopics,
            signal,
            plannedTotalCount: totalTabs,
            phase: 'daily_set',
            phaseTitle: 'Daily Set',
            badgePrefix: 'D',
            logPrefix: '[Daily]',
          });
          if (dailyRes.manualRequired) {
            sessionPhase = 'checking';
            sessionPhaseLabel = 'Edge: Daily Set cần bấm thủ công → Đang chạy mục tiếp theo...';
            await persistSessionState();
            sendStatus();
          }
          if (dailyRes.stopped || stopRequested || tabClosedMidSession) return;
        }
      }

      if (settings.autoKeepEarning && rewards.keepEarning && Array.isArray(rewards.keepEarning.items)) {
        const pendingKeep = rewards.keepEarning.items.filter(
          (item) => item && !item.complete && item.isLocked !== true && item.points > 0
        );
        if (pendingKeep.length > 0) {
          totalTabs = executedTopics.length + pendingKeep.length + selectedTopics.length;
          const keepRes = await runActivityTasksOnTab({
            tabId,
            pendingItems: pendingKeep,
            settings,
            executedTopics,
            signal,
            plannedTotalCount: totalTabs,
            phase: 'keep_earning',
            phaseTitle: 'Keep earning',
            badgePrefix: 'K',
            logPrefix: '[Keep]',
          });
          if (keepRes.manualRequired) {
            sessionPhase = 'checking';
            sessionPhaseLabel = 'Edge: Keep earning cần bấm thủ công → Đang chạy mục tiếp theo...';
            await persistSessionState();
            sendStatus();
          }
          if (keepRes.stopped || stopRequested || tabClosedMidSession) return;
        }
      }

      if (
        settings.autoVisualSearch &&
        rewards.visualSearch &&
        rewards.visualSearch.available &&
        rewards.visualSearch.remaining > 0
      ) {
        const vsRes = await runVisualSearchOnTab({
          tabId,
          settings,
          executedTopics,
          signal,
          destinationUrl: rewards.visualSearch.destinationUrl || '',
        });
        if (vsRes.stopped || stopRequested || tabClosedMidSession) return;
      }
    }

    sessionPhase = 'searching';
    totalTabs = executedTopics.length + selectedTopics.length;
    sessionPhaseLabel = `Tìm kiếm tự do (${openedTabs}/${totalTabs})`;
    await chrome.action.setBadgeText({ text: `${openedTabs}/${totalTabs}` }).catch(() => {});
    await persistSessionState();
    sendStatus();

    const batchRes = await navigateSearchBatch({
      tabId,
      topicsBatch: selectedTopics,
      startIndex: 0,
      initialTabStatus: 'complete',
      previousTopic: '',
      settings,
      executedTopics,
      signal,
      waitFinalLoad: settings.autoCloseTab,
    });
    pendingLoadWaiter = batchRes.pendingLoadWaiter;

    if (
      settings.autoCloseTab &&
      batchRes.completedBatch &&
      !stopRequested &&
      !tabClosedMidSession
    ) {
      if (pendingLoadWaiter) {
        await pendingLoadWaiter.promise;
        pendingLoadWaiter = null;
      }
      if (!stopRequested && !tabClosedMidSession) {
        chrome.tabs.onRemoved.removeListener(onTabRemoved);
        activeTabId = null;
        try {
          await chrome.tabs.remove(tabId);
        } catch (_removeError) {
          // Tab may already have been closed
        }
      }
    }
  } finally {
    chrome.tabs.onRemoved.removeListener(onTabRemoved);
    if (pendingLoadWaiter) {
      pendingLoadWaiter.cancel();
      pendingLoadWaiter = null;
    }
  }
}

/**
 * Main orchestrator function to start the search process.
 * @param {{ overrideTabsToOpen?: number, forceMode?: 'auto_desktop' | 'manual' }} [options]
 */
const openTabs = async (options = {}) => {
  await reconcileSessionState();

  if (isRunning) {
    console.log('A session is already running.');
    return;
  }

  isRunning = true;
  stopRequested = false;
  tabClosedMidSession = false;
  activeTabId = null;
  openedTabs = 0;
  totalTabs = 0;
  activeAbortController = new AbortController();
  clearPendingBadgeTimer();

  const executedTopics = [];
  let rotated = false;

  try {
    console.log('Starting search session...');
    await ensureDefaultCustomTopicsSeeded();
    const settings = await getSettings();
    if (isValidInt(options && options.overrideTabsToOpen, MIN_TABS, MAX_TABS)) {
      settings.tabsToOpen = options.overrideTabsToOpen;
    }

    const effectiveMode = ALLOWED_RUN_MODES.has(options && options.forceMode)
      ? options.forceMode
      : settings.runMode;

    try {
      await ensureTopicsLoaded();
    } catch (error) {
      console.error('Error loading topics:', error);
    }

    const storageData = await chrome.storage.local.get(['seenTopics', 'runLogs']);
    await chrome.action.setBadgeBackgroundColor({ color: '#D97706' }).catch(() => {});

    if (effectiveMode === 'auto_desktop') {
      await chrome.action.setBadgeText({ text: '...' }).catch(() => {});
      await persistSessionState();
      sendStatus();
      const autoRes = await runAutoDesktopSession(
        settings,
        storageData.seenTopics,
        executedTopics,
        activeAbortController.signal
      );
      rotated = Boolean(autoRes && autoRes.rotated);
    } else {
      const effectiveSettings = await resolveTopicPoolSettings(settings, settings.tabsToOpen);
      const selection = selectSearchTopics(effectiveSettings, topics || {}, storageData.seenTopics);
      rotated = selection.rotated;
      const selectedTopics = selection.selectedTopics;

      if (selectedTopics.length === 0) {
        console.error('No topics available to search.');
        return;
      }

      totalTabs = selectedTopics.length;
      openedTabs = 0;

      if (settings.prioritizeDailySet || settings.autoKeepEarning || settings.autoVisualSearch) {
        await runManualWithDailySetFirst(
          selectedTopics,
          settings,
          executedTopics,
          activeAbortController.signal
        );
      } else {
        sessionPhase = 'searching';
        sessionPhaseLabel = `Tìm kiếm tự do (${openedTabs}/${totalTabs})`;
        await chrome.action.setBadgeText({ text: `${openedTabs}/${totalTabs}` }).catch(() => {});
        await persistSessionState();
        sendStatus();

        await runSearchSession(
          selectedTopics,
          settings,
          executedTopics,
          activeAbortController.signal
        );
      }
    }

    console.log('Search session finished. Executed topics:', executedTopics);
  } catch (error) {
    console.error('An error occurred during the search session:', error);
  } finally {
    if (executedTopics.length > 0) {
      try {
        const fresh = await chrome.storage.local.get(['seenTopics', 'runLogs']);
        const seenMap = rotated ? Object.create(null) : normalizeSeenTopics(fresh.seenTopics);
        const now = Date.now();
        for (const t of executedTopics) {
          if (t && !t.startsWith('[Daily] ') && !t.startsWith('[Keep] ') && !t.startsWith('[Visual] ')) {
            seenMap[t] = now;
          }
        }

        const existingLogs = Array.isArray(fresh.runLogs) ? fresh.runLogs : [];
        existingLogs.push({ time: now, count: executedTopics.length, topics: executedTopics });
        const sevenDaysAgo = now - SEVEN_DAYS_MS;
        const trimmedLogs = existingLogs.filter((entry) => entry && entry.time && entry.time >= sevenDaysAgo);

        await chrome.storage.local.set({
          seenTopics: serializeSeenTopics(seenMap),
          runLogs: trimmedLogs,
        });
      } catch (persistError) {
        console.error('Failed to persist seenTopics/runLogs:', persistError);
      }
    }

    await resetState();
  }
};

async function fetchRemoteUpdateStatus(currentVersion, UpdateUtils) {
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timeoutId = ctrl ? setTimeout(() => ctrl.abort('timeout'), UPDATE_FETCH_TIMEOUT_MS) : null;
  try {
    const response = await fetch(UpdateUtils.UPDATE_MANIFEST_URL, {
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined,
    });
    if (!response || !response.ok) {
      throw new Error(`HTTP ${response ? response.status : 'error'}`);
    }
    const payload = await response.json();
    const normalized = UpdateUtils.normalizeUpdateManifest(payload, currentVersion, Date.now());
    if (normalized.ok) {
      await chrome.storage.local.set({ [UPDATE_CACHE_KEY]: normalized }).catch(() => {});
    }
    return normalized;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

async function checkForUpdate({ force = false } = {}) {
  const UpdateUtils = globalThis.RewardsUpdateUtils;
  const manifest = chrome.runtime.getManifest ? chrome.runtime.getManifest() : { version: '0.0.0' };
  const currentVersion = manifest && manifest.version ? String(manifest.version) : '0.0.0';
  if (!UpdateUtils) {
    return { ok: false, hasUpdate: false, currentVersion, error: 'Thiếu module kiểm tra cập nhật.' };
  }

  let stored = {};
  try {
    stored = await chrome.storage.local.get([UPDATE_CACHE_KEY, DISMISSED_UPDATE_KEY]);
  } catch (_err) {
    stored = {};
  }

  const cached = stored[UPDATE_CACHE_KEY];
  const dismissedVersion = stored[DISMISSED_UPDATE_KEY] || '';
  const now = Date.now();

  if (
    !force &&
    cached &&
    cached.ok &&
    cached.currentVersion === currentVersion &&
    typeof cached.checkedAt === 'number' &&
    now - cached.checkedAt >= 0 &&
    now - cached.checkedAt < UpdateUtils.UPDATE_CHECK_TTL_MS
  ) {
    return UpdateUtils.applyDismissState(
      {
        ...cached,
        hasUpdate: UpdateUtils.compareVersions(cached.latestVersion, currentVersion) > 0,
        fromCache: true,
      },
      dismissedVersion
    );
  }

  if (pendingUpdateCheckPromise && !force) {
    const shared = await pendingUpdateCheckPromise;
    return UpdateUtils.applyDismissState(shared, dismissedVersion);
  }

  const runFetch = fetchRemoteUpdateStatus(currentVersion, UpdateUtils)
    .then((res) => ({ ...res, fromCache: false }))
    .catch(() => ({
      ok: false,
      hasUpdate: false,
      currentVersion,
      error: 'Không thể kiểm tra bản cập nhật mới.',
    }));

  if (!force) {
    pendingUpdateCheckPromise = runFetch;
  }
  try {
    const result = await runFetch;
    return UpdateUtils.applyDismissState(result, dismissedVersion);
  } finally {
    if (pendingUpdateCheckPromise === runFetch) {
      pendingUpdateCheckPromise = null;
    }
  }
}

async function dismissUpdateVersion(version) {
  const clean = String(version ?? '').trim().replace(/^v/i, '');
  if (clean) {
    await chrome.storage.local.set({ [DISMISSED_UPDATE_KEY]: clean });
  }
  return { success: true };
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (!sender || sender.id !== chrome.runtime.id) {
    return;
  }
  if (!request || typeof request !== 'object') {
    return;
  }

  if (request.action === 'startOpeningTabs') {
    const forceMode = ALLOWED_RUN_MODES.has(request.mode) ? request.mode : undefined;
    openTabs(forceMode ? { forceMode } : {});
    sendResponse({ success: true });
    return;
  }

  if (request.action === 'stopOpeningTabs') {
    requestStop();
    sendResponse({ success: true });
    console.log('Stop request queued.');
    return;
  }

  if (request.action === 'getStatus') {
    reconcileSessionState()
      .then(() => sendResponse({
        isRunning,
        openedTabs,
        totalTabs,
        phase: sessionPhase,
        phaseLabel: sessionPhaseLabel,
        isEdge: isEdgeBrowser(),
      }))
      .catch(() => sendResponse({
        isRunning,
        openedTabs,
        totalTabs,
        phase: sessionPhase,
        phaseLabel: sessionPhaseLabel,
        isEdge: isEdgeBrowser(),
      }));
    return true;
  }

  if (request.action === 'getRewardsStatus') {
    if (request.live === true) {
      if (isRunning) {
        refreshRewardsStatusSilently({ force: Boolean(request.manual) })
          .then((result) => sendResponse(result))
          .catch(() => getCachedRewardsStatusToday()
            .then((cached) => sendResponse(cached))
            .catch(() => sendResponse({ ok: false, reason: 'not_checked', error: 'Phiên đang chạy.' })));
      } else {
        checkRewardsDesktopInBackgroundTab()
          .then((result) => sendResponse(result))
          .catch(() => sendResponse({ ok: false, reason: 'network_error', error: 'Không thể kết nối Microsoft Rewards.' }));
      }
    } else {
      getCachedRewardsStatusToday()
        .then((result) => sendResponse(result))
        .catch(() => sendResponse({ ok: false, reason: 'not_checked', error: 'Chưa kiểm tra hôm nay.' }));
    }
    return true;
  }

  if (request.action === 'startRemainingDesktop') {
    reconcileSessionState()
      .then(() => {
        if (isRunning) {
          sendResponse({ success: false, error: 'Đang có phiên tìm kiếm chạy.' });
          return;
        }
        openTabs({ forceMode: 'auto_desktop' });
        sendResponse({ success: true });
      })
      .catch(() => {
        sendResponse({ success: false, error: 'Không thể khởi động phiên tìm kiếm.' });
      });
    return true;
  }

  if (request.action === 'getTrendingTopics' || request.action === 'refreshTrendingTopics') {
    const forceRefresh = request.action === 'refreshTrendingTopics';
    (async () => {
      const settings = await getSettings();
      const sourceIds = Array.isArray(request.sourceIds)
        ? sanitizeTrendingSourceIds(request.sourceIds)
        : settings.trendingSources;
      const result = await getTrendingNewsTopics({ forceRefresh, sourceIds });
      sendResponse(result);
    })().catch(() => {
      sendResponse({ ok: false, topics: [], error: 'Không thể tải danh sách tin nóng hôm nay.' });
    });
    return true;
  }

  if (request.action === 'checkForUpdate') {
    checkForUpdate({ force: Boolean(request.force) })
      .then((result) => sendResponse(result))
      .catch(() => sendResponse({ ok: false, hasUpdate: false, error: 'Không thể kiểm tra cập nhật.' }));
    return true;
  }

  if (request.action === 'dismissUpdate') {
    dismissUpdateVersion(request.version)
      .then((result) => sendResponse(result))
      .catch(() => sendResponse({ success: false }));
    return true;
  }
});

if (chrome.runtime.onInstalled) {
  chrome.runtime.onInstalled.addListener(() => {
    ensureDefaultCustomTopicsSeeded().catch(() => {});
    if (chrome.storage && chrome.storage.local && typeof chrome.storage.local.remove === 'function') {
      chrome.storage.local.remove(UPDATE_CACHE_KEY).catch(() => {});
    }
  });
}

if (chrome.runtime.onStartup) {
  chrome.runtime.onStartup.addListener(() => {
    reconcileSessionState().catch(() => {});
  });
}

ensureDefaultCustomTopicsSeeded().catch(() => {});
reconcileSessionState().catch(() => {});
ensureTopicsLoaded().catch((error) => {
  console.error('Error preloading topics:', error);
});
console.log('Background script initialized.');
