const ALLOWED_DELAY_MODES = new Set(['immediate', 'fixed', 'random']);
const MIN_TABS = 1;
const MAX_TABS = 100;
const MIN_FIXED_DELAY = 1;
const MAX_FIXED_DELAY = 25;
const RANDOM_DELAY_MIN_MS = 5000;
const RANDOM_DELAY_MAX_MS = 20000;
const IMMEDIATE_LOAD_TIMEOUT_MS = 15000;
const FINAL_LOAD_TIMEOUT_MS = 8000;
const REWARDS_USERINFO_URL = 'https://rewards.bing.com/api/getuserinfo?type=1';
const REWARDS_FETCH_TIMEOUT_MS = 10000;
const SESSION_STATE_KEY = 'sessionState';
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
let activeTabId = null;
let tabClosedMidSession = false;
let badgeClearTimer = null;
let activeAbortController = null;
let reconcilePromise = null;

// --- Helpers to build realistic Bing search URLs with common query parameters ---
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randHex = (len = 8) => {
  let s = '';
  const hex = '0123456789abcdef';
  for (let i = 0; i < len; i++) s += hex[Math.floor(Math.random() * hex.length)];
  return s;
};

function buildBingUrl(query, opts = {}) {
  // opts can override defaults for testing
  const q = encodeURIComponent(query);
  const qs = opts.qs || 'SS'; // query source (suggestion)
  const pq = opts.pq ? encodeURIComponent(opts.pq) : '';
  const sp = opts.sp || String(randInt(1, 5)); // suggestion position
  const sc = opts.sc || `${randInt(1, 30)}-${randInt(1, 9)}`; // score-like string
  const sk = opts.sk || randHex(12); // session key / suggestion key
  const cvid = opts.cvid || `${randHex(8)}-${randHex(4)}-${randHex(4)}`; // correlation id
  const refig = opts.refig || randHex(12);
  const FORM = opts.FORM || 'QBRE';
  const pc = opts.pc || 'U531';

  const params = [];
  params.push(`q=${q}`);
  if (pq) params.push(`pq=${pq}`);
  params.push(`qs=${qs}`);
  params.push(`sp=${sp}`);
  params.push(`sc=${sc}`);
  params.push(`sk=${sk}`);
  params.push(`cvid=${cvid}`);
  params.push(`refig=${refig}`);
  params.push(`FORM=${FORM}`);
  params.push(`pc=${pc}`);

  return `https://www.bing.com/search?${params.join('&')}`;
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
        activeTabId = null;
        tabClosedMidSession = false;
        await chrome.storage.session.set({
          [SESSION_STATE_KEY]: {
            isRunning: false,
            openedTabs: 0,
            totalTabs: 0,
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
 * Parses Microsoft Rewards getuserinfo payload and calculates Desktop search progress.
 * @param {unknown} data - Parsed JSON response from rewards.bing.com.
 * @returns {object} Normalized status object.
 */
function parseRewardsDesktopStatus(data) {
  const userStatus = (data && data.dashboard && data.dashboard.userStatus) || (data && data.userStatus);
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

  let pointsPerSearch = detectedPointsPerSearch;
  if (!pointsPerSearch) {
    if (pointProgressMax === 150 || (pointProgressMax > 0 && pointProgressMax % 5 === 0 && pointProgressMax % 3 !== 0)) {
      pointsPerSearch = 5;
    } else {
      pointsPerSearch = 3;
    }
  }

  const remainingPoints = Math.max(0, pointProgressMax - pointProgress);
  const remainingSearches = remainingPoints > 0
    ? Math.min(MAX_TABS, Math.ceil(remainingPoints / pointsPerSearch))
    : 0;
  const isCompleted = pointProgressMax > 0 && remainingPoints === 0;
  const availablePoints = typeof userStatus.availablePoints === 'number' && Number.isFinite(userStatus.availablePoints)
    ? userStatus.availablePoints
    : null;

  return {
    ok: true,
    isCompleted,
    pointProgress,
    pointProgressMax,
    remainingPoints,
    remainingSearches,
    pointsPerSearch,
    availablePoints,
  };
}

/**
 * Fetches current Desktop search progress from Microsoft Rewards using the active browser session.
 * @returns {Promise<object>}
 */
async function fetchRewardsDesktopStatus() {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REWARDS_FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(REWARDS_USERINFO_URL, {
      method: 'GET',
      credentials: 'include',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        ok: false,
        reason: 'not_logged_in',
        error: 'Chưa đăng nhập Microsoft Rewards.',
      };
    }

    if (response.url && !response.url.startsWith('https://rewards.bing.com/')) {
      return {
        ok: false,
        reason: 'not_logged_in',
        error: 'Chưa đăng nhập Microsoft Rewards.',
      };
    }

    let json;
    try {
      json = await response.json();
    } catch (_parseErr) {
      return {
        ok: false,
        reason: 'not_logged_in',
        error: 'Chưa đăng nhập Microsoft Rewards.',
      };
    }

    return parseRewardsDesktopStatus(json);
  } catch (_err) {
    return {
      ok: false,
      reason: 'network_error',
      error: 'Không thể kết nối Microsoft Rewards.',
    };
  } finally {
    clearTimeout(timeoutId);
  }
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
      return { id: source.id, name: source.name, ok: false, titles: [] };
    }
    const rawText = await response.text();
    const boundedText = rawText.length > MAX_RSS_BYTES ? rawText.slice(0, MAX_RSS_BYTES) : rawText;
    const titles = parseRssTitles(boundedText, source.id);
    return { id: source.id, name: source.name, ok: titles.length > 0, titles };
  } catch (_err) {
    return { id: source.id, name: source.name, ok: false, titles: [] };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Retrieves daily trending/hot news keywords from curated official RSS feeds with caching.
 * @param {{ forceRefresh?: boolean, sourceIds?: string[] }} [options]
 * @returns {Promise<object>}
 */
async function getTrendingNewsTopics(options = {}) {
  const forceRefresh = Boolean(options && options.forceRefresh);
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

  if (
    !forceRefresh &&
    cached &&
    cached.dateKey === todayKey &&
    typeof cached.fetchedAt === 'number' &&
    Date.now() - cached.fetchedAt < TRENDING_CACHE_TTL_MS &&
    Array.isArray(cached.sourceIds) &&
    cached.sourceIds.slice().sort().join(',') === sortedSourceKey &&
    cached.topics.length >= 10
  ) {
    return {
      ok: true,
      fromCache: true,
      fetchedAt: cached.fetchedAt,
      dateKey: cached.dateKey,
      sourceIds: cached.sourceIds,
      topics: cached.topics,
      sourcesSucceeded: cached.sourcesSucceeded || [],
      sourcesFailed: cached.sourcesFailed || [],
    };
  }

  const activeSources = NEWS_SOURCES.filter((s) => sourceIds.includes(s.id));
  const settled = await Promise.allSettled(activeSources.map((src) => fetchSingleNewsSource(src)));

  const perSourceLists = [];
  const sourcesSucceeded = [];
  const sourcesFailed = [];

  for (let i = 0; i < settled.length; i++) {
    const res = settled[i];
    const src = activeSources[i];
    if (res.status === 'fulfilled' && res.value.ok && res.value.titles.length > 0) {
      perSourceLists.push(res.value.titles);
      sourcesSucceeded.push(src.id);
    } else {
      sourcesFailed.push(src.id);
    }
  }

  const merged = [];
  const seen = new Set();
  let index = 0;
  let hasMore = true;
  while (hasMore) {
    hasMore = false;
    for (const list of perSourceLists) {
      if (index < list.length) {
        hasMore = true;
        const item = list[index];
        const key = item.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          merged.push(item);
        }
      }
    }
    index++;
  }

  if (merged.length > 0) {
    const cacheEntry = {
      fetchedAt: Date.now(),
      dateKey: todayKey,
      sourceIds,
      topics: merged,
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
    sourcesSucceeded: [],
    sourcesFailed,
    error: 'Không thể tải tin tức từ các nguồn báo chí.',
  };
}

/**
 * Fetches and sanitizes settings from chrome.storage.local with safe defaults.
 * @returns {Promise<object>} Sanitized settings object.
 */
async function getSettings() {
  const defaults = {
    tabsToOpen: 1,
    delayMode: 'immediate',
    fixedDelaySeconds: 5,
    runInBackground: true,
    autoCloseTab: true,
    useTrendingTopics: true,
    trendingSources: NEWS_SOURCES.map((s) => s.id),
    customTopics: undefined,
    customTopicsSeeded: false,
  };
  const raw = await chrome.storage.local.get(defaults);

  const tabsToOpen = isValidInt(raw.tabsToOpen, MIN_TABS, MAX_TABS)
    ? raw.tabsToOpen
    : defaults.tabsToOpen;
  const delayMode = ALLOWED_DELAY_MODES.has(raw.delayMode)
    ? raw.delayMode
    : defaults.delayMode;
  const fixedDelaySeconds = isValidInt(raw.fixedDelaySeconds, MIN_FIXED_DELAY, MAX_FIXED_DELAY)
    ? raw.fixedDelaySeconds
    : defaults.fixedDelaySeconds;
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

  let customTopics;
  if (raw.customTopics === undefined && !raw.customTopicsSeeded) {
    customTopics = DEFAULT_CUSTOM_TOPICS.slice();
  } else {
    customTopics = Array.isArray(raw.customTopics)
      ? raw.customTopics.map((t) => (typeof t === 'string' ? t.trim() : String(t ?? '').trim())).filter(Boolean)
      : [];
  }

  return {
    tabsToOpen,
    delayMode,
    fixedDelaySeconds,
    runInBackground,
    autoCloseTab,
    useTrendingTopics,
    trendingSources,
    customTopics,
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

/**
 * Executes the sequential search process in a single tab.
 * Mutates `executedTopics` incrementally so partial runs survive stops/closures.
 * @param {string[]} selectedTopics - The topics to search for.
 * @param {object} settings - The sanitized extension settings.
 * @param {string[]} executedTopics - Output array collecting actually executed topics.
 * @param {AbortSignal} signal - Signal aborted on Stop or active tab closure.
 */
async function runSearchSession(selectedTopics, settings, executedTopics, signal) {
  if (stopRequested || tabClosedMidSession || selectedTopics.length === 0) {
    return;
  }

  const {
    delayMode,
    fixedDelaySeconds,
    runInBackground,
    autoCloseTab,
  } = settings;
  const firstTopic = selectedTopics[0];
  const firstUrl = buildBingUrl(firstTopic);

  let createdTab;
  try {
    createdTab = await chrome.tabs.create({ url: firstUrl, active: !runInBackground });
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

  openedTabs = 1;
  executedTopics.push(firstTopic);

  await chrome.action.setBadgeText({ text: `${openedTabs}/${totalTabs}` }).catch(() => {});
  await persistSessionState();
  sendStatus();

  let previousTopic = firstTopic;
  let pendingLoadWaiter = null;

  try {
    for (let i = 1; i < selectedTopics.length; i++) {
      if (stopRequested || tabClosedMidSession) {
        break;
      }

      if (delayMode === 'immediate') {
        if (i === 1) {
          if (createdTab.status !== 'complete') {
            await waitForTabComplete(tabId, IMMEDIATE_LOAD_TIMEOUT_MS, signal);
          }
        } else if (pendingLoadWaiter) {
          await pendingLoadWaiter.promise;
          pendingLoadWaiter = null;
        }
      } else {
        const delayMs = delayMode === 'fixed'
          ? fixedDelaySeconds * 1000
          : randInt(RANDOM_DELAY_MIN_MS, RANDOM_DELAY_MAX_MS);
        await abortableSleep(delayMs, signal);
      }

      if (stopRequested || tabClosedMidSession) {
        console.log('Stop or tab close detected. Halting operation.');
        break;
      }

      const topic = selectedTopics[i];
      const url = buildBingUrl(topic, { pq: previousTopic });
      const isLastTopic = i === selectedTopics.length - 1;
      const needsLoadWait = (delayMode === 'immediate' && !isLastTopic) || (isLastTopic && autoCloseTab);

      if (needsLoadWait) {
        pendingLoadWaiter = createTabLoadWaiter(
          tabId,
          isLastTopic ? FINAL_LOAD_TIMEOUT_MS : IMMEDIATE_LOAD_TIMEOUT_MS,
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
        break;
      }

      if (tabClosedMidSession) {
        if (pendingLoadWaiter) {
          pendingLoadWaiter.cancel();
          pendingLoadWaiter = null;
        }
        break;
      }

      openedTabs++;
      previousTopic = topic;
      executedTopics.push(topic);

      await chrome.action.setBadgeText({ text: `${openedTabs}/${totalTabs}` }).catch(() => {});
      await persistSessionState();
      sendStatus();
    }

    if (
      autoCloseTab &&
      !stopRequested &&
      !tabClosedMidSession &&
      executedTopics.length === selectedTopics.length
    ) {
      if (selectedTopics.length === 1) {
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
 * Main orchestrator function to start the search process.
 * @param {{ overrideTabsToOpen?: number }} [options]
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

    let effectiveSettings = settings;
    if (settings.useTrendingTopics) {
      const trending = await getTrendingNewsTopics({ sourceIds: settings.trendingSources });
      if (trending && Array.isArray(trending.topics) && trending.topics.length > 0) {
        const combinedPool = trending.topics.length >= settings.tabsToOpen
          ? trending.topics
          : trending.topics.concat(settings.customTopics || []);
        effectiveSettings = { ...settings, customTopics: combinedPool };
      }
    }

    try {
      await ensureTopicsLoaded();
    } catch (error) {
      // Allow customTopics / trendingTopics to work even if built-in topics.json fails to load
      console.error('Error loading topics:', error);
    }

    const storageData = await chrome.storage.local.get(['seenTopics', 'runLogs']);
    const selection = selectSearchTopics(effectiveSettings, topics || {}, storageData.seenTopics);
    rotated = selection.rotated;
    const selectedTopics = selection.selectedTopics;

    if (selectedTopics.length === 0) {
      console.error('No topics available to search.');
      return;
    }

    totalTabs = selectedTopics.length;
    openedTabs = 0;
    await chrome.action.setBadgeBackgroundColor({ color: '#0f766e' }).catch(() => {});
    await chrome.action.setBadgeText({ text: `${openedTabs}/${totalTabs}` }).catch(() => {});
    await persistSessionState();
    sendStatus();

    await runSearchSession(
      selectedTopics,
      settings,
      executedTopics,
      activeAbortController.signal
    );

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
          if (t) seenMap[t] = now;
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

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (!sender || sender.id !== chrome.runtime.id) {
    return;
  }
  if (!request || typeof request !== 'object') {
    return;
  }

  if (request.action === 'startOpeningTabs') {
    openTabs();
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
      .then(() => sendResponse({ isRunning, openedTabs, totalTabs }))
      .catch(() => sendResponse({ isRunning, openedTabs, totalTabs }));
    return true;
  }

  if (request.action === 'getRewardsStatus') {
    fetchRewardsDesktopStatus()
      .then((result) => sendResponse(result))
      .catch(() => sendResponse({ ok: false, reason: 'network_error', error: 'Không thể kết nối Microsoft Rewards.' }));
    return true;
  }

  if (request.action === 'startRemainingDesktop') {
    (async () => {
      await reconcileSessionState();
      if (isRunning) {
        sendResponse({ success: false, error: 'Đang có phiên tìm kiếm chạy.' });
        return;
      }

      const rewards = await fetchRewardsDesktopStatus();
      if (!rewards.ok) {
        sendResponse({ success: false, reason: rewards.reason, error: rewards.error });
        return;
      }

      if (rewards.isCompleted || rewards.remainingSearches <= 0) {
        sendResponse({
          success: false,
          alreadyCompleted: true,
          rewards,
          message: 'Đã hoàn thành chỉ tiêu tìm kiếm Desktop hôm nay!',
        });
        return;
      }

      openTabs({ overrideTabsToOpen: rewards.remainingSearches });
      sendResponse({
        success: true,
        totalTabs: rewards.remainingSearches,
        rewards,
      });
    })().catch(() => {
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
});

if (chrome.runtime.onInstalled) {
  chrome.runtime.onInstalled.addListener(() => {
    ensureDefaultCustomTopicsSeeded().catch(() => {});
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
