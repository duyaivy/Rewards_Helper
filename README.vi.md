# Rewards Helper — Hướng dẫn cài đặt & sử dụng (v1.4.1)

> 🇬🇧 **English:** Read the English documentation in [**README.md**](README.md).
>
> 📘 **Hướng dẫn riêng cho người mới (không cần biết code):** Xem hướng dẫn cài đặt & sử dụng từng bước cực ngắn gọn tại [**HUONG_DAN_SU_DUNG.md**](HUONG_DAN_SU_DUNG.md).

**Rewards Helper** là tiện ích mở rộng (Extension) gọn nhẹ dành cho **Google Chrome** và **Microsoft Edge**, giúp bạn hoàn thành nhanh các nhiệm vụ hằng ngày trên **Microsoft Rewards** chỉ với một nút **Bắt đầu**:

- **Chế độ chống bị quét · Mô phỏng người dùng thật (Mới ở v1.4.1):** Gõ từng ký tự trực tiếp vào ô tìm kiếm Bing để Bing tự tạo tham số thật, cuộn chuột đa nhịp & di chuột tự nhiên, click ngẫu nhiên vào trang kết quả rồi dừng đọc & quay lại, tự nhiên hóa truy vấn dài, và tự nghỉ giải lao ngắn chống cooldown (3 mức: _Nhẹ_, _Cân bằng_, _An toàn cao_).
- **Tự kiểm tra điểm Desktop Bing search** (`0/90`, `21/90`, `0/150`...) và tự tìm kiếm vừa đủ số lượt còn thiếu trong ngày.
- **Ưu tiên làm các mục thưởng trước:** **Daily Set Streak** (3 nhiệm vụ mỗi ngày) → **Keep earning** (chỉ các thẻ có điểm, bỏ qua thẻ quảng cáo 0 điểm) → **Visual Search Streak** (tự lấy ảnh từ báo Việt Nam).
- **Tự động cập nhật từ khóa tin nóng mỗi ngày** từ VnExpress, Tuổi Trẻ, Dân Trí, Google Trends VN và Google News VN để lượt tìm kiếm tự nhiên, không trùng lặp.
- **Nhẹ RAM & an toàn:** Chỉ mở **1 tab duy nhất** chạy tuần tự, chạy ngầm không làm phiền, tự đóng tab khi xong, không hẹn giờ chạy lén, không thu thập dữ liệu cá nhân.

---

## 🔍 Khác biệt giữa Google Chrome và Microsoft Edge

| Tính năng                                      | Google Chrome _(Khuyên dùng)_ |                  Microsoft Edge                   |
| ---------------------------------------------- | :---------------------------: | :-----------------------------------------------: |
| Tự kiểm tra điểm & tiến độ Rewards             |          ✅ Tự động           |                    ✅ Tự động                     |
| **Desktop Bing search** (tìm đủ điểm mỗi ngày) |          ✅ Tự động           |                    ✅ Tự động                     |
| **Visual Search Streak** (tìm ảnh từ báo VN)   |          ✅ Tự động           |                    ✅ Tự động                     |
| **Daily Set Streak** & **Keep earning**        |     ✅ Tự động hoàn toàn      | 👆 Bấm tay _(có thanh nhắc + nút `Mở Rewards ↗`)_ |

> **Vì sao trên Edge cần bấm tay 2 mục này?** Microsoft Edge chặn tiện ích tự tương tác trên trang `rewards.bing.com`. Nếu bạn muốn tự động 100% tất cả các mục, hãy cài tiện ích trên **Google Chrome**.

---

## 📸 Giao diện tiện ích

|                                    Điều khiển                                     |                                     Tùy chọn                                     |                                    Tin hot & Chủ đề                                     |
| :-------------------------------------------------------------------------------: | :------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/popup-control.png" alt="Tab Điều khiển" width="260" /> | <img src="docs/screenshots/popup-settings.png" alt="Tab Tùy chọn" width="260" /> | <img src="docs/screenshots/popup-topics.png" alt="Tab Tin hot và Chủ đề" width="260" /> |

### Trang Dashboard đầy đủ (`options.html`)

![Rewards Helper Dashboard](docs/screenshots/dashboard.png)

---

## 🚀 Hướng dẫn cài đặt (không cần biết code)

> 📘 Bạn có thể mở bản hướng dẫn tách riêng, dễ đọc hơn cho người mới tại [**HUONG_DAN_SU_DUNG.md**](HUONG_DAN_SU_DUNG.md).

Chỉ mất khoảng **1 phút** để cài xong:

### Bước 1: Tải tiện ích về máy

1. Vào trang GitHub của **Rewards Helper**, bấm nút xanh **`Code`** → chọn **`Download ZIP`**.
2. Giải nén file `.zip` vừa tải vào một thư mục cố định trên máy (ví dụ: `Documents/Rewards_Helper`).
   - ⚠️ **Lưu ý:** **Không xóa hoặc di chuyển** thư mục này sau khi cài, vì trình duyệt cần đọc tiện ích trực tiếp từ đó.

### Bước 2: Cài vào trình duyệt

#### Trên Google Chrome _(khuyên dùng)_

1. Mở Chrome, gõ **`chrome://extensions`** lên thanh địa chỉ rồi bấm **Enter**.
2. Bật công tắc **Chế độ dành cho nhà phát triển (Developer mode)** ở góc trên bên phải.
3. Bấm nút **Tải tiện ích đã giải nén (Load unpacked)** ở góc trên bên trái.
4. Chọn thư mục **`Rewards_Helper`** bạn vừa giải nén (thư mục có chứa file `manifest.json`) → bấm **Select / Chọn**.

#### Trên Microsoft Edge

1. Mở Edge, gõ **`edge://extensions`** lên thanh địa chỉ rồi bấm **Enter**.
2. Bật công tắc **Chế độ nhà phát triển (Developer mode)** ở cột bên trái.
3. Bấm nút **Tải gói đã giải nén (Load unpacked)**.
4. Chọn thư mục **`Rewards_Helper`** bạn vừa giải nén → bấm **Select / Chọn**.

### Bước 3: Ghim biểu tượng lên thanh công cụ

- Bấm vào biểu tượng **mảnh ghép 🧩 (Extensions)** ở góc trên bên phải trình duyệt → bấm biểu tượng **ghim 📌** cạnh **Rewards Helper** để dễ bấm mỗi ngày.

### Cách cập nhật khi có phiên bản mới

- **Cách nhanh (1-click):** Mở thư mục `Rewards_Helper` và chạy **`update.bat`** (Windows) hoặc **`update.command`** (macOS) để tự tải & ghi đè bản mới, sau đó vào `chrome://extensions` (hoặc `edge://extensions`) bấm **Tải lại (`↻`)**.
- **Cách thủ công:** Tải file ZIP bản mới về, giải nén **đè lên thư mục `Rewards_Helper` cũ** rồi bấm **Tải lại (`↻`)** trên thẻ **Rewards Helper**.

---

## 📖 Hướng dẫn sử dụng hằng ngày (3 bước)

1. **Đăng nhập 1 lần:** Mở trang [https://rewards.bing.com/earn](https://rewards.bing.com/earn) và đăng nhập tài khoản Microsoft của bạn.
2. **Kiểm tra tiến độ:** Bấm vào biểu tượng huy chương **Rewards Helper** trên thanh công cụ. Bạn có thể bấm nút **`↻`** cạnh mục **Desktop Bing search** để xem số điểm và nhiệm vụ mới nhất.
3. **Chạy tự động:** Bấm nút đen **Bắt đầu**.
   - Tiện ích sẽ tự chạy lần lượt trên 1 tab duy nhất (có thể bấm **Dừng lại** bất cứ lúc nào).
   - **Trên Chrome:** Tự hoàn thành Daily Set, Keep earning, Visual Search rồi tìm kiếm đủ điểm Desktop.
   - **Trên Edge:** Nếu thấy thanh nhắc màu cam _"Còn X Daily Set — bấm tay trên Edge"_, bạn chỉ cần bấm nút **`Mở Rewards ↗`** ngay trên thanh đó để click nhanh các thẻ, còn lại tiện ích tự chạy hết phần tìm kiếm.

---

## ⚙️ Giải thích nhanh các mục trong tiện ích

### 1. Tab `Điều khiển`

- **Desktop Bing search:** Hiển thị số điểm hiện tại / tối đa trong ngày (ví dụ `21 / 90`) và số lượt còn thiếu.
- **Daily Set Streak:** Hiển thị tiến độ `0/3` đến `3/3` kèm danh sách 3 nhiệm vụ trong ngày.
- **Keep earning & Visual Search:** Hiển thị số điểm các thẻ còn lại và trạng thái tìm kiếm hình ảnh.
- **Bắt đầu / Dừng lại:** Bật hoặc dừng phiên chạy thủ công.

### 2. Tab `Tùy chọn`

- **Chế độ chạy:**
  - _Tự động tìm cho đến khi đủ Desktop (mặc định):_ Tự đọc điểm còn thiếu và tìm vừa đủ.
  - _Chạy theo số lượt tự nhập:_ Tự chọn số lượt cố định từ `1` đến `100`.
- **Cơ chế delay (thời gian nghỉ giữa các lượt):**
  - _Ngẫu nhiên 5–20s (mặc định — khuyên dùng):_ Mô phỏng nhịp tìm kiếm tự nhiên, hạn chế bị Bing giới hạn điểm.
  - _Cố định (1–25s)_ hoặc _Ngay lập tức_: Chạy nhanh hơn nếu bạn muốn.
- **Chống bị quét (Mô phỏng người dùng thật — mặc định bật):**
  - _Nhẹ (Nhanh):_ Gõ từ khóa trực tiếp vào ô Bing, cuộn nhẹ & nghỉ ngắn.
  - _Cân bằng (Khuyên dùng):_ Gõ tự nhiên, cuộn chuột đa nhịp & di chuột, click ngẫu nhiên ~45% kết quả tự nhiên rồi dừng đọc & quay lại, nghỉ giải lao ngắn mỗi 4–6 lượt.
  - _An toàn cao (Chống cooldown):_ Đọc kỹ hơn, click ~65% kết quả, nghỉ giải lao dài hơn mỗi 3–4 lượt để hạn chế tối đa cooldown 15 phút.
  - Có thể bật/tắt chi tiết từng hành vi (gõ phím, cuộn trang, click kết quả, nghỉ giải lao, tự nhiên hóa từ khóa) trong **Dashboard ↗**.
- **Các công tắc tiện ích:**
  - Ưu tiên làm Daily Set / Keep earning / Visual Search trước.
  - Tự lấy tin hot báo chí hôm nay.
  - Mở tab chạy ngầm (không làm gián đoạn tab bạn đang xem).
  - Tự động đóng tab sau khi hoàn thành.
- Nhớ bấm **Lưu tùy chọn** sau khi thay đổi.

### 3. Tab `Tin hot & Chủ đề`

- Bật/tắt 5 nguồn tin tức Việt Nam (Google Trends, VnExpress, Tuổi Trẻ, Dân Trí, Google News) và bấm **Cập nhật tin hot ngay** bất kỳ lúc nào.
- Tự nhập danh sách từ khóa riêng (mỗi từ khóa 1 dòng) hoặc bấm **Nạp 20 mẫu** để dùng bộ chủ đề có sẵn.

### 4. Trang `Dashboard ↗` (Cài đặt đầy đủ)

Bấm nút **Dashboard ↗** ở góc trên bên phải popup để mở giao diện lớn gồm:

- **Cài đặt chung:** Chỉnh toàn bộ tùy chọn chi tiết.
- **Tin hot & Chủ đề:** Tải lên danh sách từ khóa bằng file `.txt` (tối đa 1 MB / 5.000 dòng) hoặc sao chép nhanh tin nóng vào danh sách riêng.
- **Nhật ký:** Xem lịch sử các phiên đã chạy trong **7 ngày gần nhất**, xóa nhật ký hoặc đặt lại danh sách từ khóa đã dùng.
- **Giới thiệu:** Xem phiên bản hiện tại và lịch sử cập nhật.

---

## ❓ Câu hỏi thường gặp (FAQ)

- **Tiện ích báo "Chưa đăng nhập Microsoft Rewards"?**
  - Bấm nút **Mở rewards.bing.com/earn để đăng nhập**, đăng nhập xong quay lại bấm **`↻`** hoặc **Bắt đầu**.
- **Vì sao hiện `21 / 90` nhưng chỉ chạy `23` lượt tìm kiếm?**
  - Vì `21/90` là **số điểm**, mỗi lượt tìm kiếm hợp lệ trên Bing được cộng **3 điểm** (hoặc **5 điểm** ở khu vực hạn mức 150 điểm). Còn thiếu `69` điểm ÷ `3` = đúng `23` lượt tìm kiếm.
- **Chạy xong vài lượt mà điểm chưa tăng hết?**
  - Bing đôi khi áp dụng thời gian nghỉ ngắn (cooldown 15 phút) giữa các đợt tìm kiếm. Bạn hãy chuyển sang mức bảo vệ **An toàn cao** trong tab **Tùy chọn**, đợi khoảng 15 phút rồi bấm **Bắt đầu** lại, tiện ích sẽ tự tìm nốt phần còn thiếu.
- **Vì sao có thẻ Daily Set không tự xong được trên Chrome?**
  - Một số ít ngày có thẻ dạng **trắc nghiệm (Quiz/Poll)** yêu cầu chọn đáp án; bạn chỉ cần mở `rewards.bing.com/earn` chọn đáp án cho thẻ đó.
- **Tiện ích có an toàn không?**
  - Hoàn toàn mã nguồn mở, không cần quyền đọc tab khác (`"tabs"`) hay chạy nền hẹn giờ (`"alarms"`), chỉ dùng quyền lưu cài đặt cục bộ (`storage`), chạy script cục bộ trên `rewards.bing.com` và `bing.com` (để giả lập gõ, cuộn trang & click kết quả trên Bing) cùng 5 trang báo RSS chính thống.

---

## 💻 Tùy chọn nâng cao (Playwright qua Terminal)

Nếu bạn quen dùng dòng lệnh và muốn chạy tự động toàn bộ (kể cả trên profile riêng biệt ngoài Chrome/Edge), có thể dùng thêm script đi kèm:

```bash
npm install -D playwright && npx playwright install chromium
node scripts/playwright-rewards.mjs --run
# Hoặc chọn mức chống bị quét cao hơn (mặc định balanced; thêm --no-stealth để tắt):
node scripts/playwright-rewards.mjs --run --stealth=strict
```

## 📄 Giấy phép

Phát hành theo [Giấy phép MIT](LICENSE). Phát triển & mở rộng bởi **duyaivy** (2026) dựa trên mã nguồn gốc của **minibom4** (2024).

---

<p align="center">Rewards Helper ©2026 · by duyaivy · Phiên bản 1.3.0</p>
