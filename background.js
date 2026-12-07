const ALLOWED_DELAY_MODES = new Set(['immediate', 'fixed', 'random']);
const ALLOWED_RUN_MODES = new Set(['auto_desktop', 'manual']);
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
 * Sanitizes a Daily Set destination URL, restricting it to HTTPS on bing.com / *.bing.com.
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
    if (host === 'bing.com' || host.endsWith('.bing.com')) {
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

  if (total === 0 && totalPoints === 0 && items.length === 0) return null;
  return { totalPoints, earnedPoints, total, completed, remaining, items };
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
    });
  }

  return normalizeKeepEarning({ items });
}

/**
 * Normalizes Desktop search progress values and computes remaining search count.
 * @param {number} pointProgress - Current Desktop search count earned today.
 * @param {number} pointProgressMax - Daily Desktop search cap.
 * @param {object} [extra] - Optional metadata (`todayPoints`, `availablePoints`, `dailySet`, `keepEarning`, `visualSearch`, `diag`).
 * @returns {object} Normalized status payload.
 */
function buildRewardsStatus(pointProgress, pointProgressMax, extra = {}) {
  const safeProgress = typeof pointProgress === 'number' && Number.isFinite(pointProgress)
    ? Math.max(0, Math.floor(pointProgress))
    : 0;
  const safeMax = typeof pointProgressMax === 'number' && Number.isFinite(pointProgressMax)
    ? Math.max(0, Math.floor(pointProgressMax))
    : 0;

  const pointsPerSearch = 1;
  const remainingPoints = Math.max(0, safeMax - safeProgress);
  const remainingSearches = remainingPoints > 0
    ? Math.min(MAX_TABS, remainingPoints)
    : 0;
  const isCompleted = safeMax > 0 && remainingPoints === 0;

  return {
    ok: true,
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
 * Extracts Desktop Bing search, Daily Set Streak, Keep earning (point-giving cards),
 * and Visual Search Streak via parallel timed same-origin API + deep DOM/Shadow DOM fallback.
 * @returns {Promise<object>}
 */
async function extractRewardsFromEarnPage() {
  const sleepLocal = (ms) => new Promise((r) => setTimeout(r, ms));
  if (!location.hostname.endsWith('rewards.bing.com')) {
    return { ok: false, reason: 'sso_redirect', host: location.hostname };
  }

  const fetchDashboardJson = async () => {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const tid = ctrl ? setTimeout(() => ctrl.abort(), 4000) : null;
    try {
      const apiRes = await fetch('/api/getuserinfo?type=1', {
        method: 'GET',
        credentials: 'same-origin',
        redirect: 'follow',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (!apiRes.ok) return null;
      try {
        const finalHost = new URL(apiRes.url, location.origin).hostname;
        if (!finalHost.endsWith('rewards.bing.com')) return null;
      } catch (_urlErr) {
        return null;
      }
      const ctype = (apiRes.headers.get('content-type') || '').toLowerCase();
      if (!ctype.includes('json')) return null;
      return await apiRes.json();
    } catch (_e) {
      return null;
    } finally {
      if (tid !== null) clearTimeout(tid);
    }
  };

  let apiSettled = false;
  let apiResult = null;
  const apiPromise = fetchDashboardJson().then((json) => {
    apiSettled = true;
    apiResult = json;
    return json;
  });

  const queryAllDeep = (root, selector) => {
    const out = [];
    const seen = new Set();
    const visit = (node) => {
      if (!node || typeof node.querySelectorAll !== 'function') return;
      try {
        const matched = node.querySelectorAll(selector);
        for (const el of matched) {
          if (!seen.has(el)) {
            seen.add(el);
            out.push(el);
          }
        }
        const all = node.querySelectorAll('*');
        for (const el of all) {
          if (el.shadowRoot) visit(el.shadowRoot);
        }
      } catch (_e) {
        // Ignore invalid selector or closed root
      }
    };
    visit(root || document);
    return out;
  };

  const getDeepVisibleText = () => {
    const chunks = [];
    if (document.body && document.body.innerText) {
      chunks.push(document.body.innerText);
    }
    const visitShadows = (node) => {
      if (!node || typeof node.querySelectorAll !== 'function') return;
      for (const el of node.querySelectorAll('*')) {
        if (el.shadowRoot) {
          const st = (el.shadowRoot.textContent || '').trim();
          if (st) chunks.push(st);
          visitShadows(el.shadowRoot);
        }
      }
    };
    visitShadows(document);
    return chunks.join('\n').slice(0, 120000);
  };

  const isNotHidden = (el) => {
    if (!el) return false;
    try {
      const style = window.getComputedStyle(el);
      if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;
    } catch (_e) {
      // Ignore computedStyle errors
    }
    return true;
  };

  const findBestClickable = (regex, maxLen = 60, rootEl = document) => {
    const isVisible = (el) => {
      if (!el || typeof el.getBoundingClientRect !== 'function') return false;
      if (!isNotHidden(el)) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };

    const pickShortest = (candidates, requireBox) => {
      let best = null;
      let bestLen = Infinity;
      for (const el of candidates) {
        const target = (el.closest && el.closest('button, a, [role="button"]')) || el;
        if (requireBox ? !isVisible(target) : !isNotHidden(target)) continue;
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (!txt || txt.length > maxLen || !regex.test(txt)) continue;
        const targetTxt = (target.textContent || '').replace(/\s+/g, ' ').trim();
        const scoreLen = targetTxt.length > 0 && targetTxt.length <= maxLen + 30 ? targetTxt.length : txt.length;
        if (scoreLen < bestLen) {
          bestLen = scoreLen;
          best = target;
        }
      }
      return best;
    };

    const interactive = queryAllDeep(rootEl, 'button, a, [role="button"], [tabindex="0"]');
    const fallback = queryAllDeep(rootEl, 'div, span, p, h1, h2, h3');
    return (
      pickShortest(interactive, true) ||
      pickShortest(fallback, true) ||
      pickShortest(interactive, false) ||
      pickShortest(fallback, false)
    );
  };

  const clickElementReliably = async (el) => {
    if (!el) return;
    try {
      if (typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    } catch (_e) {
      // Ignore scroll error
    }
    if (typeof el.click === 'function') {
      el.click();
    }
    await sleepLocal(250);
    const hasDialog = queryAllDeep(document, '[role="dialog"], [aria-modal="true"]').length > 0;
    if (!hasDialog && typeof el.dispatchEvent === 'function') {
      try {
        el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      } catch (_e) {
        // Ignore mouse event dispatch error
      }
    }
  };

  const closeOpenDialog = async () => {
    const closeBtns = queryAllDeep(
      document,
      '[role="dialog"] button[aria-label*="close" i], [role="dialog"] button[aria-label*="đóng" i], [aria-modal="true"] button[aria-label*="close" i], [aria-modal="true"] button[aria-label*="đóng" i]'
    );
    const closeBtn = closeBtns.find((b) => typeof b.click === 'function');
    if (closeBtn) {
      closeBtn.click();
      await sleepLocal(250);
    } else {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
      await sleepLocal(200);
    }
  };

  const extractApiDesktop = (json) => {
    const uStatus = (json && json.dashboard && json.dashboard.userStatus) || (json && json.userStatus);
    const pc = uStatus && uStatus.counters && uStatus.counters.pcSearch;
    if (!Array.isArray(pc) || pc.length === 0) return null;
    let p = 0;
    let m = 0;
    for (const item of pc) {
      if (item && typeof item.pointProgress === 'number') p += item.pointProgress;
      if (item && typeof item.pointProgressMax === 'number') m += item.pointProgressMax;
    }
    if (m <= 0) return null;
    return {
      ok: true,
      pointProgress: p,
      pointProgressMax: m,
      todayPoints: typeof uStatus.todayPoints === 'number' ? uStatus.todayPoints : null,
    };
  };

  const extractApiDailySet = (json) => {
    const promos = json && json.dashboard && json.dashboard.dailySetPromotions;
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
      };
    });

    const completed = items.filter((i) => i.complete).length;
    return { total: items.length, completed, items };
  };

  const extractApiKeepEarning = (json) => {
    const promos = json && json.dashboard && json.dashboard.morePromotions;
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
      });
    }

    if (items.length === 0) return null;
    const totalPoints = items.reduce((a, i) => a + (i.points || 0), 0);
    const earnedPoints = items.reduce((a, i) => a + (i.complete ? (i.points || 0) : 0), 0);
    return {
      totalPoints,
      earnedPoints,
      total: items.length,
      completed: items.filter((i) => i.complete).length,
      items,
    };
  };

  const findDesktopNumbers = () => {
    const labelRegex = /^(?:desktop\s+bing\s+search|pc\s+search|tìm\s+kiếm\s+(?:bing\s+)?trên\s+(?:máy\s+tính|pc))$/i;
    const ratioRegex = /(\d+)\s*\/\s*(\d+)/;
    const allEls = queryAllDeep(document, 'div, span, p, td, th, li');

    let foundProgress = null;
    let foundMax = null;

    for (const el of allEls) {
      if (el.children.length > 2) continue;
      const t = (el.textContent || '').trim();
      if (!t || !labelRegex.test(t)) continue;

      const candidates = [
        el.nextElementSibling ? el.nextElementSibling.textContent : '',
        el.parentElement ? el.parentElement.textContent : '',
        el.parentElement && el.parentElement.parentElement ? el.parentElement.parentElement.textContent : '',
      ];
      for (const cand of candidates) {
        const m = String(cand || '').match(ratioRegex);
        if (m) {
          foundProgress = Number(m[1]);
          foundMax = Number(m[2]);
          break;
        }
      }
      if (foundMax !== null) break;
    }

    const bodyText = getDeepVisibleText();
    if (foundMax === null) {
      const bodyMatch = bodyText.match(
        /(?:Desktop\s+Bing\s+search|PC\s+search|Tìm\s+kiếm\s+(?:Bing\s+)?trên\s+(?:máy\s+tính|PC))[\s\S]{0,60}?(\d+)\s*\/\s*(\d+)/i
      );
      if (bodyMatch) {
        foundProgress = Number(bodyMatch[1]);
        foundMax = Number(bodyMatch[2]);
      }
    }

    let todayPoints = null;
    const todayMatch = bodyText.match(/(?:Today['’]s\s+points|Điểm\s+hôm\s+nay)[\s\S]{0,40}?([\d,]+)/i);
    if (todayMatch) {
      const parsed = Number(todayMatch[1].replace(/,/g, ''));
      if (Number.isFinite(parsed)) todayPoints = parsed;
    }

    if (foundMax !== null && foundMax > 0) {
      return { ok: true, pointProgress: foundProgress, pointProgressMax: foundMax, todayPoints };
    }
    return null;
  };

  const findDailySetSummaryCard = () => {
    const headings = queryAllDeep(document, 'h1, h2, h3, h4, div, span, p').filter((el) => {
      if (el.children.length > 3) return false;
      const t = (el.textContent || '').trim();
      return /^(?:daily\s*set\s*streak|chuỗi\s*bộ\s*hàng\s*ngày)$/i.test(t);
    });
    for (const h of headings) {
      if (h.closest && h.closest('[role="dialog"], [aria-modal="true"]')) continue;
      let cur = h.parentElement;
      for (let depth = 0; depth < 6 && cur && cur !== document.body; depth++) {
        const txt = (cur.innerText || cur.textContent || '').trim();
        const ratio = txt.match(/(?:Activity|Hoạt\s*động)\s*:\s*(\d+)\s*\/\s*(\d+)/i);
        if (ratio && txt.length < 400) {
          const trig = findBestClickable(/(?:Activity|Hoạt\s*động)\s*:\s*\d+\s*\/\s*\d+|daily\s*set\s*streak/i, 60, cur) || cur;
          return {
            completed: Number(ratio[1]),
            total: Number(ratio[2]),
            trigger: trig,
          };
        }
        cur = cur.parentElement;
      }
    }
    return null;
  };

  const findDailySetFromDom = () => {
    const parseScope = (scopeEl) => {
      if (!scopeEl) return null;
      const scopeText = (scopeEl.innerText || scopeEl.textContent || '').trim();
      if (!scopeText) return null;

      const ratioMatch = scopeText.match(/(?:Activity|Hoạt\s*động)\s*:\s*(\d+)\s*\/\s*(\d+)/i);
      const isDailyDrawer = /daily\s*set\s*streak|complete\s+all\s+3\s+activities|chuỗi\s*bộ\s*hàng\s*ngày/i.test(scopeText);
      if (!isDailyDrawer) return null;

      const totalCount = ratioMatch ? Number(ratioMatch[2]) : 0;
      const completedCount = ratioMatch ? Number(ratioMatch[1]) : 0;

      const pickCardCandidates = (selector) => {
        const els = queryAllDeep(scopeEl, selector);
        return els.filter((el) => {
          const aria = (el.getAttribute && el.getAttribute('aria-label')) || '';
          if (/close|đóng/i.test(aria)) return false;
          const text = (el.innerText || el.textContent || '').trim();
          if (!text || text.length < 10 || text.length > 260) return false;
          if (/daily\s*set\s*streak|resets\s+in|complete\s+all\s+3\s+activities|activity\s*:\s*\d+\s*\/\s*\d+/i.test(text)) {
            return false;
          }
          const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
          if (lines.length === 0) return false;
          const meaningfulLines = lines.filter(
            (l) => !/^(?:[✓✔+]?\s*\d{1,3}\s*)?(?:completed|đã hoàn thành|hoàn tất)?$/i.test(l)
          );
          if (meaningfulLines.length === 0 || !/[a-zA-ZÀ-ỹ]{3,}/.test(meaningfulLines[0])) {
            return false;
          }
          return (
            /\b(?:completed|đã hoàn thành|hoàn tất)\b/i.test(text) ||
            /^\+?\s*\d{1,3}$/.test(lines[lines.length - 1]) ||
            /\b(?:10|30|50)\b/.test(text) ||
            Boolean(el.tagName === 'A' || el.querySelector('a[href]'))
          );
        });
      };

      let cardCandidates = pickCardCandidates('a[href], [role="button"], button');
      if (cardCandidates.length === 0) {
        cardCandidates = pickCardCandidates('article, section, div');
      }

      const leafCards = cardCandidates.filter(
        (el) => !cardCandidates.some((other) => other !== el && el.contains(other))
      );

      const items = [];
      const seenTitles = new Set();

      for (const el of leafCards) {
        const text = (el.innerText || el.textContent || '').trim();
        const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        const filteredLines = lines.filter(
          (l) => !/^(?:[✓✔+]?\s*\d{1,3}\s*)?(?:completed|đã hoàn thành|hoàn tất)?$/i.test(l)
        );
        if (filteredLines.length === 0) continue;

        const title = filteredLines[0];
        if (!title || title.length < 3 || seenTitles.has(title.toLowerCase())) continue;

        const description = filteredLines.length > 1 ? filteredLines[1] : '';
        const anchor = el.tagName === 'A' ? el : (el.querySelector('a[href]') || (el.closest ? el.closest('a[href]') : null));
        const href = anchor && anchor.getAttribute('href') ? anchor.href : '';
        const pointsMatch = text.match(/(?:^|\n|\s)[✓✔+]?\s*(\d{1,3})(?:\s*(?:pts?|points?|điểm))?(?:\n|$|\s+Completed)/i);
        const points = pointsMatch ? Number(pointsMatch[1]) : null;
        const complete = /\bcompleted\b|đã hoàn thành|hoàn tất/i.test(text);

        seenTitles.add(title.toLowerCase());
        items.push({
          title,
          description,
          destinationUrl: href,
          complete,
          points,
          promotionType: 'dom_card',
        });
        if (items.length >= 5) break;
      }

      if (items.length === 0 && totalCount === 0) return null;
      return {
        total: items.length > 0 ? items.length : totalCount,
        completed: items.length > 0 ? items.filter((i) => i.complete).length : completedCount,
        items,
      };
    };

    // Only parse Daily Set cards inside an open dialog/drawer so Keep earning cards are never mixed in
    const dialogs = queryAllDeep(document, '[role="dialog"], [aria-modal="true"]');
    for (const dlg of dialogs) {
      const parsed = parseScope(dlg);
      if (parsed && parsed.items.length > 0) return parsed;
    }

    return null;
  };

  const findKeepEarningFromDom = () => {
    const headings = queryAllDeep(document, 'h1, h2, h3, h4, div, span, p').filter((el) => {
      if (el.children.length > 3) return false;
      const t = (el.textContent || '').trim();
      return /^(?:keep\s+earning|tiếp\s+tục\s+kiếm\s+điểm)$/i.test(t);
    });

    for (const h of headings) {
      let cur = h.parentElement;
      for (let depth = 0; depth < 6 && cur && cur !== document.body; depth++) {
        const scopeText = (cur.innerText || cur.textContent || '').trim();
        if (scopeText.length > 80 && scopeText.length < 15000) {
          const headerRatio = scopeText.match(/^[^\n]*\b(\d+)\s*\/\s*(\d+)\b/m);
          const pickCandidates = (selector) => {
            const els = queryAllDeep(cur, selector);
            return els.filter((el) => {
              const aria = (el.getAttribute && el.getAttribute('aria-label')) || '';
              if (/close|đóng|collapse|expand/i.test(aria)) return false;
              const text = (el.innerText || el.textContent || '').trim();
              if (!text || text.length < 8 || text.length > 280) return false;
              if (/^keep\s+earning/i.test(text)) return false;

              const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
              const ptsLine = lines.find((l) => /^[✓✔+]?\s*(\d{1,3})\s*(?:pts?|points?|điểm)?$/i.test(l));
              if (!ptsLine) return false;
              const meaningful = lines.filter(
                (l) => !/^(?:[✓✔+]?\s*\d{1,3}\s*)?(?:completed|đã hoàn thành|hoàn tất)?$/i.test(l)
              );
              return meaningful.length > 0 && /[a-zA-ZÀ-ỹ]{3,}/.test(meaningful[0]);
            });
          };

          let candidates = pickCandidates('a[href], [role="button"], button');
          if (candidates.length === 0) {
            candidates = pickCandidates('article, section, div');
          }
          const leafCards = candidates.filter(
            (el) => !candidates.some((other) => other !== el && el.contains(other))
          );

          if (leafCards.length > 0 || headerRatio) {
            const items = [];
            const seenTitles = new Set();
            for (const el of leafCards) {
              const text = (el.innerText || el.textContent || '').trim();
              const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
              const ptsLine = lines.find((l) => /^[✓✔+]?\s*(\d{1,3})\s*(?:pts?|points?|điểm)?$/i.test(l));
              const ptsMatch = ptsLine ? ptsLine.match(/(\d{1,3})/) : null;
              const points = ptsMatch ? Number(ptsMatch[1]) : null;
              if (!points || points <= 0) continue;

              const filteredLines = lines.filter(
                (l) => !/^(?:[✓✔+]?\s*\d{1,3}\s*)?(?:completed|đã hoàn thành|hoàn tất)?$/i.test(l)
              );
              if (filteredLines.length === 0) continue;

              const title = filteredLines[0];
              if (!title || seenTitles.has(title.toLowerCase())) continue;
              seenTitles.add(title.toLowerCase());

              const description = filteredLines.length > 1 ? filteredLines[1] : '';
              const anchor = el.tagName === 'A' ? el : (el.querySelector('a[href]') || (el.closest ? el.closest('a[href]') : null));
              const href = anchor && anchor.getAttribute('href') ? anchor.href : '';
              const complete = /\bcompleted\b|đã hoàn thành|hoàn tất/i.test(text);

              items.push({
                title,
                description,
                destinationUrl: href,
                complete,
                points,
                promotionType: 'keep_earning_dom',
              });
              if (items.length >= 12) break;
            }

            const totalPoints = items.length > 0
              ? items.reduce((a, i) => a + (i.points || 0), 0)
              : (headerRatio ? Number(headerRatio[2]) : 0);
            const earnedPoints = items.length > 0
              ? items.reduce((a, i) => a + (i.complete ? (i.points || 0) : 0), 0)
              : (headerRatio ? Number(headerRatio[1]) : 0);

            return {
              totalPoints,
              earnedPoints,
              total: items.length,
              completed: items.filter((i) => i.complete).length,
              items,
            };
          }
        }
        cur = cur.parentElement;
      }
    }
    return null;
  };

  const findVisualSearchFromDom = () => {
    const headings = queryAllDeep(document, 'h1, h2, h3, h4, div, span, p').filter((el) => {
      if (el.children.length > 3) return false;
      const t = (el.textContent || '').trim();
      return /^(?:visual\s+search(?:\s+streak)?|tìm\s+kiếm\s+(?:bằng\s+)?hình\s+ảnh)$/i.test(t);
    });

    for (const h of headings) {
      let cur = h.parentElement;
      for (let depth = 0; depth < 6 && cur && cur !== document.body; depth++) {
        const txt = (cur.innerText || cur.textContent || '').trim();
        if (txt.length > 10 && txt.length < 400) {
          const ratio = txt.match(/(?:Activity|Hoạt\s*động)\s*:\s*(\d+)\s*\/\s*(\d+)/i) || txt.match(/(\d+)\s*\/\s*(\d+)/);
          const anchor = cur.tagName === 'A' ? cur : cur.querySelector('a[href]');
          const href = anchor && anchor.getAttribute('href') ? anchor.href : '';
          if (ratio) {
            return {
              available: true,
              completed: Number(ratio[1]),
              total: Number(ratio[2]),
              destinationUrl: href,
            };
          }
          if (/visual\s+search/i.test(txt)) {
            const isDone = /\bcompleted\b|đã hoàn thành/i.test(txt);
            return {
              available: true,
              completed: isDone ? 1 : 0,
              total: 1,
              destinationUrl: href,
            };
          }
        }
        cur = cur.parentElement;
      }
    }
    return null;
  };

  // Wait for hydration (or fast-path API if no extra DOM-only cards exist)
  const markerRegex = /points?\s*breakdown|daily\s*set|keep\s+earning|visual\s+search|today['’]s\s*points|available\s*points|desktop\s+bing\s+search|pc\s+search|phân\s*tích\s*điểm|chuỗi\s*bộ|điểm\s*hôm\s*nay/i;
  const deadlineHydrate = Date.now() + 7000;
  while (Date.now() < deadlineHydrate) {
    const deepText = getDeepVisibleText();
    if (findDesktopNumbers() && markerRegex.test(deepText)) break;
    if (markerRegex.test(deepText)) {
      // Give Streaks / Keep earning cards a brief moment to finish mounting
      await sleepLocal(350);
      break;
    }
    if (apiSettled && apiResult && extractApiDesktop(apiResult) && deepText.length > 80) {
      break;
    }
    await sleepLocal(300);
  }

  // Phase A: Desktop Bing search progress
  let desktopSource = 'dom';
  let openedBreakdownDrawer = false;
  let desktop = findDesktopNumbers();
  let pbTriggerFound = false;

  if (!desktop) {
    let trigger = null;
    const breakdownRegex = /points?\s*breakdown|phân\s*tích\s*điểm|chi\s*tiết\s*điểm/i;
    const deadlineTrigger = Date.now() + 3500;
    while (Date.now() < deadlineTrigger) {
      trigger = findBestClickable(breakdownRegex, 50);
      if (trigger || findDesktopNumbers()) break;
      if (apiSettled && extractApiDesktop(apiResult)) break;
      await sleepLocal(300);
    }

    pbTriggerFound = Boolean(trigger);
    desktop = findDesktopNumbers();
    if (!desktop && trigger) {
      openedBreakdownDrawer = true;
      await clickElementReliably(trigger);
      const deadlineDrawer = Date.now() + 4000;
      while (Date.now() < deadlineDrawer) {
        await sleepLocal(300);
        desktop = findDesktopNumbers();
        if (desktop) break;
      }
    }
  }

  if (openedBreakdownDrawer) {
    await closeOpenDialog();
  }

  const apiJson = await apiPromise;
  if (!desktop) {
    const apiDesktop = extractApiDesktop(apiJson);
    if (apiDesktop) {
      desktop = apiDesktop;
      desktopSource = 'api';
    } else {
      desktopSource = 'none';
    }
  }

  // Phase B: Daily Set Streak
  let dailySource = 'api';
  let apiDailySet = extractApiDailySet(apiJson);
  let domDailySet = findDailySetFromDom();
  const dailySummary = findDailySetSummaryCard();
  let dsTriggerFound = Boolean(dailySummary);

  if (!apiDailySet || apiDailySet.items.length === 0) {
    dailySource = 'dom';
    if (!domDailySet || domDailySet.items.length === 0) {
      const trigger = (dailySummary && dailySummary.trigger) ||
        findBestClickable(/daily\s*set(?:\s*streak)?|chuỗi\s*bộ\s*hàng\s*ngày|bộ\s*hàng\s*ngày/i, 80);
      dsTriggerFound = Boolean(trigger);
      if (trigger) {
        await clickElementReliably(trigger);
        const deadlineDaily = Date.now() + 4000;
        while (Date.now() < deadlineDaily) {
          await sleepLocal(250);
          domDailySet = findDailySetFromDom();
          if (domDailySet && domDailySet.items.length > 0) break;
        }
        await closeOpenDialog();
      }
    }
  }

  let dailySet = apiDailySet;
  if (dailySet && domDailySet) {
    dailySource = 'api+dom';
    const domAllDone = domDailySet.total > 0 && domDailySet.completed >= domDailySet.total;
    const domByTitle = new Map();
    for (const dItem of domDailySet.items || []) {
      if (dItem.title) domByTitle.set(dItem.title.toLowerCase(), dItem);
    }
    dailySet.items = dailySet.items.map((aItem) => {
      const matched = aItem.title ? domByTitle.get(aItem.title.toLowerCase()) : null;
      return {
        ...aItem,
        complete: Boolean(aItem.complete || domAllDone || (matched && matched.complete)),
        destinationUrl: aItem.destinationUrl || (matched && matched.destinationUrl) || '',
      };
    });
    dailySet.completed = dailySet.items.filter((i) => i.complete).length;
  } else if (!dailySet && domDailySet) {
    dailySet = domDailySet;
  } else if (!dailySet && dailySummary) {
    dailySource = 'summary';
    dailySet = {
      total: dailySummary.total,
      completed: dailySummary.completed,
      items: [],
    };
  } else if (!dailySet) {
    dailySource = 'none';
  }

  // Ensure API dailySet also respects live summary card `Activity: 3/3` completion
  if (dailySet && dailySummary && dailySummary.total > 0 && dailySummary.completed >= dailySummary.total) {
    dailySet.items = (dailySet.items || []).map((i) => ({ ...i, complete: true }));
    dailySet.completed = dailySet.items.length > 0 ? dailySet.items.length : dailySummary.completed;
  }

  // Phase C: Keep earning (point-giving offers only)
  const apiKeepEarning = extractApiKeepEarning(apiJson);
  const domKeepEarning = findKeepEarningFromDom();
  let keepEarning = null;
  let keepSource = 'none';
  if (domKeepEarning && apiKeepEarning) {
    keepSource = 'api+dom';
    const apiByTitle = new Map();
    for (const aItem of apiKeepEarning.items || []) {
      if (aItem.title) apiByTitle.set(aItem.title.toLowerCase(), aItem);
    }
    const mergedItems = domKeepEarning.items.map((dItem) => {
      const matched = dItem.title ? apiByTitle.get(dItem.title.toLowerCase()) : null;
      return {
        ...dItem,
        destinationUrl: dItem.destinationUrl || (matched && matched.destinationUrl) || '',
        complete: Boolean(dItem.complete || (matched && matched.complete)),
      };
    });
    keepEarning = {
      totalPoints: domKeepEarning.totalPoints || mergedItems.reduce((a, i) => a + (i.points || 0), 0),
      earnedPoints: domKeepEarning.earnedPoints || mergedItems.reduce((a, i) => a + (i.complete ? (i.points || 0) : 0), 0),
      total: mergedItems.length,
      completed: mergedItems.filter((i) => i.complete).length,
      items: mergedItems,
    };
  } else if (domKeepEarning) {
    keepSource = 'dom';
    keepEarning = domKeepEarning;
  } else if (apiKeepEarning) {
    keepSource = 'api';
    keepEarning = apiKeepEarning;
  }

  // Phase D: Visual Search Streak
  const visualSearch = findVisualSearchFromDom();

  const diag = {
    desktopSource,
    dailySource,
    keepSource,
    visualFound: Boolean(visualSearch),
    pbTriggerFound,
    dsTriggerFound,
  };

  if (desktop) {
    return { ...desktop, dailySet, keepEarning, visualSearch, diag };
  }

  if (
    (dailySet && (dailySet.total > 0 || (dailySet.items && dailySet.items.length > 0))) ||
    (keepEarning && keepEarning.total > 0) ||
    Boolean(visualSearch)
  ) {
    return {
      ok: true,
      pointProgress: 0,
      pointProgressMax: 0,
      todayPoints: null,
      dailySet,
      keepEarning,
      visualSearch,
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
      hasApi: Boolean(apiJson),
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
        return cached;
      }
    }
  } catch (_e) {
    // Ignore storage read errors
  }
  return {
    ok: false,
    reason: 'not_checked',
    error: 'Chưa kiểm tra hôm nay. Bấm "Bắt đầu" hoặc "↻" để kiểm tra.',
  };
}

/**
 * Waits for an open `rewards.bing.com/earn` tab to finish SSO redirects & loading,
 * retrying `executeScript` across transient `login.windows.net`/`login.live.com` redirects.
 * @param {number} tabId - Open tab ID.
 * @param {AbortSignal} [signal] - Optional abort signal.
 * @returns {Promise<object>}
 */
async function scrapeRewardsDesktopFromTab(tabId, signal) {
  const deadline = Date.now() + REWARDS_SCRAPE_DEADLINE_MS;
  await waitForTabComplete(tabId, 5000, signal);

  let lastErrMsg = '';
  let hydratedRetries = 0;

  while (Date.now() < deadline) {
    if ((signal && signal.aborted) || tabClosedMidSession || stopRequested) {
      return { ok: false, reason: 'aborted', error: 'Phiên đã dừng.' };
    }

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
          diag: raw.diag,
        });
        await saveLastRewardsStatus(normalized);
        console.log('[Rewards Helper] scrape OK:', raw.diag || {});
        return normalized;
      }

      if (raw && raw.reason === 'sso_redirect') {
        await abortableSleep(800, signal);
        await waitForTabComplete(tabId, 3000, signal);
        continue;
      }

      if (raw && raw.diag && typeof raw.diag.textLen === 'number' && raw.diag.textLen < 80 && hydratedRetries < 2 && deadline - Date.now() > 3000) {
        hydratedRetries++;
        await abortableSleep(1000, signal);
        continue;
      }

      console.warn('[Rewards Helper] scrape failed:', (raw && raw.diag) || (raw && raw.error) || 'unknown');
      return {
        ok: false,
        reason: (raw && raw.reason) || 'not_logged_in',
        error: (raw && raw.error) || 'Chưa đăng nhập Microsoft Rewards.',
      };
    } catch (scriptErr) {
      lastErrMsg = scriptErr && scriptErr.message ? scriptErr.message : String(scriptErr || '');
      if (deadline - Date.now() <= 800) break;
      await abortableSleep(800, signal);
      await waitForTabComplete(tabId, 3000, signal);
    }
  }

  console.warn('[Rewards Helper] scrape timed out / SSO required:', lastErrMsg || 'deadline exceeded');
  return {
    ok: false,
    reason: 'not_logged_in',
    error: 'Vui lòng đăng nhập Microsoft Rewards trên tab vừa mở rồi thử lại.',
  };
}

/**
 * Opens a temporary background tab to `rewards.bing.com/earn`, reads Desktop search progress,
 * persists the snapshot, and closes the temporary tab.
 * @returns {Promise<object>}
 */
async function checkRewardsDesktopInBackgroundTab() {
  let tempTab = null;
  try {
    tempTab = await chrome.tabs.create({ url: REWARDS_EARN_URL, active: false });
    if (!tempTab || typeof tempTab.id !== 'number') {
      return { ok: false, reason: 'network_error', error: 'Không thể mở trang Microsoft Rewards.' };
    }
    const status = await scrapeRewardsDesktopFromTab(tempTab.id);
    if (!status.ok && status.reason === 'not_logged_in') {
      await saveLastRewardsStatus({ ...status, checkedAt: Date.now() });
    }
    return status;
  } catch (_err) {
    return { ok: false, reason: 'network_error', error: 'Không thể kết nối Microsoft Rewards.' };
  } finally {
    if (tempTab && typeof tempTab.id === 'number') {
      await chrome.tabs.remove(tempTab.id).catch(() => {});
    }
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
 * Navigates an existing search tab sequentially through `topicsBatch`.
 * Shares delay, immediate load-wait, and error handling across manual and auto modes.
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
  let prevTopic = previousTopic;
  let pendingLoadWaiter = null;

  try {
    for (let i = startIndex; i < topicsBatch.length; i++) {
      if (stopRequested || tabClosedMidSession) {
        return { completedBatch: false, pendingLoadWaiter };
      }

      if (delayMode === 'immediate') {
        if (i === 0) {
          // Navigating an already-open tab (e.g. from rewards.bing.com/earn)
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

      if (stopRequested || tabClosedMidSession) {
        return { completedBatch: false, pendingLoadWaiter };
      }

      const topic = topicsBatch[i];
      const url = buildBingUrl(topic, prevTopic ? { pq: prevTopic } : {});
      const isLastTopic = i === topicsBatch.length - 1;
      const needsLoadWait = (delayMode === 'immediate' && !isLastTopic) || (isLastTopic && waitFinalLoad);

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
        return { completedBatch: false, pendingLoadWaiter: null };
      }

      if (tabClosedMidSession) {
        if (pendingLoadWaiter) {
          pendingLoadWaiter.cancel();
          pendingLoadWaiter = null;
        }
        return { completedBatch: false, pendingLoadWaiter: null };
      }

      openedTabs++;
      prevTopic = topic;
      executedTopics.push(topic);
      sessionPhase = 'searching';
      sessionPhaseLabel = `Tìm kiếm tự do (${openedTabs}/${totalTabs})`;

      await chrome.action.setBadgeText({ text: `${openedTabs}/${totalTabs}` }).catch(() => {});
      await persistSessionState();
      sendStatus();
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

  const { runInBackground, autoCloseTab } = settings;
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

  let pendingLoadWaiter = null;
  try {
    const batchRes = await navigateSearchBatch({
      tabId,
      topicsBatch: selectedTopics,
      startIndex: 1,
      initialTabStatus: createdTab.status,
      previousTopic: firstTopic,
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
 * Executes uncompleted Rewards activities (Daily Set or Keep earning) sequentially on the single active tab.
 * @param {object} params
 * @returns {Promise<{ completedCount: number, stopped: boolean }>}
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
  const items = Array.isArray(pendingItems) ? pendingItems : [];
  if (items.length === 0) {
    return { completedCount: 0, stopped: false };
  }

  for (let idx = 0; idx < items.length; idx++) {
    if (stopRequested || tabClosedMidSession) {
      return { completedCount, stopped: true };
    }

    const item = items[idx];
    const title = (item && item.title) ? String(item.title).trim() : `${phaseTitle} task`;
    const desc = (item && item.description) ? String(item.description).trim() : '';

    let targetUrl = sanitizeDailySetUrl(item && item.destinationUrl);
    if (!targetUrl) {
      const query = title.length < 6 && desc ? `${title} ${desc}` : title;
      targetUrl = buildBingUrl(query || `Microsoft Rewards ${phaseTitle}`);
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

    const loadWaiter = createTabLoadWaiter(tabId, IMMEDIATE_LOAD_TIMEOUT_MS, signal);
    try {
      await chrome.tabs.update(tabId, { url: targetUrl });
    } catch (error) {
      loadWaiter.cancel();
      console.warn(`Failed to navigate ${phaseTitle} task (tab may have been closed):`, error);
      tabClosedMidSession = true;
      activeTabId = null;
      return { completedCount, stopped: true };
    }

    await loadWaiter.promise;
    if (stopRequested || tabClosedMidSession) {
      return { completedCount, stopped: true };
    }

    openedTabs++;
    completedCount++;
    executedTopics.push(`${logPrefix} ${title}`);
    await persistSessionState();
    sendStatus();

    const settleMs = settings.delayMode === 'immediate'
      ? DAILY_TASK_SETTLE_MS
      : settings.delayMode === 'fixed'
        ? Math.max(2000, settings.fixedDelaySeconds * 1000)
        : randInt(RANDOM_DELAY_MIN_MS, RANDOM_DELAY_MAX_MS);
    await abortableSleep(settleMs, signal);
  }

  return { completedCount, stopped: stopRequested || tabClosedMidSession };
}

/**
 * Performs a Bing Visual Search on the active single tab using a real HTTPS news image URL
 * extracted from the configured Vietnamese RSS news sources.
 * @param {object} params
 * @returns {Promise<{ completed: boolean, stopped: boolean }>}
 */
async function runVisualSearchOnTab({ tabId, settings, executedTopics, signal }) {
  if (stopRequested || tabClosedMidSession) {
    return { completed: false, stopped: true };
  }

  const imageUrl = await getNewsImageUrlForVisualSearch(settings);
  if (!imageUrl) {
    console.warn('[Rewards Helper] Visual Search skipped: no RSS news image URL available.');
    return { completed: false, stopped: stopRequested || tabClosedMidSession };
  }

  const targetUrl = buildBingVisualSearchUrl(imageUrl);
  if (!targetUrl) {
    return { completed: false, stopped: stopRequested || tabClosedMidSession };
  }

  let imageHost = 'news';
  try {
    imageHost = new URL(imageUrl).hostname;
  } catch (_e) {
    // Ignore parse error
  }

  sessionPhase = 'visual_search';
  sessionPhaseLabel = `Visual Search (${imageHost})`;
  totalTabs = Math.max(totalTabs, executedTopics.length + 1);
  await chrome.action.setBadgeText({ text: 'VS' }).catch(() => {});
  await persistSessionState();
  sendStatus();

  const loadWaiter = createTabLoadWaiter(tabId, IMMEDIATE_LOAD_TIMEOUT_MS, signal);
  try {
    await chrome.tabs.update(tabId, { url: targetUrl });
  } catch (error) {
    loadWaiter.cancel();
    console.warn('Failed to navigate Visual Search (tab may have been closed):', error);
    tabClosedMidSession = true;
    activeTabId = null;
    return { completed: false, stopped: true };
  }

  await loadWaiter.promise;
  if (stopRequested || tabClosedMidSession) {
    return { completed: false, stopped: true };
  }

  openedTabs++;
  executedTopics.push(`[Visual] ${imageHost}`);
  await persistSessionState();
  sendStatus();

  const settleMs = settings.delayMode === 'immediate'
    ? DAILY_TASK_SETTLE_MS
    : settings.delayMode === 'fixed'
      ? Math.max(2000, settings.fixedDelaySeconds * 1000)
      : randInt(RANDOM_DELAY_MIN_MS, RANDOM_DELAY_MAX_MS);
  await abortableSleep(settleMs, signal);

  return { completed: true, stopped: stopRequested || tabClosedMidSession };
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
  let previousPointProgress = -1;
  let hasRunFreeSearchBatch = false;
  const attemptedDailyKeys = new Set();
  const attemptedKeepKeys = new Set();
  let attemptedVisualSearch = false;
  let localSeen = normalizeSeenTopics(seenTopicsInput);
  let pendingLoadWaiter = null;

  try {
    for (let round = 0; round < MAX_AUTO_TOPUP_ROUNDS; round++) {
      if (stopRequested || tabClosedMidSession) break;

      if (round > 0) {
        try {
          await chrome.tabs.update(tabId, { url: REWARDS_EARN_URL });
        } catch (_navErr) {
          tabClosedMidSession = true;
          activeTabId = null;
          break;
        }
      }

      sessionPhase = 'checking';
      sessionPhaseLabel = 'Đang kiểm tra Rewards, Daily Set & Streaks...';
      await persistSessionState();
      sendStatus();

      let rewards = await scrapeRewardsDesktopFromTab(tabId, signal);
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
          if (!item || item.complete) return false;
          const key = (item.destinationUrl || item.title || '').toLowerCase();
          return Boolean(key) && !attemptedDailyKeys.has(key);
        });

        if (pendingDaily.length > 0) {
          for (const item of pendingDaily) {
            const key = (item.destinationUrl || item.title || '').toLowerCase();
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
          if (!item || item.complete || !item.points || item.points <= 0) return false;
          const key = (item.destinationUrl || item.title || '').toLowerCase();
          return Boolean(key) && !attemptedKeepKeys.has(key);
        });

        if (pendingKeep.length > 0) {
          for (const item of pendingKeep) {
            const key = (item.destinationUrl || item.title || '').toLowerCase();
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
        });
        if (vsRes.completed) ranPriorityTasks = true;
        if (vsRes.stopped || stopRequested || tabClosedMidSession) {
          break;
        }
      }

      // Re-check Rewards page once after priority tasks to refresh statuses & Desktop count
      if (ranPriorityTasks) {
        sessionPhase = 'checking';
        sessionPhaseLabel = 'Đang xác nhận lại Rewards & Desktop...';
        await persistSessionState();
        sendStatus();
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

      // Guard: if Desktop search cap wasn't readable and nothing ran, leave tab open for inspection
      if (rewards.pointProgressMax === 0 && executedTopics.length === 0) {
        keepTabOpenForLogin = true;
        console.warn('[Rewards Helper] Could not read Desktop search quota (diag):', rewards.diag || {});
        await chrome.tabs.update(tabId, { active: true }).catch(() => {});
        break;
      }

      // Phase 4: Free Bing searches until Desktop quota is satisfied
      if (rewards.isCompleted || rewards.remainingSearches <= 0) {
        break;
      }

      if (hasRunFreeSearchBatch && rewards.pointProgress <= previousPointProgress) {
        // Points did not advance (e.g. Bing search cooldown); avoid looping
        break;
      }
      previousPointProgress = rewards.pointProgress;

      const effectiveSettings = await resolveTopicPoolSettings(settings, rewards.remainingSearches);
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
        const pendingDaily = rewards.dailySet.items.filter((item) => item && !item.complete);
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
          if (dailyRes.stopped || stopRequested || tabClosedMidSession) return;
        }
      }

      if (settings.autoKeepEarning && rewards.keepEarning && Array.isArray(rewards.keepEarning.items)) {
        const pendingKeep = rewards.keepEarning.items.filter(
          (item) => item && !item.complete && item.points > 0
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
      }))
      .catch(() => sendResponse({
        isRunning,
        openedTabs,
        totalTabs,
        phase: sessionPhase,
        phaseLabel: sessionPhaseLabel,
      }));
    return true;
  }

  if (request.action === 'getRewardsStatus') {
    if (request.live === true) {
      if (isRunning) {
        getCachedRewardsStatusToday()
          .then((result) => sendResponse(result))
          .catch(() => sendResponse({ ok: false, reason: 'not_checked', error: 'Phiên đang chạy.' }));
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
