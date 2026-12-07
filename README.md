# Rewards Helper

Một tiện ích mở rộng cho trình duyệt Chrome / Edge giúp tự động hóa việc tìm kiếm trên Bing để tích lũy điểm Microsoft Rewards một cách hiệu quả. Tiện ích được xây dựng với Manifest V3, tuân thủ nguyên tắc tối thiểu quyền (`storage`) và không gửi bất kỳ dữ liệu nào ra ngoài ngoài các lượt tìm kiếm trên Bing.

## ✨ Tính năng nổi bật

- **Tự động tìm kiếm tuần tự:** Thực hiện chuỗi tìm kiếm trên một tab duy nhất để mô phỏng hành vi người dùng tự nhiên.
- **Tùy chỉnh linh hoạt:**
  - Điều chỉnh **số lượt tìm kiếm** cho mỗi lần chạy (`1`–`100`).
  - Thiết lập **thời gian chờ** giữa các lượt tìm kiếm: mở ngay lập tức (chờ trang tải xong), delay cố định (`1`–`25` giây), hoặc delay ngẫu nhiên (`5`–`20` giây).
- **Chủ đề tìm kiếm đa dạng & xoay vòng thông minh:**
  - Sử dụng danh sách chủ đề tìm kiếm phong phú được tích hợp sẵn trong `topics.json`.
  - Tự tạo danh sách chủ đề của riêng bạn trực tiếp trên giao diện hoặc tải lên từ tệp `.txt` (tối đa 1 MB, 5.000 chủ đề).
  - Tự động ghi nhớ các chủ đề đã dùng (`seenTopics`) và xoay vòng khi hết chủ đề mới.
- **Nhật ký hoạt động (7 ngày):** Theo dõi thời gian, số lượt và các chủ đề đã tìm kiếm trong 7 ngày gần nhất, hỗ trợ xóa nhật ký hoặc đặt lại danh sách chủ đề đã dùng.
- **An toàn và riêng tư:** Chỉ yêu cầu quyền `storage` (không dùng quyền `tabs` hay `alarms`), chỉ mở tìm kiếm trên `https://www.bing.com/search`, không thu thập dữ liệu hay telemetry.

## 🚀 Cài đặt

Vì tiện ích này chưa được xuất bản trên Chrome Web Store / Edge Add-ons, bạn có thể cài đặt thủ công theo các bước sau:

1. **Tải mã nguồn:**
   - Tải về dự án dưới dạng tệp `.zip` bằng cách nhấn `Code` > `Download ZIP` và giải nén vào một thư mục bất kỳ.

2. **Cài đặt vào Chrome hoặc Edge:**
   - **Trên Chrome:** Truy cập `chrome://extensions`.
   - **Trên Edge:** Truy cập `edge://extensions`.
   - Bật **Chế độ dành cho nhà phát triển** (Developer mode).
   - Nhấn nút **Tải tiện ích đã giải nén** (Load unpacked) và chọn thư mục mã nguồn vừa giải nén.

3. **Hoàn tất:**
   - Biểu tượng của tiện ích "Rewards Helper" sẽ xuất hiện trên thanh công cụ trình duyệt. Bạn có thể ghim tiện ích để truy cập nhanh hơn.

## 📖 Hướng dẫn sử dụng

1. **Mở Popup:** Nhấn vào biểu tượng tiện ích trên thanh công cụ để mở popup điều khiển.
   - **Start:** Bắt đầu phiên tìm kiếm thủ công.
   - **Stop:** Dừng ngay lập tức phiên tìm kiếm đang chạy.
   - **Cài đặt:** Mở trang cài đặt chi tiết.

2. **Trang Cài đặt:**
   - **Cài đặt chung:** Điều chỉnh số lượt tìm kiếm (`1`–`100`) và cơ chế delay (`Mở ngay lập tức`, `Delay X giây` từ `1`–`25`s, hoặc `Delay ngẫu nhiên 5-20s`).
   - **Chủ đề tùy chỉnh:** Nhập hoặc tải lên danh sách từ khóa tìm kiếm của riêng bạn từ tệp `.txt`.
   - **Nhật ký:** Xem lịch sử các phiên chạy trong 7 ngày gần đây, xóa nhật ký hoặc đặt lại chủ đề đã dùng.
   - **Giới thiệu:** Xem thông tin phiên bản và nhật ký thay đổi.

## 🛠️ Dành cho nhà phát triển (Development)

Dự án sử dụng Vanilla JS/HTML/CSS thuần, không có phụ thuộc ngoài:

- **`manifest.json`**: Cấu hình Manifest V3 với biểu tượng PNG (`icons/icon16.png`, `icons/icon48.png`, `icons/icon128.png`) và chỉ xin quyền `storage`.
- **`background.js`**: Service worker xử lý điều phối lõi:
  - Tải và cache `topics.json` qua `ensureTopicsLoaded()`.
  - Chọn chủ đề không trùng lặp với `selectSearchTopics()` (Fisher-Yates shuffle, tra cứu `seenTopics` an toàn khỏi prototype pollution).
  - Thực thi điều hướng tuần tự trong `runSearchSession()` với `abortableSleep()`, chờ tải trang xong trong chế độ `immediate`, và xử lý đóng tab giữa chừng qua `chrome.tabs.onRemoved`.
  - Đồng bộ trạng thái phiên chạy qua `chrome.storage.session` (`sessionState`) để tự động dọn dẹp nếu Service Worker bị tắt đột ngột.
  - Xác thực nguồn gốc thông điệp runtime (`sender.id === chrome.runtime.id`).
- **`options.js` / `options.html`**: Trang cài đặt với 3 module (`UI`, `Storage`, `App`), render bảng nhật ký an toàn bằng DOM API (`textContent`, không dùng `innerHTML`), kiểm tra lỗi `chrome.runtime.lastError` và giới hạn tệp tải lên.
- **`popup.js` / `popup.html`**: Giao diện điều khiển nhanh, đồng bộ trạng thái qua tin nhắn và polling, dọn dẹp timer trên sự kiện `pagehide`.

### Debugging

- Để gỡ lỗi **background script**, truy cập `chrome://extensions` (hoặc `edge://extensions`), tìm "Rewards Helper" và nhấp vào liên kết **service worker**.
- Để gỡ lỗi **popup** hoặc **trang cài đặt**, chuột phải vào giao diện tương ứng và chọn **Kiểm tra** (Inspect).

## 🤝 Đóng góp

Mọi đóng góp để cải thiện dự án đều được hoan nghênh. Vui lòng tạo một "Issue" để thảo luận về các thay đổi lớn hoặc tạo một "Pull Request" nếu bạn có các bản sửa lỗi hoặc cải tiến.

---

<p align="center">HJZJZJ ©2024 - by minibom4 - Version 1.0</p>
