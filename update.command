#!/bin/bash
set -euo pipefail

# Wrap in main() so bash loads the entire script before copying over itself.
main() {
  local ext_dir
  ext_dir="$(cd "$(dirname "$0")" && pwd)"
  local manifest_path="$ext_dir/manifest.json"
  local version_url="https://raw.githubusercontent.com/duyaivy/Rewards_Helper/main/version.json"
  local force=0
  local no_pause=0

  for arg in "$@"; do
    case "$arg" in
      --force) force=1 ;;
      --no-pause) no_pause=1 ;;
    esac
  done

  pause_if_interactive() {
    if [[ "$no_pause" -eq 0 && -t 0 ]]; then
      echo ""
      read -n 1 -s -r -p "Nhấn phím bất kỳ để đóng cửa sổ..." || true
      echo ""
    fi
  }

  if [[ ! -f "$manifest_path" ]]; then
    echo "[Lỗi] Không tìm thấy manifest.json trong: $ext_dir"
    echo "Hãy đặt và chạy update.command ngay bên trong thư mục Rewards_Helper."
    pause_if_interactive
    return 1
  fi

  local tmp_dir
  tmp_dir="$(mktemp -d "${TMPDIR:-/tmp}/rewards-helper-update.XXXXXX")"
  trap 'rm -rf "'"$tmp_dir"'"' EXIT

  echo "=========================================="
  echo "  Rewards Helper · Cập nhật 1-click (macOS)"
  echo "=========================================="
  echo "Đang kiểm tra phiên bản mới từ GitHub..."

  if ! curl -fsSL --connect-timeout 10 --max-time 25 "$version_url" -o "$tmp_dir/version.json"; then
    echo "[Lỗi] Không thể tải thông tin phiên bản từ GitHub."
    pause_if_interactive
    return 1
  fi

  local info
  if ! info="$(osascript -l JavaScript -e '
    ObjC.import("Foundation");
    function readJson(p) {
      var data = $.NSData.dataWithContentsOfFile(p);
      if (!data) throw new Error("Không đọc được file: " + p);
      var str = $.NSString.alloc.initWithDataEncoding(data, $.NSUTF8StringEncoding).js;
      return JSON.parse(str);
    }
    function parseParts(v) {
      var clean = String(v || "").trim().replace(/^v/i, "").split(/[-+]/)[0];
      if (!/^\d+(?:\.\d+){0,3}$/.test(clean)) return null;
      return clean.split(".").map(function (x) { return Number(x); });
    }
    function cmp(a, b) {
      var pa = parseParts(a), pb = parseParts(b);
      if (!pa || !pb) return 0;
      var len = Math.max(pa.length, pb.length);
      for (var i = 0; i < len; i++) {
        var l = pa[i] || 0, r = pb[i] || 0;
        if (l > r) return 1;
        if (l < r) return -1;
      }
      return 0;
    }
    function run(argv) {
      var localManifest = readJson(argv[0]);
      var remoteManifest = readJson(argv[1]);
      var currentVer = String(localManifest.version || "").trim().replace(/^v/i, "");
      var latestVer = String(remoteManifest.version || "").trim().replace(/^v/i, "");
      if (!parseParts(latestVer)) throw new Error("Định dạng version từ xa không hợp lệ.");
      var dlUrl = String(remoteManifest.downloadUrl || "").trim();
      var allowedPrefix = "https://github.com/duyaivy/Rewards_Helper/";
      if (dlUrl.indexOf(allowedPrefix) !== 0 || !/\.zip(\?.*)?$/i.test(dlUrl) || /\s/.test(dlUrl)) {
        throw new Error("Link tải không hợp lệ hoặc không thuộc repo chính thức: " + dlUrl);
      }
      var status = cmp(latestVer, currentVer) > 0 ? "update" : "up_to_date";
      return [status, currentVer, latestVer, dlUrl].join("|");
    }
  ' "$manifest_path" "$tmp_dir/version.json" 2>&1)"; then
    echo "[Lỗi] Dữ liệu phiên bản không hợp lệ: $info"
    pause_if_interactive
    return 1
  fi

  local status current_ver latest_ver download_url
  IFS='|' read -r status current_ver latest_ver download_url <<< "$info"

  if [[ "$status" == "up_to_date" && "$force" -eq 0 ]]; then
    echo "Bạn đang dùng phiên bản mới nhất (v$current_ver)."
    pause_if_interactive
    return 0
  fi

  echo "Tìm thấy bản mới: v$latest_ver (hiện tại: v$current_ver)"
  echo "Đang tải gói cập nhật..."
  if ! curl -fsSL --connect-timeout 15 --max-time 120 "$download_url" -o "$tmp_dir/update.zip"; then
    echo "[Lỗi] Không thể tải file cập nhật từ: $download_url"
    pause_if_interactive
    return 1
  fi

  mkdir -p "$tmp_dir/extract"
  if ! unzip -oq "$tmp_dir/update.zip" -d "$tmp_dir/extract"; then
    echo "[Lỗi] File tải về bị lỗi hoặc không giải nén được."
    pause_if_interactive
    return 1
  fi

  if [[ ! -f "$tmp_dir/extract/manifest.json" ]]; then
    echo "[Lỗi] Gói cập nhật không hợp lệ (thiếu manifest.json ở thư mục gốc)."
    pause_if_interactive
    return 1
  fi

  cp -R "$tmp_dir/extract"/. "$ext_dir"/
  chmod +x "$ext_dir/update.command"

  echo ""
  echo "[Thành công] Đã cập nhật Rewards Helper từ v$current_ver lên v$latest_ver!"
  echo "Bước cuối: Mở chrome://extensions (hoặc edge://extensions) -> bấm Tải lại (↻)."
  pause_if_interactive
  return 0
}

main "$@"
exit $?
