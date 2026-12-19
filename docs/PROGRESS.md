# Tiến độ dự án — Komorebi Coffee (木漏れ日)

> Tài liệu cập nhật sau mỗi milestone. Người dùng có thể đọc nhanh trạng thái hoàn thành, cách chạy và ghi chú tại đây.

## Trạng thái tổng quan

| Milestone | Trạng thái | Ghi chú |
|---|---|---|
| **M0** — Monorepo, Docker, Tooling, CI | ✅ Hoàn thành | Commit `092012b` |
| **M1** — Prisma schema, migration, seed, auth | ✅ Hoàn thành | Commit `8dfc943` |
| **M2** — Design system, Home, Menu, i18n 7 ngôn ngữ | ✅ Hoàn thành | Commit `7be764a` |
| **M3** — Cart, Checkout, Thanh toán demo, Tracking realtime | ✅ Hoàn thành | Commit `164448f` |
| **M4** — Admin layout, Kanban realtime, Menu CRUD | ✅ Hoàn thành | Commit `79cbe26` |
| **M5** — Bàn, QR, Dine-in, Gọi nhân viên, In QR | ✅ Hoàn thành | CRUD bàn, QR PNG, trang in A4 `/admin/tables/print`, tái tạo QR huỷ link cũ, chế độ dine-in `/t/:qrToken`, gọi nhân viên chống spam 60s realtime, 18 tests pass |
| **M6** — Đặt bàn (khách + admin) | 🔄 Đang thực hiện | |
| **M7** — Thống kê & xuất CSV | ⏳ Chưa làm | |
| **M8** — Tài khoản khách, nhân viên, cài đặt quán | ⏳ Chưa làm | |
| **M9** — Đánh bóng UI toàn site, responsive 6 độ rộng, README | ⏳ Chưa làm | |

## Chi tiết M5 (Đã xong)
- **Public Table API (`tables.ts`):** `GET /api/tables/by-token/:qrToken`, `GET /api/tables/by-token/:qrToken/orders`, `POST /api/tables/by-token/:qrToken/call-staff` (chống spam 60 giây/bàn trả `429 STAFF_CALL_COOLDOWN`, phát realtime `staffcall:created` tới room `admin`).
- **Admin Table API (`admin-tables.ts`):** CRUD `tables`, `POST /api/admin/tables/:id/regenerate-qr` (đổi token, vô hiệu hoá link QR cũ), `GET /api/admin/tables/:id/qr.png` (xuất ảnh PNG QR chuẩn từ thư viện `qrcode`).
- **Giao diện M5:** `/t/:qrToken` (bật chế độ tại bàn trên header, gọi nhân viên có đếm ngược 60s, xem danh sách đơn trong phiên cập nhật realtime qua Socket.IO `table:<qrToken>`), `/admin/tables` (quản lý bàn, tải/tạo lại QR, hiển thị số đơn đang mở), `/admin/tables/print` (lưới in khổ A4 `@media print`).
- **Kiểm thử:** `tables.test.ts` pass toàn bộ (tạo bàn, PNG QR, cooldown 60s, regenerate QR làm hết hạn link cũ); tổng 18 tests pass, lint/typecheck/build sạch.
