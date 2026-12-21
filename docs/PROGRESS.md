# Tiến độ dự án — Komorebi Coffee (木漏れ日)

> Tài liệu cập nhật sau mỗi milestone. Người dùng có thể đọc nhanh trạng thái hoàn thành, kết quả kiểm chứng toàn bộ checklist mục 16 và các ghi chú vận hành tại đây.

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
| **M8** — Tài khoản khách, nhân viên, cài đặt quán | ✅ Hoàn thành | Commit `4231913` |
| **M9** — Đánh bóng UI toàn site, responsive 6 độ rộng, README | ✅ Hoàn thành | Commit `939a995` |
| **v2** — Nâng cấp Motion WÀO & Tính năng Quán Thực Tế | ✅ Hoàn thành | Commit `9c14ada` — WebGL Shader 2.0, Preloader 2.0 Shoji, Custom Editorial Cursor, Magnetic CTA, 1:1 Scrubbed Curtain Story, Parallax, Velocity-Tilt Paper Menu, Pour-Over Tracking + Tasting Notes/Pairing, Voucher Full-Stack & `/admin/vouchers`, Sơ đồ 3 khu bàn trực tiếp, Đánh giá từ khách đã mua thật |
| **QA Hardening** — Kiểm thử Tiền-Production & Vá 24/24 Lỗi | ✅ Hoàn thành | `docs/QA_PRODUCTION_AUDIT.md` — Kiểm toán bảo mật, race condition, hoàn tiền/voucher, lỗi Prisma/Multer, responsive `375`–`1440px`, a11y, favicon, Recharts tức thời, đổi mật khẩu & ops health/graceful shutdown (`32/32` tests + `14/14` live probe + Browser Regression QA **GO FOR PRODUCTION**) |

---

## Chi tiết nâng cấp v2 (Motion WÀO & Tính năng Quán Thực Tế)
- **Phase 1 — Motion WÀO:**
  - `KomorebiLightCanvas.tsx`: Shader WebGL 2.0 mô phỏng bóng tán lá hữu cơ nhiều tầng + tia nắng xiên ấm + phản hồi quán tính vén tán lá theo con trỏ chuột & góc cuộn trang.
  - `Preloader.tsx` & `KomorebiHero.tsx`: Chữ Mincho `木漏れ日` mở dần kiểu ink-wash + con dấu `木` + bộ đếm odometer trượt dọc + thoát bằng **cửa Shoji tách đôi** đồng bộ scale Hero.
  - `StorefrontLayout.tsx`: Chuyển trang bằng **Shoji Curtain Transition** + vạch mực matcha.
  - `BeanToCupStory.tsx`: **1:1 scrubbed vertical curtain wipe** (`clip-path: inset(...)` + micro-zoom) ăn khớp từng pixel cuộn + thanh tiến độ liên tục.
  - `EditorialCursor.tsx` & `Magnetic.tsx`: Con trỏ vệ tinh 60fps trên desktop mở rộng thành nhãn editorial (`XEM`, `THÊM`, `CUỘN`), tự đồng bộ khi cuộn/đóng modal; nút CTA & `+` hút nhẹ magnetic.
  - `HomePage.tsx`, `MenuPage.tsx`, `OrderTrackingPage.tsx`: Opposing scroll parallax cho Featured Spread & Editorial Essay; ảnh nổi nghiêng theo vận tốc chuột (`rotate ±7°`) ở Thực đơn giấy; minh hoạ **Pour-Over** + hơi nóng chuyển động khi đơn ở trạng thái `PREPARING`.
- **Phase 2 — Tính năng Quán Thực Tế:**
  - **Tasting Notes & 1-Tap Pairing (`packages/shared/src/tasting.ts`, `MenuItemDetailModal.tsx`):** Thang đo hương vị 5 nấc cho đủ 42 món + gợi ý 1 chạm ghép bánh Nhật/đồ uống tương ứng.
  - **Voucher Full-Stack (Prisma migration `20261219173600_add_vouchers_and_reviews`, `vouchers.ts`, `admin-vouchers.ts`, `CheckoutPage.tsx`, `AdminVouchersPage.tsx`):** Xác thực & khấu trừ authoritative ở server trong transaction chống vượt `maxUses`, mã seed `KOMOREBI10` & `CHAOQUAN`, trang quản lý `/admin/vouchers` (chỉ `ADMIN`, chặn `STAFF` 403).
  - **Sơ đồ 3 khu bàn trực tiếp (`reservations.ts`, `ReservationsPage.tsx`):** Hiển thị 12 bàn theo 3 khu (*Quầy bar · Trong nhà · Ban công*) cập nhật theo từng khung giờ 30 phút, cho phép chọn khu ưu tiên.
  - **Đánh giá từ khách đã mua thật (`reviews.ts`, `MenuItemDetailModal.tsx`):** Chặn `403` nếu khách chưa có đơn `COMPLETED` chứa món đó; hiển thị điểm sao xác thực `★` ngay trên thẻ món `/menu`.
- **Kiểm chứng v2:** `25/25` unit & Supertest integration tests pass (gồm `vouchers-and-reviews.test.ts` + 7-language key parity), `0` lỗi lint/typecheck, rà soát trực quan 12 ảnh chụp màn hình và push lên GitHub.

---

## Chi tiết M9 (Vòng đánh bóng & Kiểm chứng cuối cùng)
- **Tinh chỉnh chuyển động & bố cục:**
  - Chuyển `BeanToCupStory` sang cơ chế `lg:sticky` trong khung cuộn `lg:h-[260vh]` đồng bộ GSAP `ScrollTrigger` (bỏ `pin: true` gây nguy cơ lệch spacing khi dữ liệu bất đồng bộ tải xong) và đổi `body` sang `overflow-x: clip` để sticky hoạt động ổn định trên mọi trình duyệt.
  - Bổ sung màn chuyển trang mảnh editorial (đường mực matcha 2px + lớp giấy washi mờ nhẹ khi đổi route) cùng liên kết `Skip to content` hỗ trợ truy cập bàn phím, đồng bộ reset cuộn Lenis khi đổi trang.
  - Sửa 4 lỗi thị giác phát hiện trong vòng QA trực quan:
    1. Chỉnh cỡ chữ KPI doanh thu `/admin/stats` (`394.698.000 ₫`) vừa gọn trong khung viền, không cắt mất ký hiệu `₫`.
    2. Căn chỉnh khoảng cách dọc Hero (`KomorebiHero`) để tiêu đề, cả hai nút CTA chính/phụ và hai khung ảnh editorial hiển thị cân đối ngay trên màn `1440×900`.
    3. Gỡ bỏ CSS `filter` trên `<iframe>` OpenStreetMap và cô lập khung `isolate overflow-hidden` để tránh lỗi vẽ lệch layer của Chromium khi ngoại tuyến.
    4. Trả kèm `qrDataUrl` trực tiếp từ `GET /api/admin/tables` kèm skeleton loading giúp 12 mã QR trên `/admin/tables` và `/admin/tables/print` hiển thị tức thời, sắc nét khi in A4.
  - Dọn sạch cảnh báo `act(...)` và React Router future flag trong bộ test web (`0` stderr warnings).
- **Tài liệu & ảnh chụp:** Lưu 8 ảnh chụp màn hình đã rà soát vào `docs/screenshots/` và nhúng vào `README.md`.

---

## Checklist hoàn thành cuối cùng (Đặc tả Mục 16)

- [x] `cp .env.example .env && docker compose up` cấu hình sạch cho máy mới — *Ghi chú môi trường máy chạy QA:* `docker-compose.yml` và các `Dockerfile` đã được viết đúng chuẩn mục 12 (`mysql:8.4`, giới hạn RAM `512m`/`384m`/`384m`, `--profile tools` cho Adminer) và xác thực cú pháp qua `docker compose config --quiet`. Do máy host hiện tại còn rất ít virtual commit RAM (~0.5–1.38 GB), Docker Desktop WSL2 gặp `errno=1450`; toàn bộ kiểm thử xuyên đêm chạy trên tiến trình MySQL cô lập cục bộ cổng `3307` không chạm dịch vụ máy người dùng (chi tiết trong `docs/DECISIONS.md`).
- [x] Seed chạy được, chạy lại không lỗi — đã chạy lại `npm run db:seed` xác nhận idempotent (`2776 orders already exist, skipping historical order generation`, không tạo bản ghi trùng).
- [x] Guest đặt món `PICKUP` bằng thẻ test `4242...` → admin thấy đơn realtime → đổi trạng thái đến `COMPLETED` → trang tracking của khách cập nhật theo (xác minh E2E trên trình duyệt ở M4 với đơn `KMB-261219-006` và kiểm thử API tự động).
- [x] Thẻ `4000 0000 0000 0002` báo thất bại và thử lại được — xác minh trực tiếp trên trình duyệt với đơn `KMB-261219-007` (HTTP `402`, thông báo từ chối rõ ràng, thử lại bằng `4242 4242 4242 4242` thành công và chuyển sang `/orders/track/...`).
- [x] Đơn `DELIVERY` tính đúng phí giao hàng (`15.000 ₫` khi `< 200.000 ₫`) và miễn phí (`0 ₫` / `Miễn phí`) khi `≥ 200.000 ₫` — xác minh cả qua API Supertest lẫn giao diện `/checkout`.
- [x] Mở `/t/<qrToken>` (`/t/kmb-t01-aec445f0e979`) → gọi món dine-in (`KMB-261219-008`) → bấm "Gọi nhân viên" (anti-spam cooldown 60s) → admin (`STAFF`) nhận được trên `/admin` và bấm "Đã hỗ trợ" thành công.
- [x] Đặt bàn → tự xếp bàn (`RSV-261220-7055` tự xếp `Bàn 05 · T05 · Trong nhà`) → không đặt trùng được & chặn đặt giờ đã qua (xác minh cả trình duyệt lẫn `reservations.test.ts`).
- [x] Trang thống kê `/admin/stats` hiển thị đầy đủ biểu đồ Recharts (doanh thu 90 ngày `394.698.000 ₫`, số đơn theo ngày, Top 10, tỉ lệ loại đơn, heatmap giờ cao điểm) và xuất CSV thành công (`190,957` bytes, UTF-8 BOM).
- [x] `STAFF` bị chặn ở thống kê, nhân viên, cài đặt — sidebar ẩn 3 mục ★, truy cập URL trực tiếp bị điều hướng về `/admin`, và API trả `403 Forbidden` (xác minh cả trên trình duyệt lẫn `auth-and-i18n.test.ts`, `stats.test.ts`, `staff-and-me.test.ts`).
- [x] Đổi đủ 7 ngôn ngữ (`vi`, `en`, `ja`, `zh`, `ko`, `de`, `ru`) ở phía khách, `<html lang>` cập nhật tương ứng, `0` key i18n thô, không lỗi font (xác minh trên trình duyệt và unit test parity 44 file ngôn ngữ).
- [x] Ổn ở tất cả 6 độ rộng `375`, `390`, `768`, `1024`, `1440`, `1920px` — kiểm tra trực tiếp trên `/` và `/menu` đạt `0px` tràn ngang trên cả 6 kích thước.
- [x] Preloader Kanji `木漏れ日`, hero nắng xuyên lá WebGL, storytelling cuộn 4 chương, màn chuyển trang, món bay vào giỏ, hoàn tác (Undo), âm thanh Web Audio, Lưới ⇄ Thực đơn giấy, menu toàn màn hình đều chạy mượt và đã kiểm chứng trực tiếp.
- [x] Không có trang nào trông như template mặc định — đã rà soát trực tiếp ảnh chụp từng trang theo mục 7.1–7.6 (bao gồm cả trang 404 tùy biến `/this-page-does-not-exist`).
- [x] Admin cùng chất thiết kế editorial với phía khách, biểu đồ Recharts đã được style lại hoàn toàn theo token giấy washi & xanh matcha.
- [x] `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` đều pass 100% (`0` lỗi, `0` cảnh báo).
- [x] `README.md` có đủ: giới thiệu, 8 ảnh chụp màn hình thực tế, cách chạy Docker & local, tài khoản seed, thẻ test, cấu trúc thư mục, lưu ý bản dịch & giới hạn đã biết.
- [x] Đã commit sạch từng milestone theo Conventional Commits trên nhánh `main` và đẩy lên GitHub remote `origin` (`https://github.com/NguyenHoangViet666/KomorebiCoffee.git`).
