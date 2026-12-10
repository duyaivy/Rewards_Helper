# Hướng dẫn thiết lập & phát hành cập nhật tự động (Rewards Helper)

Tài liệu này hướng dẫn quy trình **In-app Update Notifier + GitHub Releases** đã được tích hợp sẵn trong **Rewards Helper**, giúp bạn phát hành phiên bản mới tự động qua GitHub Actions và thông báo trực tiếp tới người dùng trong Popup & Dashboard mà không cần đưa extension lên Chrome Web Store.

---

## 1. Kiến trúc đã triển khai

| Thành phần                                                       | Vai trò                                                                                                                                                                                  |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`version.json`](version.json)                                   | File khai báo phiên bản mới nhất trên nhánh `main` (extension đọc qua `raw.githubusercontent.com` để tránh giới hạn 60 req/giờ của GitHub API).                                          |
| [`update-utils.js`](update-utils.js)                             | So sánh SemVer, kiểm tra an toàn URL GitHub (`https://github.com/duyaivy/Rewards_Helper/...`) và chuẩn hóa dữ liệu cập nhật.                                                             |
| [`background.js`](background.js)                                 | Tải `version.json` khi người dùng mở Popup/Dashboard, lưu cache **5 phút** trong `chrome.storage.local` (`updateStatusCache`), tự xóa cache khi cài/reload, và ghi nhớ phiên bản đã bỏ qua (`dismissedUpdateVersion`). |
| [`update.bat`](update.bat) / [`update.command`](update.command) | Script cập nhật **1-click** kèm sẵn trong thư mục extension (tự tải `.zip` mới nhất từ GitHub Releases và giải nén ghi đè vào thư mục hiện tại). |
| [`popup.html`](popup.html) / [`popup.js`](popup.js)              | Hiện banner thông báo ở tab **Điều khiển** khi có bản mới (`Tải ZIP`, `Chi tiết`, `×`). Nếu `critical: true`, nút `×` sẽ ẩn để tránh bỏ sót bản vá quan trọng.                           |
| [`options.html`](options.html) / [`options.js`](options.js)      | Mục **Kiểm tra cập nhật** trong tab **Giới thiệu** (kèm badge `Mới` trên thanh menu trái, danh sách thay đổi và nút kiểm tra thủ công).                                                  |
| [`scripts/package-extension.mjs`](scripts/package-extension.mjs) | Kiểm tra khớp version giữa `manifest.json`, `version.json`, tag release và đóng gói các file runtime vào file `.zip` phẳng (không bọc thư mục con).                                      |
| [`.github/workflows/release.yml`](.github/workflows/release.yml) | Tự động chạy kiểm tra cú pháp, unit/integration test, đóng gói `.zip` và tạo GitHub Release mỗi khi bạn push tag `v*`.                                                                   |

---

## 2. Thiết lập 1 lần trên GitHub

Để GitHub Actions có quyền tự tạo Release và upload file `.zip`, bạn chỉ cần bật quyền cho Workflow 1 lần duy nhất:

1. Vào repository **Rewards_Helper** trên GitHub → mở tab **Settings**.
2. Ở menu bên trái, chọn **Actions** → **General**.
3. Cuộn xuống mục **Workflow permissions**, chọn **Read and write permissions**.
4. Bấm **Save**.

> Sau bước này, mỗi lần bạn push tag dạng `v1.4.1`, GitHub Actions sẽ tự động lo toàn bộ phần build & release.

---

## 3. Quy trình phát hành phiên bản mới (3 bước)

Giả sử bạn vừa hoàn thiện bản `1.4.1`:

### Bước 1: Đồng bộ phiên bản trong `manifest.json` và `version.json`

1. Mở [`manifest.json`](manifest.json), tăng `"version"` thành `"1.4.1"`.
2. Mở [`version.json`](version.json), cập nhật tương ứng:
   ```json
   {
     "version": "1.4.1",
     "downloadUrl": "https://github.com/duyaivy/Rewards_Helper/releases/download/v1.4.1/Rewards_Helper-v1.4.1.zip",
     "releaseUrl": "https://github.com/duyaivy/Rewards_Helper/releases/tag/v1.4.1",
     "publishedAt": "2026-12-11",
     "critical": false,
     "notes": [
       "Mô tả ngắn gọn thay đổi thứ nhất",
       "Mô tả ngắn gọn thay đổi thứ hai"
     ]
   }
   ```

   - Đặt `"critical": true` nếu là bản vá khẩn (ví dụ Microsoft Rewards đổi cấu trúc trang khiến tool không chạy được).

### Bước 2: Kiểm tra trước khi tag (khuyến nghị)

Chạy các lệnh sau ở thư mục gốc repo để đảm bảo test pass và đóng gói đúng:

```bash
node --test tests/*.test.mjs
node scripts/package-extension.mjs --tag v1.4.1
```

> Thư mục `dist/` đã được thêm vào `.gitignore` nên file `.zip` test cục bộ sẽ không bị commit nhầm.

### Bước 3: Commit, gắn tag và push

```bash
git add manifest.json version.json
git commit -m "chore(release): bump version to v1.4.1"
git tag v1.4.1
git push origin main --tags
```

Kiểm tra tab **Actions** trên GitHub — sau khoảng 20–30 giây, bản phát hành **Rewards Helper v1.4.1** kèm file `Rewards_Helper-v1.4.1.zip` sẽ xuất hiện ở mục **Releases**.

---

## 4. Cách test nhanh thông báo trên Chrome/Edge trước khi phát hành

1. Mở [`manifest.json`](manifest.json) trên máy cục bộ và tạm sửa `"version"` xuống thấp hơn bản trên GitHub (ví dụ `"1.3.9"`), **không commit** sửa đổi này.
2. Vào `chrome://extensions` → bấm **Tải lại (`↻`)** trên thẻ **Rewards Helper**.
3. Mở **Popup** hoặc vào **Dashboard → Giới thiệu → Kiểm tra cập nhật**:
   - Banner màu cam **Có bản mới v1.4.1** sẽ xuất hiện.
   - Bấm **Tải ZIP** để kiểm tra Chrome tải file `.zip` thành công.
   - Bấm **Chi tiết** để kiểm tra mở đúng tab **Giới thiệu** trên Dashboard.
4. Test xong, khôi phục lại `"version"` trong `manifest.json` (`git checkout -- manifest.json`) và bấm **Tải lại (`↻`)**.

---

## 5. Trải nghiệm cập nhật phía người dùng cuối

1. Khi mở Popup (hoặc Dashboard), nếu có bản mới hơn, tiện ích hiện thông báo **Có bản mới vX.Y.Z**.
2. **Cách 1-click (Khuyên dùng):** Mở thư mục `Rewards_Helper` và nhấp đúp chạy **`update.bat`** (Windows) hoặc **`update.command`** (macOS) để script tự tải `.zip` mới nhất và giải nén ghi đè vào đúng thư mục hiện tại.
3. **Cách thủ công:** Bấm **Tải ZIP** trên banner để tải `Rewards_Helper-vX.Y.Z.zip` và giải nén **đè trực tiếp lên thư mục `Rewards_Helper` cũ** (nhờ file `.zip` đã bỏ thư mục bọc ngoài).
4. Vào `chrome://extensions` (hoặc `edge://extensions`) và bấm **Tải lại (`↻`)** — toàn bộ cài đặt, chủ đề và nhật ký cũ vẫn được giữ nguyên.
