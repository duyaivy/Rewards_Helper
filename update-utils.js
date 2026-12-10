(function initRewardsUpdateUtils(root) {
  "use strict";

  const UPDATE_MANIFEST_URL =
    "https://raw.githubusercontent.com/duyaivy/Rewards_Helper/main/version.json";
  const UPDATE_RELEASES_URL =
    "https://github.com/duyaivy/Rewards_Helper/releases/latest";
  const UPDATE_CHECK_TTL_MS = 5 * 60 * 1000;
  const ALLOWED_REPO_PREFIX = "/duyaivy/Rewards_Helper/";

  function stripVersionPrefix(version) {
    return String(version ?? "")
      .trim()
      .replace(/^v/i, "");
  }

  /**
   * Parses a numeric dotted version string (e.g. "1.4.1" or "v1.4.1") into integer parts.
   * Returns null if malformed so invalid remote data never triggers false update prompts.
   */
  function parseSemverParts(version) {
    const cleaned = stripVersionPrefix(version).split(/[-+]/)[0];
    if (!/^\d+(?:\.\d+){0,3}$/.test(cleaned)) {
      return null;
    }
    return cleaned.split(".").map((part) => Number(part));
  }

  /**
   * Compares two dotted version strings. Returns 1 if a > b, -1 if a < b, 0 otherwise.
   */
  function compareVersions(a, b) {
    const partsA = parseSemverParts(a);
    const partsB = parseSemverParts(b);
    if (!partsA || !partsB) return 0;

    const len = Math.max(partsA.length, partsB.length);
    for (let i = 0; i < len; i++) {
      const left = partsA[i] || 0;
      const right = partsB[i] || 0;
      if (left > right) return 1;
      if (left < right) return -1;
    }
    return 0;
  }

  /**
   * Restricts remote update URLs strictly to HTTPS links under duyaivy/Rewards_Helper on github.com.
   */
  function sanitizeGitHubReleaseUrl(rawUrl, fallbackUrl = UPDATE_RELEASES_URL) {
    const text = String(rawUrl ?? "").trim();
    if (!text) return fallbackUrl;
    try {
      const parsed = new URL(text);
      if (parsed.protocol !== "https:") return fallbackUrl;
      if (parsed.hostname.toLowerCase() !== "github.com") return fallbackUrl;
      if (!parsed.pathname.startsWith(ALLOWED_REPO_PREFIX)) return fallbackUrl;
      return parsed.toString();
    } catch (_err) {
      return fallbackUrl;
    }
  }

  /**
   * Validates and normalizes remote version.json payload against the installed version.
   */
  function normalizeUpdateManifest(
    payload,
    currentVersion,
    checkedAt = Date.now(),
  ) {
    const safeCurrent = stripVersionPrefix(currentVersion) || "0.0.0";
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return {
        ok: false,
        hasUpdate: false,
        currentVersion: safeCurrent,
        error: "Dữ liệu phiên bản không hợp lệ.",
      };
    }

    const latestParts = parseSemverParts(payload.version);
    if (!latestParts) {
      return {
        ok: false,
        hasUpdate: false,
        currentVersion: safeCurrent,
        error: "Định dạng phiên bản từ xa không hợp lệ.",
      };
    }

    const latestVersion = stripVersionPrefix(payload.version);
    const releaseUrl = sanitizeGitHubReleaseUrl(
      payload.releaseUrl,
      UPDATE_RELEASES_URL,
    );
    const downloadUrl = sanitizeGitHubReleaseUrl(
      payload.downloadUrl,
      releaseUrl,
    );
    const notes = Array.isArray(payload.notes)
      ? payload.notes
          .map((item) => String(item ?? "").trim())
          .filter(Boolean)
          .slice(0, 6)
          .map((item) => item.slice(0, 200))
      : [];

    return {
      ok: true,
      hasUpdate: compareVersions(latestVersion, safeCurrent) > 0,
      currentVersion: safeCurrent,
      latestVersion,
      critical: Boolean(payload.critical),
      publishedAt: String(payload.publishedAt ?? "")
        .trim()
        .slice(0, 32),
      notes,
      downloadUrl,
      releaseUrl,
      checkedAt: Number.isFinite(checkedAt) ? checkedAt : Date.now(),
    };
  }

  function applyDismissState(status, dismissedVersion) {
    if (!status || typeof status !== "object") return status;
    const isDismissed = Boolean(
      status.ok &&
      status.hasUpdate &&
      !status.critical &&
      dismissedVersion &&
      String(dismissedVersion) === String(status.latestVersion),
    );
    return Object.assign({}, status, { isDismissed });
  }

  /**
   * Builds the browser's extensions management URL pointing directly to this extension when ID is known.
   */
  function getExtensionsManageUrl(isEdge, extensionId) {
    const base = isEdge ? "edge://extensions/" : "chrome://extensions/";
    const cleanId = String(extensionId ?? "").trim();
    return cleanId ? `${base}?id=${encodeURIComponent(cleanId)}` : base;
  }

  const exported = {
    UPDATE_MANIFEST_URL,
    UPDATE_RELEASES_URL,
    UPDATE_CHECK_TTL_MS,
    parseSemverParts,
    compareVersions,
    sanitizeGitHubReleaseUrl,
    normalizeUpdateManifest,
    applyDismissState,
    getExtensionsManageUrl,
  };

  root.RewardsUpdateUtils = exported;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : self);
