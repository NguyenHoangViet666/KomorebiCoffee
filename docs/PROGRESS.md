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
| **M5** — Bàn, QR, Dine-in, Gọi nhân viên, In QR | ✅ Hoàn thành | Commit `f51a7fc` |
| **M6** — Đặt bàn (khách + admin) | ✅ Hoàn thành | Commit `09be140` |
| **M7** — Thống kê & xuất CSV | ✅ Hoàn thành | Commit `5a29e80` |
| **M8** — Tài khoản khách, nhân viên, cài đặt quán | ✅ Hoàn thành | Tài khoản `/account` + `/api/me/*`, quản lý nhân viên `/admin/staff` (★), cài đặt quán `/admin/settings` (★), code-split `/admin/*`, 23 tests pass |
| **M9** — Đánh bóng UI toàn site, responsive 6 độ rộng, README | 🔄 Đang thực hiện | |

## Chi tiết M8 (Đã xong)
- **Tài khoản khách hàng (`/account/login`, `/account/register`, `/account`):**
  - API `GET /api/me/orders` và `GET /api/me/reservations` (trả về lịch sử đơn có link tracking và lịch sử đặt bàn theo tài khoản).
  - Giao diện cập nhật hồ sơ (`PATCH /api/auth/me`), đổi mật khẩu, xem lịch sử đơn & đặt bàn, đăng xuất.
- **Quản lý nhân viên (`/admin/staff`, chỉ `ADMIN` ★):**
  - API `GET /api/admin/staff`, `POST /api/admin/staff`, `PATCH /api/admin/staff/:id` (đổi vai trò `ADMIN`/`STAFF`, khoá/mở tài khoản, chặn tự khoá hoặc tự hạ quyền chính mình).
- **Cài đặt quán (`/admin/settings`, chỉ `ADMIN` ★):**
  - Sửa tên quán, địa chỉ, số điện thoại, giờ mở cửa 7 ngày trong tuần (`Asia/Ho_Chi_Minh`), phí giao hàng, ngưỡng miễn phí giao hàng, và công tắc `forceOpen` (luôn mở khi demo).
- **Tối ưu bundle:** Code-split toàn bộ các trang `/admin/*` bằng `React.lazy` + `Suspense` để tách Recharts & `@dnd-kit` khỏi bundle khách hàng.
- **Kiểm thử:** `staff-and-me.test.ts` xác nhận `STAFF` bị chặn 403 trên `/api/admin/staff`, `ADMIN` tạo/khoá nhân viên và customer đọc lịch sử `/api/me/*`; tổng 23/23 tests pass.

## Chi tiết M7 (Đã xong)
- **Stats API (`admin-stats.ts`, chỉ `ADMIN` ★):**
  - `GET /api/admin/stats?from=&to=`: chỉ tổng hợp đơn `COMPLETED`, trả về tổng doanh thu, số đơn hoàn thành, giá trị đơn trung bình, chuỗi doanh thu/số đơn liên tục theo ngày, top 10 món bán chạy, tỉ lệ loại đơn (`DINE_IN`/`PICKUP`/`DELIVERY`) và ma trận heatmap 7 ngày × 15 giờ (07h–21h).
  - `GET /api/admin/stats/export.csv?from=&to=`: xuất CSV chuẩn UTF-8 BOM, chống formula injection.
- **Giao diện `/admin/stats`:** Chọn nhanh 7 / 30 / 90 ngày hoặc tuỳ chọn, KPI Mincho count-up, biểu đồ Recharts được thiết kế lại hoàn toàn theo design token (nét mảnh `accent`, lưới ngang mảnh, tooltip giấy washi font mono), heatmap ô vuông theo dải sắc độ `accent`.
- **Kiểm thử:** `stats.test.ts` xác nhận `STAFF` bị chặn 403 ở cả JSON lẫn CSV, `ADMIN` nhận đúng doanh thu loại trừ đơn `CANCELLED`; tổng 21 tests pass.
