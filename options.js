const ALLOWED_DELAY_MODES = ['immediate', 'fixed', 'random'];
const ALLOWED_RUN_MODES = ['auto_desktop', 'manual'];
const ALLOWED_STEALTH_LEVELS = ['light', 'balanced', 'strict'];
const STEALTH_LEVEL_DESCRIPTIONS = {
  light: {
    badge: 'Nhẹ · Ưu tiên tốc độ',
    summary: 'Giả lập cơ bản để hoàn thành nhanh, ít dừng nghỉ.',
    bullets: [
      'Gõ nhanh theo nhịp (25–70ms/ký tự), ngắt nghỉ nhẹ 0.3–0.6s & gõ nhầm sửa 4%',
      'Cuộn 1–2 nhịp, di chuột 45%, mở FAQ 8%',
      'Click ~22% kết quả và đọc 2.5–4.8 giây rồi quay lại',
      'Nghỉ ngắn 8–16s mỗi 6–8 lượt · Delay ngẫu nhiên 3.5–11s',
    ],
  },
  balanced: {
    badge: 'Cân bằng · Khuyên dùng',
    summary: 'Cân đối giữa độ tự nhiên như người thật và tốc độ chạy.',
    bullets: [
      'Gõ tự nhiên theo nhịp (40–115ms/ký tự), ngắt nghỉ 0.4–1s & gõ nhầm sửa 8%',
      'Cuộn 2–4 nhịp (30% cuộn ngược), di chuột 70%, mở FAQ 15%',
      'Click ~45% kết quả và đọc 3.8–8.2 giây rồi quay lại',
      'Nghỉ ngắn 15–32s mỗi 4–6 lượt · Delay ngẫu nhiên 5–16s',
    ],
  },
  strict: {
    badge: 'An toàn cao · Chống cooldown 15 phút',
    summary: 'Giả lập đọc kỹ và giãn nhịp tối đa để giảm nguy cơ bị giới hạn điểm.',
    bullets: [
      'Gõ chậm theo nhịp (55–145ms/ký tự), ngắt nghỉ 0.5–1.5s & gõ nhầm sửa 11%',
      'Cuộn 3–5 nhịp (40% cuộn ngược), di chuột 85%, mở FAQ 22%',
      'Click ~65% kết quả và đọc 5.2–11.5 giây rồi quay lại',
      'Nghỉ dài 25–52s mỗi 3–4 lượt · Delay ngẫu nhiên 8–22s',
    ],
  },
};
const ALLOWED_TRENDING_SOURCES = ['google_trends', 'vnexpress', 'tuoitre', 'dantri', 'google_news'];
const MIN_TABS = 1;
const MAX_TABS = 100;
const MIN_FIXED_DELAY = 1;
const MAX_FIXED_DELAY = 25;
const MAX_UPLOAD_FILE_BYTES = 1024 * 1024;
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

/**
 * UI Module: Handles all DOM interactions and UI state.
 */
const UI = {
  init() {
    // Cache all DOM elements
    this.elements = {
      fileInput: document.getElementById('customTopicsFile'),
      saveButton: document.getElementById('save'),
      statusDiv: document.getElementById('status'),
      runModeRadios: document.querySelectorAll('input[name="runMode"]'),
      manualCountSettingDiv: document.getElementById('manualCountSetting'),
      tabsToOpenInput: document.getElementById('tabsToOpen'),
      delayModeRadios: document.querySelectorAll('input[name="delayMode"]'),
      fixedDelaySettingDiv: document.getElementById('fixedDelaySetting'),
      fixedDelaySecondsInput: document.getElementById('fixedDelaySeconds'),
      prioritizeDailySetCheckbox: document.getElementById('prioritizeDailySet'),
      autoKeepEarningCheckbox: document.getElementById('autoKeepEarning'),
      autoVisualSearchCheckbox: document.getElementById('autoVisualSearch'),
      runInBackgroundCheckbox: document.getElementById('runInBackground'),
      autoCloseTabCheckbox: document.getElementById('autoCloseTab'),
      antiDetectionEnabledCheckbox: document.getElementById('antiDetectionEnabled'),
      stealthSettingsPanelDiv: document.getElementById('stealthSettingsPanel'),
      stealthLevelRadios: document.querySelectorAll('input[name="stealthLevel"]'),
      stealthDetailTitle: document.getElementById('stealthDetailTitle'),
      stealthDetailSummary: document.getElementById('stealthDetailSummary'),
      stealthDetailList: document.getElementById('stealthDetailList'),
      humanTypingCheckbox: document.getElementById('humanTyping'),
      humanScrollCheckbox: document.getElementById('humanScroll'),
      humanClickResultCheckbox: document.getElementById('humanClickResult'),
      humanMicroBreaksCheckbox: document.getElementById('humanMicroBreaks'),
      naturalizeQueriesCheckbox: document.getElementById('naturalizeQueries'),
      useTrendingTopicsCheckbox: document.getElementById('useTrendingTopics'),
      trendingSourceCheckboxes: document.querySelectorAll('input[name="trendingSource"]'),
      trendingCountBadge: document.getElementById('trendingCountBadge'),
      trendingUpdatedAt: document.getElementById('trendingUpdatedAt'),
      refreshTrendingBtn: document.getElementById('refreshTrendingBtn'),
      copyTrendingBtn: document.getElementById('copyTrendingBtn'),
      trendingPreviewList: document.getElementById('trendingPreviewList'),
      customTopicsArea: document.getElementById('customTopicsArea'),
      customTopicsCount: document.getElementById('customTopicsCount'),
      saveCustomTopicsBtn: document.getElementById('saveCustomTopics'),
      loadMockTopicsBtn: document.getElementById('loadMockTopics'),
      sidebarNav: document.getElementById('sidebar-nav'),
      contentSections: document.querySelectorAll('.content-section'),
      navLinks: document.querySelectorAll('#sidebar-nav a'),
      signatureDiv: document.getElementById('signature'),
      versionDisplay: document.getElementById('version-display'),
      runLogsTable: document.querySelector('#runLogsTable tbody'),
      clearLogsBtn: document.getElementById('clearLogs'),
      resetSeenBtn: document.getElementById('resetSeen'),
      edgeManualBanner: document.getElementById('edgeManualBanner'),
      optionsOpenEarnBtn: document.getElementById('optionsOpenEarnBtn'),
      aboutUpdateBadge: document.getElementById('aboutUpdateBadge'),
      updateStatusBox: document.getElementById('updateStatusBox'),
      updateStatusTitle: document.getElementById('updateStatusTitle'),
      updateStatusDesc: document.getElementById('updateStatusDesc'),
      checkUpdateBtn: document.getElementById('checkUpdateBtn'),
      updateNotesList: document.getElementById('updateNotesList'),
      updateActionRow: document.getElementById('updateActionRow'),
      optionsDownloadUpdateBtn: document.getElementById('optionsDownloadUpdateBtn'),
      optionsOpenExtensionsBtn: document.getElementById('optionsOpenExtensionsBtn'),
      optionsOpenReleaseBtn: document.getElementById('optionsOpenReleaseBtn'),
      updateHowToHint: document.getElementById('updateHowToHint'),
    };
    if (IS_EDGE && this.elements.edgeManualBanner) {
      this.elements.edgeManualBanner.style.display = 'flex';
    }
    if (this.elements.optionsOpenEarnBtn) {
      this.elements.optionsOpenEarnBtn.addEventListener('click', () => {
        chrome.tabs.create({ url: 'https://rewards.bing.com/earn', active: true });
      });
    }
  },

  showStatus(message, duration = 3000, isError = false) {
    const statusDiv = this.elements.statusDiv;
    statusDiv.textContent = message;
    statusDiv.classList.toggle('error', Boolean(isError));
    statusDiv.style.display = 'block';
    clearTimeout(statusDiv.timeoutId);
    statusDiv.timeoutId = setTimeout(() => {
      statusDiv.style.display = 'none';
      statusDiv.classList.remove('error');
      statusDiv.textContent = '';
    }, duration);
  },

  displayVersionAndSignature() {
    const manifest = chrome.runtime.getManifest();
    const version = manifest.version;
    const year = new Date().getFullYear();
    const signatureText = `Rewards Helper ©${year} · by duyaivy · v${version}`;

    if (this.elements.signatureDiv) this.elements.signatureDiv.textContent = signatureText;
    if (this.elements.versionDisplay) this.elements.versionDisplay.textContent = version;
  },

  renderStealthLevelDetail(level) {
    const info = STEALTH_LEVEL_DESCRIPTIONS[level] || STEALTH_LEVEL_DESCRIPTIONS.balanced;
    if (this.elements.stealthDetailTitle) {
      this.elements.stealthDetailTitle.textContent = info.badge;
    }
    if (this.elements.stealthDetailSummary) {
      this.elements.stealthDetailSummary.textContent = info.summary;
    }
    if (this.elements.stealthDetailList) {
      const list = this.elements.stealthDetailList;
      while (list.firstChild) {
        list.removeChild(list.firstChild);
      }
      for (const item of info.bullets) {
        const li = document.createElement('li');
        li.textContent = item;
        list.appendChild(li);
      }
    }
  },

  populateSettings(settings) {
    if (settings.customTopics && Array.isArray(settings.customTopics) && settings.customTopics.length) {
      this.elements.customTopicsArea.value = settings.customTopics.join('\n');
    } else {
      this.elements.customTopicsArea.value = '';
      this.elements.customTopicsArea.placeholder = 'Nhập mỗi chủ đề trên một dòng...\nVí dụ:\nLịch sử Việt Nam\nCông thức nấu ăn';
    }
    this.updateTopicsCount();

    if (Number.isInteger(settings.tabsToOpen) && settings.tabsToOpen >= MIN_TABS && settings.tabsToOpen <= MAX_TABS) {
      this.elements.tabsToOpenInput.value = settings.tabsToOpen;
    }

    const selectedRunMode = ALLOWED_RUN_MODES.includes(settings.runMode)
      ? settings.runMode
      : 'auto_desktop';
    if (this.elements.runModeRadios) {
      this.elements.runModeRadios.forEach((radio) => {
        radio.checked = radio.value === selectedRunMode;
      });
    }
    if (this.elements.manualCountSettingDiv) {
      this.elements.manualCountSettingDiv.style.display = selectedRunMode === 'manual' ? 'block' : 'none';
    }
    if (
      Number.isInteger(settings.fixedDelaySeconds) &&
      settings.fixedDelaySeconds >= MIN_FIXED_DELAY &&
      settings.fixedDelaySeconds <= MAX_FIXED_DELAY
    ) {
      this.elements.fixedDelaySecondsInput.value = settings.fixedDelaySeconds;
    }

    const selectedMode = ALLOWED_DELAY_MODES.includes(settings.delayMode)
      ? settings.delayMode
      : 'random';
    this.elements.delayModeRadios.forEach((radio) => {
      radio.checked = radio.value === selectedMode;
    });

    this.elements.fixedDelaySettingDiv.style.display = selectedMode === 'fixed' ? 'block' : 'none';

    if (this.elements.prioritizeDailySetCheckbox) {
      this.elements.prioritizeDailySetCheckbox.checked =
        typeof settings.prioritizeDailySet === 'boolean' ? settings.prioritizeDailySet : true;
    }
    if (this.elements.autoKeepEarningCheckbox) {
      this.elements.autoKeepEarningCheckbox.checked =
        typeof settings.autoKeepEarning === 'boolean' ? settings.autoKeepEarning : true;
    }
    if (this.elements.autoVisualSearchCheckbox) {
      this.elements.autoVisualSearchCheckbox.checked =
        typeof settings.autoVisualSearch === 'boolean' ? settings.autoVisualSearch : true;
    }
    if (this.elements.runInBackgroundCheckbox) {
      this.elements.runInBackgroundCheckbox.checked =
        typeof settings.runInBackground === 'boolean' ? settings.runInBackground : true;
    }
    if (this.elements.autoCloseTabCheckbox) {
      this.elements.autoCloseTabCheckbox.checked =
        typeof settings.autoCloseTab === 'boolean' ? settings.autoCloseTab : true;
    }
    const antiDetectionEnabled =
      typeof settings.antiDetectionEnabled === 'boolean' ? settings.antiDetectionEnabled : true;
    if (this.elements.antiDetectionEnabledCheckbox) {
      this.elements.antiDetectionEnabledCheckbox.checked = antiDetectionEnabled;
    }
    if (this.elements.stealthSettingsPanelDiv) {
      this.elements.stealthSettingsPanelDiv.style.display = antiDetectionEnabled ? 'block' : 'none';
    }
    const selectedStealthLevel = ALLOWED_STEALTH_LEVELS.includes(settings.stealthLevel)
      ? settings.stealthLevel
      : 'balanced';
    if (this.elements.stealthLevelRadios) {
      this.elements.stealthLevelRadios.forEach((radio) => {
        radio.checked = radio.value === selectedStealthLevel;
      });
    }
    this.renderStealthLevelDetail(selectedStealthLevel);
    if (this.elements.humanTypingCheckbox) {
      this.elements.humanTypingCheckbox.checked =
        typeof settings.humanTyping === 'boolean' ? settings.humanTyping : true;
    }
    if (this.elements.humanScrollCheckbox) {
      this.elements.humanScrollCheckbox.checked =
        typeof settings.humanScroll === 'boolean' ? settings.humanScroll : true;
    }
    if (this.elements.humanClickResultCheckbox) {
      this.elements.humanClickResultCheckbox.checked =
        typeof settings.humanClickResult === 'boolean' ? settings.humanClickResult : true;
    }
    if (this.elements.humanMicroBreaksCheckbox) {
      this.elements.humanMicroBreaksCheckbox.checked =
        typeof settings.humanMicroBreaks === 'boolean' ? settings.humanMicroBreaks : true;
    }
    if (this.elements.naturalizeQueriesCheckbox) {
      this.elements.naturalizeQueriesCheckbox.checked =
        typeof settings.naturalizeQueries === 'boolean' ? settings.naturalizeQueries : true;
    }
    if (this.elements.useTrendingTopicsCheckbox) {
      this.elements.useTrendingTopicsCheckbox.checked =
        typeof settings.useTrendingTopics === 'boolean' ? settings.useTrendingTopics : true;
    }

    const activeSources = Array.isArray(settings.trendingSources) && settings.trendingSources.length > 0
      ? settings.trendingSources.filter((id) => ALLOWED_TRENDING_SOURCES.includes(id))
      : ALLOWED_TRENDING_SOURCES;
    const effectiveSources = activeSources.length > 0 ? activeSources : ALLOWED_TRENDING_SOURCES;
    if (this.elements.trendingSourceCheckboxes) {
      this.elements.trendingSourceCheckboxes.forEach((cb) => {
        cb.checked = effectiveSources.includes(cb.value);
      });
    }

    if (this.elements.runLogsTable) {
      this.renderLogs(Array.isArray(settings.runLogs) ? settings.runLogs : []);
    }
  },

  renderLogs(logs) {
    const tbody = this.elements.runLogsTable;
    if (!tbody) return;

    while (tbody.firstChild) {
      tbody.removeChild(tbody.firstChild);
    }

    if (!Array.isArray(logs) || logs.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 3;
      td.style.padding = '8px';
      td.style.color = '#666';
      td.textContent = 'Không có nhật ký trong 7 ngày.';
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    // Sort logs descending by time
    const sorted = logs.slice().sort((a, b) => (b?.time || 0) - (a?.time || 0));
    for (const entry of sorted) {
      const tr = document.createElement('tr');

      const dateTd = document.createElement('td');
      dateTd.style.padding = '6px';
      dateTd.style.borderBottom = '1px solid #f0f0f0';
      dateTd.textContent = entry && entry.time ? new Date(entry.time).toLocaleString() : '';

      const countTd = document.createElement('td');
      countTd.style.padding = '6px';
      countTd.style.borderBottom = '1px solid #f0f0f0';
      countTd.textContent = String(entry && typeof entry.count === 'number' ? entry.count : 0);

      const topicsTd = document.createElement('td');
      topicsTd.style.padding = '6px';
      topicsTd.style.borderBottom = '1px solid #f0f0f0';
      topicsTd.textContent = entry && Array.isArray(entry.topics) ? entry.topics.join(', ') : '';

      tr.appendChild(dateTd);
      tr.appendChild(countTd);
      tr.appendChild(topicsTd);
      tbody.appendChild(tr);
    }
  },

  getGeneralSettings() {
    let checkedRunMode = 'auto_desktop';
    if (this.elements.runModeRadios) {
      this.elements.runModeRadios.forEach((radio) => {
        if (radio.checked) checkedRunMode = radio.value;
      });
    }
    const runMode = ALLOWED_RUN_MODES.includes(checkedRunMode) ? checkedRunMode : 'auto_desktop';
    const tabsToOpen = parseStrictPositiveInt(this.elements.tabsToOpenInput.value);
    let checkedValue = 'random';
    this.elements.delayModeRadios.forEach((radio) => {
      if (radio.checked) checkedValue = radio.value;
    });
    const delayMode = ALLOWED_DELAY_MODES.includes(checkedValue) ? checkedValue : 'random';
    const fixedDelaySeconds = parseStrictPositiveInt(this.elements.fixedDelaySecondsInput.value);
    const prioritizeDailySet = this.elements.prioritizeDailySetCheckbox
      ? Boolean(this.elements.prioritizeDailySetCheckbox.checked)
      : true;
    const autoKeepEarning = this.elements.autoKeepEarningCheckbox
      ? Boolean(this.elements.autoKeepEarningCheckbox.checked)
      : true;
    const autoVisualSearch = this.elements.autoVisualSearchCheckbox
      ? Boolean(this.elements.autoVisualSearchCheckbox.checked)
      : true;
    const runInBackground = this.elements.runInBackgroundCheckbox
      ? Boolean(this.elements.runInBackgroundCheckbox.checked)
      : true;
    const autoCloseTab = this.elements.autoCloseTabCheckbox
      ? Boolean(this.elements.autoCloseTabCheckbox.checked)
      : true;
    const antiDetectionEnabled = this.elements.antiDetectionEnabledCheckbox
      ? Boolean(this.elements.antiDetectionEnabledCheckbox.checked)
      : true;
    let checkedStealthLevel = 'balanced';
    if (this.elements.stealthLevelRadios) {
      this.elements.stealthLevelRadios.forEach((radio) => {
        if (radio.checked) checkedStealthLevel = radio.value;
      });
    }
    const stealthLevel = ALLOWED_STEALTH_LEVELS.includes(checkedStealthLevel)
      ? checkedStealthLevel
      : 'balanced';
    const humanTyping = this.elements.humanTypingCheckbox
      ? Boolean(this.elements.humanTypingCheckbox.checked)
      : true;
    const humanScroll = this.elements.humanScrollCheckbox
      ? Boolean(this.elements.humanScrollCheckbox.checked)
      : true;
    const humanClickResult = this.elements.humanClickResultCheckbox
      ? Boolean(this.elements.humanClickResultCheckbox.checked)
      : true;
    const humanMicroBreaks = this.elements.humanMicroBreaksCheckbox
      ? Boolean(this.elements.humanMicroBreaksCheckbox.checked)
      : true;
    const naturalizeQueries = this.elements.naturalizeQueriesCheckbox
      ? Boolean(this.elements.naturalizeQueriesCheckbox.checked)
      : true;
    const useTrendingTopics = this.elements.useTrendingTopicsCheckbox
      ? Boolean(this.elements.useTrendingTopicsCheckbox.checked)
      : true;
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
      antiDetectionEnabled,
      stealthLevel,
      humanTyping,
      humanScroll,
      humanClickResult,
      humanMicroBreaks,
      naturalizeQueries,
      useTrendingTopics,
    };
  },

  getCustomTopics() {
    return this.elements.customTopicsArea.value.split(/\r?\n/).map((t) => t.trim()).filter((t) => t !== '');
  },

  setCustomTopics(text) {
    this.elements.customTopicsArea.value = text;
    this.updateTopicsCount();
  },

  updateTopicsCount() {
    if (!this.elements.customTopicsCount) return;
    const count = this.getCustomTopics().length;
    this.elements.customTopicsCount.textContent = `${count} chủ đề`;
  },

  getSelectedTrendingSources() {
    if (!this.elements.trendingSourceCheckboxes) return ALLOWED_TRENDING_SOURCES.slice();
    const selected = [];
    this.elements.trendingSourceCheckboxes.forEach((cb) => {
      if (cb.checked && ALLOWED_TRENDING_SOURCES.includes(cb.value)) {
        selected.push(cb.value);
      }
    });
    return selected;
  },

  renderTrendingPreview(data) {
    const listEl = this.elements.trendingPreviewList;
    const badgeEl = this.elements.trendingCountBadge;
    const metaEl = this.elements.trendingUpdatedAt;
    const topics = data && Array.isArray(data.topics) ? data.topics : [];

    if (badgeEl) {
      badgeEl.textContent = `${topics.length} từ khóa`;
    }
    if (metaEl) {
      if (data && data.fetchedAt) {
        const timeStr = new Date(data.fetchedAt).toLocaleString();
        const sourceCount = Array.isArray(data.sourcesSucceeded) ? data.sourcesSucceeded.length : 0;
        metaEl.textContent = data.staleFallback
          ? `Đang dùng bản lưu tạm (${timeStr}) — không thể làm mới trực tuyến.`
          : `Cập nhật lúc ${timeStr} (${sourceCount} nguồn thành công).`;
      } else {
        metaEl.textContent = (data && data.error) || 'Chưa tải được dữ liệu tin nóng hôm nay.';
      }
    }
    if (!listEl) return;

    while (listEl.firstChild) {
      listEl.removeChild(listEl.firstChild);
    }

    if (topics.length === 0) {
      const li = document.createElement('li');
      li.textContent = 'Chưa có từ khóa nào. Nhấn "Cập nhật tin hot ngay" để tải từ các trang báo.';
      listEl.appendChild(li);
      return;
    }

    const previewItems = topics.slice(0, 15);
    for (const item of previewItems) {
      const li = document.createElement('li');
      li.textContent = String(item);
      listEl.appendChild(li);
    }
  },

  switchSection(targetLink) {
    const sectionId = targetLink.getAttribute('data-section');
    this.elements.navLinks.forEach((link) => link.classList.remove('active'));
    targetLink.classList.add('active');
    this.elements.contentSections.forEach((section) => {
      section.classList.toggle('active', section.id === sectionId);
    });
  },

  renderUpdateStatus(data) {
    const box = this.elements.updateStatusBox;
    const titleEl = this.elements.updateStatusTitle;
    const descEl = this.elements.updateStatusDesc;
    const notesEl = this.elements.updateNotesList;
    const actionRow = this.elements.updateActionRow;
    const howToHint = this.elements.updateHowToHint;
    const navBadge = this.elements.aboutUpdateBadge;
    if (!box || !titleEl || !descEl) return;

    box.classList.remove('has-update', 'critical');
    if (notesEl) {
      while (notesEl.firstChild) notesEl.removeChild(notesEl.firstChild);
      notesEl.style.display = 'none';
    }

    if (!data || !data.ok) {
      titleEl.textContent = 'Không thể kiểm tra cập nhật';
      descEl.textContent = (data && data.error) || 'Vui lòng thử lại sau hoặc kiểm tra kết nối mạng.';
      if (actionRow) actionRow.style.display = 'none';
      if (howToHint) howToHint.style.display = 'none';
      if (navBadge) navBadge.style.display = 'none';
      return;
    }

    const checkedTime = data.checkedAt ? new Date(data.checkedAt).toLocaleString() : '';
    if (data.hasUpdate) {
      box.classList.add('has-update');
      if (data.critical) box.classList.add('critical');
      titleEl.textContent = data.critical
        ? `Cập nhật khẩn cấp: v${data.latestVersion}`
        : `Có phiên bản mới: v${data.latestVersion}`;
      const datePart = data.publishedAt ? ` · Phát hành ${data.publishedAt}` : '';
      descEl.textContent = `Bạn đang dùng v${data.currentVersion}${datePart}.`;

      if (notesEl && Array.isArray(data.notes) && data.notes.length > 0) {
        for (const note of data.notes) {
          const li = document.createElement('li');
          li.textContent = String(note);
          notesEl.appendChild(li);
        }
        notesEl.style.display = 'block';
      }
      if (actionRow) actionRow.style.display = 'flex';
      if (howToHint) howToHint.style.display = 'block';
      if (navBadge) navBadge.style.display = 'inline-block';
    } else {
      titleEl.textContent = `Bạn đang dùng bản mới nhất (v${data.currentVersion})`;
      descEl.textContent = checkedTime
        ? `Đã kiểm tra lúc ${checkedTime}.`
        : 'Chưa có bản phát hành mới hơn.';
      if (actionRow) actionRow.style.display = 'none';
      if (howToHint) howToHint.style.display = 'none';
      if (navBadge) navBadge.style.display = 'none';
    }
  },
};

/**
 * Storage Module: Handles chrome.storage.local operations with lastError checks.
 */
const Storage = {
  load(keys) {
    return new Promise((resolve, reject) => {
      chrome.storage.local.get(keys, (result) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve(result || {});
      });
    });
  },
  save(settings) {
    return new Promise((resolve, reject) => {
      chrome.storage.local.set(settings, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve();
      });
    });
  },
  remove(key) {
    return new Promise((resolve, reject) => {
      chrome.storage.local.remove(key, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve();
      });
    });
  },
};

/**
 * App Module: The main controller that wires everything together.
 */
const App = {
  lastTrendingTopics: [],
  lastUpdateStatus: null,

  async init() {
    UI.init();
    this.bindEvents();
    UI.displayVersionAndSignature();
    try {
      const settings = await Storage.load([
        'customTopics',
        'customTopicsSeeded',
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
        'humanTyping',
        'humanScroll',
        'humanClickResult',
        'humanMicroBreaks',
        'naturalizeQueries',
        'useTrendingTopics',
        'trendingSources',
        'runLogs',
      ]);
      if (!settings.customTopicsSeeded && (!Array.isArray(settings.customTopics) || settings.customTopics.length === 0)) {
        settings.customTopics = DEFAULT_CUSTOM_TOPICS.slice();
        try {
          await Storage.save({ customTopics: settings.customTopics, customTopicsSeeded: true });
        } catch (seedError) {
          console.error('Failed to persist default mock topics:', seedError);
        }
      }
      UI.populateSettings(settings);
      if (window.location.hash === '#stealth' && UI.elements.stealthSettingsPanelDiv) {
        requestAnimationFrame(() => {
          UI.elements.stealthSettingsPanelDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      } else if (window.location.hash === '#about') {
        const aboutLink = document.querySelector('#sidebar-nav a[data-section="about"]');
        if (aboutLink) UI.switchSection(aboutLink);
      }
      this.loadTrendingPreview(false);
      this.checkUpdate(false);
    } catch (error) {
      console.error('Failed to load settings:', error);
      UI.populateSettings({});
      UI.showStatus('Không thể tải cài đặt từ bộ nhớ.', 4000, true);
    }
  },

  bindEvents() {
    UI.elements.saveButton.addEventListener('click', this.handleSaveGeneral.bind(this));
    UI.elements.fileInput.addEventListener('change', this.handleFileSelect.bind(this));
    UI.elements.saveCustomTopicsBtn.addEventListener('click', this.handleSaveCustomTopics.bind(this));
    if (UI.elements.loadMockTopicsBtn) {
      UI.elements.loadMockTopicsBtn.addEventListener('click', this.handleLoadMockTopics.bind(this));
    }
    if (UI.elements.refreshTrendingBtn) {
      UI.elements.refreshTrendingBtn.addEventListener('click', () => this.loadTrendingPreview(true));
    }
    if (UI.elements.copyTrendingBtn) {
      UI.elements.copyTrendingBtn.addEventListener('click', this.handleCopyTrendingToCustom.bind(this));
    }
    if (UI.elements.trendingSourceCheckboxes) {
      UI.elements.trendingSourceCheckboxes.forEach((cb) => {
        cb.addEventListener('change', this.handleTrendingSourceChange.bind(this));
      });
    }
    UI.elements.customTopicsArea.addEventListener('input', () => UI.updateTopicsCount());
    UI.elements.sidebarNav.addEventListener('click', this.handleSidebarNav.bind(this));
    if (UI.elements.runModeRadios) {
      UI.elements.runModeRadios.forEach((radio) => {
        radio.addEventListener('change', (e) => {
          if (UI.elements.manualCountSettingDiv) {
            UI.elements.manualCountSettingDiv.style.display = e.target.value === 'manual' ? 'block' : 'none';
          }
        });
      });
    }
    UI.elements.delayModeRadios.forEach((radio) => {
      radio.addEventListener('change', (e) => {
        UI.elements.fixedDelaySettingDiv.style.display = e.target.value === 'fixed' ? 'block' : 'none';
      });
    });
    if (UI.elements.antiDetectionEnabledCheckbox && UI.elements.stealthSettingsPanelDiv) {
      UI.elements.antiDetectionEnabledCheckbox.addEventListener('change', (e) => {
        UI.elements.stealthSettingsPanelDiv.style.display = e.target.checked ? 'block' : 'none';
      });
    }
    if (UI.elements.stealthLevelRadios) {
      UI.elements.stealthLevelRadios.forEach((radio) => {
        radio.addEventListener('change', (e) => {
          if (e.target && e.target.checked) {
            UI.renderStealthLevelDetail(e.target.value);
          }
        });
      });
    }

    if (UI.elements.clearLogsBtn) UI.elements.clearLogsBtn.addEventListener('click', this.handleClearLogs.bind(this));
    if (UI.elements.resetSeenBtn) UI.elements.resetSeenBtn.addEventListener('click', this.handleResetSeenTopics.bind(this));
    if (UI.elements.checkUpdateBtn) {
      UI.elements.checkUpdateBtn.addEventListener('click', () => this.checkUpdate(true));
    }
    if (UI.elements.optionsDownloadUpdateBtn) {
      UI.elements.optionsDownloadUpdateBtn.addEventListener('click', () => {
        const url = this.lastUpdateStatus && (this.lastUpdateStatus.downloadUrl || this.lastUpdateStatus.releaseUrl);
        if (url) chrome.tabs.create({ url, active: true });
      });
    }
    if (UI.elements.optionsOpenExtensionsBtn) {
      UI.elements.optionsOpenExtensionsBtn.addEventListener('click', () => {
        const extId = chrome.runtime && chrome.runtime.id;
        const url = typeof RewardsUpdateUtils !== 'undefined'
          ? RewardsUpdateUtils.getExtensionsManageUrl(IS_EDGE, extId)
          : (IS_EDGE ? 'edge://extensions/' : 'chrome://extensions/');
        chrome.tabs.create({ url, active: true });
      });
    }
    if (UI.elements.optionsOpenReleaseBtn) {
      UI.elements.optionsOpenReleaseBtn.addEventListener('click', () => {
        const url = this.lastUpdateStatus && this.lastUpdateStatus.releaseUrl;
        if (url) chrome.tabs.create({ url, active: true });
      });
    }
  },

  handleSidebarNav(e) {
    const targetLink = e.target && typeof e.target.closest === 'function'
      ? e.target.closest('a[data-section]')
      : (e.target && e.target.tagName === 'A' ? e.target : null);
    if (targetLink) {
      e.preventDefault();
      UI.switchSection(targetLink);
    }
  },

  async handleSaveGeneral() {
    const {
      runMode,
      tabsToOpen,
      delayMode,
      fixedDelaySeconds,
      prioritizeDailySet,
      autoKeepEarning,
      autoVisualSearch,
      runInBackground,
      autoCloseTab,
      antiDetectionEnabled,
      stealthLevel,
      humanTyping,
      humanScroll,
      humanClickResult,
      humanMicroBreaks,
      naturalizeQueries,
      useTrendingTopics,
    } = UI.getGeneralSettings();
    if (runMode === 'manual' && (!Number.isInteger(tabsToOpen) || tabsToOpen < MIN_TABS || tabsToOpen > MAX_TABS)) {
      return UI.showStatus('Số lượt tìm kiếm không hợp lệ (phải từ 1 đến 100).', 4000, true);
    }
    if (
      delayMode === 'fixed' &&
      (!Number.isInteger(fixedDelaySeconds) || fixedDelaySeconds < MIN_FIXED_DELAY || fixedDelaySeconds > MAX_FIXED_DELAY)
    ) {
      return UI.showStatus('Số giây delay không hợp lệ (phải từ 1 đến 25 giây).', 4000, true);
    }

    const payload = {
      runMode,
      delayMode,
      prioritizeDailySet,
      autoKeepEarning,
      autoVisualSearch,
      runInBackground,
      autoCloseTab,
      antiDetectionEnabled,
      stealthLevel,
      humanTyping,
      humanScroll,
      humanClickResult,
      humanMicroBreaks,
      naturalizeQueries,
      useTrendingTopics,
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
      await Storage.save(payload);
      UI.showStatus('Đã lưu cài đặt chung!');
    } catch (error) {
      console.error('Failed to save general settings:', error);
      UI.showStatus('Không thể lưu cài đặt chung. Vui lòng thử lại.', 4000, true);
    }
  },

  handleFileSelect(event) {
    const input = event.target;
    const file = input.files && input.files[0];
    if (!file || !file.name.toLowerCase().endsWith('.txt')) {
      input.value = '';
      return UI.showStatus('Vui lòng chọn một tệp .txt.', 3000, true);
    }
    if (file.size > MAX_UPLOAD_FILE_BYTES) {
      input.value = '';
      return UI.showStatus('Tệp quá lớn (tối đa 1 MB).', 4000, true);
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const topics = String(e.target.result || '')
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => line !== '');
        if (topics.length === 0) {
          UI.showStatus('Tệp không có nội dung hoặc định dạng không đúng.', 3000, true);
          return;
        }
        if (topics.length > MAX_CUSTOM_TOPICS) {
          UI.showStatus(`Số lượng chủ đề vượt quá giới hạn (tối đa ${MAX_CUSTOM_TOPICS} chủ đề).`, 4000, true);
          return;
        }
        await Storage.save({ customTopics: topics, customTopicsSeeded: true });
        UI.setCustomTopics(topics.join('\n'));
        UI.showStatus(`Đã tải lên ${topics.length} chủ đề từ tệp.`, 4000);
      } catch (error) {
        console.error('Failed to save uploaded custom topics:', error);
        UI.showStatus('Không thể lưu danh sách chủ đề từ tệp.', 4000, true);
      } finally {
        input.value = '';
      }
    };
    reader.onerror = () => {
      input.value = '';
      UI.showStatus('Đã xảy ra lỗi khi đọc tệp.', 3000, true);
    };
    reader.readAsText(file);
  },

  async handleSaveCustomTopics() {
    const topics = UI.getCustomTopics();
    if (topics.length > MAX_CUSTOM_TOPICS) {
      return UI.showStatus(`Số lượng chủ đề vượt quá giới hạn (tối đa ${MAX_CUSTOM_TOPICS} chủ đề).`, 4000, true);
    }
    try {
      await Storage.save({ customTopics: topics, customTopicsSeeded: true });
      UI.updateTopicsCount();
      UI.showStatus('Danh sách chủ đề tùy chỉnh đã được lưu.');
    } catch (error) {
      console.error('Failed to save custom topics:', error);
      UI.showStatus('Không thể lưu danh sách chủ đề tùy chỉnh.', 4000, true);
    }
  },

  loadTrendingPreview(forceRefresh = false) {
    if (!chrome.runtime || typeof chrome.runtime.sendMessage !== 'function') return;
    if (UI.elements.refreshTrendingBtn) {
      UI.elements.refreshTrendingBtn.disabled = true;
    }
    if (forceRefresh && UI.elements.trendingUpdatedAt) {
      UI.elements.trendingUpdatedAt.textContent = 'Đang cập nhật tin nóng từ các trang báo...';
    }

    const action = forceRefresh ? 'refreshTrendingTopics' : 'getTrendingTopics';
    const sourceIds = UI.getSelectedTrendingSources();
    chrome.runtime.sendMessage({ action, sourceIds }, (response) => {
      if (UI.elements.refreshTrendingBtn) {
        UI.elements.refreshTrendingBtn.disabled = false;
      }
      if (chrome.runtime.lastError || !response) {
        UI.renderTrendingPreview({ ok: false, topics: [], error: 'Không thể tải tin nóng hôm nay.' });
        if (forceRefresh) {
          UI.showStatus('Không thể cập nhật tin nóng.', 4000, true);
        }
        return;
      }
      this.lastTrendingTopics = Array.isArray(response.topics) ? response.topics.slice() : [];
      UI.renderTrendingPreview(response);
      if (forceRefresh) {
        if (response.ok) {
          UI.showStatus(`Đã cập nhật ${this.lastTrendingTopics.length} từ khóa hot hôm nay!`);
        } else {
          UI.showStatus(response.error || 'Không thể cập nhật tin nóng.', 4000, true);
        }
      }
    });
  },

  async handleTrendingSourceChange(event) {
    const selected = UI.getSelectedTrendingSources();
    if (selected.length === 0) {
      if (event && event.target) event.target.checked = true;
      return UI.showStatus('Cần chọn ít nhất 1 nguồn tin tức.', 3000, true);
    }
    try {
      await Storage.save({ trendingSources: selected });
      this.loadTrendingPreview(true);
    } catch (error) {
      console.error('Failed to save trending sources:', error);
      UI.showStatus('Không thể lưu lựa chọn nguồn tin.', 4000, true);
    }
  },

  async handleCopyTrendingToCustom() {
    if (!this.lastTrendingTopics || this.lastTrendingTopics.length === 0) {
      return UI.showStatus('Chưa có từ khóa tin nóng để sao chép.', 3000, true);
    }
    UI.setCustomTopics(this.lastTrendingTopics.join('\n'));
    try {
      await Storage.save({ customTopics: this.lastTrendingTopics, customTopicsSeeded: true });
      UI.showStatus(`Đã chép và lưu ${this.lastTrendingTopics.length} từ khóa tin nóng!`);
    } catch (error) {
      console.error('Failed to copy trending topics:', error);
      UI.showStatus('Không thể lưu danh sách từ khóa.', 4000, true);
    }
  },

  async handleLoadMockTopics() {
    const mockTopics = DEFAULT_CUSTOM_TOPICS.slice();
    UI.setCustomTopics(mockTopics.join('\n'));
    try {
      await Storage.save({ customTopics: mockTopics, customTopicsSeeded: true });
      UI.showStatus(`Đã nạp và lưu ${mockTopics.length} chủ đề mẫu.`);
    } catch (error) {
      console.error('Failed to save mock custom topics:', error);
      UI.showStatus('Không thể lưu 20 chủ đề mẫu.', 4000, true);
    }
  },

  async handleClearLogs() {
    try {
      await Storage.save({ runLogs: [] });
      UI.showStatus('Đã xóa nhật ký.');
      if (UI.elements.runLogsTable) UI.renderLogs([]);
    } catch (error) {
      console.error('Failed to clear logs:', error);
      UI.showStatus('Không thể xóa nhật ký.', 4000, true);
    }
  },

  async handleResetSeenTopics() {
    try {
      await Storage.remove('seenTopics');
      UI.showStatus('Đã đặt lại danh sách chủ đề đã dùng.');
    } catch (error) {
      console.error('Failed to reset seen topics:', error);
      UI.showStatus('Không thể đặt lại danh sách chủ đề đã dùng.', 4000, true);
    }
  },

  checkUpdate(force = false) {
    if (!chrome.runtime || typeof chrome.runtime.sendMessage !== 'function') return;
    if (UI.elements.checkUpdateBtn) UI.elements.checkUpdateBtn.disabled = true;
    if (force && UI.elements.updateStatusDesc) {
      UI.elements.updateStatusDesc.textContent = 'Đang kiểm tra phiên bản mới từ GitHub...';
    }
    chrome.runtime.sendMessage({ action: 'checkForUpdate', force: Boolean(force) }, (response) => {
      if (UI.elements.checkUpdateBtn) UI.elements.checkUpdateBtn.disabled = false;
      if (chrome.runtime.lastError || !response) {
        UI.renderUpdateStatus({ ok: false, error: 'Không thể kết nối nền để kiểm tra cập nhật.' });
        if (force) UI.showStatus('Không thể kiểm tra cập nhật.', 3500, true);
        return;
      }
      this.lastUpdateStatus = response;
      UI.renderUpdateStatus(response);
      if (force) {
        if (!response.ok) {
          UI.showStatus(response.error || 'Không thể kiểm tra cập nhật.', 3500, true);
        } else if (response.hasUpdate) {
          UI.showStatus(`Đã tìm thấy bản mới v${response.latestVersion}!`);
        } else {
          UI.showStatus(`Bạn đang dùng bản mới nhất (v${response.currentVersion}).`);
        }
      }
    });
  },
};

document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
