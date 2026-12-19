# Tiến độ dự án — Komorebi Coffee (木漏れ日)

> Tài liệu cập nhật sau mỗi milestone. Người dùng có thể đọc nhanh trạng thái hoàn thành, cách chạy và ghi chú tại đây.

## Trạng thái tổng quan

| Milestone | Trạng thái | Ghi chú |
|---|---|---|
| **M0** — Monorepo, Docker, Tooling, CI | ✅ Hoàn thành | Commit `092012b` |
| **M1** — Prisma schema, migration, seed, auth | ✅ Hoàn thành | 16 bảng Prisma + migration `init`, seed idempotent 42 món × 7 ngôn ngữ + 2.775 đơn (90 ngày) + 33 ảnh warm-graded `sharp`, auth JWT cookie + RBAC + fallback dịch, test pass |
| **M2** — Design system, Home, Menu, i18n 7 ngôn ngữ | 🔄 Đang thực hiện | |
| **M3** — Cart, Checkout, Thanh toán demo, Tracking realtime | ⏳ Chưa làm | |
| **M4** — Admin layout, Kanban realtime, Menu CRUD | ⏳ Chưa làm | |
| **M5** — Bàn, QR, Dine-in, Gọi nhân viên, In QR | ⏳ Chưa làm | |
| **M6** — Đặt bàn (khách + admin) | ⏳ Chưa làm | |
| **M7** — Thống kê & xuất CSV | ⏳ Chưa làm | |
| **M8** — Tài khoản khách, nhân viên, cài đặt quán | ⏳ Chưa làm | |
| **M9** — Đánh bóng UI toàn site, responsive 6 độ rộng, README | ⏳ Chưa làm | |

## Chi tiết M1 (Đã xong)
- **Prisma Schema & Migration (`20261219143705_init`):** Đầy đủ các bảng theo mục 8 (`User`, `Category`, `CategoryTranslation`, `MenuItem`, `MenuItemTranslation`, `OptionGroup`, `OptionGroupTranslation`, `Option`, `OptionTranslation`, `MenuItemOptionGroup`, `DiningTable`, `Order`, `OrderItem`, `OrderStatusHistory`, `Payment`, `Reservation`, `StaffCall`, `Setting`) kèm đầy đủ index (`Order(status, createdAt)`, `Order(tableId)`, `Reservation(startAt)`, `Reservation(tableId, startAt)`).
- **Seed Idempotent (`npm run db:seed`):**
  - 4 tài khoản mẫu (`ADMIN`, `STAFF`, 2 `CUSTOMER`), bcrypt cost 10.
  - 7 danh mục, 5 nhóm tuỳ chọn (Size, Đá, Đường, Sữa, Topping), **42 món** đầy đủ tên và mô tả ở **7 ngôn ngữ** (`vi`, `en`, `ja`, `zh`, `ko`, `de`, `ru`).
  - 33 ảnh editorial & sản phẩm từ Unsplash được xử lý đồng tông màu ấm/trầm bằng `sharp` lưu tại `/uploads/seed/*.webp` (có fallback SVG trung tính nếu offline), ghi nguồn đầy đủ trong `docs/CREDITS.md`.
  - 12 bàn (`T01`–`T12`), 2.770 đơn lịch sử 90 ngày (PRNG cố định, đông cuối tuần, cao điểm 7–9h & 14–16h) + 5 đơn mẫu hôm nay + 6 đặt bàn sắp tới + 1 lượt gọi nhân viên mẫu.
  - Đã kiểm chứng chạy lại `npm run db:seed` lần 2 không tạo trùng.
- **Auth & Public API:** `POST /api/auth/register|login|logout`, `GET|PATCH /api/auth/me` (JWT `httpOnly` cookie, `sameSite=lax`, không bao giờ trả `passwordHash`), rate limit auth, phân quyền `STAFF`/`ADMIN`, Socket.IO tự xác thực cookie cho room `admin`, `GET /api/settings/public`, `GET /api/menu?lang=`, `GET /api/menu/items/:slug?lang=`.
- **Kiểm thử:** `npm run lint`, `npm run typecheck`, `npm test` (tổng 10 test trên 3 workspace, chạy DB test riêng `komorebi_test`) pass 100%.

## Ghi chú môi trường
- `gh` CLI chưa cài → commit local theo Conventional Commits.
- Do RAM commit trống trên máy hiện tại thấp (~1.38 GB), phiên tự động dùng `mysqld` cô lập tại `127.0.0.1:3307`; `docker-compose.yml` vẫn giữ đúng chuẩn mục 12 (`mysql:8.4`, cổng `3306`).
