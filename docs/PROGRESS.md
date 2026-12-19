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
| **M6** — Đặt bàn (khách + admin) | ✅ Hoàn thành | Khung giờ 30 phút (giữ 90 phút), tự xếp bàn nhỏ nhất vừa khách, chống trùng & chống đặt giờ quá khứ có test, timeline admin theo bàn, 20 tests pass |
| **M7** — Thống kê & xuất CSV | 🔄 Đang thực hiện | |
| **M8** — Tài khoản khách, nhân viên, cài đặt quán | ⏳ Chưa làm | |
| **M9** — Đánh bóng UI toàn site, responsive 6 độ rộng, README | ⏳ Chưa làm | |

## Chi tiết M6 (Đã xong)
- **Public Reservation API (`reservations.ts`):** `GET /api/reservations/availability?date=&partySize=` (bước 30 phút, kết thúc trước giờ đóng cửa, loại giờ quá khứ), `POST /api/reservations` (tự xếp bàn nhỏ nhất `seats >= partySize` còn trống 90 phút → `CONFIRMED`, không còn bàn → `PENDING`), `GET /api/reservations/:code?token=`, `POST /api/reservations/:code/cancel?token=`.
- **Admin Reservation API (`admin-reservations.ts`):** `GET /api/admin/reservations?date=`, `POST /api/admin/reservations` (tạo hộ khách gọi điện), `PATCH /api/admin/reservations/:id` (đổi trạng thái, gán/đổi bàn, trả `409 TABLE_TIME_CONFLICT` nếu trùng khung 90 phút).
- **Giao diện M6:** `/reservations`, `/reservations/:code` (xác nhận kèm mã + link tự huỷ + xác nhận huỷ), `/admin/reservations` (bảng timeline theo bàn từ 07:00–22:00 + hàng đợi chờ xếp bàn + modal đặt hộ khách).
- **Kiểm thử:** `reservations.test.ts` pass toàn bộ (từ chối giờ quá khứ, tự chọn bàn nhỏ nhất, không trùng bàn trùng giờ, chặn gán bàn trùng ở admin `409`, huỷ xong giải phóng bàn); tổng 20 tests pass.
