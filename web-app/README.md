# Magic Trader Academy — ICT Trading Command Center & Knowledge Hub

Ứng dụng local web (zero-dependency Node.js v22 + ES Modules) phục vụ quản lý giao dịch ICT, đồng hồ phiên theo DST, Pre-Trade Checklist, Position & Fibo `0.25` Calculator, Trade Journal + Analytics và thư viện toàn bộ **28 tài liệu Markdown / 86 ảnh biểu đồ / 7 sơ đồ kỹ thuật / 21 video Google Drive tracker** của **Magic Trader Academy**.

## Yêu cầu hệ thống

- **Node.js `>= 22`** (không cần cài `npm install` — 0 external dependencies).
- Chạy hoàn toàn local tại `127.0.0.1:3456` (mặc định).

## Khởi chạy nhanh

### Cách 1: Double-click `start.bat`
Mở thư mục `web-app\` và chạy `start.bat`. Server sẽ khởi động trên `http://127.0.0.1:3456` và tự mở trình duyệt.

### Cách 2: Chạy bằng CLI
```powershell
cd "c:\Users\remote\Documents\Dau-tu\Magic Trader Academy\web-app"
npm start
# Hoặc đổi port tùy chọn:
$env:PORT=3460; node server.js
```

## Cấu trúc thư mục

```text
web-app/
├── package.json         # ESM ("type": "module"), zero dependencies
├── server.js            # HTTP server (127.0.0.1:3456), API + Academy static reader + SPA fallback
├── start.bat            # Script khởi chạy nhanh trên Windows
├── lib/
│   ├── seed-data.js     # 11 lệnh Mentor Backtest (BT1 US100 + BT2 XAUUSD), 21 Drive links, 7 sơ đồ, lộ trình 4 tuần
│   ├── store.js         # Atomic JSON persistence (trades.json, progress.json, uploads/) + strict validation
│   └── analytics.js     # Tính Win Rate, Net R, Profit Factor, Max Drawdown, Equity Curve, Rule Leaks, KN #4 guard
├── data/                # Dữ liệu JSON & ảnh upload sinh ra khi chạy (tự khởi tạo nếu chưa có)
└── public/              # Frontend SPA (HTML/CSS/ES Modules)
```

## API Endpoints chính

- `GET /api/health` — Kiểm tra trạng thái server (`{ ok, port, uptimeSec, academyRoot }`)
- `GET /api/trades` — Lọc lệnh theo `source`, `model`, `asset`, `session`, `outcome`, `q`, `sort`
- `POST /api/trades` · `PUT /api/trades/:id` · `DELETE /api/trades/:id` · `POST /api/trades/import`
- `POST /api/uploads` · `GET /uploads/:file` — Upload ảnh chart (`png`/`jpg`/`jpeg`/`webp`, tối đa 10 MB)
- `GET /api/analytics?source=all|mine|mentor-backtest` — Toàn bộ thống kê, equity curve, breakdown & rule leaks
- `GET /api/progress` · `PUT /api/progress` — Cài đặt (`dstMode`, `theme`, `risk`), lộ trình 4 tuần, `driveWatched`, `backtestCount`
- `GET /api/academy/catalog` — Danh mục tự động quét kho tài liệu (`28` Markdown, `86` PNG, `7` sơ đồ, `21` Drive links)
- `GET /api/academy/doc?path=<relPath>` — Đọc nội dung `.md` an toàn kèm `baseUrl` để hiển thị ảnh biểu đồ
- `GET /academy-files/*` — Phục vụ chỉ đọc các file `.png` / `.md` trong kho Academy (chặn traversal & `web-app/`)

## Dữ liệu Mentor Backtest được nạp sẵn (`source: "mentor-backtest"`)

- **Backtest #1 (`US100`, `07–10/04/2026`):** `5` lệnh (`4W – 1L`, `+$3,300` / `+6.64R`)
- **Backtest #2 (`XAUUSD`, `27/04–01/05/2026`):** `6` lệnh (`4W – 2L`, `+$3,000` / `+6.00R` ≈ `+76M VNĐ`)
- **Tổng hợp Mentor Baseline:** `11` lệnh (`8W – 3L`, Win Rate `72.73%`, `+$6,300` / `+12.64R`, Profit Factor `5.2`)
