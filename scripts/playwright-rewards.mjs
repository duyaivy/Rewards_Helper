#!/usr/bin/env node
/**
 * Standalone Playwright runner & DOM/API inspector for Rewards Helper.
 *
 * Usage:
 *   node scripts/playwright-rewards.mjs --inspect
 *   node scripts/playwright-rewards.mjs --run [--delay-min=5] [--delay-max=20] [--headless] [--profile=/path]
 */

import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const REPORT_PATH = path.join(__dirname, 'rewards-debug-report.json');

const NEWS_SOURCES = [
  { id: 'google_trends', name: 'Google Trends VN', url: 'https://trends.google.com/trending/rss?geo=VN' },
  { id: 'vnexpress', name: 'VnExpress', url: 'https://vnexpress.net/rss/tin-moi-nhat.rss' },
  { id: 'tuoitre', name: 'Tuổi Trẻ', url: 'https://tuoitre.vn/rss/tin-moi-nhat.rss' },
  { id: 'dantri', name: 'Dân Trí', url: 'https://dantri.com.vn/rss/home.rss' },
  { id: 'google_news', name: 'Google News VN', url: 'https://news.google.com/rss?hl=vi&gl=VN&ceid=VN:vi' },
];

function printHelp() {
  console.log(`
Rewards Helper — Standalone Playwright Runner & Inspector

Commands:
  --inspect             Mở rewards.bing.com/earn (hỗ trợ tự đăng nhập 1 lần),
                        đọc cấu trúc DOM/API (đã ẩn thông tin cá nhân) và lưu
                        vào scripts/rewards-debug-report.json.
  --run (mặc định)      Tự động chạy theo thứ tự ưu tiên trên 1 tab duy nhất:
                        1) Daily Set Streak (3 nhiệm vụ)
                        2) Keep earning (các thẻ có điểm)
                        3) Visual Search Streak (ảnh lấy từ báo RSS VN)
                        4) Desktop Bing search (đúng số lượt còn thiếu)

Options:
  --profile=<dir>       Thư mục profile lưu phiên đăng nhập (mặc định: ~/.rewards-helper-pw-profile)
  --delay-min=<sec>     Độ trễ tối thiểu giữa các lượt (mặc định: 5)
  --delay-max=<sec>     Độ trễ tối đa giữa các lượt (mặc định: 20)
  --headless            Chạy ẩn (chỉ dùng khi profile đã đăng nhập sẵn)
  --help                Hiển thị hướng dẫn này
`);
}

function parseArgs(argv) {
  const opts = {
    mode: 'run',
    headless: false,
    profileDir: path.join(os.homedir(), '.rewards-helper-pw-profile'),
    delayMinSec: 5,
    delayMaxSec: 20,
    help: false,
  };

  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--inspect') opts.mode = 'inspect';
    else if (arg === '--run') opts.mode = 'run';
    else if (arg === '--headless') opts.headless = true;
    else if (arg.startsWith('--profile=')) opts.profileDir = path.resolve(arg.slice('--profile='.length));
    else if (arg.startsWith('--delay-min=')) {
      const n = Number(arg.slice('--delay-min='.length));
      if (Number.isFinite(n) && n >= 1 && n <= 60) opts.delayMinSec = n;
    } else if (arg.startsWith('--delay-max=')) {
      const n = Number(arg.slice('--delay-max='.length));
      if (Number.isFinite(n) && n >= 1 && n <= 60) opts.delayMaxSec = n;
    }
  }
  if (opts.delayMaxSec < opts.delayMinSec) opts.delayMaxSec = opts.delayMinSec;
  return opts;
}

function loadPlaywright() {
  const require = createRequire(import.meta.url);
  try {
    return require('playwright');
  } catch (_err) {
    const npxRoot = path.join(os.homedir(), '.npm', '_npx');
    if (fs.existsSync(npxRoot)) {
      for (const entry of fs.readdirSync(npxRoot)) {
        const candidate = path.join(npxRoot, entry, 'node_modules', 'playwright');
        if (fs.existsSync(candidate)) {
          return require(candidate);
        }
      }
    }
    console.error(
      'Không tìm thấy gói "playwright". Hãy cài đặt bằng lệnh:\n' +
      '  npm install -D playwright && npx playwright install chromium'
    );
    process.exit(1);
  }
}

function extractBackgroundFunctionSource(fnSignature) {
  const bgCode = fs.readFileSync(path.join(REPO_ROOT, 'background.js'), 'utf8');
  const start = bgCode.indexOf(fnSignature);
  if (start === -1) {
    throw new Error(`Could not locate "${fnSignature}" in background.js`);
  }
  const rest = bgCode.slice(start);
  const nextFn = rest.slice(fnSignature.length).search(/\n(?:async\s+)?function\s+/);
  if (nextFn === -1) return rest;
  return rest.slice(0, fnSignature.length + nextFn).trim();
}

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => String.fromCodePoint(parseInt(hex, 16)));
}

function parseRssFeed(xmlText, sourceId) {
  const itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  const titleRegex = /<title\b[^>]*>([\s\S]*?)<\/title>/i;
  const titles = [];
  const images = [];
  const seenTitles = new Set();
  const seenImages = new Set();

  const addImage = (raw) => {
    try {
      const u = new URL(decodeXmlEntities(String(raw || '')).trim());
      if (u.protocol !== 'https:') return;
      if (/(\.svg(\?|$)|favicon|pixel|1x1|blank\.gif|spacer\.gif)/i.test(u.href)) return;
      if (!seenImages.has(u.href.toLowerCase())) {
        seenImages.add(u.href.toLowerCase());
        images.push(u.href);
      }
    } catch (_e) {
      // Ignore malformed image URL
    }
  };

  let match;
  while ((match = itemRegex.exec(xmlText)) !== null) {
    const block = match[1];
    const tMatch = block.match(titleRegex);
    if (tMatch) {
      let text = tMatch[1].replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/i, '$1');
      text = decodeXmlEntities(text).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      if (sourceId === 'google_news' || /\s[-–—|]\s[^-–—|]{2,40}$/.test(text)) {
        const stripped = text.replace(/\s[-–—|]\s[^-–—|]{2,40}$/, '').trim();
        if (stripped.length >= 12) text = stripped;
      }
      if (text.length >= 3 && !seenTitles.has(text.toLowerCase())) {
        seenTitles.add(text.toLowerCase());
        titles.push(text.slice(0, 85));
      }
    }

    const htPic = block.match(/<ht:picture\b[^>]*>([\s\S]*?)<\/ht:picture>/i);
    if (htPic) addImage(htPic[1].replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/i, '$1'));
    const enc = block.match(/<enclosure\b[^>]*\burl=["']([^"']+)["'][^>]*>/i);
    if (enc) addImage(enc[1]);
    const media = block.match(/<media:(?:content|thumbnail)\b[^>]*\burl=["']([^"']+)["'][^>]*>/i);
    if (media) addImage(media[1]);
    const desc = block.match(/<description\b[^>]*>([\s\S]*?)<\/description>/i);
    if (desc) {
      const dec = decodeXmlEntities(desc[1].replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/i, '$1'));
      const img = dec.match(/<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/i);
      if (img) addImage(img[1]);
    }
  }
  return { titles, images };
}

async function fetchRssTopicsAndImages() {
  const settled = await Promise.allSettled(
    NEWS_SOURCES.map(async (src) => {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 8000);
      try {
        const res = await fetch(src.url, { signal: ctrl.signal });
        if (!res.ok) return { titles: [], images: [] };
        const xml = await res.text();
        return parseRssFeed(xml, src.id);
      } catch (_e) {
        return { titles: [], images: [] };
      } finally {
        clearTimeout(tid);
      }
    })
  );

  const topics = [];
  const images = [];
  for (const r of settled) {
    if (r.status === 'fulfilled') {
      topics.push(...r.value.titles);
      images.push(...r.value.images);
    }
  }
  if (topics.length === 0) {
    const fallback = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'topics.json'), 'utf8'));
    topics.push(...Object.values(fallback).flat());
  }
  return { topics: Array.from(new Set(topics)), images: Array.from(new Set(images)) };
}

function buildBingSearchUrl(query) {
  return `https://www.bing.com/search?q=${encodeURIComponent(query)}&FORM=QBRE`;
}

function buildBingVisualSearchUrl(imageUrl) {
  return `https://www.bing.com/images/search?view=detailv2&iss=sbi&form=SBIVSP&sbisrc=UrlPaste&q=imgurl:${encodeURIComponent(imageUrl)}`;
}

function sanitizeRewardsTaskUrl(rawUrl) {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(rawUrl, 'https://rewards.bing.com');
    if (parsed.protocol !== 'https:') return '';
    const h = parsed.hostname.toLowerCase();
    const allowedDomains = ['bing.com', 'msn.com', 'microsoft.com', 'microsoftstart.com'];
    return allowedDomains.some((d) => h === d || h.endsWith(`.${d}`)) ? parsed.href : '';
  } catch (_e) {
    return '';
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

async function waitForRewardsLogin(page) {
  await page.goto('https://rewards.bing.com/earn', { waitUntil: 'domcontentloaded' });
  const deadline = Date.now() + 180_000;
  let prompted = false;

  while (Date.now() < deadline) {
    const host = new URL(page.url()).hostname;
    if (host.endsWith('rewards.bing.com')) {
      const hasDashboard = await page.evaluate(() => {
        const txt = (document.body ? document.body.innerText : '').trim();
        return /points?\s*breakdown|daily\s*set|keep\s+earning|today['’]s\s*points/i.test(txt);
      }).catch(() => false);
      if (hasDashboard) return;
    } else if (!prompted) {
      prompted = true;
      console.log('Vui lòng đăng nhập tài khoản Microsoft Rewards trong cửa sổ trình duyệt vừa mở...');
    }
    await sleep(1500);
  }
  throw new Error('Hết thời gian chờ đăng nhập Microsoft Rewards.');
}

async function runInspect(page, extractFnSource) {
  const extracted = await page.evaluate(async (src) => {
    const fn = eval('(' + src + ')');
    return await fn();
  }, extractFnSource);

  const apiRedacted = await page.evaluate(async () => {
    try {
      const r = await fetch('/api/getuserinfo?type=1', {
        credentials: 'same-origin',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
      });
      if (!r.ok) return { status: r.status };
      const j = await r.json();
      const dash = j && j.dashboard ? j.dashboard : null;
      return {
        status: r.status,
        topKeys: j ? Object.keys(j) : [],
        dashboardKeys: dash ? Object.keys(dash) : [],
        pcSearch: dash?.userStatus?.counters?.pcSearch || null,
        dailySetKeys: dash?.dailySetPromotions ? Object.keys(dash.dailySetPromotions) : [],
        morePromotionsCount: Array.isArray(dash?.morePromotions) ? dash.morePromotions.length : 0,
      };
    } catch (err) {
      return { error: err.message };
    }
  });

  const report = {
    inspectedAt: new Date().toISOString(),
    url: page.url(),
    extracted,
    apiRedacted,
  };
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log('Đã lưu báo cáo chẩn đoán tại:', REPORT_PATH);
  console.log(JSON.stringify(report, null, 2));
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  const { chromium } = loadPlaywright();
  const extractFnSource = extractBackgroundFunctionSource('async function extractRewardsFromEarnPage()');

  const context = await chromium.launchPersistentContext(opts.profileDir, {
    channel: 'chromium',
    headless: opts.headless,
    viewport: { width: 1280, height: 840 },
  });

  try {
    const page = context.pages()[0] || (await context.newPage());
    await waitForRewardsLogin(page);

    if (opts.mode === 'inspect') {
      await runInspect(page, extractFnSource);
      return;
    }

    const stepDelay = () => sleep(randInt(opts.delayMinSec * 1000, opts.delayMaxSec * 1000));
    const rss = await fetchRssTopicsAndImages();
    console.log(`Đã tải ${rss.topics.length} từ khóa và ${rss.images.length} ảnh từ các báo RSS.`);

    let status = await page.evaluate(async (src) => {
      const fn = eval('(' + src + ')');
      return await fn();
    }, extractFnSource);

    console.log('Trạng thái ban đầu:', JSON.stringify({
      desktop: status.pointProgressMax ? `${status.pointProgress}/${status.pointProgressMax}` : 'N/A',
      dailySet: status.dailySet ? `${status.dailySet.completed}/${status.dailySet.total}` : 'N/A',
      keepEarning: status.keepEarning ? `${status.keepEarning.completed}/${status.keepEarning.total}` : 'N/A',
      visualSearch: status.visualSearch ? `${status.visualSearch.completed}/${status.visualSearch.total}` : 'Không có',
    }));

    // Phase 1: Daily Set Streak
    const pendingDaily = (status.dailySet?.items || []).filter((i) => i && !i.complete);
    for (let i = 0; i < pendingDaily.length; i++) {
      const item = pendingDaily[i];
      const url = sanitizeRewardsTaskUrl(item.destinationUrl);
      if (!url) {
        console.warn(`[Daily Set ${i + 1}/${pendingDaily.length}] Bỏ qua "${item.title}" vì không có link trực tiếp hợp lệ.`);
        continue;
      }
      console.log(`[Daily Set ${i + 1}/${pendingDaily.length}] ${item.title} -> ${url}`);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await stepDelay();
    }

    // Phase 2: Keep earning (point-giving only)
    const pendingKeep = (status.keepEarning?.items || []).filter((i) => i && !i.complete && i.points > 0);
    for (let i = 0; i < pendingKeep.length; i++) {
      const item = pendingKeep[i];
      const url = sanitizeRewardsTaskUrl(item.destinationUrl);
      if (!url) {
        console.warn(`[Keep earning ${i + 1}/${pendingKeep.length}] Bỏ qua "${item.title}" vì không có link trực tiếp hợp lệ.`);
        continue;
      }
      console.log(`[Keep earning ${i + 1}/${pendingKeep.length}] (+${item.points}) ${item.title} -> ${url}`);
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await stepDelay();
    }

    // Phase 3: Visual Search Streak
    if (status.visualSearch?.available && status.visualSearch.completed < status.visualSearch.total) {
      if (rss.images.length > 0) {
        const imgUrl = rss.images[randInt(0, rss.images.length - 1)];
        console.log(`[Visual Search] Dùng ảnh báo: ${imgUrl}`);
        await page.goto(buildBingVisualSearchUrl(imgUrl), { waitUntil: 'domcontentloaded' });
        await stepDelay();
      } else {
        console.warn('[Visual Search] Không tìm thấy URL ảnh hợp lệ từ RSS.');
      }
    }

    // Re-check Desktop Bing search remaining count
    await page.goto('https://rewards.bing.com/earn', { waitUntil: 'domcontentloaded' });
    status = await page.evaluate(async (src) => {
      const fn = eval('(' + src + ')');
      return await fn();
    }, extractFnSource);

    const pointsPerSearch = status.pointProgressMax === 150 || status.pointProgressMax === 50 ||
      (status.pointProgressMax > 0 && status.pointProgressMax % 5 === 0 && status.pointProgressMax % 3 !== 0)
      ? 5
      : 3;
    const remainingPoints = status.pointProgressMax > 0
      ? Math.max(0, status.pointProgressMax - status.pointProgress)
      : 0;
    const remainingSearches = remainingPoints > 0
      ? Math.ceil(remainingPoints / pointsPerSearch)
      : 0;
    console.log(`Desktop Bing search còn lại: ${remainingPoints} điểm (~${remainingSearches} lượt, ${pointsPerSearch} điểm/lượt) [${status.pointProgress}/${status.pointProgressMax}]`);

    // Phase 4: Free Bing searches
    const shuffled = rss.topics.slice().sort(() => Math.random() - 0.5).slice(0, remainingSearches);
    for (let i = 0; i < shuffled.length; i++) {
      const q = shuffled[i];
      console.log(`[Desktop ${i + 1}/${shuffled.length}] ${q}`);
      await page.goto(buildBingSearchUrl(q), { waitUntil: 'domcontentloaded' });
      if (i < shuffled.length - 1) await stepDelay();
    }

    console.log('Hoàn thành toàn bộ phiên Playwright!');
  } finally {
    await context.close();
  }
}

main().catch((err) => {
  console.error('Lỗi:', err);
  process.exit(1);
});
