import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as PackageHelper from '../scripts/package-extension.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);
const UpdateUtils = require(path.join(ROOT_DIR, 'update-utils.js'));

test('parseSemverParts and compareVersions handle standard and edge-case versions', () => {
  assert.deepEqual(UpdateUtils.parseSemverParts('1.4.0'), [1, 4, 0]);
  assert.deepEqual(UpdateUtils.parseSemverParts('v1.4.1'), [1, 4, 1]);
  assert.equal(UpdateUtils.parseSemverParts('invalid'), null);
  assert.equal(UpdateUtils.parseSemverParts('1.4.0;alert(1)'), null);

  assert.equal(UpdateUtils.compareVersions('1.4.1', '1.4.0'), 1);
  assert.equal(UpdateUtils.compareVersions('1.5', '1.4.9'), 1);
  assert.equal(UpdateUtils.compareVersions('v2.0.0', '1.9.9'), 1);
  assert.equal(UpdateUtils.compareVersions('1.4', '1.4.0'), 0);
  assert.equal(UpdateUtils.compareVersions('1.3.9', '1.4.0'), -1);
  assert.equal(UpdateUtils.compareVersions('not-a-version', '1.4.0'), 0);
});

test('sanitizeGitHubReleaseUrl restricts links strictly to duyaivy/Rewards_Helper HTTPS URLs', () => {
  const validDownload = 'https://github.com/duyaivy/Rewards_Helper/releases/download/v1.4.1/Rewards_Helper-v1.4.1.zip';
  assert.equal(UpdateUtils.sanitizeGitHubReleaseUrl(validDownload), validDownload);

  assert.equal(
    UpdateUtils.sanitizeGitHubReleaseUrl('javascript:alert(1)'),
    UpdateUtils.UPDATE_RELEASES_URL
  );
  assert.equal(
    UpdateUtils.sanitizeGitHubReleaseUrl('http://github.com/duyaivy/Rewards_Helper/releases'),
    UpdateUtils.UPDATE_RELEASES_URL
  );
  assert.equal(
    UpdateUtils.sanitizeGitHubReleaseUrl('https://evil.example.com/Rewards_Helper.zip'),
    UpdateUtils.UPDATE_RELEASES_URL
  );
  assert.equal(
    UpdateUtils.sanitizeGitHubReleaseUrl('https://github.com/someone-else/Rewards_Helper/releases'),
    UpdateUtils.UPDATE_RELEASES_URL
  );
});

test('normalizeUpdateManifest and applyDismissState normalize payloads and respect critical flag', () => {
  const normalized = UpdateUtils.normalizeUpdateManifest(
    {
      version: 'v1.4.1',
      downloadUrl: 'https://github.com/duyaivy/Rewards_Helper/releases/download/v1.4.1/Rewards_Helper-v1.4.1.zip',
      releaseUrl: 'https://github.com/duyaivy/Rewards_Helper/releases/tag/v1.4.1',
      publishedAt: '2026-12-11',
      critical: false,
      notes: ['Fix Bing selector', '', 'Note 2', 'Note 3', 'Note 4', 'Note 5', 'Note 6', 'Note 7'],
    },
    '1.4.0',
    123456
  );

  assert.equal(normalized.ok, true);
  assert.equal(normalized.hasUpdate, true);
  assert.equal(normalized.latestVersion, '1.4.1');
  assert.equal(normalized.notes.length, 6);
  assert.equal(normalized.checkedAt, 123456);

  const dismissedSame = UpdateUtils.applyDismissState(normalized, '1.4.1');
  assert.equal(dismissedSame.isDismissed, true);

  const dismissedOlder = UpdateUtils.applyDismissState(normalized, '1.4.0');
  assert.equal(dismissedOlder.isDismissed, false);

  const criticalUpdate = UpdateUtils.applyDismissState(
    { ...normalized, critical: true },
    '1.4.1'
  );
  assert.equal(criticalUpdate.isDismissed, false);

  const invalid = UpdateUtils.normalizeUpdateManifest({ version: 'bad' }, '1.4.0');
  assert.equal(invalid.ok, false);
  assert.equal(invalid.hasUpdate, false);
});

function createBackgroundHarness({ installedVersion = '1.4.0', fetchImpl }) {
  const localStore = {};
  const sessionStore = {};
  const listeners = [];
  const installedListeners = [];

  const mockChrome = {
    runtime: {
      id: 'test-extension-id',
      getManifest: () => ({ version: installedVersion }),
      getURL: (p) => `chrome-extension://test-extension-id/${p}`,
      onMessage: {
        addListener(fn) {
          listeners.push(fn);
        },
      },
      onInstalled: {
        addListener(fn) {
          installedListeners.push(fn);
        },
      },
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
    },
    scripting: {},
  };

  const sandbox = {
    console: { log() {}, warn() {}, error() {} },
    chrome: mockChrome,
    fetch: fetchImpl,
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

  function dispatchMessage(request, sender = { id: 'test-extension-id' }) {
    return new Promise((resolve, reject) => {
      let responded = false;
      const timer = setTimeout(() => {
        if (!responded) reject(new Error('Message handler timed out'));
      }, 2000);
      for (const listener of listeners) {
        const keepOpen = listener(request, sender, (res) => {
          responded = true;
          clearTimeout(timer);
          resolve(res);
        });
        if (keepOpen === true) return;
      }
      clearTimeout(timer);
      if (!responded) resolve(undefined);
    });
  }

  return {
    dispatchMessage,
    localStore,
    setInstalledVersion(v) {
      installedVersion = v;
    },
    fireInstalled() {
      for (const fn of installedListeners) fn({ reason: 'update' });
    },
  };
}

test('background.js handles checkForUpdate caching, force refresh, cache invalidation, and dismissUpdate', async () => {
  let fetchCount = 0;
  let remotePayload = {
    version: '1.4.1',
    downloadUrl: 'https://github.com/duyaivy/Rewards_Helper/releases/download/v1.4.1/Rewards_Helper-v1.4.1.zip',
    releaseUrl: 'https://github.com/duyaivy/Rewards_Helper/releases/tag/v1.4.1',
    publishedAt: '2026-12-11',
    critical: false,
    notes: ['Sửa lỗi selector mới'],
  };

  const harness = createBackgroundHarness({
    installedVersion: '1.4.0',
    fetchImpl: async (url) => {
      if (String(url).includes('topics.json')) {
        return { ok: true, json: async () => ({ default: ['test'] }) };
      }
      fetchCount += 1;
      return {
        ok: true,
        status: 200,
        json: async () => remotePayload,
      };
    },
  });

  // 1. Unauthorized sender should be ignored
  const ignored = await harness.dispatchMessage({ action: 'checkForUpdate' }, { id: 'other-ext' });
  assert.equal(ignored, undefined);
  assert.equal(fetchCount, 0);

  // 2. First passive check fetches from remote
  const first = await harness.dispatchMessage({ action: 'checkForUpdate', force: false });
  assert.equal(first.ok, true);
  assert.equal(first.hasUpdate, true);
  assert.equal(first.latestVersion, '1.4.1');
  assert.equal(first.fromCache, false);
  assert.equal(first.isDismissed, false);
  assert.equal(fetchCount, 1);

  // 3. Second passive check within TTL uses cache
  const second = await harness.dispatchMessage({ action: 'checkForUpdate', force: false });
  assert.equal(second.fromCache, true);
  assert.equal(second.hasUpdate, true);
  assert.equal(fetchCount, 1);

  // 4. Dismissing version 1.4.1 marks isDismissed = true
  const dismissRes = await harness.dispatchMessage({ action: 'dismissUpdate', version: '1.4.1' });
  assert.equal(dismissRes.success, true);
  const afterDismiss = await harness.dispatchMessage({ action: 'checkForUpdate', force: false });
  assert.equal(afterDismiss.isDismissed, true);

  // 5. Force refresh hits network again; critical update overrides dismiss
  remotePayload = { ...remotePayload, critical: true };
  const forced = await harness.dispatchMessage({ action: 'checkForUpdate', force: true });
  assert.equal(forced.fromCache, false);
  assert.equal(forced.critical, true);
  assert.equal(forced.isDismissed, false);
  assert.equal(fetchCount, 2);

  // 6. When user upgrades installed version to 1.4.1, stale 1.4.0 cache invalidates automatically
  harness.setInstalledVersion('1.4.1');
  const afterUpgrade = await harness.dispatchMessage({ action: 'checkForUpdate', force: false });
  assert.equal(afterUpgrade.fromCache, false);
  assert.equal(afterUpgrade.currentVersion, '1.4.1');
  assert.equal(afterUpgrade.hasUpdate, false);
  assert.equal(fetchCount, 3);
});

test('background.js handles remote fetch errors gracefully without throwing', async () => {
  const harness = createBackgroundHarness({
    installedVersion: '1.4.0',
    fetchImpl: async (url) => {
      if (String(url).includes('topics.json')) {
        return { ok: true, json: async () => ({ default: [] }) };
      }
      throw new Error('Network down');
    },
  });

  const res = await harness.dispatchMessage({ action: 'checkForUpdate', force: true });
  assert.equal(res.ok, false);
  assert.equal(res.hasUpdate, false);
  assert.equal(res.currentVersion, '1.4.0');
  assert.match(res.error, /Không thể kiểm tra/);
});

test('popup and options HTML contain all DOM IDs referenced by update UI code', () => {
  const popupHtml = fs.readFileSync(path.join(ROOT_DIR, 'popup.html'), 'utf8');
  for (const id of [
    'headerVersion',
    'updateBanner',
    'updateBannerTitle',
    'updateBannerSub',
    'updateDownloadBtn',
    'updateOpenExtensionsBtn',
    'updateDetailBtn',
    'updateDismissBtn',
  ]) {
    assert.ok(popupHtml.includes(`id="${id}"`), `popup.html missing id="${id}"`);
  }

  const optionsHtml = fs.readFileSync(path.join(ROOT_DIR, 'options.html'), 'utf8');
  for (const id of [
    'aboutUpdateBadge',
    'updateStatusBox',
    'updateStatusTitle',
    'updateStatusDesc',
    'checkUpdateBtn',
    'updateNotesList',
    'updateActionRow',
    'optionsDownloadUpdateBtn',
    'optionsOpenExtensionsBtn',
    'optionsOpenReleaseBtn',
    'updateHowToHint',
  ]) {
    assert.ok(optionsHtml.includes(`id="${id}"`), `options.html missing id="${id}"`);
  }
});

test('manifest.json, version.json, and package-extension.mjs produce a clean flat-root zip', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'manifest.json'), 'utf8'));
  const versionJson = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'version.json'), 'utf8'));
  assert.equal(manifest.version, versionJson.version);
  assert.ok(
    manifest.host_permissions.includes('https://raw.githubusercontent.com/duyaivy/Rewards_Helper/*'),
    'manifest.json must allow raw.githubusercontent.com/duyaivy/Rewards_Helper/*'
  );

  const meta = PackageHelper.validateReleaseMetadata(`v${manifest.version}`);
  assert.equal(meta.version, manifest.version);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rh-pack-'));
  try {
    const zipPath = path.join(tmpDir, `Rewards_Helper-v${meta.version}.zip`);
    PackageHelper.buildZip(zipPath);
    assert.ok(fs.existsSync(zipPath), 'zip file should exist');

    const listed = execFileSync(
      'python3',
      ['-I', '-c', 'import sys, zipfile; print("\\n".join(zipfile.ZipFile(sys.argv[1]).namelist()))', zipPath],
      { encoding: 'utf8' }
    )
      .trim()
      .split('\n');

    assert.ok(listed.includes('manifest.json'), 'zip root must contain manifest.json');
    assert.ok(listed.includes('update-utils.js'), 'zip root must contain update-utils.js');
    assert.ok(listed.includes('background.js'), 'zip root must contain background.js');
    assert.ok(listed.includes('update.bat'), 'zip root must contain update.bat');
    assert.ok(listed.includes('update.command'), 'zip root must contain update.command');
    assert.ok(listed.some((entry) => entry.startsWith('icons/')), 'zip must contain icons/');
    assert.ok(!listed.some((entry) => entry.startsWith('tests/')), 'zip must exclude tests/');
    assert.ok(!listed.some((entry) => entry.startsWith('scripts/')), 'zip must exclude scripts/');
    assert.ok(!listed.some((entry) => entry.startsWith('.git/')), 'zip must exclude .git/');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('package-extension.mjs fails loudly when tag mismatches manifest.json', () => {
  assert.throws(
    () => PackageHelper.validateReleaseMetadata('v9.9.9'),
    /Tag mismatch/
  );
});

function createDomStub(ids) {
  const elements = new Map();
  function makeClassList(el) {
    const set = new Set();
    return {
      add: (...cls) => cls.forEach((c) => set.add(c)),
      remove: (...cls) => cls.forEach((c) => set.delete(c)),
      toggle: (c, force) => {
        if (force === undefined) {
          if (set.has(c)) set.delete(c);
          else set.add(c);
        } else if (force) {
          set.add(c);
        } else {
          set.delete(c);
        }
      },
      contains: (c) => set.has(c),
    };
  }
  function makeEl(id = '') {
    const listeners = {};
    const el = {
      id,
      tagName: 'DIV',
      value: '',
      checked: false,
      disabled: false,
      textContent: '',
      placeholder: '',
      style: {},
      children: [],
      attributes: {},
      listeners,
      classList: null,
      get firstChild() {
        return el.children[0] || null;
      },
      appendChild(child) {
        el.children.push(child);
        return child;
      },
      removeChild(child) {
        el.children = el.children.filter((c) => c !== child);
        return child;
      },
      addEventListener(type, fn) {
        if (!listeners[type]) listeners[type] = [];
        listeners[type].push(fn);
      },
      dispatch(type, event = {}) {
        for (const fn of listeners[type] || []) {
          fn({ target: el, preventDefault() {}, ...event });
        }
      },
      getAttribute(k) {
        return el.attributes[k] ?? null;
      },
      setAttribute(k, v) {
        el.attributes[k] = v;
      },
      scrollIntoView() {},
    };
    el.classList = makeClassList(el);
    return el;
  }
  for (const id of ids) {
    elements.set(id, makeEl(id));
  }
  const docListeners = {};
  const document = {
    getElementById: (id) => elements.get(id) || null,
    querySelector: (sel) => {
      if (sel === '#sidebar-nav a[data-section="about"]') return elements.get('navAboutLink') || null;
      if (sel === '#runLogsTable tbody') return elements.get('runLogsTbody') || null;
      return null;
    },
    querySelectorAll: () => [],
    createElement: (tag) => {
      const el = makeEl();
      el.tagName = tag.toUpperCase();
      return el;
    },
    addEventListener: (type, fn) => {
      if (!docListeners[type]) docListeners[type] = [];
      docListeners[type].push(fn);
    },
  };
  return {
    elements,
    document,
    fireDomReady: () => {
      for (const fn of docListeners.DOMContentLoaded || []) fn();
    },
  };
}

test('popup.js renders update banner, handles download/detail/dismiss, and respects critical flag', async () => {
  const dom = createDomStub([
    'startBtn', 'stopBtn', 'optionsBtn', 'headerVersion', 'statusDisplay', 'modeHintText',
    'progressWrap', 'progressBar', 'progressText', 'rewardsScore', 'rewardsRemainBadge',
    'rewardsInfo', 'rewardsProgressWrap', 'rewardsProgressBar', 'refreshRewardsBtn',
    'openRewardsBtn', 'dailySetBadge', 'dailySetInfo', 'dailySetList',
    'keepEarningBadge', 'keepEarningInfo', 'visualSearchBadge', 'visualSearchInfo',
    'edgeManualCard', 'edgeManualDesc', 'edgeOpenEarnBtn', 'popupEdgeSettingsHint',
    'popupNotice', 'popupTabsToOpen', 'popupManualCountWrap', 'popupFixedDelayWrap',
    'popupFixedDelaySeconds', 'popupAntiDetectionEnabled', 'popupStealthLevelWrap',
    'popupStealthDetailLink', 'popupPrioritizeDailySet', 'popupAutoKeepEarning',
    'popupAutoVisualSearch', 'popupUseTrendingTopics', 'popupRunInBackground',
    'popupAutoCloseTab', 'popupSaveSettingsBtn', 'popupRefreshTrendingBtn',
    'popupTrendingBadge', 'popupTrendingList', 'popupCustomTopicsArea',
    'popupCustomCount', 'popupSaveTopicsBtn', 'popupLoadMockBtn',
    'updateBanner', 'updateBannerTitle', 'updateBannerSub',
    'updateDownloadBtn', 'updateOpenExtensionsBtn', 'updateDetailBtn', 'updateDismissBtn',
  ]);

  const openedTabs = [];
  const sentMessages = [];
  let updateResponse = {
    ok: true,
    hasUpdate: true,
    currentVersion: '1.4.0',
    latestVersion: '1.4.2',
    critical: false,
    notes: ['Fix quan trọng <script>alert(1)</script>'],
    downloadUrl: 'https://github.com/duyaivy/Rewards_Helper/releases/download/v1.4.2/Rewards_Helper-v1.4.2.zip',
    releaseUrl: 'https://github.com/duyaivy/Rewards_Helper/releases/tag/v1.4.2',
    isDismissed: false,
  };

  const sandbox = {
    console: { log() {}, warn() {}, error() {} },
    document: dom.document,
    navigator: { userAgent: 'Chrome/130.0.0.0' },
    RewardsUpdateUtils: UpdateUtils,
    setTimeout,
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    window: { addEventListener() {}, close() {} },
    chrome: {
      storage: {
        local: {
          get: (_keys, cb) => cb({}),
          set: (_data, cb) => cb && cb(),
        },
      },
      tabs: {
        create: (opts) => openedTabs.push(opts),
      },
      runtime: {
        lastError: null,
        id: 'abcdefghijklmnopabcdefghijklmnop',
        getManifest: () => ({ version: '1.4.2' }),
        getURL: (p) => `chrome-extension://id/${p}`,
        onMessage: { addListener() {} },
        openOptionsPage() {},
        sendMessage: (msg, cb) => {
          sentMessages.push(msg);
          if (msg.action === 'checkForUpdate' && cb) cb(updateResponse);
          else if (cb) cb({});
        },
      },
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'popup.js'), 'utf8'), sandbox);
  dom.fireDomReady();
  await new Promise((r) => setTimeout(r, 20));

  const banner = dom.elements.get('updateBanner');
  assert.equal(dom.elements.get('headerVersion').textContent, 'by duyaivy · v1.4.2');
  assert.equal(banner.style.display, 'flex');
  assert.equal(dom.elements.get('updateBannerTitle').textContent, 'Có bản mới v1.4.2');
  assert.equal(dom.elements.get('updateBannerSub').textContent, 'Fix quan trọng <script>alert(1)</script>');
  assert.equal(dom.elements.get('updateDismissBtn').style.display, 'inline-block');

  dom.elements.get('updateDownloadBtn').dispatch('click');
  assert.equal(openedTabs[0].url, updateResponse.downloadUrl);

  dom.elements.get('updateOpenExtensionsBtn').dispatch('click');
  assert.equal(openedTabs[1].url, 'chrome://extensions/?id=abcdefghijklmnopabcdefghijklmnop');

  dom.elements.get('updateDetailBtn').dispatch('click');
  assert.equal(openedTabs[2].url, 'chrome-extension://id/options.html#about');

  dom.elements.get('updateDismissBtn').dispatch('click');
  assert.equal(banner.style.display, 'none');
  assert.ok(sentMessages.some((m) => m.action === 'dismissUpdate' && m.version === '1.4.2'));
});

test('options.js handles #about hash navigation and renders update notes safely', async () => {
  const dom = createDomStub([
    'customTopicsFile', 'save', 'status', 'manualCountSetting', 'tabsToOpen',
    'fixedDelaySetting', 'fixedDelaySeconds', 'prioritizeDailySet', 'autoKeepEarning',
    'autoVisualSearch', 'runInBackground', 'autoCloseTab', 'antiDetectionEnabled',
    'stealthSettingsPanel', 'stealthDetailTitle', 'stealthDetailSummary', 'stealthDetailList',
    'humanTyping', 'humanScroll', 'humanClickResult', 'humanMicroBreaks', 'naturalizeQueries',
    'useTrendingTopics', 'trendingCountBadge', 'trendingUpdatedAt', 'refreshTrendingBtn',
    'copyTrendingBtn', 'trendingPreviewList', 'customTopicsArea', 'customTopicsCount',
    'saveCustomTopics', 'loadMockTopics', 'sidebar-nav', 'signature', 'version-display',
    'runLogsTbody', 'clearLogs', 'resetSeen', 'edgeManualBanner', 'optionsOpenEarnBtn',
    'aboutUpdateBadge', 'updateStatusBox', 'updateStatusTitle', 'updateStatusDesc',
    'checkUpdateBtn', 'updateNotesList', 'updateActionRow', 'optionsDownloadUpdateBtn',
    'optionsOpenExtensionsBtn', 'optionsOpenReleaseBtn', 'updateHowToHint', 'navAboutLink',
  ]);
  dom.elements.get('navAboutLink').setAttribute('data-section', 'about');

  const openedTabs = [];
  const sandbox = {
    console: { log() {}, warn() {}, error() {} },
    document: dom.document,
    navigator: { userAgent: 'Chrome/130.0.0.0' },
    RewardsUpdateUtils: UpdateUtils,
    window: { location: { hash: '#about' } },
    requestAnimationFrame: (fn) => fn(),
    FileReader: function FileReader() {},
    setTimeout,
    clearTimeout,
    Date,
    chrome: {
      storage: {
        local: {
          get: (_keys, cb) => cb({ customTopicsSeeded: true, customTopics: ['a'] }),
          set: (_data, cb) => cb && cb(),
          remove: (_k, cb) => cb && cb(),
        },
      },
      tabs: { create: (opts) => openedTabs.push(opts) },
      runtime: {
        lastError: null,
        id: 'edgeextedgeextedgeextedgeextedge',
        getManifest: () => ({ version: '1.4.0' }),
        sendMessage: (msg, cb) => {
          if (msg.action === 'checkForUpdate' && cb) {
            cb({
              ok: true,
              hasUpdate: true,
              currentVersion: '1.4.0',
              latestVersion: '1.4.3',
              publishedAt: '2026-12-12',
              critical: true,
              notes: ['Bản vá lỗi khẩn'],
              downloadUrl: 'https://github.com/duyaivy/Rewards_Helper/releases/download/v1.4.3/Rewards_Helper-v1.4.3.zip',
              releaseUrl: 'https://github.com/duyaivy/Rewards_Helper/releases/tag/v1.4.3',
            });
          } else if (cb) {
            cb({});
          }
        },
      },
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT_DIR, 'options.js'), 'utf8'), sandbox);
  dom.fireDomReady();
  await new Promise((r) => setTimeout(r, 20));

  assert.equal(dom.elements.get('navAboutLink').classList.contains('active'), true);
  assert.equal(dom.elements.get('aboutUpdateBadge').style.display, 'inline-block');
  assert.equal(dom.elements.get('updateStatusBox').classList.contains('has-update'), true);
  assert.equal(dom.elements.get('updateStatusBox').classList.contains('critical'), true);
  assert.equal(dom.elements.get('updateStatusTitle').textContent, 'Cập nhật khẩn cấp: v1.4.3');
  assert.equal(dom.elements.get('updateNotesList').children.length, 1);
  assert.equal(dom.elements.get('updateNotesList').children[0].textContent, 'Bản vá lỗi khẩn');
  assert.equal(dom.elements.get('updateActionRow').style.display, 'flex');

  dom.elements.get('optionsDownloadUpdateBtn').dispatch('click');
  assert.equal(
    openedTabs[0].url,
    'https://github.com/duyaivy/Rewards_Helper/releases/download/v1.4.3/Rewards_Helper-v1.4.3.zip'
  );
  dom.elements.get('optionsOpenExtensionsBtn').dispatch('click');
  assert.equal(openedTabs[1].url, 'chrome://extensions/?id=edgeextedgeextedgeextedgeextedge');
  dom.elements.get('optionsOpenReleaseBtn').dispatch('click');
  assert.equal(openedTabs[2].url, 'https://github.com/duyaivy/Rewards_Helper/releases/tag/v1.4.3');
});

test('getExtensionsManageUrl builds browser-specific URLs for Chrome and Edge', () => {
  assert.equal(
    UpdateUtils.getExtensionsManageUrl(false, 'abc123'),
    'chrome://extensions/?id=abc123'
  );
  assert.equal(
    UpdateUtils.getExtensionsManageUrl(true, 'abc123'),
    'edge://extensions/?id=abc123'
  );
  assert.equal(UpdateUtils.getExtensionsManageUrl(false, ''), 'chrome://extensions/');
  assert.equal(UpdateUtils.getExtensionsManageUrl(true, null), 'edge://extensions/');
});

test('UPDATE_CHECK_TTL_MS is 5 minutes and onInstalled clears stale updateStatusCache', async () => {
  assert.equal(UpdateUtils.UPDATE_CHECK_TTL_MS, 5 * 60 * 1000);

  let fetchCount = 0;
  let remoteVersion = '1.4.1';
  const harness = createBackgroundHarness({
    installedVersion: '1.4.1',
    fetchImpl: async (url) => {
      if (String(url).includes('topics.json')) {
        return { ok: true, json: async () => ({ default: [] }) };
      }
      fetchCount += 1;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          version: remoteVersion,
          downloadUrl: `https://github.com/duyaivy/Rewards_Helper/releases/download/v${remoteVersion}/Rewards_Helper-v${remoteVersion}.zip`,
          releaseUrl: `https://github.com/duyaivy/Rewards_Helper/releases/tag/v${remoteVersion}`,
        }),
      };
    },
  });

  const first = await harness.dispatchMessage({ action: 'checkForUpdate', force: false });
  assert.equal(first.hasUpdate, false);
  assert.equal(fetchCount, 1);

  // Within 5m TTL, normally cached
  remoteVersion = '1.4.2';
  const cached = await harness.dispatchMessage({ action: 'checkForUpdate', force: false });
  assert.equal(cached.fromCache, true);
  assert.equal(cached.hasUpdate, false);

  // Reloading / reinstalling extension triggers onInstalled and clears cache
  harness.fireInstalled();
  await new Promise((r) => setTimeout(r, 10));
  const afterReload = await harness.dispatchMessage({ action: 'checkForUpdate', force: false });
  assert.equal(afterReload.fromCache, false);
  assert.equal(afterReload.hasUpdate, true);
  assert.equal(afterReload.latestVersion, '1.4.2');
  assert.equal(fetchCount, 2);
});

test('update.bat uses CRLF, no UTF-8 BOM, delayed expansion, and official GitHub URL validation', () => {
  const raw = fs.readFileSync(path.join(ROOT_DIR, 'update.bat'));
  assert.notEqual(raw[0], 0xef, 'update.bat must not start with UTF-8 BOM');
  const text = raw.toString('utf8');
  assert.ok(text.includes('\r\n'), 'update.bat must use CRLF line endings');
  assert.ok(text.includes('setlocal EnableDelayedExpansion'), 'update.bat must enable delayed expansion');
  assert.ok(
    text.includes("StartsWith('https://github.com/duyaivy/Rewards_Helper/')"),
    'update.bat must validate official GitHub download URL'
  );
});

test('update.command upgrades local extension folder end-to-end, skips up-to-date, and blocks untrusted URLs', () => {
  const commandPath = path.join(ROOT_DIR, 'update.command');
  const mode = fs.statSync(commandPath).mode & 0o777;
  assert.ok((mode & 0o111) !== 0, 'update.command must be executable');
  execFileSync('bash', ['-n', commandPath]);

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'rh-cmd-test-'));
  try {
    const binDir = path.join(tmpRoot, 'bin');
    const extDir = path.join(tmpRoot, 'ext');
    const serverDir = path.join(tmpRoot, 'server');
    fs.mkdirSync(binDir);
    fs.mkdirSync(extDir);
    fs.mkdirSync(serverDir);

    // Build a real zip from current repo
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'manifest.json'), 'utf8'));
    const zipPath = path.join(serverDir, `Rewards_Helper-v${manifest.version}.zip`);
    PackageHelper.buildZip(zipPath);

    // Seed extDir as older v1.4.0 with current update.command
    fs.copyFileSync(commandPath, path.join(extDir, 'update.command'));
    fs.chmodSync(path.join(extDir, 'update.command'), 0o755);
    fs.writeFileSync(path.join(extDir, 'manifest.json'), JSON.stringify({ ...manifest, version: '1.4.0' }, null, 2));

    const versionPayload = {
      version: manifest.version,
      downloadUrl: `https://github.com/duyaivy/Rewards_Helper/releases/download/v${manifest.version}/Rewards_Helper-v${manifest.version}.zip`,
    };
    fs.writeFileSync(path.join(serverDir, 'version.json'), JSON.stringify(versionPayload));

    // Stub curl on PATH so we test the real update.command script with zero network flakiness
    const stubCurl = path.join(binDir, 'curl');
    fs.writeFileSync(
      stubCurl,
      [
        '#!/bin/bash',
        'out=""',
        'url=""',
        'while [[ $# -gt 0 ]]; do',
        '  case "$1" in',
        '    -o) out="$2"; shift 2 ;;',
        '    --connect-timeout|--max-time) shift 2 ;;',
        '    -*) shift ;;',
        '    *) url="$1"; shift ;;',
        '  esac',
        'done',
        `if [[ "$url" == */version.json ]]; then cp "${path.join(serverDir, 'version.json')}" "$out"; exit 0; fi`,
        `if [[ "$url" == *.zip ]]; then cp "${zipPath}" "$out"; exit 0; fi`,
        'exit 1',
      ].join('\n')
    );
    fs.chmodSync(stubCurl, 0o755);

    const env = { ...process.env, PATH: `${binDir}:${process.env.PATH}` };

    // 1. Upgrade from 1.4.0 -> current manifest.version
    const out1 = execFileSync(path.join(extDir, 'update.command'), ['--no-pause'], { env, encoding: 'utf8' });
    assert.match(out1, /\[Thành công\] Đã cập nhật/);
    const upgradedManifest = JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8'));
    assert.equal(upgradedManifest.version, manifest.version);
    assert.ok(fs.existsSync(path.join(extDir, 'update.bat')));
    assert.ok((fs.statSync(path.join(extDir, 'update.command')).mode & 0o111) !== 0);

    // 2. Re-running when already up-to-date exits cleanly without downloading
    const out2 = execFileSync(path.join(extDir, 'update.command'), ['--no-pause'], { env, encoding: 'utf8' });
    assert.match(out2, /Bạn đang dùng phiên bản mới nhất/);

    // 3. Untrusted downloadUrl must be rejected before download/overwrite
    fs.writeFileSync(path.join(extDir, 'manifest.json'), JSON.stringify({ ...manifest, version: '1.4.0' }, null, 2));
    fs.writeFileSync(
      path.join(serverDir, 'version.json'),
      JSON.stringify({ version: '9.9.9', downloadUrl: 'https://evil.example.com/Rewards_Helper.zip' })
    );
    assert.throws(() => {
      execFileSync(path.join(extDir, 'update.command'), ['--no-pause'], { env, stdio: 'pipe' });
    });
    const stillOld = JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8'));
    assert.equal(stillOld.version, '1.4.0');
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

