# Komorebi Coffee (木漏れ日)

> Website quán cà phê đặc sản phong cách tạp chí editorial tối giản Nhật Bản — đầy đủ trải nghiệm khách hàng (7 ngôn ngữ, đặt món online, quét QR tại bàn, đặt bàn, thanh toán demo, theo dõi đơn realtime) và cổng quản trị quán (`/admin`).

## Ảnh chụp màn hình thực tế

### Trang chủ editorial (WebGL Nắng Xuyên Lá 2.0 + Custom Editorial Cursor) & Storytelling 1:1 Scrub Curtain
![Trang chủ Komorebi Coffee với Shader 2.0 và Custom Cursor](docs/screenshots/home-desktop.png)
![Storytelling Từ hạt đến ly](docs/screenshots/story-desktop.png)

### Thực đơn Lưới ⇄ Thực đơn giấy, Hồ sơ hương vị (Tasting Notes), Ghép món 1 chạm & Đánh giá đã mua
![Thực đơn Komorebi Coffee (Tiếng Việt)](docs/screenshots/menu-desktop.png)
![Thực đơn Komorebi Coffee (Tiếng Nhật — 日本語)](docs/screenshots/menu-ja.png)
![Hồ sơ hương vị Tasting Notes](docs/screenshots/tasting-modal.png)
![Gợi ý ghép món 1 chạm và đánh giá đã xác thực](docs/screenshots/pairing-reviews.png)
![Thực đơn trên di động 390px](docs/screenshots/menu-mobile.png)

### Mã giảm giá (Voucher), Theo dõi Pour-Over trực tiếp & Sơ đồ 3 khu bàn đặt chỗ
![Áp mã giảm giá KOMOREBI10 khi thanh toán](docs/screenshots/checkout-voucher.png)
![Theo dõi đơn hàng Đang pha chế với minh hoạ Pour-Over](docs/screenshots/tracking-pourover.png)
![Sơ đồ 3 khu bàn trực tiếp khi đặt bàn](docs/screenshots/reservations-floorplan.png)

### Cổng quản trị (`/admin`): Kanban realtime, Thống kê 90 ngày, Mã giảm giá & In mã QR A4
![Bảng Kanban đơn hàng realtime](docs/screenshots/admin-kanban.png)
![Thống kê doanh thu 90 ngày](docs/screenshots/admin-stats.png)
![Quản lý mã giảm giá ADMIN](docs/screenshots/admin-vouchers.png)
![Trang in mã QR bàn A4](docs/screenshots/admin-qr-print.png)

---

## Tính năng chính

- **Trải nghiệm khách hàng:**
  - Thiết kế tạp chí editorial Nhật Bản (giấy washi `#FAFAF7`, duy nhất 1 màu nhấn matcha `#3F5B4A`, lưới 12 cột bất đối xứng, font Shippori Mincho / Noto Serif / Noto Sans / IBM Plex Mono, hỗ trợ lazy-load font CJK).
  - **Motion WÀO v2:** Preloader 2.0 (chữ Mincho `木漏れ日` ink-wash + con dấu `木` + odometer trượt từng chữ số + cửa Shoji tách đôi), WebGL Shader nắng xuyên lá 2.0 (bóng tán lá nhiều tầng + tia nắng xiên + phản hồi quán tính theo chuột & cuộn trang), Custom Editorial Cursor (vòng tròn vệ tinh mở rộng thành nhãn `XEM` / `THÊM` / `CUỘN`), Magnetic CTA, Shoji Page Transitions, storytelling 4 chương **1:1 scrubbed vertical curtain wipe**, opposing scroll parallax cho Featured Spread, ảnh nổi nghiêng theo vận tốc chuột ở Thực đơn giấy, và minh hoạ rót cà phê **Pour-Over** động khi đơn đang pha chế (`PREPARING`).
  - Thực đơn 42 món đủ 7 ngôn ngữ (`vi`, `en`, `ja`, `zh`, `ko`, `de`, `ru`), chuyển đổi **Lưới ảnh ⇄ Thực đơn giấy**, **Hồ sơ hương vị (Tasting Notes)** 5 nấc, **Gợi ý ghép món 1 chạm (Pairing)** và **Đánh giá từ khách đã mua thật** (chỉ tài khoản có đơn `COMPLETED` chứa món đó).
  - Đặt món guest hoặc tài khoản cho 3 chế độ: **Tại bàn (QR `/t/:qrToken`)**, **Đến lấy (`PICKUP`)**, **Giao hàng (`DELIVERY`, 15.000 ₫ — miễn phí từ 200.000 ₫)**; hỗ trợ **Mã giảm giá / Voucher** xác thực 100% ở server (`KOMOREBI10`, `CHAOQUAN`).
  - Thanh toán giả lập chế độ demo (Thẻ test, Ví điện tử QR mô phỏng 2 giây, Tiền mặt) & theo dõi đơn realtime qua Socket.IO.
  - Đặt bàn trực tuyến: khung giờ 30 phút (giữ chỗ 90 phút), **Sơ đồ 3 khu bàn trực tiếp** (*Quầy bar · Trong nhà · Ban công*), chọn khu ưu tiên, tự động xếp bàn trống nhỏ nhất đủ ghế, chống đặt trùng.
- **Cổng quản trị (`/admin`):**
  - Chung hệ thiết kế editorial tối giản, tối ưu thao tác nhanh (không bật smooth scroll hay custom cursor gây cản thao tác).
  - Phân quyền rõ ràng giữa `ADMIN` và `STAFF` (ẩn và chặn API `403` đối với Thống kê, Mã giảm giá, Nhân viên, Cài đặt quán khi là `STAFF`).
  - Bảng đơn hàng Kanban kéo-thả (`@dnd-kit`), quản lý thực đơn 7 ngôn ngữ, quản lý bàn & in QR A4, quản lý đặt bàn, **quản lý mã giảm giá (`/admin/vouchers` ★)**, thống kê doanh thu 90 ngày + xuất CSV UTF-8 BOM.

---

## Công nghệ chính

- **Frontend:** React 18, TypeScript (`strict`), Vite 6, Tailwind CSS 3.4, React Router v6, TanStack Query, Zustand, React Hook Form + Zod, react-i18next, Motion (`motion/react`), GSAP (`ScrollTrigger`, `SplitText`), Lenis, WebGL (`ogl`), Recharts, `@dnd-kit`, Web Audio API.
- **Backend:** Node.js 20+, Express, TypeScript (`strict`), Prisma 6, MySQL 8.4, Socket.IO, JWT (`httpOnly` cookie, `sameSite=lax`), `bcryptjs` (cost 10), `helmet`, `express-rate-limit`, `sharp`, `multer`, `qrcode`.
- **Hạ tầng & Kiểm thử:** Docker Compose (giới hạn RAM nhẹ `512m / 384m / 384m`), Vitest + Supertest + React Testing Library, ESLint v9 + Prettier, GitHub Actions CI.

---

## Cách chạy nhanh bằng Docker

```bash
cp .env.example .env
docker compose up
```

Sau khi dịch vụ khởi động:
- **Web (khách & admin):** http://localhost:5173
- **API health check:** http://localhost:4000/api/health
- **Styleguide nội bộ:** http://localhost:5173/styleguide
- **MySQL:** `localhost:3306` (nếu máy đã có MySQL chạy ở cổng 3306, đặt `MYSQL_HOST_PORT=3307` trong `.env`)
- **Adminer (tuỳ chọn):** `docker compose --profile tools up` → http://localhost:8080

Nạp dữ liệu mẫu (idempotent, chạy lại nhiều lần không trùng):
```bash
docker compose exec api npm run db:seed
```

## Chạy local không qua Docker

Cần Node.js >= 20 và MySQL 8.4+ (cập nhật `DATABASE_URL` và `TEST_DATABASE_URL` trong `.env` và `apps/api/.env`):

```bash
npm install
npm run build -w @komorebi/shared
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

Chạy kiểm tra chất lượng & kiểm thử tự động:
```bash
npm run lint
npm run typecheck
npm test
npm run build
```

---

## Tài khoản mẫu (Seed)

Mật khẩu mẫu được định nghĩa trong `.env.example` (chỉ dùng cho phát triển local):

| Vai trò | Email | Mật khẩu | Ghi chú |
|---|---|---|---|
| `ADMIN` | `admin@komorebi.local` | `KomorebiAdmin!2026` | Toàn quyền quản trị (gồm Thống kê, Nhân viên, Cài đặt) |
| `STAFF` | `staff@komorebi.local` | `KomorebiStaff!2026` | Vận hành đơn, thực đơn, bàn, đặt bàn (bị chặn API ★) |
| `CUSTOMER` | `minh@komorebi.local` | `KomorebiGuest!2026` | Có sẵn lịch sử đơn hàng & đặt bàn mẫu |
| `CUSTOMER` | `hana@komorebi.local` | `KomorebiGuest!2026` | Tài khoản khách hàng mẫu |

## Mã giảm giá & thẻ test thanh toán giả lập (Chế độ demo — không trừ tiền thật)

| Loại | Mã / Số thẻ | Hiệu lực |
|---|---|---|
| Mã giảm giá theo `%` | `KOMOREBI10` | Giảm 10% (tối đa 30.000 ₫) cho đơn từ 80.000 ₫ |
| Mã giảm giá tiền cố định | `CHAOQUAN` | Giảm thẳng 20.000 ₫ cho đơn từ 100.000 ₫ |
| Thẻ thanh toán thành công | `4242 4242 4242 4242` | Xác nhận `PAID` ngay lập tức |
| Thẻ thanh toán thất bại | `4000 0000 0000 0002` | Báo lỗi `402` và cho phép thử lại |

---

## Cấu trúc thư mục

```text
komorebi-coffee/
├── apps/
│   ├── web/              # React 18 editorial storefront + /admin portal (code-split)
│   └── api/              # Express REST API + Prisma schema/seed + Socket.IO
├── packages/
│   └── shared/           # Zod schemas, types, constants, i18n/currency/time helpers
├── docs/
│   ├── screenshots/      # Ảnh chụp màn hình thực tế đã rà soát
│   ├── PROGRESS.md       # Tiến độ từng milestone & checklist mục 16
│   ├── DECISIONS.md      # Các quyết định kiến trúc & thiết kế
│   └── CREDITS.md        # Nguồn ảnh Unsplash & tài nguyên
├── docker/
│   └── mysql/init/       # Script khởi tạo database kiểm thử
├── docker-compose.yml    # Cấu hình dịch vụ mysql/api/web/adminer có giới hạn RAM
├── .env.example          # Biến môi trường mẫu
└── .github/workflows/ci.yml
```

## Lưu ý về bản dịch & giới hạn đã biết

- **Đa ngôn ngữ:** Giao diện khách hỗ trợ đủ 7 ngôn ngữ (`vi`, `en`, `ja`, `zh`, `ko`, `de`, `ru`) với 42 món đầy đủ bản dịch trong DB. Bản dịch ngoài tiếng Việt (`vi`) và tiếng Anh (`en`) do AI biên dịch và nên được người bản xứ rà soát trước khi dùng thương mại.
- **Bản đồ OpenStreetMap:** Trang chủ nhúng bản đồ OpenStreetMap iframe (không cần API key), cần kết nối internet để tải tile bản đồ; khi ngoại tuyến khung bản đồ giữ nền tọa độ tĩnh không làm vỡ bố cục.
- **Ngoài phạm vi thiết kế:** Không tích hợp cổng thanh toán thật (VNPay/MoMo/Stripe), không xác thực email/quên mật khẩu/OAuth, không tính bán kính giao hàng/tích hợp shipper, không triển khai cloud, không có ứng dụng mobile native và không có dark mode.
