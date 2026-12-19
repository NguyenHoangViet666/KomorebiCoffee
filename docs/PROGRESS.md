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
| **M7** — Thống kê & xuất CSV | ✅ Hoàn thành | API thống kê chỉ tính `COMPLETED` + chặn `STAFF` (403), xuất CSV UTF-8 BOM, biểu đồ Recharts tự style editorial + top 10 + heatmap giờ cao điểm, 21 tests pass |
| **M8** — Tài khoản khách, nhân viên, cài đặt quán | 🔄 Đang thực hiện | |
| **M9** — Đánh bóng UI toàn site, responsive 6 độ rộng, README | ⏳ Chưa làm | |

## Chi tiết M7 (Đã xong)
- **Stats API (`admin-stats.ts`, chỉ `ADMIN` ★):**
  - `GET /api/admin/stats?from=&to=`: chỉ tổng hợp đơn `COMPLETED`, trả về tổng doanh thu, số đơn hoàn thành, giá trị đơn trung bình, chuỗi doanh thu/số đơn liên tục theo ngày, top 10 món bán chạy, tỉ lệ loại đơn (`DINE_IN`/`PICKUP`/`DELIVERY`) và ma trận heatmap 7 ngày × 15 giờ (07h–21h).
  - `GET /api/admin/stats/export.csv?from=&to=`: xuất CSV chuẩn UTF-8 BOM, chống formula injection.
- **Giao diện `/admin/stats`:** Chọn nhanh 7 / 30 / 90 ngày hoặc tuỳ chọn, KPI Mincho count-up, biểu đồ Recharts được thiết kế lại hoàn toàn theo design token (nét mảnh `accent`, lưới ngang mảnh, tooltip giấy washi font mono), heatmap ô vuông theo dải sắc độ `accent`.
- **Kiểm thử:** `stats.test.ts` xác nhận `STAFF` bị chặn 403 ở cả JSON lẫn CSV, `ADMIN` nhận đúng doanh thu loại trừ đơn `CANCELLED`; tổng 21 tests pass.
