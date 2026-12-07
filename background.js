const ALLOWED_DELAY_MODES = new Set(['immediate', 'fixed', 'random']);
const MIN_TABS = 1;
const MAX_TABS = 100;
const MIN_FIXED_DELAY = 1;
const MAX_FIXED_DELAY = 25;
const RANDOM_DELAY_MIN_MS = 5000;
const RANDOM_DELAY_MAX_MS = 20000;
const IMMEDIATE_LOAD_TIMEOUT_MS = 12000;
const SESSION_STATE_KEY = 'sessionState';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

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
 * Waits for the newly created tab to finish its initial load unless already complete or aborted.
 * @param {number} tabId - Created tab ID.
 * @param {string|undefined} initialStatus - Status returned from chrome.tabs.create.
 * @param {number} timeoutMs - Fallback timeout in milliseconds.
 * @param {AbortSignal} [signal] - Optional abort signal.
 */
async function waitForInitialTabLoad(tabId, initialStatus, timeoutMs, signal) {
  if (initialStatus === 'complete' || (signal && signal.aborted)) return;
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

chrome.tabs.onRemoved.addListener((closedTabId) => {
  if (isRunning && activeTabId !== null && closedTabId === activeTabId) {
    tabClosedMidSession = true;
    activeTabId = null;
    if (activeAbortController) {
      activeAbortController.abort('tab_closed');
    }
  }
});

/**
 * Fetches and sanitizes settings from chrome.storage.local with safe defaults.
 * @returns {Promise<object>} Sanitized settings object.
 */
async function getSettings() {
  const defaults = {
    tabsToOpen: 1,
    delayMode: 'immediate',
    fixedDelaySeconds: 5,
    customTopics: [],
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
  const customTopics = Array.isArray(raw.customTopics)
    ? raw.customTopics.map((t) => (typeof t === 'string' ? t.trim() : String(t ?? '').trim())).filter(Boolean)
    : [];

  return { tabsToOpen, delayMode, fixedDelaySeconds, customTopics };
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

  const { delayMode, fixedDelaySeconds } = settings;
  const firstTopic = selectedTopics[0];
  const firstUrl = buildBingUrl(firstTopic);

  let createdTab;
  try {
    createdTab = await chrome.tabs.create({ url: firstUrl, active: true });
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
          await waitForInitialTabLoad(tabId, createdTab.status, IMMEDIATE_LOAD_TIMEOUT_MS, signal);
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

      if (delayMode === 'immediate' && i < selectedTopics.length - 1) {
        pendingLoadWaiter = createTabLoadWaiter(tabId, IMMEDIATE_LOAD_TIMEOUT_MS, signal);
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
  } finally {
    if (pendingLoadWaiter) {
      pendingLoadWaiter.cancel();
      pendingLoadWaiter = null;
    }
  }
}

/**
 * Main orchestrator function to start the search process.
 */
const openTabs = async () => {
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
    const settings = await getSettings();

    try {
      await ensureTopicsLoaded();
    } catch (error) {
      // Allow customTopics to work even if built-in topics.json fails to load
      console.error('Error loading topics:', error);
    }

    const storageData = await chrome.storage.local.get(['seenTopics', 'runLogs']);
    const selection = selectSearchTopics(settings, topics || {}, storageData.seenTopics);
    rotated = selection.rotated;
    const selectedTopics = selection.selectedTopics;

    if (selectedTopics.length === 0) {
      console.error('No topics available to search.');
      return;
    }

    totalTabs = selectedTopics.length;
    openedTabs = 0;
    await chrome.action.setBadgeBackgroundColor({ color: '#0078D4' }).catch(() => {});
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
});

if (chrome.runtime.onStartup) {
  chrome.runtime.onStartup.addListener(() => {
    reconcileSessionState().catch(() => {});
  });
}

reconcileSessionState().catch(() => {});
ensureTopicsLoaded().catch((error) => {
  console.error('Error preloading topics:', error);
});
console.log('Background script initialized.');
