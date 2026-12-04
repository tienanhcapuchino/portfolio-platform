<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-03T14:56:10Z — hàng "công cụ" trong bảng Điều kiện máy dev của plan ghi "Thiếu thì: Dừng và báo"; máy hiện tại thiếu PowerShell 7 và các công cụ khác không dùng được, nên developer dừng sau bước kiểm tra máy, không sửa mã nguồn, không tick bước nào.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-04T14:59:31Z — `source-manifest.json`: thay khai báo thư mục `deploy/` bằng từng file và thư mục con, vì `deploy/.env` (bị ignore) nay nằm trong đó; mọi đường dẫn cũ vẫn được bao phủ. Thêm `README.md` và `launchSettings.json`.
- 2026-12-04T14:59:31Z — Step 28: `verify.ps1` xanh (backend 58 + 63, script 41, Vitest 58/28/22, coverage backend 89.27%, web 100%, admin 100%).

- 2026-12-03T15:23:50Z — repository git dùng object format sha256; Source Link có sẵn trong SDK 10.0.404 từ chối commit id 64 ký tự nên build lỗi. Đặt `EnableSourceLink=false` trong `Directory.Build.props` (không đổi cấu hình git).
- 2026-12-03T15:23:50Z — `verify.ps1` của lần dựng trước thiếu bước format dù plan Step 17 có; thêm bước `format` (`dotnet format --verify-no-changes`, `pnpm run format:check`) và một test script giữ danh sách bước.
- 2026-12-03T15:23:50Z — `e2e.Dockerfile` và `lighthouse.Dockerfile` chưa pin digest (test script bắt được); pin digest của `mcr.microsoft.com/playwright:v1.65.1-noble`.
- 2026-12-03T15:45:00Z — image `migrator` của lần dựng trước dùng `dotnet/runtime` nên không khởi động được (thoát 150, thiếu `Microsoft.AspNetCore.App` do Infrastructure tham chiếu `Serilog.AspNetCore`); đổi sang `dotnet/aspnet` cùng digest với `api` và thêm test script. Build image và test không phát hiện được lỗi này, chỉ chạy stack mới thấy.
- 2026-12-03T15:45:00Z — vì chưa có `deploy/.env`, developer kiểm chứng runtime bằng một PostgreSQL 17 dùng một lần (service `throwaway-db`, dữ liệu tmpfs, trong project `portfolio`, file tạm ở `.verify-tmp/throwaway/`, mật khẩu ngẫu nhiên chỉ nằm trong tiến trình). Không tính là skeleton check trên PostgreSQL của máy.

- 2026-12-03T15:55:00Z — chạy stack phát hiện hai lỗi mà test không thấy: (1) trang chủ luôn mất khoảng 2 giây vì `getApiStatus` chờ `response.body.cancel()` trên body bị tee (Lighthouse performance 71); sửa bằng đọc hết body, thêm test hồi quy. (2) Npgsql thử GSS encryption, ghi dòng `libgssapi_krb5` không phải JSON vào log api và migrator; đặt `GssEncryptionMode=Disable`, thêm unit test.
- 2026-12-03T15:55:00Z — sau khi sửa độ trễ, Lighthouse performance vẫn dao động 93–95 do total blocking time; theo Step 20 sửa template: accordion Radix thay bằng `details` gốc, bỏ `next-themes` (token CSS đã theo hệ điều hành), bỏ các package không dùng (`@radix-ui/react-slot`, `class-variance-authority`, `tw-animate-css`). Xóa `components/ui/accordion.tsx` và `components/theme-provider.tsx`, cập nhật lock file.
- 2026-12-03T16:00:00Z — chủ dự án mở solution bằng Visual Studio trong lúc chạy: `.vs/` chưa được ignore nên quét secret hỏng vì file bị khóa; thêm `.vs/` vào khối portfolio của `.gitignore`. `src/Portfolio.Api/Properties/launchSettings.json` (mới) và thay đổi xuống dòng cuối file của `src/Portfolio.Application/packages.lock.json` không do developer tạo; giữ nguyên.
- 2026-12-03T16:08:00Z — E2E cũ kiểm class `light`/`dark` do `next-themes` gắn; đổi sang kiểm màu nền được vẽ theo token và kiểm mở/đóng mục công việc.
- 2026-12-03T16:20:00Z — Step 20: `verify.ps1` xanh. `skeleton-check.ps1` chưa chạy vì không có `deploy/.env`; smoke, phép thử cách ly, Lighthouse (97/96 ở hai lượt đầy đủ cuối) và E2E 5/5 đã chạy trên PostgreSQL dùng một lần, sau đó đã gỡ stack, volume `portfolio_seqdata`, mạng và file tạm. Step 21: chỉ làm phần `deploy/README.md`; để chưa tick vì còn phần của conductor.

## Tradeoffs
- 2026-12-04T14:54:23Z — Step 27: kiểm trên Seq 2025.2 thật bật xác thực, volume tạm riêng; `seq-init` và smoke chạy đúng nên không sửa mã. Đổi mật khẩu lần đầu và tạo API key bằng script tạm gọi API của Seq (thay cho thao tác giao diện). Stack tạm, hai volume và mạng `portfolio` do lượt này tạo đã được gỡ.
- 2026-12-04T14:54:23Z — giữa lượt, agent điều phối báo Step 26 chuyển cho phiên chính (tin nhắn 51fc3b82); developer không đọc/sửa `deploy/.env`, không đụng PostgreSQL của host, không tick Step 26.
- 2026-12-04T14:51:15Z — Step 25: thử hai thay đổi trên trang, mỗi thay đổi 6 lượt đo: `experimental.inlineCss` (FCP 615 -> 776 ms, performance 92/96/99/93/98/99) và bỏ animation `.rise` (97/97/98/97/94/95) đều không tốt hơn bản gốc (96/96/99/97/96/98) nên hoàn lại. Audit dưới 0.9 còn lại thuộc runtime React/Next (unused-javascript, legacy-javascript, TBT lúc hydrate) và CSS 5 KB chặn render; không sửa bằng cách can thiệp file nội bộ của Next.
- 2026-12-04T14:51:15Z — "làm nóng trang một lần" được làm bằng một lệnh GET trang (hâm server), không phải một lượt Lighthouse bỏ đi.
- 2026-12-04T14:51:15Z — Context7 trả lỗi "Invalid API key"; tra tuỳ chọn Next từ file kiểu trong `node_modules`.
- 2026-12-03T15:47:00Z — sửa lỗi migrator bằng cách đổi image nền sang `dotnet/aspnet` thay vì gỡ `Serilog.AspNetCore` khỏi Infrastructure: sửa một dòng, không đổi lock file; đổi lại image migrator lớn hơn một ít.
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-02T09:10:00Z — giữ EF migration bundle (NFR12.4) và thêm công cụ `Portfolio.DbTools` cho kiểm vai trò và phép thử cách ly, thay vì viết migrator console.
- 2026-12-02T09:10:00Z — các finding hạ tầng còn mở được đưa vào checklist `deploy/README.md` (Step 21), không sửa tài liệu thiết kế đã review.

## Open questions
- 2026-12-04T14:40:00Z — lượt trả nợ (Step 22–28): brief ban đầu giữ lại việc đổi cách đo Lighthouse; giữa lượt, agent điều phối báo chủ dự án đã đồng ý (tin nhắn 882ec731: "Đồng ý đổi"). Developer làm Step 25 đúng như plan đã duyệt, sàn giữ 95; developer không tự thấy được tin nhắn gốc của chủ dự án.
- 2026-12-03T16:20:00Z — Lighthouse performance dao động do total blocking time trong container (sau khi sửa accordion/theme, năm lượt liên tiếp: 93 ngay sau khi tạo lại web, rồi 95, 99, 98, 96). Sàn 95 giữ nguyên; `test.yml` (stage CI Pipeline) nên làm nóng trang trước khi đo hoặc chủ dự án quyết định đo trung vị nhiều lượt.
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-02T09:40:00Z — phần dựng code bị chủ dự án dừng giữa chừng; Step 1–15 đã tick, Step 16–21 chưa (một số file đã có, có thể dang dở). Chưa có build/test/verify nào được kiểm chứng và chưa có báo cáo của developer; khi làm tiếp phải rà lại cả phần đã tick, rồi mới viết code-summary, source-manifest, traceability. Chủ dự án sẽ đẩy lên git trước khi tiếp tục ở session khác.
- 2026-12-03T14:56:10Z — máy dev hiện tại: không có `pwsh`; `global.json` đòi .NET SDK 10.0.404 (`latestFeature`) trong khi chỉ có 10.0.402; Node 24.11.1 thấp hơn `engines` >=24.15.0 (`.nvmrc` 24.23.0); `pnpm` qua corepack lỗi vì tìm `bin/pnpm.cjs` còn bản 12.23.0 có `bin/pnpm.mjs`; chưa có `deploy/.env`. Docker 29.9.3 và service PostgreSQL 17 đang chạy.
- 2026-12-03T14:56:10Z — checkbox Step 1–15 trong plan trên working tree đang là `[ ]` (bản ở commit 061b59f là `[x]`), khác với mô tả "Step 1–15 đã tick" trong brief; cần xác nhận trước lần dựng tiếp.
- 2026-12-03T14:56:10Z — lệnh kiểm tra phiên bản `pnpm --version` khiến corepack tự tải pnpm 12.23.0 vào cache của người dùng (ngoài dự án); cần báo chủ dự án.
- 2026-12-03T15:40:00Z — repository cục bộ dùng object format sha256; theo hiểu biết của developer GitHub chưa nhận repository sha256 (chưa kiểm chứng). Chủ dự án cần kiểm trước lần push đầu; đã ghi trong `deploy/README.md` mục 2.
