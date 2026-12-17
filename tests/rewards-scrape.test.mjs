import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function createRewardsHarness({
  fetchImpl,
  tabGetImpl,
  executeScriptImpl,
  tabsCreateImpl,
  tabsRemoveImpl,
} = {}) {
  const localStore = {};
  const sessionStore = {};
  const createdTabs = [];
  const removedTabIds = [];

  const mockChrome = {
    runtime: {
      id: 'test-extension-id',
      getManifest: () => ({ version: '1.4.2' }),
      getURL: (p) => `chrome-extension://test-extension-id/${p}`,
      onMessage: { addListener() {} },
      onInstalled: { addListener() {} },
      onStartup: { addListener() {} },
      sendMessage: () => Promise.resolve(),
    },
    storage: {
      local: {
        async get(keys) {
          if (Array.isArray(keys)) {
            const out = {};
            for (const k of keys) {
              if (k in localStore) out[k] = localStore[k];
            }
            return out;
          }
          if (typeof keys === 'string') {
            return keys in localStore ? { [keys]: localStore[keys] } : {};
          }
          return { ...localStore };
        },
        async set(obj) {
          Object.assign(localStore, obj);
        },
        async remove(keys) {
          for (const k of Array.isArray(keys) ? keys : [keys]) {
            delete localStore[k];
          }
        },
      },
      session: {
        async get() {
          return { ...sessionStore };
        },
        async set(obj) {
          Object.assign(sessionStore, obj);
        },
      },
    },
    action: {
      setBadgeText: async () => {},
      setBadgeBackgroundColor: async () => {},
    },
    tabs: {
      onUpdated: { addListener() {}, removeListener() {} },
      onRemoved: { addListener() {}, removeListener() {} },
      async get(tabId) {
        if (tabGetImpl) return tabGetImpl(tabId);
        return { id: tabId, status: 'complete', url: 'https://rewards.bing.com/earn' };
      },
      async create(opts) {
        const tab = tabsCreateImpl
          ? await tabsCreateImpl(opts)
          : { id: 101 + createdTabs.length, status: 'complete', url: opts.url };
        createdTabs.push(tab);
        return tab;
      },
      async update(tabId, opts) {
        return { id: tabId, status: 'complete', ...opts };
      },
      async remove(tabId) {
        removedTabIds.push(tabId);
        if (tabsRemoveImpl) return tabsRemoveImpl(tabId);
      },
    },
    scripting: {
      async executeScript(opts) {
        if (executeScriptImpl) return executeScriptImpl(opts);
        return [{ result: null }];
      },
    },
  };

  const defaultFetch = async (url) => {
    if (String(url).includes('topics.json')) {
      return { ok: true, json: async () => ({ default: ['test'] }) };
    }
    return { ok: false, status: 404, type: 'basic', url: String(url), text: async () => '' };
  };

  const sandbox = {
    console: { log() {}, warn() {}, error() {} },
    chrome: mockChrome,
    fetch: async (url, opts) => {
      if (String(url).includes('topics.json')) {
        return { ok: true, json: async () => ({ default: ['test'] }) };
      }
      return fetchImpl ? fetchImpl(url, opts) : defaultFetch(url, opts);
    },
    setTimeout,
    clearTimeout,
    AbortController,
    URL,
    Date,
    Math,
    JSON,
    Set,
    Map,
    Promise,
    Error,
    Number,
    String,
    Boolean,
    Array,
    Object,
    RegExp,
    navigator: { userAgent: 'Chrome/130.0.0.0' },
  };
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  sandbox.importScripts = (scriptName) => {
    const code = fs.readFileSync(path.join(ROOT_DIR, scriptName), 'utf8');
    vm.runInContext(code, sandbox, { filename: scriptName });
  };

  vm.createContext(sandbox);
  const bgCode = fs.readFileSync(path.join(ROOT_DIR, 'background.js'), 'utf8');
  vm.runInContext(bgCode, sandbox, { filename: 'background.js' });

  return { sandbox, localStore, createdTabs, removedTabIds };
}

test('parseEarnHtmlRsc parses pointsCounters split across two __next_f chunks without newline', () => {
  const { sandbox } = createRewardsHarness();
  const payload = JSON.stringify([
    '$',
    'div',
    null,
    { type: 'pointbreakdown', model: { pointsCounters: { pc: { progress: 15, max: 90 }, totalPoints: 25 } } },
  ]);
  const line = `1a:${payload}\n`;
  const splitAt = Math.floor(line.length / 2);
  const chunk1 = line.slice(0, splitAt);
  const chunk2 = line.slice(splitAt);
  const html = `<script>self.__next_f.push([1,${JSON.stringify(chunk1)}])</script>` +
    `<script>self.__next_f.push([1,${JSON.stringify(chunk2)}])</script>`;

  const parsed = sandbox.parseEarnHtmlRsc(html);
  assert.ok(parsed.desktop, 'expected desktop quota to be parsed across split RSC chunks');
  assert.equal(parsed.desktop.pointProgress, 15);
  assert.equal(parsed.desktop.pointProgressMax, 90);
});

test('scrapeRewardsDesktopFromTab falls back to DOM when direct fetch has dailySet only (pointProgressMax=0)', async () => {
  const today = new Date();
  const dateStr = `${today.getMonth() + 1}/${today.getDate()}/${today.getFullYear()}`;
  const dailyRsc = `1b:${JSON.stringify({
    title: 'Daily Poll',
    destination: 'https://www.bing.com/',
    offerId: 'DailySet_1',
    date: dateStr,
    isCompleted: false,
    points: 10,
  })}\n`;
  const earnHtml = `<script>self.__next_f.push([1,${JSON.stringify(dailyRsc)}])</script>`;

  let scriptCalls = 0;
  const { sandbox } = createRewardsHarness({
    fetchImpl: async (url) => {
      const s = String(url);
      if (s.includes('/earn')) {
        return { ok: true, status: 200, type: 'basic', url: s, text: async () => earnHtml };
      }
      if (s.includes('/api/getuserinfo')) {
        return { ok: true, status: 200, type: 'basic', url: s, text: async () => '' };
      }
      return { ok: false, status: 404, type: 'basic', url: s, text: async () => '' };
    },
    executeScriptImpl: async () => {
      scriptCalls++;
      return [{
        result: {
          ok: true,
          pointProgress: 12,
          pointProgressMax: 90,
          todayPoints: 22,
          dailySet: null,
          keepEarning: null,
          visualSearch: null,
          diag: { desktopSource: 'dom' },
        },
      }];
    },
  });

  const status = await sandbox.scrapeRewardsDesktopFromTab(101);
  assert.equal(scriptCalls, 1, 'must run DOM fallback when direct fetch lacks pointProgressMax');
  assert.equal(status.ok, true);
  assert.equal(status.pointProgress, 12);
  assert.equal(status.pointProgressMax, 90);
  assert.equal(status.remainingSearches, 26);
});

test('scrapeRewardsDesktopFromTab runs DOM fallback when tab is on rewards.bing.com despite 307 direct fetch', async () => {
  let scriptCalls = 0;
  const { sandbox } = createRewardsHarness({
    fetchImpl: async (url) => ({
      ok: false,
      status: 0,
      type: 'opaqueredirect',
      url: String(url),
      text: async () => '',
    }),
    tabGetImpl: async (tabId) => ({
      id: tabId,
      status: 'complete',
      url: 'https://rewards.bing.com/earn?ref=sso',
    }),
    executeScriptImpl: async () => {
      scriptCalls++;
      return [{
        result: {
          ok: true,
          pointProgress: 30,
          pointProgressMax: 90,
          todayPoints: 30,
          diag: { desktopSource: 'dom' },
        },
      }];
    },
  });

  const status = await sandbox.scrapeRewardsDesktopFromTab(102);
  assert.equal(scriptCalls, 1);
  assert.equal(status.ok, true);
  assert.equal(status.pointProgress, 30);
  assert.equal(status.pointProgressMax, 90);
  assert.equal(status.remainingSearches, 20);
});

test('scrapeRewardsDesktopFromTab retries DOM extraction on transient failure instead of aborting immediately', async () => {
  let scriptCalls = 0;
  const { sandbox } = createRewardsHarness({
    fetchImpl: async (url) => ({
      ok: true,
      status: 200,
      type: 'basic',
      url: String(url),
      text: async () => '<html><body>Loading shell</body></html>',
    }),
    executeScriptImpl: async () => {
      scriptCalls++;
      if (scriptCalls === 1) {
        return [{
          result: {
            ok: false,
            reason: 'not_logged_in',
            diag: { textLen: 120 },
          },
        }];
      }
      return [{
        result: {
          ok: true,
          pointProgress: 0,
          pointProgressMax: 90,
          todayPoints: 0,
          diag: { desktopSource: 'dom' },
        },
      }];
    },
  });

  const status = await sandbox.scrapeRewardsDesktopFromTab(103);
  assert.equal(scriptCalls, 2);
  assert.equal(status.ok, true);
  assert.equal(status.pointProgressMax, 90);
  assert.equal(status.remainingSearches, 30);
});

test('checkRewardsDesktopInBackgroundTab opens tab fallback when direct fetch lacks desktop quota', async () => {
  const today = new Date();
  const dateStr = `${today.getMonth() + 1}/${today.getDate()}/${today.getFullYear()}`;
  const dailyRsc = `1b:${JSON.stringify({
    title: 'Daily Poll',
    destination: 'https://www.bing.com/',
    offerId: 'DailySet_1',
    date: dateStr,
    isCompleted: false,
    points: 10,
  })}\n`;
  const earnHtml = `<script>self.__next_f.push([1,${JSON.stringify(dailyRsc)}])</script>`;

  const { sandbox, createdTabs, removedTabIds } = createRewardsHarness({
    fetchImpl: async (url) => {
      const s = String(url);
      if (s.includes('/earn')) {
        return { ok: true, status: 200, type: 'basic', url: s, text: async () => earnHtml };
      }
      return { ok: true, status: 200, type: 'basic', url: s, text: async () => '' };
    },
    executeScriptImpl: async () => [{
      result: {
        ok: true,
        pointProgress: 9,
        pointProgressMax: 90,
        diag: { desktopSource: 'dom' },
      },
    }],
  });

  const status = await sandbox.checkRewardsDesktopInBackgroundTab();
  assert.equal(createdTabs.length, 1);
  assert.equal(removedTabIds.length, 1);
  assert.equal(status.ok, true);
  assert.equal(status.pointProgress, 9);
  assert.equal(status.pointProgressMax, 90);
});

test('extractRewardsFromEarnPage matches combinedSearch label while ignoring Mobile Bing search', async () => {
  const { sandbox } = createRewardsHarness();
  const fnSource = sandbox.extractRewardsFromEarnPage.toString();

  async function runWithBodyText(bodyText) {
    const mockDom = {
      location: { hostname: 'rewards.bing.com', pathname: '/earn' },
      document: {
        body: { innerText: bodyText, textContent: bodyText },
        querySelector: () => null,
        querySelectorAll: () => [],
        dispatchEvent: () => {},
      },
      window: { getComputedStyle: () => ({ display: 'block', visibility: 'visible' }) },
      KeyboardEvent: function KeyboardEvent() {},
      setTimeout,
    };
    vm.createContext(mockDom);
    return vm.runInContext(`(${fnSource})()`, mockDom);
  }

  const combined = await runWithBodyText("Points breakdown Today's points 45 Bing search 18 / 90");
  assert.equal(combined.ok, true);
  assert.equal(combined.pointProgress, 18);
  assert.equal(combined.pointProgressMax, 90);

  const mobileOnly = await runWithBodyText("Points breakdown Today's points 20 Mobile Bing search 20 / 60");
  assert.equal(mobileOnly.ok, false);

  const streakTextOnly = await runWithBodyText("Bing search streak Day 5/7 Searches: 0/1");
  assert.equal(streakTextOnly.ok, false, 'must not mistake Bing search streak Day 5/7 for desktop quota');

  const viCombinedZero = await runWithBodyText("Phân tích điểm Điểm hôm nay 30 Tìm kiếm Bing 0/0");
  assert.equal(viCombinedZero.ok, true);
  assert.equal(viCombinedZero.pointProgress, 0);
  assert.equal(viCombinedZero.pointProgressMax, 0);

  const viDesktop = await runWithBodyText("Phân tích điểm Điểm hôm nay 30 Tìm kiếm trên Bing trên máy tính 15/90");
  assert.equal(viDesktop.ok, true);
  assert.equal(viDesktop.pointProgress, 15);
  assert.equal(viDesktop.pointProgressMax, 90);
});

test('scrapeRewardsDesktopFromTab returns immediately when RSC explicitly reports pc.max === 0', async () => {
  const payload = JSON.stringify([
    '$',
    '$L93',
    null,
    {
      type: 'pointbreakdown',
      model: {
        pointsCounters: {
          dailyOffer: 30,
          pc: { max: 0, progress: 0, originalMax: 0 },
          totalPoints: 30,
          boostActivated: false,
        },
      },
    },
  ]);
  const earnHtml = `<script>self.__next_f.push([1,${JSON.stringify(`7f:${payload}\n`)}])</script>`;

  let scriptCalls = 0;
  const { sandbox } = createRewardsHarness({
    fetchImpl: async (url) => {
      const s = String(url);
      if (s.includes('/earn')) {
        return { ok: true, status: 200, type: 'basic', url: s, text: async () => earnHtml };
      }
      return { ok: false, status: 401, type: 'basic', url: s, text: async () => '' };
    },
    executeScriptImpl: async () => {
      scriptCalls++;
      return [{ result: null }];
    },
  });

  const startedAt = Date.now();
  const status = await sandbox.scrapeRewardsDesktopFromTab(104);
  const elapsedMs = Date.now() - startedAt;

  assert.equal(scriptCalls, 0, 'should not hang or run DOM fallback when pc 0/0 is explicitly confirmed');
  assert.ok(elapsedMs < 1000, `expected fast return, took ${elapsedMs}ms`);
  assert.equal(status.ok, true);
  assert.equal(status.pointProgress, 0);
  assert.equal(status.pointProgressMax, 0);
  assert.equal(status.diag.desktopKnown, true);
});

test('parseEarnHtmlRsc extracts searchStreak and known-empty keepEarning when activityCards have 0 points', () => {
  const { sandbox } = createRewardsHarness();
  const pbPayload = JSON.stringify([
    '$',
    '$L93',
    null,
    {
      type: 'pointbreakdown',
      model: {
        pointsCounters: {
          dailyOffer: 30,
          pc: { max: 0, progress: 0, originalMax: 0 },
          totalPoints: 30,
        },
      },
    },
  ]);
  const streakPayload = JSON.stringify([
    '$',
    '$L94',
    null,
    {
      type: 'streak',
      model: {
        streak: {
          partner: 'bing',
          activitiesCompleted: 0,
          activitiesTotal: 1,
          completedDays: 4,
          currentDay: 4,
          totalDays: 7,
          dailyPoints: [3, 3, 3, 3, 3, 3, 100],
          destinationUrl: 'https://www.bing.com/?form=ML2PCO',
          isCurrentDayCompleted: false,
          isEnabled: true,
        },
      },
    },
  ]);
  const cardsPayload = JSON.stringify({
    activityCards: [
      {
        title: 'True friends use Bing together',
        destination: 'https://rewards.bing.com/referandearn/',
        points: 0,
        isCompleted: false,
      },
    ],
  });
  const earnHtml =
    `<script>self.__next_f.push([1,${JSON.stringify(`7f:${pbPayload}\n`)}])</script>` +
    `<script>self.__next_f.push([1,${JSON.stringify(`80:${streakPayload}\n`)}])</script>` +
    `<script>self.__next_f.push([1,${JSON.stringify(`81:${cardsPayload}\n`)}])</script>`;

  const parsed = sandbox.parseEarnHtmlRsc(earnHtml);
  assert.ok(parsed.searchStreak, 'expected Bing searchStreak to be extracted');
  assert.equal(parsed.searchStreak.completed, 0);
  assert.equal(parsed.searchStreak.total, 1);
  assert.equal(parsed.searchStreak.completedDays, 4);
  assert.equal(parsed.searchStreak.totalDays, 7);
  assert.equal(parsed.searchStreak.todayPoints, 3);
  assert.equal(parsed.searchStreak.bonusPoints, 100);
  assert.equal(parsed.searchStreak.destinationUrl, 'https://www.bing.com/?form=ML2PCO');

  assert.ok(parsed.keepEarning, 'expected keepEarning to be present as 0/0 when activityCards exist with 0-pt cards');
  assert.equal(parsed.keepEarning.known, true);
  assert.equal(parsed.keepEarning.total, 0);
  assert.equal(parsed.keepEarning.totalPoints, 0);
});

test('extractRewardsFromEarnPage reads Vietnamese searchStreak and 0/0 keepEarning from DOM', async () => {
  const { sandbox } = createRewardsHarness();
  const fnSource = sandbox.extractRewardsFromEarnPage.toString();

  const makeEl = (text, tag = 'div') => ({
    tagName: tag.toUpperCase(),
    textContent: text,
    innerText: text,
    disabled: false,
    parentElement: null,
    getAttribute: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    getBoundingClientRect: () => ({ width: 120, height: 40 }),
  });

  const pbBtn = makeEl('Điểm hôm nay 30 Phân tích điểm', 'button');
  const streakBtn = makeEl(
    'Chuỗi tìm kiếm Bing Đã hoàn thành ngày 4 trong tổng số 7 ngày liên tiếp. Hoàn thành ngày tiếp theo để nhận 3 điểm. +3 100 Ngày 5/7 Tìm kiếm: 0/1',
    'button'
  );
  const keHeading = makeEl('Tiếp tục kiếm điểm', 'h2');
  const keParent = makeEl('Tiếp tục kiếm điểm 0/0', 'div');
  keHeading.parentElement = keParent;

  const mockDom = {
    location: { hostname: 'rewards.bing.com', pathname: '/earn' },
    document: {
      body: {
        innerText: 'Phân tích điểm Điểm hôm nay 30 Tìm kiếm Bing 0/0 Tiếp tục kiếm điểm 0/0',
        textContent: 'Phân tích điểm Điểm hôm nay 30 Tìm kiếm Bing 0/0 Tiếp tục kiếm điểm 0/0',
      },
      querySelector: () => null,
      querySelectorAll: (sel) => {
        if (sel === 'h1, h2, h3, h4') return [keHeading];
        if (sel.includes('button')) return [pbBtn, streakBtn];
        return [];
      },
      dispatchEvent: () => {},
    },
    window: { getComputedStyle: () => ({ display: 'block', visibility: 'visible' }) },
    KeyboardEvent: function KeyboardEvent() {},
    setTimeout,
  };
  vm.createContext(mockDom);
  const res = await vm.runInContext(`(${fnSource})()`, mockDom);

  assert.equal(res.ok, true);
  assert.ok(res.keepEarning && res.keepEarning.known === true);
  assert.equal(res.keepEarning.total, 0);
  assert.ok(res.searchStreak && res.searchStreak.available === true);
  assert.equal(res.searchStreak.completed, 0);
  assert.equal(res.searchStreak.total, 1);
  assert.equal(res.searchStreak.todayPoints, 3);
  assert.equal(res.searchStreak.totalDays, 7);
});

test('runAutoDesktopSession executes 1 Bing search when pc.max === 0 and searchStreak is 0/1', async () => {
  let streakDone = false;
  const updatedUrls = [];
  let tabUrl = 'https://rewards.bing.com/earn';

  const makeEarnHtml = (done) => {
    const pbPayload = JSON.stringify([
      '$',
      '$L93',
      null,
      { type: 'pointbreakdown', model: { pointsCounters: { dailyOffer: 30, pc: { max: 0, progress: 0 }, totalPoints: 30 } } },
    ]);
    const streakPayload = JSON.stringify([
      '$',
      '$L94',
      null,
      {
        type: 'streak',
        model: {
          streak: {
            partner: 'bing',
            activitiesCompleted: done ? 1 : 0,
            activitiesTotal: 1,
            completedDays: done ? 5 : 4,
            currentDay: 4,
            totalDays: 7,
            dailyPoints: [3, 3, 3, 3, 3, 3, 100],
            destinationUrl: 'https://www.bing.com/?form=ML2PCO',
            isCurrentDayCompleted: done,
            isEnabled: true,
          },
        },
      },
    ]);
    return `<script>self.__next_f.push([1,${JSON.stringify(`7f:${pbPayload}\n80:${streakPayload}\n`)}])</script>`;
  };

  const { sandbox } = createRewardsHarness({
    fetchImpl: async (url) => {
      const s = String(url);
      if (s.includes('/earn')) {
        return { ok: true, status: 200, type: 'basic', url: s, text: async () => makeEarnHtml(streakDone) };
      }
      return { ok: false, status: 401, type: 'basic', url: s, text: async () => '' };
    },
    tabGetImpl: async (tabId) => ({ id: tabId, status: 'complete', url: tabUrl }),
  });

  const origUpdate = sandbox.chrome.tabs.update;
  sandbox.chrome.tabs.update = async (tabId, opts) => {
    if (opts && opts.url) {
      tabUrl = opts.url;
      updatedUrls.push(opts.url);
      if (opts.url.includes('bing.com/search')) {
        streakDone = true;
      }
    }
    return origUpdate(tabId, opts);
  };

  const executedTopics = [];
  await sandbox.runAutoDesktopSession(
    {
      runInBackground: true,
      autoCloseTab: true,
      antiDetectionEnabled: false,
      delayMode: 'immediate',
      fixedDelaySeconds: 1,
      prioritizeDailySet: false,
      autoKeepEarning: false,
      autoVisualSearch: false,
      topicSource: 'local',
      selectedTopics: ['default'],
      useTrendingPool: false,
      allowDynamicExpansion: false,
    },
    {},
    executedTopics,
    new AbortController().signal
  );

  assert.equal(executedTopics.length, 1, 'must run 1 Bing search to complete searchStreak 0/1');
  assert.ok(updatedUrls.some((u) => u.includes('bing.com/search?q=')), 'must navigate to Bing search URL');
});
