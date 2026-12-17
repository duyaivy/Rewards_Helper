const ALLOWED_DELAY_MODES = ['immediate', 'fixed', 'random'];
const ALLOWED_RUN_MODES = ['auto_desktop', 'manual'];
const ALLOWED_STEALTH_LEVELS = ['light', 'balanced', 'strict'];
const ALLOWED_TRENDING_SOURCES = ['google_trends', 'vnexpress', 'tuoitre', 'dantri', 'google_news'];
const MIN_TABS = 1;
const MAX_TABS = 100;
const MIN_FIXED_DELAY = 1;
const MAX_FIXED_DELAY = 25;
const MAX_CUSTOM_TOPICS = 5000;
const IS_EDGE = typeof navigator !== 'undefined' && /\bEdg(?:A|iOS)?\//i.test(navigator.userAgent || '');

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

function parseStrictPositiveInt(rawValue) {
  const trimmed = String(rawValue ?? '').trim();
  if (!/^\d+$/.test(trimmed)) return NaN;
  return Number(trimmed);
}

function storageLoad(keys) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(keys, (result) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(result || {});
    });
  });
}

function storageSave(data) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set(data, () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve();
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const startBtn = document.getElementById('startBtn');
  const stopBtn = document.getElementById('stopBtn');
  const optionsBtn = document.getElementById('optionsBtn');
  const headerVersion = document.getElementById('headerVersion');
  const statusDisplay = document.getElementById('statusDisplay');
  const modeHintText = document.getElementById('modeHintText');
  const progressWrap = document.getElementById('progressWrap');
  const progressBar = document.getElementById('progressBar');
  const progressText = document.getElementById('progressText');
  const rewardsScore = document.getElementById('rewardsScore');
  const rewardsRemainBadge = document.getElementById('rewardsRemainBadge');
  const rewardsInfo = document.getElementById('rewardsInfo');
  const rewardsProgressWrap = document.getElementById('rewardsProgressWrap');
  const rewardsProgressBar = document.getElementById('rewardsProgressBar');
  const refreshRewardsBtn = document.getElementById('refreshRewardsBtn');
  const openRewardsBtn = document.getElementById('openRewardsBtn');
  const dailySetBadge = document.getElementById('dailySetBadge');
  const dailySetInfo = document.getElementById('dailySetInfo');
  const dailySetList = document.getElementById('dailySetList');
  const keepEarningBadge = document.getElementById('keepEarningBadge');
  const keepEarningInfo = document.getElementById('keepEarningInfo');
  const visualSearchBadge = document.getElementById('visualSearchBadge');
  const visualSearchInfo = document.getElementById('visualSearchInfo');
  const edgeManualCard = document.getElementById('edgeManualCard');
  const edgeManualDesc = document.getElementById('edgeManualDesc');
  const edgeOpenEarnBtn = document.getElementById('edgeOpenEarnBtn');
  const popupEdgeSettingsHint = document.getElementById('popupEdgeSettingsHint');
  const popupNotice = document.getElementById('popupNotice');

  const tabButtons = document.querySelectorAll('.popup-tab-btn[data-tab]');
  const tabPanels = document.querySelectorAll('.tab-panel');

  // Settings tab elements
  const runModeRadios = document.querySelectorAll('input[name="popupRunMode"]');
  const manualCountWrap = document.getElementById('popupManualCountWrap');
  const tabsToOpenInput = document.getElementById('popupTabsToOpen');
  const delayModeRadios = document.querySelectorAll('input[name="popupDelayMode"]');
  const fixedDelayWrap = document.getElementById('popupFixedDelayWrap');
  const fixedDelaySecondsInput = document.getElementById('popupFixedDelaySeconds');
  const antiDetectionEnabledCheckbox = document.getElementById('popupAntiDetectionEnabled');
  const stealthLevelWrap = document.getElementById('popupStealthLevelWrap');
  const stealthLevelRadios = document.querySelectorAll('input[name="popupStealthLevel"]');
  const stealthDetailLink = document.getElementById('popupStealthDetailLink');
  const prioritizeDailySetCheckbox = document.getElementById('popupPrioritizeDailySet');
  const autoKeepEarningCheckbox = document.getElementById('popupAutoKeepEarning');
  const autoVisualSearchCheckbox = document.getElementById('popupAutoVisualSearch');
  const useTrendingCheckbox = document.getElementById('popupUseTrendingTopics');
  const runInBackgroundCheckbox = document.getElementById('popupRunInBackground');
  const autoCloseTabCheckbox = document.getElementById('popupAutoCloseTab');
  const saveSettingsBtn = document.getElementById('popupSaveSettingsBtn');

  // Topics & Trending tab elements
  const trendingSourceCheckboxes = document.querySelectorAll('input[name="popupTrendingSource"]');
  const refreshTrendingBtn = document.getElementById('popupRefreshTrendingBtn');
  const trendingBadge = document.getElementById('popupTrendingBadge');
  const trendingList = document.getElementById('popupTrendingList');
  const customTopicsArea = document.getElementById('popupCustomTopicsArea');
  const customCountBadge = document.getElementById('popupCustomCount');
  const saveTopicsBtn = document.getElementById('popupSaveTopicsBtn');
  const loadMockBtn = document.getElementById('popupLoadMockBtn');

  // Update banner elements
  const updateBanner = document.getElementById('updateBanner');
  const updateBannerTitle = document.getElementById('updateBannerTitle');
  const updateBannerSub = document.getElementById('updateBannerSub');
  const updateDownloadBtn = document.getElementById('updateDownloadBtn');
  const updateOpenExtensionsBtn = document.getElementById('updateOpenExtensionsBtn');
  const updateDetailBtn = document.getElementById('updateDetailBtn');
  const updateDismissBtn = document.getElementById('updateDismissBtn');

  const LIVE_REWARDS_POLL_MS = 10000;
  let noticeTimer = null;
  let lastIsRunning = false;
  let liveRewardsPollId = null;
  let liveRewardsInFlight = false;
  let currentUpdateStatus = null;

  function showNotice(message, type = 'info', duration = 3500) {
    if (!popupNotice) return;
    popupNotice.textContent = message;
    popupNotice.className = `notice ${type}`;
    clearTimeout(noticeTimer);
    if (duration > 0) {
      noticeTimer = setTimeout(() => {
        clearNotice();
      }, duration);
    }
  }

  function clearNotice() {
    if (!popupNotice) return;
    clearTimeout(noticeTimer);
    popupNotice.textContent = '';
    popupNotice.className = 'notice';
  }

  function switchTab(tabName) {
    tabButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });
    tabPanels.forEach((panel) => {
      panel.classList.toggle('active', panel.id === `tab-${tabName}`);
    });
  }

  function updateRunModeUI(runMode, manualCount, hasPriorityTasks = true) {
    const safeCount = Number.isInteger(manualCount) && manualCount >= MIN_TABS && manualCount <= MAX_TABS
      ? manualCount
      : 1;
    if (runMode === 'manual') {
      startBtn.textContent = `Bắt đầu (${safeCount} lượt)`;
      if (modeHintText) {
        if (IS_EDGE) {
          modeHintText.textContent = `Edge: tự chạy ${safeCount} lượt · Daily Set bấm tay`;
        } else {
          modeHintText.textContent = hasPriorityTasks
            ? `Ưu tiên Daily Set / Keep earning / Visual → ${safeCount} lượt tự do`
            : `Chế độ thủ công: chạy cố định ${safeCount} lượt tìm kiếm`;
        }
      }
    } else {
      startBtn.textContent = 'Bắt đầu';
      if (modeHintText) {
        if (IS_EDGE) {
          modeHintText.textContent = 'Edge: tự tìm kiếm đủ điểm · Daily Set bấm tay';
        } else {
          modeHintText.textContent = hasPriorityTasks
            ? 'Ưu tiên Daily Set / Keep earning / Visual → Đủ Desktop'
            : 'Chế độ tự động: kiểm tra Rewards & tìm đến khi đủ Desktop';
        }
      }
    }
  }

  function getCustomTopicsList() {
    if (!customTopicsArea) return [];
    return customTopicsArea.value.split(/\r?\n/).map((t) => t.trim()).filter(Boolean);
  }

  function updateCustomTopicsCount() {
    if (!customCountBadge) return;
    customCountBadge.textContent = `${getCustomTopicsList().length} chủ đề`;
  }

  function getSelectedTrendingSources() {
    const selected = [];
    trendingSourceCheckboxes.forEach((cb) => {
      if (cb.checked && ALLOWED_TRENDING_SOURCES.includes(cb.value)) {
        selected.push(cb.value);
      }
    });
    return selected;
  }

  function renderTrendingList(data) {
    const topics = data && Array.isArray(data.topics) ? data.topics : [];
    if (trendingBadge) {
      trendingBadge.textContent = `${topics.length} từ khóa`;
    }
    if (!trendingList) return;

    while (trendingList.firstChild) {
      trendingList.removeChild(trendingList.firstChild);
    }

    if (topics.length === 0) {
      const li = document.createElement('li');
      li.textContent = (data && data.error) || 'Chưa có từ khóa. Nhấn "Cập nhật tin hot ngay".';
      trendingList.appendChild(li);
      return;
    }

    const preview = topics.slice(0, 8);
    for (const topic of preview) {
      const li = document.createElement('li');
      li.textContent = String(topic);
      trendingList.appendChild(li);
    }
  }

  function requestTrendingTopics(forceRefresh = false) {
    if (refreshTrendingBtn) refreshTrendingBtn.disabled = true;
    const action = forceRefresh ? 'refreshTrendingTopics' : 'getTrendingTopics';
    const sourceIds = getSelectedTrendingSources();
    chrome.runtime.sendMessage({ action, sourceIds }, (response) => {
      if (refreshTrendingBtn) refreshTrendingBtn.disabled = false;
      if (chrome.runtime.lastError || !response) {
        renderTrendingList({ topics: [], error: 'Không thể tải tin nóng.' });
        if (forceRefresh) showNotice('Không thể cập nhật tin nóng.', 'error');
        return;
      }
      renderTrendingList(response);
      if (forceRefresh) {
        if (response.ok) {
          showNotice(`Đã cập nhật ${response.topics.length} từ khóa hot hôm nay!`, 'info');
        } else {
          showNotice(response.error || 'Không thể cập nhật tin nóng.', 'error');
        }
      }
    });
  }

  function renderEdgeManualNotice(res) {
    if (!edgeManualCard || !edgeManualDesc) return;
    const isEdge = Boolean((res && res.isEdge) || IS_EDGE);
    if (!isEdge) {
      edgeManualCard.style.display = 'none';
      return;
    }

    const pendingDaily = res && res.ok && res.dailySet ? res.dailySet.remaining : null;
    const pendingKeep = res && res.ok && res.keepEarning ? res.keepEarning.remaining : null;

    if (
      res &&
      res.ok &&
      (pendingDaily === 0 || pendingDaily === null) &&
      (pendingKeep === 0 || pendingKeep === null)
    ) {
      edgeManualCard.style.display = 'none';
      return;
    }

    edgeManualCard.style.display = 'flex';
    const parts = [];
    if (typeof pendingDaily === 'number' && pendingDaily > 0) {
      parts.push(`${pendingDaily} Daily Set`);
    }
    if (typeof pendingKeep === 'number' && pendingKeep > 0) {
      parts.push(`${pendingKeep} Keep earning`);
    }

    if (parts.length > 0) {
      edgeManualDesc.textContent = `Còn ${parts.join(', ')} — bấm tay trên Edge`;
    } else {
      edgeManualDesc.textContent = 'Trên Edge cần bấm tay Daily Set & Keep earning';
    }
  }

  function renderDailySetStatus(res) {
    if (!dailySetBadge || !dailySetInfo || !dailySetList) return;
    while (dailySetList.firstChild) {
      dailySetList.removeChild(dailySetList.firstChild);
    }

    const isEdge = Boolean((res && res.isEdge) || IS_EDGE);
    const ds = res && res.ok && res.dailySet ? res.dailySet : null;
    if (!ds) {
      dailySetBadge.textContent = '-- / 3';
      dailySetBadge.classList.remove('done');
      dailySetList.style.display = 'none';
      dailySetInfo.textContent = res && res.reason === 'not_logged_in'
        ? 'Đăng nhập Microsoft Rewards để tự kiểm tra 3 nhiệm vụ Daily Set.'
        : isEdge
          ? 'Bấm tay trên Edge (tự động trên Chrome).'
          : 'Ưu tiên hoàn thành 3 nhiệm vụ Daily Set trước khi tìm kiếm tự do.';
      return;
    }

    const allDone = ds.total > 0 && ds.remaining === 0;
    dailySetBadge.textContent = allDone ? `${ds.completed}/${ds.total} ✓` : `${ds.completed}/${ds.total}`;
    dailySetBadge.classList.toggle('done', allDone);
    dailySetInfo.textContent = allDone
      ? 'Đã hoàn thành tất cả nhiệm vụ Daily Set hôm nay!'
      : isEdge
        ? `Còn ${ds.remaining} nhiệm vụ — bấm tay trên Edge.`
        : `Còn ${ds.remaining} nhiệm vụ chưa xong — sẽ tự động hoàn thành trên Chrome.`;

    const items = Array.isArray(ds.items) ? ds.items : [];
    if (items.length === 0) {
      dailySetList.style.display = 'none';
      return;
    }

    dailySetList.style.display = 'flex';
    for (const item of items.slice(0, 3)) {
      const li = document.createElement('li');
      li.className = item && item.complete ? 'daily-set-item done' : 'daily-set-item';

      const left = document.createElement('div');
      left.className = 'daily-set-left';

      const statusEl = document.createElement('span');
      statusEl.className = 'daily-set-status';
      statusEl.textContent = item && item.complete ? '✓' : '○';

      const titleEl = document.createElement('span');
      titleEl.className = 'daily-set-title';
      titleEl.textContent = (item && item.title) ? String(item.title) : 'Daily Set activity';

      left.appendChild(statusEl);
      left.appendChild(titleEl);
      li.appendChild(left);

      if (item && typeof item.points === 'number' && item.points > 0) {
        const ptsEl = document.createElement('span');
        ptsEl.className = 'daily-set-pts';
        ptsEl.textContent = `+${item.points}`;
        li.appendChild(ptsEl);
      }

      dailySetList.appendChild(li);
    }
  }

  function renderBonusTasksStatus(res) {
    const isEdge = Boolean((res && res.isEdge) || IS_EDGE);
    if (keepEarningBadge && keepEarningInfo) {
      const ke = res && res.ok && res.keepEarning ? res.keepEarning : null;
      if (!ke) {
        keepEarningBadge.textContent = '--';
        keepEarningBadge.classList.remove('done');
        keepEarningInfo.textContent = isEdge ? 'Bấm tay trên Edge' : 'Ưu tiên các thẻ có điểm';
      } else if (ke.total === 0 && ke.totalPoints === 0) {
        keepEarningBadge.textContent = '0/0 ✓';
        keepEarningBadge.classList.add('done');
        keepEarningInfo.textContent = 'Hôm nay không có thẻ điểm thêm';
      } else {
        const allKeDone = ke.remaining === 0 && (ke.total > 0 || ke.totalPoints > 0);
        if (ke.totalPoints > 0) {
          keepEarningBadge.textContent = allKeDone ? `${ke.earnedPoints}/${ke.totalPoints} ✓` : `${ke.earnedPoints}/${ke.totalPoints}`;
        } else {
          keepEarningBadge.textContent = allKeDone ? `${ke.completed}/${ke.total} ✓` : `${ke.remaining} còn lại`;
        }
        keepEarningBadge.classList.toggle('done', allKeDone);
        keepEarningInfo.textContent = allKeDone
          ? 'Đã xong các thẻ có điểm'
          : isEdge
            ? `Còn ${ke.remaining} thẻ (bấm tay)`
            : `Còn ${ke.remaining} thẻ có điểm`;
      }
    }

    if (visualSearchBadge && visualSearchInfo) {
      const vs = res && res.ok ? res.visualSearch : null;
      if (!res || !res.ok) {
        visualSearchBadge.textContent = '--';
        visualSearchBadge.classList.remove('done');
        visualSearchInfo.textContent = 'Ảnh từ báo RSS';
      } else if (!vs || !vs.available) {
        visualSearchBadge.textContent = 'Không có';
        visualSearchBadge.classList.remove('done');
        visualSearchInfo.textContent = 'Tài khoản chưa có mục này';
      } else {
        const vsDone = vs.remaining === 0;
        visualSearchBadge.textContent = vsDone ? `${vs.completed}/${vs.total} ✓` : `${vs.completed}/${vs.total}`;
        visualSearchBadge.classList.toggle('done', vsDone);
        visualSearchInfo.textContent = vsDone ? 'Đã hoàn thành hôm nay' : 'Sẽ tìm ảnh từ báo RSS';
      }
    }
  }

  function renderRewardsStatus(res) {
    renderEdgeManualNotice(res);
    renderDailySetStatus(res);
    renderBonusTasksStatus(res);
    if (!rewardsInfo) return;
    if (!res || !res.ok) {
      if (rewardsScore) rewardsScore.textContent = '-- / --';
      if (rewardsRemainBadge) rewardsRemainBadge.style.display = 'none';
      if (rewardsProgressWrap) rewardsProgressWrap.style.display = 'none';

      if (res && res.reason === 'not_checked') {
        rewardsInfo.textContent = 'Bấm "Bắt đầu" để tự mở & kiểm tra đủ lượt Desktop, hoặc bấm ↻ để xem trước.';
      } else {
        rewardsInfo.textContent = (res && res.error) ? res.error : 'Chưa kiểm tra được tiến độ Microsoft Rewards.';
      }

      if (openRewardsBtn) {
        openRewardsBtn.style.display = res && res.reason === 'not_logged_in' ? 'block' : 'none';
      }
      return;
    }

    if (openRewardsBtn) openRewardsBtn.style.display = 'none';
    const desktopKnown = Boolean(res.pointProgressMax > 0 || (res.diag && res.diag.desktopKnown));
    const ss = res.searchStreak && res.searchStreak.available ? res.searchStreak : null;
    const useSearchStreak = res.pointProgressMax <= 0 && Boolean(ss);

    if (rewardsScore) {
      rewardsScore.textContent = useSearchStreak
        ? `${ss.completed} / ${ss.total}`
        : (desktopKnown ? `${res.pointProgress} / ${res.pointProgressMax}` : '-- / --');
    }

    const pct = useSearchStreak
      ? Math.min(100, Math.round((ss.completed / Math.max(1, ss.total)) * 100))
      : (res.pointProgressMax > 0
        ? Math.min(100, Math.round((res.pointProgress / res.pointProgressMax) * 100))
        : 0);
    if (rewardsProgressWrap) rewardsProgressWrap.style.display = 'block';
    if (rewardsProgressBar) {
      rewardsProgressBar.style.width = `${pct}%`;
      rewardsProgressBar.classList.toggle('done', useSearchStreak ? ss.remaining === 0 : Boolean(res.isCompleted));
    }

    if (rewardsRemainBadge) {
      if (useSearchStreak) {
        rewardsRemainBadge.style.display = 'inline-block';
        rewardsRemainBadge.textContent = ss.remaining === 0
          ? `Chuỗi ${ss.completed}/${ss.total} ✓`
          : `Chuỗi: còn ${ss.remaining} lượt`;
      } else if (desktopKnown) {
        rewardsRemainBadge.style.display = 'inline-block';
        rewardsRemainBadge.textContent = res.isCompleted
          ? 'Hoàn thành ✓'
          : (res.pointProgressMax > 0 ? `Còn ${res.remainingSearches} lượt` : '0 lượt');
      } else {
        rewardsRemainBadge.style.display = 'none';
      }
    }

    if (useSearchStreak) {
      const dayLabel = Math.min(ss.totalDays || 7, (ss.completedDays || 0) + (ss.remaining > 0 ? 1 : 0));
      rewardsInfo.textContent = ss.remaining === 0
        ? `Đã xong Chuỗi tìm kiếm Bing hôm nay (${ss.completedDays}/${ss.totalDays || 7} ngày · mốc ${ss.bonusPoints || 100}đ).`
        : `Chuỗi tìm kiếm Bing: cần ${ss.remaining} lượt (+${ss.todayPoints || 3}đ · ngày ${dayLabel}/${ss.totalDays || 7}, mốc ${ss.bonusPoints || 100}đ).`;
    } else if (res.pointProgressMax <= 0) {
      rewardsInfo.textContent = desktopKnown
        ? 'Microsoft Rewards trả về 0/0 điểm tìm kiếm Desktop hôm nay (chế độ Nhiệm vụ/Bạc hoặc đã hết lượt).'
        : 'Đã kiểm tra Daily Set (chưa đọc được điểm Desktop).';
    } else if (res.isCompleted) {
      rewardsInfo.textContent = 'Bạn đã hoàn thành chỉ tiêu tìm kiếm Desktop hôm nay!';
    } else {
      const pps = res.pointsPerSearch || 3;
      rewardsInfo.textContent = `Còn thiếu ${res.remainingPoints} điểm (~${res.remainingSearches} lượt tìm, ${pps} điểm/lượt).`;
    }
  }

  function requestRewardsStatus(live = false, manual = false) {
    if (refreshRewardsBtn) refreshRewardsBtn.disabled = true;
    if (live && rewardsInfo) {
      rewardsInfo.textContent = 'Đang kiểm tra trực tiếp từ rewards.bing.com/earn...';
    }
    chrome.runtime.sendMessage({ action: 'getRewardsStatus', live, manual }, (response) => {
      if (refreshRewardsBtn) refreshRewardsBtn.disabled = false;
      if (chrome.runtime.lastError) {
        renderRewardsStatus({ ok: false, reason: 'network_error', error: 'Không thể kết nối background.' });
        return;
      }
      renderRewardsStatus(response);
    });
  }

  function requestLiveRewardsSilent() {
    if (liveRewardsInFlight) return;
    liveRewardsInFlight = true;
    chrome.runtime.sendMessage({ action: 'getRewardsStatus', live: true, silent: true }, (response) => {
      liveRewardsInFlight = false;
      if (chrome.runtime.lastError) return;
      if (response && response.ok) {
        renderRewardsStatus(response);
      }
    });
  }

  function startLiveRewardsPolling() {
    if (liveRewardsPollId !== null) return;
    requestLiveRewardsSilent();
    liveRewardsPollId = setInterval(requestLiveRewardsSilent, LIVE_REWARDS_POLL_MS);
  }

  function stopLiveRewardsPolling() {
    if (liveRewardsPollId !== null) {
      clearInterval(liveRewardsPollId);
      liveRewardsPollId = null;
    }
  }

  async function loadAllSettings() {
    try {
      const settings = await storageLoad([
        'runMode',
        'tabsToOpen',
        'delayMode',
        'fixedDelaySeconds',
        'prioritizeDailySet',
        'autoKeepEarning',
        'autoVisualSearch',
        'runInBackground',
        'autoCloseTab',
        'antiDetectionEnabled',
        'stealthLevel',
        'useTrendingTopics',
        'trendingSources',
        'customTopics',
        'customTopicsSeeded',
      ]);

      const runMode = ALLOWED_RUN_MODES.includes(settings.runMode) ? settings.runMode : 'auto_desktop';
      runModeRadios.forEach((radio) => {
        radio.checked = radio.value === runMode;
      });
      if (manualCountWrap) {
        manualCountWrap.style.display = runMode === 'manual' ? 'block' : 'none';
      }

      const tabsCount = Number.isInteger(settings.tabsToOpen) && settings.tabsToOpen >= MIN_TABS && settings.tabsToOpen <= MAX_TABS
        ? settings.tabsToOpen
        : 1;
      if (tabsToOpenInput) tabsToOpenInput.value = tabsCount;
      const prioritizeDailySet = typeof settings.prioritizeDailySet === 'boolean' ? settings.prioritizeDailySet : true;
      const autoKeepEarning = typeof settings.autoKeepEarning === 'boolean' ? settings.autoKeepEarning : true;
      const autoVisualSearch = typeof settings.autoVisualSearch === 'boolean' ? settings.autoVisualSearch : true;
      if (prioritizeDailySetCheckbox) {
        prioritizeDailySetCheckbox.checked = prioritizeDailySet;
      }
      if (autoKeepEarningCheckbox) {
        autoKeepEarningCheckbox.checked = autoKeepEarning;
      }
      if (autoVisualSearchCheckbox) {
        autoVisualSearchCheckbox.checked = autoVisualSearch;
      }
      updateRunModeUI(runMode, tabsCount, prioritizeDailySet || autoKeepEarning || autoVisualSearch);

      const selectedMode = ALLOWED_DELAY_MODES.includes(settings.delayMode) ? settings.delayMode : 'random';
      delayModeRadios.forEach((radio) => {
        radio.checked = radio.value === selectedMode;
      });
      if (fixedDelayWrap) {
        fixedDelayWrap.style.display = selectedMode === 'fixed' ? 'block' : 'none';
      }
      if (fixedDelaySecondsInput) {
        const delaySec = Number.isInteger(settings.fixedDelaySeconds) &&
          settings.fixedDelaySeconds >= MIN_FIXED_DELAY &&
          settings.fixedDelaySeconds <= MAX_FIXED_DELAY
          ? settings.fixedDelaySeconds
          : 5;
        fixedDelaySecondsInput.value = delaySec;
      }

      if (useTrendingCheckbox) {
        useTrendingCheckbox.checked = typeof settings.useTrendingTopics === 'boolean' ? settings.useTrendingTopics : true;
      }
      if (runInBackgroundCheckbox) {
        runInBackgroundCheckbox.checked = typeof settings.runInBackground === 'boolean' ? settings.runInBackground : true;
      }
      if (autoCloseTabCheckbox) {
        autoCloseTabCheckbox.checked = typeof settings.autoCloseTab === 'boolean' ? settings.autoCloseTab : true;
      }

      const antiDetectionEnabled = typeof settings.antiDetectionEnabled === 'boolean'
        ? settings.antiDetectionEnabled
        : true;
      if (antiDetectionEnabledCheckbox) {
        antiDetectionEnabledCheckbox.checked = antiDetectionEnabled;
      }
      if (stealthLevelWrap) {
        stealthLevelWrap.style.display = antiDetectionEnabled ? 'block' : 'none';
      }
      const selectedStealthLevel = ALLOWED_STEALTH_LEVELS.includes(settings.stealthLevel)
        ? settings.stealthLevel
        : 'balanced';
      stealthLevelRadios.forEach((radio) => {
        radio.checked = radio.value === selectedStealthLevel;
      });

      const activeSources = Array.isArray(settings.trendingSources) && settings.trendingSources.length > 0
        ? settings.trendingSources.filter((id) => ALLOWED_TRENDING_SOURCES.includes(id))
        : ALLOWED_TRENDING_SOURCES;
      const effectiveSources = activeSources.length > 0 ? activeSources : ALLOWED_TRENDING_SOURCES;
      trendingSourceCheckboxes.forEach((cb) => {
        cb.checked = effectiveSources.includes(cb.value);
      });

      let customList = Array.isArray(settings.customTopics) ? settings.customTopics : null;
      if (!settings.customTopicsSeeded && (!customList || customList.length === 0)) {
        customList = DEFAULT_CUSTOM_TOPICS.slice();
        storageSave({ customTopics: customList, customTopicsSeeded: true }).catch(() => {});
      }
      if (customTopicsArea) {
        customTopicsArea.value = Array.isArray(customList) ? customList.join('\n') : '';
        updateCustomTopicsCount();
      }
    } catch (_err) {
      updateRunModeUI('auto_desktop', 1);
    }
  }

  const updateUI = (status) => {
    if (status.isRunning) {
      statusDisplay.textContent = 'Đang chạy...';
      statusDisplay.classList.add('running');
      startBtn.style.display = 'none';
      stopBtn.style.display = 'block';
      if (typeof status.openedTabs === 'number' && typeof status.totalTabs === 'number') {
        progressWrap.style.display = 'block';
        const pct = status.totalTabs > 0 ? Math.round((status.openedTabs / status.totalTabs) * 100) : 0;
        progressBar.style.width = `${pct}%`;
        if (status.phaseLabel) {
          progressText.textContent = status.phaseLabel;
        } else {
          progressText.textContent = status.totalTabs > 0
            ? `${status.openedTabs}/${status.totalTabs}`
            : 'Đang kiểm tra Rewards...';
        }
      }
      if (status.phase === 'checking') {
        if (rewardsInfo && openRewardsBtn && openRewardsBtn.style.display === 'block') {
          rewardsInfo.textContent = 'Đang kiểm tra trực tiếp Rewards & Daily Set...';
          openRewardsBtn.style.display = 'none';
        }
        if (dailySetInfo && /đăng nhập/i.test(dailySetInfo.textContent || '')) {
          dailySetInfo.textContent = 'Đang kiểm tra 3 nhiệm vụ Daily Set...';
        }
      }
      startLiveRewardsPolling();
    } else {
      statusDisplay.textContent = 'Sẵn sàng';
      statusDisplay.classList.remove('running');
      startBtn.style.display = 'block';
      stopBtn.style.display = 'none';
      progressWrap.style.display = 'none';
      progressBar.style.width = '0%';
      progressText.textContent = '0/0';
      stopLiveRewardsPolling();
      if (lastIsRunning) {
        requestRewardsStatus(false);
      }
    }
    lastIsRunning = Boolean(status.isRunning);
  };

  function requestStatus() {
    chrome.runtime.sendMessage({ action: 'getStatus' }, (response) => {
      if (chrome.runtime.lastError) return;
      if (!response || typeof response !== 'object') return;
      updateUI(response);
    });
  }

  function renderUpdateBanner(status) {
    currentUpdateStatus = status && typeof status === 'object' ? status : null;
    if (!updateBanner) return;
    if (!status || !status.ok || !status.hasUpdate || status.isDismissed) {
      updateBanner.style.display = 'none';
      return;
    }
    updateBanner.classList.toggle('critical', Boolean(status.critical));
    if (updateBannerTitle) {
      updateBannerTitle.textContent = status.critical
        ? `Cập nhật khẩn cấp v${status.latestVersion}`
        : `Có bản mới v${status.latestVersion}`;
    }
    if (updateBannerSub) {
      updateBannerSub.textContent =
        Array.isArray(status.notes) && status.notes.length > 0
          ? status.notes[0]
          : `Đang dùng v${status.currentVersion} · Giải nén đè & Reload`;
    }
    if (updateDismissBtn) {
      updateDismissBtn.style.display = status.critical ? 'none' : 'inline-block';
    }
    updateBanner.style.display = 'flex';
  }

  function requestUpdateCheck() {
    chrome.runtime.sendMessage({ action: 'checkForUpdate', force: false }, (response) => {
      if (chrome.runtime.lastError || !response) return;
      renderUpdateBanner(response);
    });
  }

  // Initialize
  if (headerVersion && chrome.runtime && typeof chrome.runtime.getManifest === 'function') {
    const manifestVersion = chrome.runtime.getManifest()?.version;
    if (manifestVersion) {
      headerVersion.textContent = `by duyaivy · v${manifestVersion}`;
    }
  }
  if (IS_EDGE && popupEdgeSettingsHint) {
    popupEdgeSettingsHint.style.display = 'block';
  }
  renderEdgeManualNotice(null);
  loadAllSettings().then(() => requestTrendingTopics(false));
  requestStatus();
  requestRewardsStatus(false);
  requestUpdateCheck();

  const pollInterval = 1000;
  const pollId = setInterval(requestStatus, pollInterval);
  window.addEventListener('pagehide', () => {
    clearInterval(pollId);
    stopLiveRewardsPolling();
  });

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === 'status') {
      updateUI(msg);
      if (!msg.isRunning) {
        requestRewardsStatus(false);
      }
    } else if (msg && msg.type === 'rewardsUpdated' && msg.status) {
      renderRewardsStatus(msg.status);
    }
  });

  // Tab navigation
  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');
      if (targetTab) switchTab(targetTab);
    });
  });

  // Open full Dashboard (options.html)
  optionsBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  // Rewards controls
  if (refreshRewardsBtn) {
    refreshRewardsBtn.addEventListener('click', () => {
      clearNotice();
      requestRewardsStatus(true, true);
    });
  }

  if (openRewardsBtn) {
    openRewardsBtn.addEventListener('click', () => {
      chrome.tabs.create({ url: 'https://rewards.bing.com/earn', active: true });
    });
  }

  if (edgeOpenEarnBtn) {
    edgeOpenEarnBtn.addEventListener('click', () => {
      chrome.tabs.create({ url: 'https://rewards.bing.com/earn', active: true });
    });
  }

  if (updateDownloadBtn) {
    updateDownloadBtn.addEventListener('click', () => {
      const targetUrl = currentUpdateStatus && (currentUpdateStatus.downloadUrl || currentUpdateStatus.releaseUrl);
      if (targetUrl) {
        chrome.tabs.create({ url: targetUrl, active: true });
      }
    });
  }

  if (updateOpenExtensionsBtn) {
    updateOpenExtensionsBtn.addEventListener('click', () => {
      const extId = chrome.runtime && chrome.runtime.id;
      const targetUrl = typeof RewardsUpdateUtils !== 'undefined'
        ? RewardsUpdateUtils.getExtensionsManageUrl(IS_EDGE, extId)
        : (IS_EDGE ? 'edge://extensions/' : 'chrome://extensions/');
      chrome.tabs.create({ url: targetUrl, active: true });
    });
  }

  if (updateDetailBtn) {
    updateDetailBtn.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('options.html#about'), active: true });
    });
  }

  if (updateDismissBtn) {
    updateDismissBtn.addEventListener('click', () => {
      const version = currentUpdateStatus && currentUpdateStatus.latestVersion;
      if (updateBanner) updateBanner.style.display = 'none';
      if (version) {
        chrome.runtime.sendMessage({ action: 'dismissUpdate', version }, () => {
          void chrome.runtime.lastError;
        });
      }
    });
  }

  startBtn.addEventListener('click', () => {
    clearNotice();
    chrome.runtime.sendMessage({ action: 'startOpeningTabs' }, (response) => {
      if (chrome.runtime.lastError) {
        console.error(chrome.runtime.lastError.message);
        showNotice('Không thể khởi động phiên tìm kiếm.', 'error');
        return;
      }
      if (response && response.success) {
        startBtn.disabled = true;
        statusDisplay.textContent = 'Bắt đầu...';
        window.close();
      }
    });
  });

  stopBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'stopOpeningTabs' }, (response) => {
      if (chrome.runtime.lastError) {
        console.error(chrome.runtime.lastError.message);
        return;
      }
      if (response && response.success) {
        stopBtn.disabled = true;
        statusDisplay.textContent = 'Đang dừng...';
        window.close();
      }
    });
  });

  // Tab 2: Quick Settings handlers
  runModeRadios.forEach((radio) => {
    radio.addEventListener('change', (e) => {
      if (manualCountWrap) {
        manualCountWrap.style.display = e.target.value === 'manual' ? 'block' : 'none';
      }
    });
  });

  delayModeRadios.forEach((radio) => {
    radio.addEventListener('change', (e) => {
      if (fixedDelayWrap) {
        fixedDelayWrap.style.display = e.target.value === 'fixed' ? 'block' : 'none';
      }
    });
  });

  if (antiDetectionEnabledCheckbox && stealthLevelWrap) {
    antiDetectionEnabledCheckbox.addEventListener('change', (e) => {
      stealthLevelWrap.style.display = e.target.checked ? 'block' : 'none';
    });
  }

  if (stealthDetailLink) {
    stealthDetailLink.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('options.html#stealth'), active: true });
    });
  }

  if (saveSettingsBtn) {
    saveSettingsBtn.addEventListener('click', async () => {
      let checkedRunMode = 'auto_desktop';
      runModeRadios.forEach((radio) => {
        if (radio.checked) checkedRunMode = radio.value;
      });
      const runMode = ALLOWED_RUN_MODES.includes(checkedRunMode) ? checkedRunMode : 'auto_desktop';

      const tabsToOpen = parseStrictPositiveInt(tabsToOpenInput ? tabsToOpenInput.value : '');
      let checkedDelayMode = 'random';
      delayModeRadios.forEach((radio) => {
        if (radio.checked) checkedDelayMode = radio.value;
      });
      const delayMode = ALLOWED_DELAY_MODES.includes(checkedDelayMode) ? checkedDelayMode : 'random';
      const fixedDelaySeconds = parseStrictPositiveInt(fixedDelaySecondsInput ? fixedDelaySecondsInput.value : '');

      if (runMode === 'manual' && (!Number.isInteger(tabsToOpen) || tabsToOpen < MIN_TABS || tabsToOpen > MAX_TABS)) {
        showNotice('Số lượt tìm kiếm không hợp lệ (1 đến 100).', 'error');
        return;
      }
      if (
        delayMode === 'fixed' &&
        (!Number.isInteger(fixedDelaySeconds) || fixedDelaySeconds < MIN_FIXED_DELAY || fixedDelaySeconds > MAX_FIXED_DELAY)
      ) {
        showNotice('Số giây delay không hợp lệ (1 đến 25 giây).', 'error');
        return;
      }

      let checkedStealthLevel = 'balanced';
      stealthLevelRadios.forEach((radio) => {
        if (radio.checked) checkedStealthLevel = radio.value;
      });
      const stealthLevel = ALLOWED_STEALTH_LEVELS.includes(checkedStealthLevel)
        ? checkedStealthLevel
        : 'balanced';

      const payload = {
        runMode,
        delayMode,
        antiDetectionEnabled: antiDetectionEnabledCheckbox ? Boolean(antiDetectionEnabledCheckbox.checked) : true,
        stealthLevel,
        prioritizeDailySet: prioritizeDailySetCheckbox ? Boolean(prioritizeDailySetCheckbox.checked) : true,
        autoKeepEarning: autoKeepEarningCheckbox ? Boolean(autoKeepEarningCheckbox.checked) : true,
        autoVisualSearch: autoVisualSearchCheckbox ? Boolean(autoVisualSearchCheckbox.checked) : true,
        useTrendingTopics: useTrendingCheckbox ? Boolean(useTrendingCheckbox.checked) : true,
        runInBackground: runInBackgroundCheckbox ? Boolean(runInBackgroundCheckbox.checked) : true,
        autoCloseTab: autoCloseTabCheckbox ? Boolean(autoCloseTabCheckbox.checked) : true,
      };
      if (Number.isInteger(tabsToOpen) && tabsToOpen >= MIN_TABS && tabsToOpen <= MAX_TABS) {
        payload.tabsToOpen = tabsToOpen;
      }
      if (
        Number.isInteger(fixedDelaySeconds) &&
        fixedDelaySeconds >= MIN_FIXED_DELAY &&
        fixedDelaySeconds <= MAX_FIXED_DELAY
      ) {
        payload.fixedDelaySeconds = fixedDelaySeconds;
      }

      try {
        await storageSave(payload);
        updateRunModeUI(
          runMode,
          payload.tabsToOpen || 1,
          payload.prioritizeDailySet || payload.autoKeepEarning || payload.autoVisualSearch
        );
        showNotice('Đã lưu tùy chọn!', 'info');
      } catch (_err) {
        showNotice('Không thể lưu tùy chọn.', 'error');
      }
    });
  }

  // Tab 3: Trending & Custom Topics handlers
  trendingSourceCheckboxes.forEach((cb) => {
    cb.addEventListener('change', async () => {
      const selected = getSelectedTrendingSources();
      if (selected.length === 0) {
        cb.checked = true;
        showNotice('Cần chọn ít nhất 1 nguồn tin tức.', 'error');
        return;
      }
      try {
        await storageSave({ trendingSources: selected });
        requestTrendingTopics(true);
      } catch (_err) {
        showNotice('Không thể lưu nguồn tin.', 'error');
      }
    });
  });

  if (refreshTrendingBtn) {
    refreshTrendingBtn.addEventListener('click', () => requestTrendingTopics(true));
  }

  if (customTopicsArea) {
    customTopicsArea.addEventListener('input', updateCustomTopicsCount);
  }

  if (saveTopicsBtn) {
    saveTopicsBtn.addEventListener('click', async () => {
      const topics = getCustomTopicsList();
      if (topics.length > MAX_CUSTOM_TOPICS) {
        showNotice(`Tối đa ${MAX_CUSTOM_TOPICS} chủ đề.`, 'error');
        return;
      }
      try {
        await storageSave({ customTopics: topics, customTopicsSeeded: true });
        updateCustomTopicsCount();
        showNotice('Đã lưu danh sách chủ đề!', 'info');
      } catch (_err) {
        showNotice('Không thể lưu chủ đề.', 'error');
      }
    });
  }

  if (loadMockBtn) {
    loadMockBtn.addEventListener('click', async () => {
      const mock = DEFAULT_CUSTOM_TOPICS.slice();
      if (customTopicsArea) customTopicsArea.value = mock.join('\n');
      updateCustomTopicsCount();
      try {
        await storageSave({ customTopics: mock, customTopicsSeeded: true });
        showNotice('Đã nạp 20 chủ đề mẫu!', 'info');
      } catch (_err) {
        showNotice('Không thể lưu 20 chủ đề mẫu.', 'error');
      }
    });
  }
});
