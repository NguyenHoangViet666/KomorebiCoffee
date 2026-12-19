# Komorebi Coffee (木漏れ日)

> Website quán cà phê đặc sản phong cách tạp chí editorial tối giản Nhật Bản — đầy đủ trải nghiệm khách hàng (7 ngôn ngữ, đặt món online, quét QR tại bàn, đặt bàn, thanh toán demo, theo dõi đơn realtime) và cổng quản trị quán (`/admin`).

## Công nghệ chính

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router v6, TanStack Query, Zustand, React Hook Form + Zod, react-i18next, Motion (`motion/react`), GSAP + ScrollTrigger + SplitText, Lenis, WebGL (`ogl`), Recharts, `@dnd-kit`, Web Audio API.
- **Backend:** Node.js 20, Express, TypeScript, Prisma ORM, MySQL 8.4, Socket.IO, JWT (`httpOnly` cookie), `sharp`, `multer`, `qrcode`.
- **Hạ tầng & Kiểm thử:** Docker Compose, Vitest + Supertest + React Testing Library, ESLint + Prettier, GitHub Actions CI.

## Cách chạy nhanh bằng Docker

```bash
cp .env.example .env
docker compose up
```

Sau khi dịch vụ khởi động:
- **Web (khách & admin):** http://localhost:5173
- **API:** http://localhost:4000/api/health
- **MySQL:** `localhost:3306` (nếu máy đã có MySQL chạy ở cổng 3306, chỉnh `MYSQL_HOST_PORT=3307` trong `.env`)
- **Adminer (tuỳ chọn):** `docker compose --profile tools up` → http://localhost:8080

Nạp dữ liệu mẫu (idempotent, chạy lại nhiều lần không trùng):
```bash
docker compose exec api npm run db:seed
```

## Chạy local không qua Docker

Cần Node.js >= 20 và MySQL 8.4 (cập nhật `DATABASE_URL` trong `.env`):

```bash
npm install
npm run build -w @komorebi/shared
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

## Tài khoản mẫu (Seed)

Mật khẩu mặc định lấy từ `.env.example` (chỉ dùng cho phát triển local):

| Vai trò | Email | Mật khẩu |
|---|---|---|
| `ADMIN` | `admin@komorebi.local` | `KomorebiAdmin!2026` |
| `STAFF` | `staff@komorebi.local` | `KomorebiStaff!2026` |
| `CUSTOMER` | `minh@komorebi.local` | `KomorebiGuest!2026` |
| `CUSTOMER` | `hana@komorebi.local` | `KomorebiGuest!2026` |

## Thẻ test thanh toán giả lập (Chế độ demo — không trừ tiền thật)

| Trạng thái | Số thẻ |
|---|---|
| Thanh toán thành công | `4242 4242 4242 4242` |
| Thanh toán thất bại | `4000 0000 0000 0002` |

## Cấu trúc thư mục

```text
komorebi-coffee/
├── apps/
│   ├── web/          # React 18 editorial storefront + /admin portal
│   └── api/          # Express REST API + Prisma + Socket.IO
├── packages/
│   └── shared/       # Zod schemas, types, constants, i18n/currency helpers
├── docs/
│   ├── PROGRESS.md   # Tiến độ theo từng milestone
│   ├── DECISIONS.md  # Các quyết định kiến trúc & thiết kế
│   └── CREDITS.md    # Nguồn ảnh Unsplash & tài nguyên
├── docker/
│   └── mysql/init/   # Script khởi tạo database test
├── docker-compose.yml
├── .env.example
└── .github/workflows/ci.yml
```

## Lưu ý về bản dịch & giới hạn đã biết

- **Đa ngôn ngữ:** Giao diện hỗ trợ 7 ngôn ngữ (`vi`, `en`, `ja`, `zh`, `ko`, `de`, `ru`). Bản dịch ngoài tiếng Việt (`vi`) và tiếng Anh (`en`) do AI dịch tự động và nên được người bản xứ rà soát lại trước khi dùng thực tế.
- **Ngoài phạm vi:** Không tích hợp cổng thanh toán thật (VNPay/MoMo/Stripe), không xác thực email/quên mật khẩu/OAuth, không tính bán kính giao hàng, không có dark mode.
