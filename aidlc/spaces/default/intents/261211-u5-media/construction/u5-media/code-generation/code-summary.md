# Tóm tắt Code Generation – U5 `u5-media`

Scope `feature`, kiểu `service` + `ui`, nhánh `unit/u5-media`, test-after (standard). Sàn 80% line coverage và các ngưỡng NFR không bị hạ.

**Trạng thái kiểm chứng (đọc trước):** `pwsh -File scripts/verify.ps1` **xanh hoàn toàn** (2026-12-12, sau khi sửa các lỗi ở mục 4): compose rules, quét secret, build `-warnaserror`, hợp đồng API, test backend (645 đơn vị, 473 tích hợp), script test, lint, format, typecheck, UI test (design-tokens 58, web 550, admin 251), sàn coverage (backend 94,64%, đăng nhập admin 94,73%, web 98,16%, admin 94,44%) và dung lượng bundle. **Cập nhật 2026-12-13:** workflow GitHub `test` đã xanh trên nhánh `unit/u5-media`: E2E Playwright (kể cả hai spec mới, có tải ảnh lên và đặt ảnh bìa thật nên SkiaSharp chạy được trên `aspnet:10.0-alpine`), Lighthouse và smoke. Cùng đợt đó sửa: màu nút chính khi rê chuột (axe), spec chọn dự án mẫu cố định, `ProjectCover` nhận ảnh lỗi trước khi hydrate, `test.yml` thêm hai khóa RustFS cho bước smoke, và `release.sh` pull và khởi động `rustfs`. **Còn lại cho Build and Test**: phép đo RAM RustFS khi có tải và phép thử hai ảnh 40 triệu điểm ảnh dưới `mem_limit` 448m (mục 3, 4).

## 1. Đã xây dựng

Backend (.NET 10)
- Domain: `Media/MediaAsset`, `Media/MediaUsage`; `Project.SetCover`.
- Application/Media: `MediaSettings` (khóa `Media:*`, `Disabled` ngoài production khi thiếu endpoint, lỗi chỉ nêu tên biến), `IMediaStore`, `IImageProcessor`, `IMediaRepository`/`IProjectCoverRepository`/`IMediaUsageRegistrar`, `ConcurrencyGate` (chờ 30 giây rồi 429), `MediaService`, `ProjectCoverService`, `OrphanSweeper`.
- Infrastructure/Media: `MediaStore` (AWSSDK.S3 4.1.4.3 chỉ làm client S3 cho RustFS; hạn 10 giây, tự thử lại), `ImageProcessor` (**SkiaSharp**, xem mục 3), `MediaRepository`, `ProjectCoverRepository` (khóa media rồi project, ADR-002), `MediaUsageRegistrar` (C9), `MediaBackgroundServices` (tạo bucket, dọn mồ côi 03:00 UTC, số liệu 15 phút), `MediaRegistration`, `MediaModelConfiguration`.
- Migration `AddMedia` (bảng `media`, `media_usages`, khóa ngoại `projects.cover_media_id`; đặt cover đang có về NULL trước khi thêm khóa ngoại vì bảng media mới rỗng).
- Api: `MediaEndpoints` (`GET/POST /api/admin/media`, `DELETE /media/{id}`, `GET /media/{id}/usages`, `PUT /media/{id}/alt`), `ProjectCoverEndpoints` (`GET /api/admin/projects/cover-options`, `PUT/DELETE /api/admin/projects/{id}/cover`), `PublicMediaEndpoints` (`GET/HEAD /api/public/media/{id}.webp`, cache một năm `immutable`, 404 nếu không có bản ghi). Mã lỗi mới `image_too_large_to_process`, `project_deleted`, `storage_quota_exceeded`; problem có thêm `usages` và `target`. `publicPath` dẫn xuất từ `id` (không phải cột).
- Hợp đồng OpenAPI và `schema.d.ts` sinh lại bằng `scripts/update-contract.ps1` (thành công).

Admin (`apps/admin`)
- Màn hình `/media`: `MediaPage`, `MediaUploader` (hàng đợi từng file, tiến độ qua XHR, Thử lại, vùng `aria-live`), `MediaCard` (menu thao tác), hộp thoại `ConfirmDeleteDialog`, `InUseDialog`, `CoverDialog` (đặt và gỡ, `fieldset`/`legend`), `AltDialog` (bộ đếm 300 ký tự), `ModalDialog` dùng `<dialog>` của trình duyệt (bẫy focus, Esc, trả focus về nút mở). Mọi thao tác ghi gửi `X-Portfolio-Admin: 1`. Chuỗi vi/en cùng khóa, `data-testid` trên mọi phần tử tương tác. Sidebar: mục Media có liên kết thật.

Web (`apps/web`)
- `ProjectCover` (client component) dùng trong `ProjectCard` và trang chi tiết: 16:9 cắt giữa, alt theo ngôn ngữ trang hoặc tên dự án, khối trung tính cùng chiều cao khi ảnh lỗi, dự án không ảnh giữ bố cục không ảnh. CSP `img-src 'self' data:` giữ nguyên.

Hạ tầng và script
- `docker-compose.yml`: service `rustfs` (mục 2), biến `Media__*` cho `api` (không `depends_on` rustfs), volume `portfolio_mediadata`.
- `compose-rules.ps1`: `ReservedMemoryMb` 448 xuống 256, `rustfs` vào `LongRunningWithHealthCheck`, `RUSTFS_ACCESS_KEY`/`RUSTFS_SECRET_KEY` là bí mật chỉ cho `rustfs` và `api`, `MEDIA_BUCKET`/`MEDIA_MAX_CONCURRENT_PROCESSING` là biến thường.
- `test-secret.ps1` (`Use-TestRustFsKeys`), `e2e.ps1` (khởi động `rustfs`, khóa ngẫu nhiên mỗi lượt), `lighthouse.ps1`; `nginx.e2e.conf` (`client_max_body_size 6m`, `proxy_read_timeout 90s`); `.env.example`; smoke test thêm `GET /api/public/media/{uuid ngẫu nhiên}.webp` kỳ vọng 404 problem+json; `deploy/README.md` mục 1.12 và hàng route admin ở mục 3.4.

## 2. RustFS 1.0.7

- Image `rustfs/rustfs:1.0.7`, digest `sha256:69bd3c4d8d79b74723bfd68c9fbd9085155d4d4b44a5a136d87502f3075cc68c` (kéo từ registry, kiểm tra thật).
- Đã kiểm với đúng bản này: chạy uid 10001, S3 ở cổng 9000, console 9001 tắt bằng `RUSTFS_CONSOLE_ENABLE=false` (chỉ còn 9000 lắng nghe), dữ liệu `/data`, log `/logs`, `GET /health` trả 200 JSON (`wget` có trong image), khóa qua `RUSTFS_ACCESS_KEY`/`RUSTFS_SECRET_KEY`, truy cập ẩn danh trả 403, chạy được với `--read-only` cùng tmpfs `/tmp` và `/logs:uid=10001`.
- Client AWSSDK.S3 chạy được với `ForcePathStyle`, `RequestChecksumCalculation=WHEN_REQUIRED`, `ResponseChecksumValidation=WHEN_REQUIRED`, `UseChunkEncoding=false` (test store với RustFS thật đã đạt ở Bước 5).
- RAM đo bằng `docker stats` (không tải): khoảng 33 đến 42 MiB, trong giới hạn 192 MiB. **Chưa đo khi có tải** và **chưa chạy phép thử hai ảnh 40 triệu điểm ảnh** (NFR9.1) vì không chạy test.

## 3. Phát hiện giấy phép ImageSharp (lệch so với thiết kế)

- Kế hoạch dùng ImageSharp. Bản 4.1.4 và 3.2.1 **không build được ở cấu hình Release** ("No Six Labors license found ... require a valid license"), dù Debug chỉ cảnh báo; bản 3.1.12 build được nhưng có khoảng 6 lỗ hổng đã biết (NU1902/NU1903, lỗi khi `TreatWarningsAsErrors`). Ảnh Docker build bằng `dotnet publish -c Release`, nên ImageSharp cần khóa giấy phép của Six Labors (giấy phép chia đôi: Apache-2.0 cho mã nguồn mở/doanh thu nhỏ nhưng build vẫn đòi khóa lấy từ sixlabors.com).
- Chủ dự án đã duyệt giữ SkiaSharp (2026-12-12), với hai điều kiện: giữ kiểm tra điểm ảnh trước khi giải mã và `MaxConcurrentProcessing` = 1; chạy thử native trên `aspnet:10.0-alpine` ở lần E2E đầu và chạy test OOM dưới `mem_limit` 448m (NFR13.14). Nếu native không chạy trên Alpine thì cân nhắc lại ImageSharp kèm khóa giấy phép.
- Quyết định: thay bằng **SkiaSharp 4.159.0 (MIT)** + `SkiaSharp.NativeAssets.Linux.NoDependencies` (đúng phương án B của Q1 ở NFR Design). Đổi nằm sau `IImageProcessor`; build Release của Infrastructure thành công và test xử lý ảnh (40 test đơn vị Media) đạt trước thời điểm dừng chạy test.
- Gói native có `runtimes/linux-musl-x64`, nhưng đã chạy thử trên ảnh `aspnet:10.0-alpine` thật ở workflow `test` (2026-12-13): spec E2E tải một ảnh lên stack Docker và nhận lại WebP công khai.
- Chủ dự án nên xác nhận việc đổi thư viện này.

## 4. Kết quả lệnh và các lỗi đã sửa khi chạy `verify.ps1`

Đã chạy và đạt: toàn bộ `verify.ps1` (xem đầu tài liệu), gồm các test Media: đơn vị (`MediaAsset`, `ImageProcessor`, `ConcurrencyGate`, `MediaSettings`, `MediaService`, `ProjectCoverService`, `OrphanSweeper`, mapper ảnh bìa), tích hợp với PostgreSQL 17 và RustFS 1.0.7 thật (schema, store, repository, `MediaApiTests` 24 ca), Vitest admin (17 ca màn hình Media) và web, Pester và smoke.

Lỗi tìm thấy khi chạy lần đầu và cách sửa:
1. `compose-rules.ps1` chưa phân loại `RUSTFS_ACCESS_KEY` và `RUSTFS_SECRET_KEY`: thêm là bí mật chỉ cho `api` và `rustfs`.
2. xUnit1031 (`.Result`) trong `ProjectCoverRepositoryTests`: dùng kết quả đã `await`.
3. Khóa dòng `projects` bằng `SELECT *` rồi ánh xạ vào `Project` gây 500 (PostgreSQL 42703): khóa dòng bằng câu `SELECT 1 ... FOR UPDATE` riêng rồi đọc entity bằng truy vấn thường (`ProjectCoverRepository`).
4. Danh sách ảnh cùng `uploaded_at` thứ tự không ổn định: thêm `ThenByDescending(id)` (id là UUID v7 tăng dần).
5. `MediaStore` dùng đồng hồ của host nên treo khi thử lại với đồng hồ giả: dùng `TimeProvider.System` cho giới hạn và chờ mạng.
6. Chế độ Production giờ bắt buộc `Media__*`: `ApiFactory` điền giá trị giả cho các test khởi động Production.
7. `MediaUsageRegistrar` đăng ký lại cùng ảnh trên một context báo trùng khóa theo dõi: bỏ theo dõi các dòng cũ sau `ExecuteDelete`.
8. Báo cáo số liệu Media (`MediaMetricsReporter`) truy vấn DB ngay lúc khởi động: chờ 1 phút trước lần báo đầu.
9. Test mapper cũ và test thẻ dự án cũ (FR2.3) kỳ vọng ảnh bìa rỗng/alt rỗng: cập nhật theo thiết kế mới (BR6.3: không có alt thì dùng tên dự án).
10. Test Vitest admin: `user.upload` lọc theo `accept` nên bỏ `bad.svg`; `userEvent.setup` ghi đè `navigator.clipboard`; MSW không đọc được `formData()` với `File` của jsdom: sửa trong test, code không đổi.
11. Prettier: 14 file của Media được định dạng lại.
12. **Flaky có sẵn từ trước, lộ ra do tải song song nặng hơn**: (a) `PublicContentReader` bỏ dở việc đọc quá hạn 1,5 giây rồi request kết thúc khi kết nối còn "Connecting" (Npgsql "Can't close, connection is in state Connecting"); đã hủy việc và cho nó tối đa 100 ms (đồng hồ thật) để thoát trước khi request kết thúc; (b) test Inbox tìm chuỗi `7731` trong log, trùng ngẫu nhiên với GUID/trace id hex; đổi sang `private-`. Hai chỗ này sửa mã U2/U8 đã duyệt: cần chủ dự án biết khi xem xét.

**Viết nhưng CHƯA chạy:**
- Playwright `admin-u6-media.spec.ts`, `web-u5-project-cover.spec.ts` (+ dự án `admin-media` trong `playwright.config.ts`): cần stack Docker đầy đủ (`scripts/e2e.ps1`), thuộc Build and Test.
- Phép đo RAM RustFS khi có tải, phép thử hai ảnh 40 triệu điểm ảnh dưới `mem_limit` 448m (NFR9.1, NFR13.14) và thử native SkiaSharp trên `aspnet:10.0-alpine`.

## 5. Lệch so với kế hoạch và điểm cần lưu ý

1. ImageSharp thay bằng SkiaSharp (mục 3).
2. Tiến độ tải lên dùng `XMLHttpRequest` (fetch không báo tiến độ); các lệnh khác qua client openapi-fetch.
3. `RUSTFS_ACCESS_KEY`/`RUSTFS_SECRET_KEY` dùng `:?` trong Compose (an toàn mặc định, tránh RustFS chạy với khóa mặc định): chạy `docker compose` thật cần có hai biến này. `e2e.ps1` và `lighthouse.ps1` tự sinh khóa ngẫu nhiên mỗi lượt; `.env` của VPS phải thêm hai khóa trước lần deploy (đã ghi vào README và checklist). `release.sh` chưa kiểm hai biến này.
4. Route tunnel của host admin phải mở thêm `/api/public/media/` (hàng 4 mục 3.4) để ảnh thu nhỏ trong admin hiện ra; Cache Rule `/api/public/media/*` do chủ site thêm khi deploy.
5. Ảnh công khai không có rate limit riêng (bộ đếm `public-read` dùng chung có thể làm nghẽn các lần đọc trang); dựa vào cache Cloudflare.
6. Vài chỉnh sửa nhỏ bằng `sed -i` thay vì công cụ Edit (đổi chữ trong file test, tick checkbox kế hoạch).
7. `docker-compose.e2e.yml` không cần sửa (kế thừa `rustfs` từ file chính); phần cần cho e2e nằm ở `e2e.ps1`, `test-secret.ps1` và `nginx.e2e.conf`.

## 6. Kết quả trên production (2026-12-13)

Đã deploy bằng `deploy.yml` và kiểm bằng tay trên `tienanh2709.id.vn`:
- Admin: màn hình Media tải được một ảnh JPEG (2000×1333, 103 KB sau khi chuyển WebP); thẻ ảnh hiện "Used in 1" sau khi đặt làm ảnh bìa.
- Site công khai: trang `/projects` hiện ảnh bìa trong thẻ của dự án đó; các dự án còn lại giữ khối trung tính.

Các điểm phát sinh ở lần deploy đầu (đã sửa trong cùng Unit):
- Lần deploy đầu dùng `release.sh` cũ, không kéo và không khởi động `rustfs`, nên màn hình Media báo "image storage is temporarily unavailable" cho đến khi khởi động tay container `rustfs`. `release.sh` nay có `rustfs` trong `pull` và `up`.
- `release.sh prune` chỉ gỡ tag `<sha>`, còn tham chiếu digest vẫn giữ ảnh trên đĩa, nên không giải phóng dung lượng. Nay nó gỡ cả hai tham chiếu và chỉ giữ ảnh của bản đang chạy; thư mục release (có `release.env`) vẫn giữ `current`, `previous` và 3 bản mới nhất, vì rollback kéo lại ảnh từ GHCR.
- Workflow `test` cần `RUSTFS_ACCESS_KEY` và `RUSTFS_SECRET_KEY` trong `deploy/.env` của bước smoke (đã thêm).

**Chưa kiểm trên production**: header `cf-cache-status: HIT` của ảnh sau Cache Rule; RAM thật của `rustfs` và `api` khi có tải; phép thử hai ảnh 40 triệu điểm ảnh dưới `mem_limit` 448m; sao lưu volume `portfolio_mediadata` lên R2 (thuộc Operation).
