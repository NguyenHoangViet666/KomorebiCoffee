# Tiến độ dự án — Komorebi Coffee (木漏れ日)

> Tài liệu cập nhật sau mỗi milestone. Người dùng có thể đọc nhanh trạng thái hoàn thành, cách chạy và ghi chú tại đây.

## Trạng thái tổng quan

| Milestone | Trạng thái | Ghi chú |
|---|---|---|
| **M0** — Monorepo, Docker, Tooling, CI | ✅ Hoàn thành | Commit `092012b` |
| **M1** — Prisma schema, migration, seed, auth | ✅ Hoàn thành | Commit `8dfc943` |
| **M2** — Design system, Home, Menu, i18n 7 ngôn ngữ | ✅ Hoàn thành | Commit `7be764a` |
| **M3** — Cart, Checkout, Thanh toán demo, Tracking realtime | ✅ Hoàn thành | Commit `164448f` |
| **M4** — Admin layout, Kanban realtime, Menu CRUD | ✅ Hoàn thành | Dashboard KPI Mincho, Kanban `@dnd-kit` realtime + chuông báo + in phiếu 80mm + danh sách phân trang, CRUD Menu/Danh mục/Tuỳ chọn 7 ngôn ngữ + upload ảnh `sharp`, đã kiểm chứng E2E thực tế |
| **M5** — Bàn, QR, Dine-in, Gọi nhân viên, In QR | 🔄 Đang thực hiện | |
| **M6** — Đặt bàn (khách + admin) | ⏳ Chưa làm | |
| **M7** — Thống kê & xuất CSV | ⏳ Chưa làm | |
| **M8** — Tài khoản khách, nhân viên, cài đặt quán | ⏳ Chưa làm | |
| **M9** — Đánh bóng UI toàn site, responsive 6 độ rộng, README | ⏳ Chưa làm | |

## Chi tiết M4 (Đã xong)
- **Admin API (`admin-orders.ts`, `admin-menu.ts`):**
  - `GET /api/admin/dashboard` (doanh thu hôm nay chỉ trả cho `ADMIN`, ẩn với `STAFF`), `GET /api/admin/staff-calls`, `PATCH /api/admin/staff-calls/:id/resolve`.
  - `GET /api/admin/orders` (Kanban & List phân trang + lọc loại đơn, từ khoá, khoảng ngày), `GET /api/admin/orders/:id`.
  - Full CRUD `categories` (kèm reorder), `menu-items` (kèm toggle `availability` tức thì, reorder, 7 ngôn ngữ), `option-groups`, và `POST /api/admin/uploads/image` (`multer` 2MB + kiểm tra định dạng ảnh thực tế + `sharp` resize ≤ 1200px WebP).
- **Admin UI (`/admin/login`, `/admin`, `/admin/orders`, `/admin/menu`):**
  - Cùng hệ thống design token & thẩm mỹ tạp chí editorial với phía khách, ẩn mục chỉ ADMIN khỏi STAFF.
  - Kanban kéo thả `@dnd-kit` chỉ cho phép thả vào cột trạng thái hợp lệ + nút chuyển nhanh bàn phím, chuông báo đơn mới bật mặc định, chi tiết đơn + đánh dấu đã thu tiền mặt + mẫu in phiếu nhiệt 80mm (`@media print`).
  - Form món có đủ 7 tab ngôn ngữ, bật/tắt hết hàng lạc quan (optimistic UI) ngay trên danh sách, xác nhận khi huỷ đơn hoặc xoá danh mục/món.
- **Kiểm chứng E2E & trực quan (mục 7.8):**
  - Đã đặt đơn guest `KMB-261219-006` qua `/checkout` thẻ test `4242...` → hiển thị ngay trên Kanban `/admin/orders` → chuyển trạng thái `CONFIRMED → PREPARING → READY → COMPLETED` → trang `/orders/track/:token` hiển thị `HOÀN THÀNH` đủ 5 mốc thời gian.
  - Phát hiện và sửa ngay lỗi `Intl.DateTimeFormat` (`dateStyle`/`timeStyle` không kết hợp cùng `hour`/`minute`) + hoàn thiện bố cục đôi ảnh Hero 8+4=12 cột.
