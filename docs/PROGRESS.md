# Tiến độ dự án — Komorebi Coffee (木漏れ日)

> Tài liệu cập nhật sau mỗi milestone. Người dùng có thể đọc nhanh trạng thái hoàn thành, cách chạy và ghi chú tại đây.

## Trạng thái tổng quan

| Milestone | Trạng thái | Ghi chú |
|---|---|---|
| **M0** — Monorepo, Docker, Tooling, CI | ✅ Hoàn thành | Commit `092012b` |
| **M1** — Prisma schema, migration, seed, auth | ✅ Hoàn thành | Commit `8dfc943` |
| **M2** — Design system, Home, Menu, i18n 7 ngôn ngữ | ✅ Hoàn thành | Commit `7be764a` |
| **M3** — Cart, Checkout, Thanh toán demo, Tracking realtime | ✅ Hoàn thành | Server-side pricing + snapshot, mã đơn `KMB-YYMMDD-NNN`, thanh toán demo thẻ test/QR/tiền mặt, tracking realtime Socket.IO + huỷ đơn có xác nhận, 17 tests pass |
| **M4** — Admin layout, Kanban realtime, Menu CRUD | 🔄 Đang thực hiện | |
| **M5** — Bàn, QR, Dine-in, Gọi nhân viên, In QR | ⏳ Chưa làm | |
| **M6** — Đặt bàn (khách + admin) | ⏳ Chưa làm | |
| **M7** — Thống kê & xuất CSV | ⏳ Chưa làm | |
| **M8** — Tài khoản khách, nhân viên, cài đặt quán | ⏳ Chưa làm | |
| **M9** — Đánh bóng UI toàn site, responsive 6 độ rộng, README | ⏳ Chưa làm | |

## Chi tiết M3 (Đã xong)
- **Orders & Payments API (`apps/api/src/routes/orders.ts`):**
  - `POST /api/orders`: tự tính lại toàn bộ giá từ DB (không tin giá client), snapshot tên món/tuỳ chọn theo ngôn ngữ đơn, kiểm tra giờ mở cửa (`isShopOpenNow`), tự động áp phí giao hàng 15.000 ₫ và miễn phí từ 200.000 ₫, sinh mã `KMB-YYMMDD-NNN` + `trackingToken` 32 ký tự, phát `order:created` qua Socket.IO.
  - `GET /api/orders/track/:trackingToken`, `POST /api/orders/track/:trackingToken/cancel` (chỉ khi `PENDING`).
  - `POST /api/payments/:orderId/mock`: hỗ trợ `MOCK_CARD` (chỉ nhận `4242 4242 4242 4242` thành công và `4000 0000 0000 0002` thất bại, chỉ lưu 4 số cuối vào `providerRef`), `MOCK_EWALLET` (`KOMOREBI-DEMO-<orderCode>`), `CASH`. Thất bại giữ đơn `PENDING` + `FAILED` để thử lại.
  - `PATCH /api/admin/orders/:id/status` + `mark-paid`: kiểm tra luồng chuyển trạng thái hợp lệ và ghi `OrderStatusHistory`.
- **Storefront M3:** `/cart`, `/checkout` (validate inline SĐT VN, hẹn giờ bước 15 phút, nhãn *"Chế độ demo — không trừ tiền thật"*, QR ví điện tử + mô phỏng 2 giây, retry khi thẻ lỗi), `/orders/track/:trackingToken` (timeline realtime Socket.IO + tự đồng bộ khi kết nối lại, hộp thoại xác nhận huỷ đơn).
- **Kiểm thử:** 17 tests pass (shared 4, api 8 gồm pricing/delivery/mock-card/state-machine, web 5 gồm cart/i18n/checkout inline validation).
