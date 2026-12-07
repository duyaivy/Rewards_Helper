document.addEventListener('DOMContentLoaded', () => {
  const runRemainingBtn = document.getElementById('runRemainingBtn');
  const startBtn = document.getElementById('startBtn');
  const stopBtn = document.getElementById('stopBtn');
  const optionsBtn = document.getElementById('optionsBtn');
  const statusDisplay = document.getElementById('statusDisplay');
  const progressWrap = document.getElementById('progressWrap');
  const progressBar = document.getElementById('progressBar');
  const progressText = document.getElementById('progressText');
  const rewardsInfo = document.getElementById('rewardsInfo');
  const rewardsProgressWrap = document.getElementById('rewardsProgressWrap');
  const rewardsProgressBar = document.getElementById('rewardsProgressBar');
  const refreshRewardsBtn = document.getElementById('refreshRewardsBtn');
  const openRewardsBtn = document.getElementById('openRewardsBtn');
  const popupNotice = document.getElementById('popupNotice');

  function showNotice(message, type = 'info') {
    if (!popupNotice) return;
    popupNotice.textContent = message;
    popupNotice.className = `notice ${type}`;
  }

  function clearNotice() {
    if (!popupNotice) return;
    popupNotice.textContent = '';
    popupNotice.className = 'notice';
  }

  function updateManualButtonLabel() {
    chrome.storage.local.get({ tabsToOpen: 1 }, (data) => {
      if (chrome.runtime.lastError) return;
      const count = typeof data.tabsToOpen === 'number' && Number.isInteger(data.tabsToOpen) && data.tabsToOpen >= 1
        ? data.tabsToOpen
        : 1;
      startBtn.textContent = `Chạy thủ công (${count} lượt)`;
    });
  }

  function renderRewardsStatus(res) {
    if (!rewardsInfo) return;
    if (!res || !res.ok) {
      rewardsProgressWrap.style.display = 'none';
      rewardsInfo.textContent = (res && res.error) ? res.error : 'Không thể kiểm tra Microsoft Rewards.';
      if (openRewardsBtn) {
        openRewardsBtn.style.display = res && res.reason === 'not_logged_in' ? 'block' : 'none';
      }
      runRemainingBtn.textContent = 'Chạy đủ Desktop';
      return;
    }

    if (openRewardsBtn) openRewardsBtn.style.display = 'none';
    const pct = res.pointProgressMax > 0
      ? Math.min(100, Math.round((res.pointProgress / res.pointProgressMax) * 100))
      : 0;
    rewardsProgressWrap.style.display = 'block';
    rewardsProgressBar.style.width = `${pct}%`;
    rewardsProgressBar.classList.toggle('done', Boolean(res.isCompleted));

    if (res.isCompleted) {
      rewardsInfo.textContent = `Đã hoàn thành: ${res.pointProgress}/${res.pointProgressMax} điểm`;
      runRemainingBtn.textContent = 'Desktop đã đủ chỉ tiêu ✓';
    } else {
      rewardsInfo.textContent = `Desktop: ${res.pointProgress}/${res.pointProgressMax} điểm (còn ~${res.remainingSearches} lượt)`;
      runRemainingBtn.textContent = `Chạy đủ Desktop (+${res.remainingSearches} lượt)`;
    }
  }

  function requestRewardsStatus() {
    if (refreshRewardsBtn) refreshRewardsBtn.disabled = true;
    chrome.runtime.sendMessage({ action: 'getRewardsStatus' }, (response) => {
      if (refreshRewardsBtn) refreshRewardsBtn.disabled = false;
      if (chrome.runtime.lastError) {
        renderRewardsStatus({ ok: false, reason: 'network_error', error: 'Không thể kết nối background.' });
        return;
      }
      renderRewardsStatus(response);
    });
  }

  // Update UI based on the extension's current state
  const updateUI = (status) => {
    if (status.isRunning) {
      statusDisplay.textContent = 'Đang chạy...';
      runRemainingBtn.style.display = 'none';
      startBtn.style.display = 'none';
      stopBtn.style.display = 'block';
      if (typeof status.openedTabs === 'number' && typeof status.totalTabs === 'number') {
        progressWrap.style.display = 'block';
        const pct = status.totalTabs > 0 ? Math.round((status.openedTabs / status.totalTabs) * 100) : 0;
        progressBar.style.width = `${pct}%`;
        progressText.textContent = `${status.openedTabs}/${status.totalTabs}`;
      }
    } else {
      statusDisplay.textContent = 'Sẵn sàng';
      runRemainingBtn.style.display = 'block';
      startBtn.style.display = 'block';
      stopBtn.style.display = 'none';
      progressWrap.style.display = 'none';
      progressBar.style.width = '0%';
      progressText.textContent = '0/0';
    }
  };

  // Get initial status when popup opens
  function requestStatus() {
    chrome.runtime.sendMessage({ action: 'getStatus' }, (response) => {
      if (chrome.runtime.lastError) {
        return;
      }
      if (!response || typeof response !== 'object') {
        return;
      }
      updateUI(response);
    });
  }

  updateManualButtonLabel();
  requestStatus();
  requestRewardsStatus();

  // Poll every second while popup is open to handle service-worker inactivity
  const pollInterval = 1000;
  const pollId = setInterval(requestStatus, pollInterval);

  // Clear polling when popup closes
  window.addEventListener('pagehide', () => clearInterval(pollId));

  // Listen for live status updates from background
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === 'status') {
      updateUI(msg);
      if (!msg.isRunning) {
        requestRewardsStatus();
      }
    }
  });

  // --- Event Listeners ---
  if (refreshRewardsBtn) {
    refreshRewardsBtn.addEventListener('click', () => {
      clearNotice();
      if (rewardsInfo) rewardsInfo.textContent = 'Đang kiểm tra lại...';
      requestRewardsStatus();
    });
  }

  if (openRewardsBtn) {
    openRewardsBtn.addEventListener('click', () => {
      chrome.tabs.create({ url: 'https://rewards.bing.com/', active: true });
    });
  }

  optionsBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  runRemainingBtn.addEventListener('click', () => {
    clearNotice();
    runRemainingBtn.disabled = true;
    startBtn.disabled = true;
    statusDisplay.textContent = 'Đang kiểm tra Rewards...';

    chrome.runtime.sendMessage({ action: 'startRemainingDesktop' }, (response) => {
      if (chrome.runtime.lastError) {
        runRemainingBtn.disabled = false;
        startBtn.disabled = false;
        statusDisplay.textContent = 'Sẵn sàng';
        showNotice('Không thể kết nối background service worker.', 'error');
        return;
      }

      if (response && response.success) {
        statusDisplay.textContent = `Bắt đầu (${response.totalTabs} lượt)...`;
        window.close();
        return;
      }

      runRemainingBtn.disabled = false;
      startBtn.disabled = false;
      statusDisplay.textContent = 'Sẵn sàng';

      if (response && response.rewards) {
        renderRewardsStatus(response.rewards);
      } else if (response && response.reason) {
        renderRewardsStatus({ ok: false, reason: response.reason, error: response.error });
      }

      if (response && response.alreadyCompleted) {
        showNotice(response.message || 'Đã hoàn thành chỉ tiêu tìm kiếm Desktop hôm nay!', 'info');
      } else {
        showNotice((response && response.error) || 'Không thể chạy phiên tìm kiếm.', 'error');
      }
    });
  });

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
        runRemainingBtn.disabled = true;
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
});
