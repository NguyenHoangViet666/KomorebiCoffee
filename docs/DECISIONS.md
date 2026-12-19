# Architectural & Design Decisions — Komorebi Coffee (木漏れ日)

> Mọi quyết định tự động khi gặp chi tiết chưa cố định trong đặc tả được ghi tại đây theo định dạng: ngày giờ, vấn đề, lựa chọn, lý do.

---

### 2026-12-19 21:22 — Vị trí root monorepo
- **Vấn đề:** Workspace hiện tại (`c:\Users\VTS\Downloads\Gametest`) đang trống; đặc tả minh hoạ tên thư mục gốc `komorebi-coffee/`.
- **Lựa chọn:** Khởi tạo trực tiếp monorepo (`apps/`, `packages/`, `docs/`, `docker-compose.yml`) ngay tại root workspace thay vì lồng thêm một thư mục con rỗng; tên package gốc là `komorebi-coffee`.
- **Lý do:** Giữ git repository khớp trực tiếp với workspace active, tránh lồng thư mục thừa khi chạy lệnh và mở IDE.

### 2026-12-19 21:22 — MySQL host port mapping linh hoạt
- **Vấn đề:** Trên máy hiện tại có dịch vụ Windows `MySQL92` đang chạy sẵn ở cổng `3306`.
- **Lựa chọn:** Trong `docker-compose.yml`, ánh xạ cổng MySQL dùng `${MYSQL_HOST_PORT:-3306}:3306`. File `.env.example` đặt mặc định `MYSQL_HOST_PORT=3306` để đúng yêu cầu `3306` trên máy mới; file `.env` local (không commit) có thể đặt `3307` để chạy Docker MySQL 8.4 song song mà không đụng dịch vụ sẵn có trên máy người dùng.
- **Lý do:** Đảm bảo cả hai yêu cầu: `cp .env.example .env && docker compose up` dùng đúng cổng 3306 trên máy mới, đồng thời không can thiệp vào dịch vụ hệ thống của người dùng.

### 2026-12-19 21:22 — Thư viện băm mật khẩu (`bcryptjs` vs `bcrypt`)
- **Vấn đề:** Đặc tả yêu cầu `bcrypt` cost 10; môi trường gồm Windows (Node 24) và Docker Linux Alpine (Node 20).
- **Lựa chọn:** Dùng `bcryptjs` với cost factor `10`.
- **Lý do:** Triển khai thuật toán bcrypt chuẩn (`$2a$10$...`), không phụ thuộc native addon `node-gyp` giúp cài đặt ổn định trên cả Windows Node 24 lẫn `node:20-alpine` mà không tốn RAM biên dịch C++.

### 2026-12-19 21:22 — Phiên bản Prisma 6 & Tailwind CSS 3.4
- **Vấn đề:** Đặc tả yêu cầu cấu hình design token trong `tailwind.config` + CSS variables và Prisma ORM với MySQL 8.4.
- **Lựa chọn:** Dùng Prisma `6.x` và Tailwind CSS `3.4.x`.
- **Lý do:** Prisma 6 ổn định hoàn toàn với MySQL 8.4 và `prisma migrate deploy` trên Alpine; Tailwind 3.4 hỗ trợ chuẩn `tailwind.config.ts` kết hợp CSS variables như đặc tả mục 7.2.

### 2026-12-19 21:22 — Hình ảnh món & editorial (Mục 7.3)
- **Vấn đề:** Cần bộ ảnh đồng tông màu giấy washi / xanh matcha, không watermark, tỷ lệ chuẩn 4:5 (món) và 16:9 / 3:4 (editorial), hoạt động được cả khi offline trong Docker.
- **Lựa chọn:** Kết hợp ảnh chụp cà phê / matcha / bánh Nhật chất lượng cao từ Unsplash được xử lý hàng loạt bằng `sharp` (giảm bão hoà nhẹ, ngả ấm, cắt đúng tỉ lệ 4:5 và 16:9 / 3:4) lưu tại `/uploads/seed/`, kèm cơ chế fallback tự tạo ảnh minh hoạ SVG/PNG tông trung tính bằng `sharp` nếu máy không có mạng khi chạy seed; kết hợp line-art SVG tự vẽ tay cho empty state, 404 và trang trí editorial.
- **Lý do:** Đảm bảo độ chân thực tạp chí ẩm thực Nhật Bản, đồng nhất tông màu 100%, không vỡ link khi mất mạng, và ghi rõ nguồn trong `docs/CREDITS.md`.

### 2026-12-19 21:22 — Quy trình kiểm tra chất lượng UI (Mục 7.8)
- **Vấn đề:** Cần kiểm tra thực tế kết quả render trước khi chốt mỗi milestone giao diện.
- **Lựa chọn:** Xây dựng trang `/styleguide` hiển thị đầy đủ token & component; sử dụng trình duyệt headless (Chrome qua script Playwright hoặc browser subagent) để chụp ảnh thực tế ở 6 kích thước màn hình (`375`, `390`, `768`, `1024`, `1440`, `1920px`), tự mở xem trực tiếp từng ảnh chụp để đối chiếu mục 7.1–7.7 và chỉnh sửa ngay các điểm chưa đạt.
- **Lý do:** Đảm bảo chất lượng thị giác thực tế thay vì chỉ tin vào build pass.

### 2026-12-19 21:35 — Môi trường MySQL local độc lập cho kiểm thử xuyên đêm
- **Vấn đề:** Khi chạy `docker desktop start` trên máy hiện tại (16 GB RAM, ~1.38 GB virtual commit RAM trống), Docker Desktop WSL2 gặp lỗi cấp phát luồng Windows (`errno=1450`).
- **Lựa chọn:** Giữ nguyên `docker-compose.yml` và các `Dockerfile` chuẩn theo mục 12 (`mysql:8.4`, `mem_limit: 512m / 384m / 384m`, xác thực hợp lệ qua `docker compose config --quiet`), đồng thời khởi chạy một tiến trình `mysqld` cục bộ cô lập hoàn toàn (dữ liệu nằm trong thư mục tạm ngoài repo, cổng `127.0.0.1:3307`, `--innodb-buffer-pool-size=64M`, không chạm vào dịch vụ `MySQL92` sẵn có của máy) để chạy toàn bộ Prisma migration, seed, Supertest API test và kiểm thử trình duyệt trực tiếp.
- **Lý do:** Đảm bảo không làm cạn RAM máy người dùng (quy tắc 0.10), không kẹt tiến độ xuyên đêm (quy tắc 0.4), đồng thời vẫn giữ nguyên trải nghiệm `cp .env.example .env && docker compose up` sạch sẽ cho máy mới.

### 2026-12-20 00:31 — Chính sách Custom Editorial Cursor trong nâng cấp v2
- **Vấn đề:** Cần nâng tầm cảm giác tương tác desktop trên storefront mà không gây khó thao tác khi nhập form, chọn ngày giờ hoặc dùng `/admin`.
- **Lựa chọn:** Bật `EditorialCursor` dạng vòng tròn vệ tinh 60fps (`requestAnimationFrame`, không re-render React) đi kèm con trỏ chuẩn ở khu vực thông thường và mở rộng thành thấu kính matcha có chữ (`XEM`, `THÊM`, `CUỘN`) trên ảnh/thẻ món có `data-cursor`; tắt hoàn toàn trên thiết bị cảm ứng (`pointer: coarse`), chế độ `prefers-reduced-motion`, và toàn bộ `/admin`.
- **Lý do:** Kết hợp trọn vẹn cảm giác tạp chí Awwwards với độ chính xác và khả năng truy cập thực tế khi đặt món/đặt bàn.
