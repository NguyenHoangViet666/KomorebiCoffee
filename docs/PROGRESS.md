# Tiến độ dự án — Komorebi Coffee (木漏れ日)

> Tài liệu cập nhật sau mỗi milestone. Người dùng có thể đọc nhanh trạng thái hoàn thành, cách chạy và ghi chú tại đây.

## Trạng thái tổng quan

| Milestone | Trạng thái | Ghi chú |
|---|---|---|
| **M0** — Monorepo, Docker, Tooling, CI | ✅ Hoàn thành | Monorepo npm workspaces, Docker Compose, Tailwind design tokens, ESLint/Prettier, CI, `/api/health` trả `ok`, lint/typecheck/test/build pass |
| **M1** — Prisma schema, migration, seed, auth | 🔄 Sắp bắt đầu | |
| **M2** — Design system, Home, Menu, i18n 7 ngôn ngữ | ⏳ Chưa làm | |
| **M3** — Cart, Checkout, Thanh toán demo, Tracking realtime | ⏳ Chưa làm | |
| **M4** — Admin layout, Kanban realtime, Menu CRUD | ⏳ Chưa làm | |
| **M5** — Bàn, QR, Dine-in, Gọi nhân viên, In QR | ⏳ Chưa làm | |
| **M6** — Đặt bàn (khách + admin) | ⏳ Chưa làm | |
| **M7** — Thống kê & xuất CSV | ⏳ Chưa làm | |
| **M8** — Tài khoản khách, nhân viên, cài đặt quán | ⏳ Chưa làm | |
| **M9** — Đánh bóng UI toàn site, responsive 6 độ rộng, README | ⏳ Chưa làm | |

## Chi tiết M0 (Đã xong)
- Khởi tạo git (`main`), monorepo `packages/shared`, `apps/api`, `apps/web`.
- Cấu hình ESLint v9 flat config + Prettier + TypeScript `strict` toàn bộ workspace.
- Cấu hình Tailwind CSS + CSS variables đầy đủ theo mục 7.2 (`paper`, `surface`, `ink`, `ink-muted`, `line`, `accent`, `accent-soft`, `danger`, typography `display-xl` → `caption`, grain overlay, `@fontsource`).
- `docker-compose.yml` chuẩn mục 12 (`mysql:8.4` 512m, `api` 384m, `web` 384m, `adminer` profile `tools`), kiểm tra cú pháp qua `docker compose config --quiet`.
- GitHub Actions CI `.github/workflows/ci.yml` có MySQL 8.4 service container.
- Xác minh trực tiếp `http://localhost:4000/api/health` và `http://localhost:5173/api/health` đều trả `{"status":"ok"}`.

## Ghi chú & hạn chế môi trường hiện tại
- `gh` CLI chưa được cài trên máy hiện tại → thực hiện commit local đầy đủ theo Conventional Commits (người dùng có thể tạo repo GitHub và `git remote add origin ... && git push -u origin main`).
- Docker Desktop WSL2 gặp giới hạn virtual commit RAM (`errno=1450`, máy chỉ còn ~1.38 GB commit trống) nên trong phiên tự động này sử dụng `mysqld` cô lập tại cổng `3307` (`127.0.0.1:3307`) để chạy migration/seed/test thực tế. `docker-compose.yml` đã cấu hình đúng chuẩn mục 12 và được xác thực cú pháp.
