# Báo cáo Kiểm thử Tiền-Production — Komorebi Coffee (木漏れ日)

- **Ngày kiểm thử & hoàn tất:** 2026-12-21
- **Phạm vi kiểm thử:** Kiểm tra tĩnh bảo mật & toàn vẹn dữ liệu toàn bộ monorepo (`packages/shared`, `apps/api`, `apps/web`, `docker-compose.yml`), chạy bộ probe tấn công & edge-case API trực tiếp (`http://127.0.0.1:4000`), kiểm thử tự động Vitest + Supertest (`32/32` test), và kiểm thử trình duyệt E2E đa kích thước (`1440×900`, `1024×768`, `768×1024`, `375×812`) tại `http://127.0.0.1:5173`.
- **Trạng thái ban đầu (trước khi vá):** `NO-GO` — Phát hiện **24 vấn đề** (`3 P0`, `11 P1`, `7 P2`, `3 P3`).
- **Kết luận sau khi vá & kiểm chứng lại:** **`GO FOR PRODUCTION`** — **24/24 vấn đề đã được sửa dứt điểm & kiểm chứng lại thực tế** (`0 P0`, `0 P1`, `0 P2`, `0 P3`, `0` lỗi console, `0` lỗi HTTP 4xx/5xx ngoài ý muốn, `32/32` unit/integration tests pass, `14/14` live adversarial API/favicon checks pass).

---

## Bảng tổng hợp 24 vấn đề & kết quả xác minh

| Mã | Mức độ | Khu vực | Tóm tắt lỗi | Trạng thái | Bằng chứng xác minh |
|---|---|---|---|---|---|
| **QA-01** | `P0` Security | `apps/api/src/config/env.ts` | Fallback `JWT_SECRET` dev vẫn chạy được khi `NODE_ENV=production` | ✅ Đã sửa & kiểm chứng | Fail-fast khi `NODE_ENV=production` nếu thiếu, `<32` ký tự hoặc trùng secret dev |
| **QA-02** | `P0` Security | `apps/api/src/routes/admin-menu.ts` | `imageUrl` chấp nhận URI nguy hiểm `javascript:alert(1)` (`201`) | ✅ Đã sửa & kiểm chứng | `production-hardening.test.ts` + live probe `API-08` trả `400` |
| **QA-03** | `P0` Security | `apps/api/src/lib/socket.ts` | `decodeURIComponent` chưa bọc `try/catch` & room token không giới hạn định dạng | ✅ Đã sửa & kiểm chứng | Bọc `try/catch` an toàn + regex `/^[A-Za-z0-9_-]{8,80}$/` cho `join:order` / `join:table` |
| **QA-04** | `P1` Money/UX | `apps/web/src/pages/CheckoutPage.tsx` | Giảm giá voucher (`KOMOREBI10`) bị cũ (stale) khi giảm giỏ hàng xuống dưới mức tối thiểu `80.000 ₫` | ✅ Đã sửa & kiểm chứng | Browser QA: giảm `132.000 ₫ → 35.000 ₫` tự động gỡ `KOMOREBI10`, reset giảm giá về `0`, hiện cảnh báo |
| **QA-05** | `P1` Money/Data | `orders.ts`, `admin-orders.ts` | Huỷ đơn đã `PAID` không đổi `paymentStatus` thành `REFUNDED` và không hoàn lại `voucher.usedCount` | ✅ Đã sửa & kiểm chứng | `production-hardening.test.ts` + Browser QA đơn `KMB-261221-002`: hiển thị `Đã huỷ` + `Đã hoàn tiền`, hoàn `usedCount` về `0` |
| **QA-06** | `P1` Concurrency | `apps/api/src/routes/orders.ts` | Kiểm tra `usedCount < maxUses` tách rời lệnh tăng gây nguy cơ race condition (TOCTOU) | ✅ Đã sửa & kiểm chứng | Atomic `tx.voucher.updateMany({ where: { usedCount: { lt: maxUses } } })` — test đồng thời trả `[201, 400]` |
| **QA-07** | `P1` Error Handling | `error.ts`, `admin-menu.ts` | Lỗi Prisma (`P2002`, `P2025`, `P2003`), Multer quá 2MB và ảnh giả mạo/hỏng đều trả `500` | ✅ Đã sửa & kiểm chứng | Live probe `API-01..04`: `409 CONFLICT`, `404 NOT_FOUND`, `400 INVALID_IMAGE`, `413 PAYLOAD_TOO_LARGE` |
| **QA-08** | `P1` Data | `apps/api/src/routes/admin-orders.ts` | `PATCH /api/admin/orders/:id/mark-paid` tạo bản ghi `Payment` trùng trên đơn đã `PAID` hoặc `CANCELLED` | ✅ Đã sửa & kiểm chứng | `production-hardening.test.ts` + live probe `API-10` trả `409 ALREADY_PAID` |
| **QA-09** | `P1` Data | `apps/api/src/routes/admin-tables.ts` | Cho phép xoá bàn đang có đơn mở hoặc lịch đặt bàn sắp tới | ✅ Đã sửa & kiểm chứng | `production-hardening.test.ts` trả `409 TABLE_IN_USE` khi có đơn mở, cho xoá khi đơn đã đóng |
| **QA-10** | `P1` Security | `apps/api/src/routes/auth.ts` | Đăng nhập sai mật khẩu vào tài khoản bị khoá trả `403` trước khi kiểm tra mật khẩu (lộ trạng thái tài khoản) | ✅ Đã sửa & kiểm chứng | `production-hardening.test.ts` + live probe `API-11`: sai MK trả `401 INVALID_CREDENTIALS`, đúng MK mới trả `403 ACCOUNT_DISABLED` |
| **QA-11** | `P1` API/Accounting | `admin-orders.ts`, `admin-stats.ts` | Ngày lỗi ở `/api/admin/orders?from=invalid` gây `500`; `from > to` không chuẩn hoá; CSV thiếu cột giảm giá | ✅ Đã sửa & kiểm chứng | Live probe `API-05..07`: ngày lỗi `400`, tự hoán đổi `from <= to`, CSV có `Voucher Code`, `Discount (VND)` + chống CSV injection |
| **QA-12** | `P1` Stability | `apps/web/src/App.tsx`, `ErrorBoundary.tsx` | Thiếu React `ErrorBoundary` toàn cục | ✅ Đã sửa & kiểm chứng | Bọc `<ErrorBoundary>` quanh toàn bộ routes + unit test `App.test.tsx` xác nhận UI khôi phục |
| **QA-13** | `P1` Network | `ReservationsPage.tsx`, `AdminStatsPage.tsx`, `AdminReservationsPage.tsx` | Xoá trắng ô chọn ngày gửi `date=` gây `400 Bad Request` | ✅ Đã sửa & kiểm chứng | Browser QA: xoá rỗng ngày ở `/reservations` và `/admin/reservations` gửi `0` request lỗi, hiện lời nhắc tiếng Việt |
| **QA-14** | `P1` Security | `orders.ts`, `vouchers.ts`, `reservations.ts`, `reviews.ts` | Thiếu rate limiter cho thanh toán demo, validate voucher, đặt bàn và đánh giá | ✅ Đã sửa & kiểm chứng | Bổ sung `express-rate-limit` có cấu hình chuẩn cho cả 4 nhóm endpoint nhạy cảm |
| **QA-15** | `P2` i18n | `locales/*/*.json`, `AdminVouchersPage.tsx`, `ReservationsPage.tsx` | Lộ raw key `"actions.delete"` khi xoá voucher; thiếu Việt hoá nhãn quản trị & chú thích đặt bàn | ✅ Đã sửa & kiểm chứng | Bổ sung đủ key cho cả 7 ngôn ngữ (unit test parity pass) + Browser QA xác nhận nút `"XOÁ"` & tiêu đề VI đầy đủ |
| **QA-16** | `P2` Account | `auth.ts`, `AccountPage.tsx`, `AdminLayout.tsx` | Thiếu API & form đổi mật khẩu; đăng xuất chưa xoá sạch cache Query | ✅ Đã sửa & kiểm chứng | `production-hardening.test.ts` (`POST /api/auth/change-password`) + Browser QA form `"Đổi mật khẩu"` & kiểm tra không khớp MK |
| **QA-17** | `P2` Layout | `Header.tsx`, `MenuPage.tsx` | Header tablet `768px` bị đè chữ & rớt dòng; placeholder tìm món bị cắt | ✅ Đã sửa & kiểm chứng | Browser QA đo bounding-box: `768×1024` khoảng hở `>130px`, `1024×768` nav 1 dòng (`67.7px` hai bên), `375×812` `0px` tràn ngang |
| **QA-18** | `P2` Layout | `ReservationsPage.tsx` | Tiêu đề H1 `1440px` chạm viền thẻ phải; sơ đồ 3 khu bàn ở `768px` bị chồng chữ | ✅ Đã sửa & kiểm chứng | Browser QA: `1440×900` cách viền `42.5px`, `768×1024` 3 khu bàn xếp gọn, `0` chồng lấn thẻ bàn `T01`–`T12` |
| **QA-19** | `P2` Charts | `AdminStatsPage.tsx` | Animation JS Recharts khiến biểu đồ chậm vẽ/trống canvas | ✅ Đã sửa & kiểm chứng | Tắt `isAnimationActive={false}` — Browser QA chụp ảnh xác nhận đủ đường doanh thu & 28 cột đơn hàng hiện ngay lập tức |
| **QA-20** | `P2` A11y | `buttonClasses.ts`, 13 trang/component + toàn bộ modal Admin | Lồng `<button>` trong `<a>` và thiếu `role="dialog" aria-modal="true"` trên modal admin | ✅ Đã sửa & kiểm chứng | Quét toàn repo + Browser QA xác nhận `document.querySelectorAll('a button, button a').length === 0`, toàn bộ modal có `role="dialog"` |
| **QA-21** | `P2` Asset/SEO | `apps/web/public/favicon.svg`, `favicon.ico`, `index.html` | Thiếu favicon (`GET /favicon.ico` trả `404`), thiếu `theme-color` và thẻ OpenGraph | ✅ Đã sửa & kiểm chứng | Live probe `WEB-01..02` & Browser QA: `/favicon.svg` (`200 image/svg+xml`) và `/favicon.ico` (`200 image/x-icon`), `0` lỗi 404 |
| **QA-22** | `P3` Admin Orders | `AdminOrdersPage.tsx`, `AdminVouchersPage.tsx` | Nút huỷ Kanban hardcode `'STAFF'`; thiếu dòng giảm giá voucher trong Drawer & phiếu 80mm; badge gãy dòng | ✅ Đã sửa & kiểm chứng | Role-aware `canTransitionOrderStatus`, `whitespace-nowrap`, Browser QA xác nhận `"Giảm giá (KOMOREBI10) −10.500 ₫"` trong Drawer & phiếu in |
| **QA-23** | `P3` Dine-In UX | `TableDineInPage.tsx`, `locales/*/common.json` | Toast xử lý "Gọi nhân viên" hiển thị nhầm câu "Đã gửi"; chữ `seats` hardcode tiếng Anh; QR lỗi không xoá `dineInTable` cũ | ✅ Đã sửa & kiểm chứng | Tách key `dineIn.callResolved` & `dineIn.seats` đủ 7 ngôn ngữ + tự động `setDineInTable(null)` khi QR lỗi |
| **QA-24** | `P3` Ops | `apps/api/src/app.ts`, `apps/api/src/server.ts` | `/api/health` chưa kiểm tra kết nối DB thật; thiếu graceful shutdown `SIGTERM`/`SIGINT` | ✅ Đã sửa & kiểm chứng | Live probe `API-12` (`{ status: "ok", db: "ok" }`) + `SIGTERM`/`SIGINT` đóng Socket.IO, HTTP server và Prisma sạch sẽ |

---

## Tóm tắt kết quả chạy kiểm chứng cuối cùng (2026-12-21)

1. **Static Analysis & Production Build:**
   - `npm run lint` (`eslint . --max-warnings=0`): **PASS** (`0` errors, `0` warnings)
   - `npm run typecheck` (`@komorebi/shared`, `@komorebi/api`, `@komorebi/web`): **PASS** (`0` errors)
   - `npm run build`: **PASS** (biên dịch sạch toàn bộ 3 workspace, bao gồm `favicon.svg` & `favicon.ico`)
2. **Automated Tests (`npm test`):**
   - `@komorebi/shared`: `4/4` passed
   - `@komorebi/api`: `22/22` passed (9 file test, gồm bộ regression mới `apps/api/src/tests/production-hardening.test.ts`)
   - `@komorebi/web`: `6/6` passed (gồm 7-language key parity, `CartStore`, `CheckoutPage` inline validation, `ErrorBoundary`)
   - **Tổng cộng: `32/32` test PASS.**
3. **Live Adversarial API & Asset Probe (`prod-audit-probe.mjs`):**
   - **`14/14` PASS (`0` failed)** trên bản compiled production đang chạy (`API :4000` + `Web preview :5173`).
4. **Live Multi-Viewport Browser Regression QA (`1440×900`, `1024×768`, `768×1024`, `375×812`):**
   - Toàn bộ các hạng mục UI, luồng voucher/hoàn tiền, đổi mật khẩu, sơ đồ bàn, biểu đồ Recharts, a11y và responsive đều **PASS**.
   - **Console Errors:** `0` · **Unexpected HTTP 4xx/5xx:** `0`.
   - Đã rà soát trực tiếp bằng mắt toàn bộ ảnh chụp màn hình sau khi vá (`768px` header, `1024px` header, `1440px` & `768px` `/reservations`, `/orders/track/...` hoàn tiền, `/admin/stats` biểu đồ Recharts, `/admin/vouchers` hộp thoại `"XOÁ"`).
