# Hướng Dẫn Kết Nối MetaTrader 5 (Exness / The5ers) Với Magic Trader ICT Radar

Chỉ mất ~2 phút để truyền trực tiếp nến M1, giá Bid/Ask và tín hiệu ICT từ **MetaTrader 5** trên máy bạn sang web app `http://127.0.0.1:3456`.

---

## Bước 1 — Bật Cho Phép WebRequest Trong MT5
1. Mở phần mềm **MetaTrader 5** (`Exness MT5` hoặc `Five Percent Online MT5`).
2. Vào menu **Tools → Options** (phím tắt `Ctrl + O`), chọn tab **Expert Advisors**.
3. Tích chọn **Allow WebRequest for listed URL**.
4. Nhấn `+` (Add new URL) và nhập chính xác:
   ```
   http://127.0.0.1:3456
   ```
5. Nhấn **OK** để lưu.

---

## Bước 2 — Tải & Biên Dịch EA `MagicTrader_ICT_Bridge.mq5`
1. Trong web app, vào tab **Biểu Đồ & Tín Hiệu → Kết Nối & Cảnh Báo**, chọn **MT5 Local Bridge**, chọn đúng sàn (**Exness** hoặc **The5ers**).
2. Bấm nút **Tải EA MT5 (.mq5)** — file tải về đã tự điền sẵn `Bridge Token` và tên cặp tiền của bạn (`USTECm/US500m/XAUUSDm` hoặc `NAS100/SPX500/XAUUSD`).
3. Trong MT5, chọn **File → Open Data Folder**, chép file `MagicTrader_ICT_Bridge.mq5` vào thư mục:
   ```
   MQL5\Experts\
   ```
4. Mở **MetaEditor** (`F4` trong MT5), mở file `MagicTrader_ICT_Bridge.mq5` và bấm **Compile** (`F7`) → kiểm tra dưới góc có `0 errors`.

---

## Bước 3 — Kéo EA Lên 1 Biểu Đồ Bất Kỳ
1. Quay lại MT5, bấm chuột phải vào **Expert Advisors** trong bảng **Navigator** (`Ctrl + N`) → chọn **Refresh**.
2. Kéo **MagicTrader_ICT_Bridge** thả vào **1 biểu đồ bất kỳ** (ví dụ `XAUUSDm` hoặc `USTECm` — chỉ cần gắn trên **1 chart duy nhất**, EA tự lấy cả `US100`, `SP500` và `XAUUSD`).
3. Tích **Allow Algo Trading** (và bật nút **Algo Trading** màu xanh trên thanh công cụ MT5).

---

## Bước 4 — Kiểm Tra Trạng Thái Trên Web
- Sau 2 giây, tab **Biểu Đồ & Tín Hiệu** sẽ tự hiện trạng thái **Đang nhận dữ liệu MT5 (Xanh)** kèm giá Bid/Ask/Spread trực tiếp từ sàn của bạn, tự ghép nến **M4** & **7H OP** và quét tín hiệu real-time!
- Nếu tab **Experts** dưới đáy MT5 báo lỗi `4014`, kiểm tra lại Bước 1 xem đã thêm đúng `http://127.0.0.1:3456` và bấm OK chưa.
