# Tiến độ dự án — Komorebi Coffee (木漏れ日)

> Tài liệu cập nhật sau mỗi milestone. Người dùng có thể đọc nhanh trạng thái hoàn thành, cách chạy và ghi chú tại đây.

## Trạng thái tổng quan

| Milestone | Trạng thái | Ghi chú |
|---|---|---|
| **M0** — Monorepo, Docker, Tooling, CI | ✅ Hoàn thành | Commit `092012b` |
| **M1** — Prisma schema, migration, seed, auth | ✅ Hoàn thành | Commit `8dfc943` |
| **M2** — Design system, Home, Menu, i18n 7 ngôn ngữ | ✅ Hoàn thành | Design system editorial, WebGL shader nắng xuyên lá, Preloader kanji, Home storytelling, Menu Lưới ⇄ Danh sách giấy, chi tiết món shared-element/bottom sheet, 7 ngôn ngữ + lazy CJK font, đã chụp màn hình kiểm duyệt và sửa 4 điểm UI |
| **M3** — Cart, Checkout, Thanh toán demo, Tracking realtime | 🔄 Đang thực hiện | |
| **M4** — Admin layout, Kanban realtime, Menu CRUD | ⏳ Chưa làm | |
| **M5** — Bàn, QR, Dine-in, Gọi nhân viên, In QR | ⏳ Chưa làm | |
| **M6** — Đặt bàn (khách + admin) | ⏳ Chưa làm | |
| **M7** — Thống kê & xuất CSV | ⏳ Chưa làm | |
| **M8** — Tài khoản khách, nhân viên, cài đặt quán | ⏳ Chưa làm | |
| **M9** — Đánh bóng UI toàn site, responsive 6 độ rộng, README | ⏳ Chưa làm | |

## Chi tiết M2 (Đã xong)
- **Design System & `/styleguide`:** Đầy đủ design token mục 7.2, `motion.ts`, `sound.ts` (Web Audio API tự tổng hợp âm thanh tách/chuông gió/chuông đồng/báo đơn), `EditorialPrimitives`, line-art SVG tự vẽ cho Empty/Error/404.
- **Preloader & Hero:** Preloader lần đầu mỗi phiên (`sessionStorage`) vẽ nét SVG `stroke-dashoffset` chữ "木漏れ日" kèm bộ đếm `000 → 100` theo tiến độ font + ảnh hero, click/nhấn phím bỏ qua; Hero bất đối xứng với WebGL shader (`ogl`, lazy-load 4.9 kB) bóng nắng xuyên lá phản ứng chuột, chữ `Komorebi` SplitText, parallax ảnh đôi.
- **Trang chủ Editorial:** Khối món nổi bật bất đối xứng (`No. 01 / 04`), Marquee phản ứng vận tốc cuộn Lenis, `BeanToCupStory` scroll-pinned 4 chương (`01 — 04`), câu chuyện quán + pull quote, giờ mở cửa + OpenStreetMap iframe.
- **Trang Thực đơn `/menu`:** 42 món đủ 7 ngôn ngữ, tìm kiếm + 5 bộ lọc tag, thanh danh mục dính có scroll spy, chuyển đổi Lưới ⇄ Thực đơn giấy (có ảnh preview theo con trỏ trên desktop) bằng Motion layout animation, chi tiết món shared-element `layoutId` (modal trên desktop, bottom sheet kéo thả trên mobile), món bay vào giỏ, optimistic UI + toast hoàn tác 5s.
- **Đa ngôn ngữ 7 ngôn ngữ (`vi`, `en`, `ja`, `zh`, `ko`, `de`, `ru`):** Đã kiểm chứng 100% key parity bằng Vitest; lazy-load font CJK (`@fontsource/noto-sans-jp|sc|kr`, `noto-serif-sc|kr`) chỉ khi ngôn ngữ tương ứng được chọn.
- **Kiểm tra trực quan (mục 7.8):** Chụp ảnh kiểm duyệt trực tiếp trên desktop & mobile 390px:
  - 42/42 ảnh menu tải sạch, không lỗi console, không tràn ngang ở 390px & 1440px, chuyển sang tiếng Nhật (`日本語`) mượt không vỡ font hay lọt key thô.
  - Đã phát hiện và khắc phục ngay 4 điểm: thay ảnh hero tránh chữ in sẵn trên bảng hiệu quán, sửa lưới ảnh đôi hero không bị rớt dòng, tăng độ sáng giấy washi cho shader nắng xuyên lá, ẩn thanh cuộn ngang mặc định của thanh danh mục & cân đối toggle Lưới ⇄ Danh sách trên mobile.

## Ghi chú môi trường
- `gh` CLI chưa cài → commit local theo Conventional Commits.
- Đang chạy `mysqld` cô lập tại `127.0.0.1:3307`; `docker-compose.yml` giữ nguyên chuẩn mục 12.
