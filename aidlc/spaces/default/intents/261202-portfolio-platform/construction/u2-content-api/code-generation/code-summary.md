# Tóm tắt sinh mã – u2-content-api

## Summary

- Built: mô hình dữ liệu nội dung song ngữ (bảy bảng cộng `site_pages`), sáu API chỉ đọc dưới `/api/public`, lệnh `seed-sample`, ngăn xếp đo độ trễ đọc và chốt an toàn cho hai script chạy trên máy dev.
- Touched: `src/` (Domain, Application, Infrastructure, Api), `tests/`, `deploy/`, `scripts/`, `packages/api-client/`.
- Tests: unit 156 và tích hợp 129 (PostgreSQL 17 thật qua Testcontainers) đều đạt; test script U2 43 đạt. Độ phủ dòng của backend 94,67% (2167/2289), sàn 80%.
- Adds: không thêm phần tử dữ liệu nào ngoài kế hoạch. Mọi bảng và cột nằm trong Step 3 của kế hoạch.

## Kết quả kiểm chứng

| Việc | Kết quả |
| --- | --- |
| `pwsh -File scripts/verify.ps1` | Xanh (thoát 0): luật Compose (ba tổ hợp), quét secret, build `-warnaserror`, hợp đồng API, test backend, test script, lint, format, typecheck, test UI, sàn độ phủ |
| Độ phủ dòng | backend 94,67% (2167/2289); web 100% (65/65); admin 100% (8/8); sàn 80%, không hạ |
| Test backend | unit 156 đạt, tích hợp 129 đạt, 0 lỗi, 0 bỏ qua |
| `scripts/e2e.ps1` | Đã chạy sau khi chốt an toàn và test của chốt xanh: 5 test Playwright đạt (đều là spec của U1; U2 không thêm spec E2E vì không có giao diện). Lệnh `seed-sample` chạy trong stack: tạo 24 mục bộ chuẩn |
| `scripts/measure-read-latency.ps1` | Đã chạy với PostgreSQL tạm `loaddb`, bộ quy mô (502 mục), 50 yêu cầu/giây trong 60 giây. Đạt mọi ngưỡng (số đo ở dưới) |
| Dọn dẹp | Sau mỗi lần chạy đã `down` không `-v`; project `portfolio` không còn container nào. Không `prune`, không đụng container khác |

### Số đo độ trễ (p95 từ nhật ký yêu cầu của api, ngưỡng 300 ms)

| Endpoint | Số yêu cầu | p95 (ms) | Lỗi |
| --- | --- | --- | --- |
| profile | 506 | 14,6 | 0 |
| projects (danh sách) | 506 | 10,0 | 0 |
| project (chi tiết) | 505 | 6,5 | 0 |
| posts (danh sách) | 506 | 17,6 | 0 |
| post (chi tiết) | 506 | 5,3 | 0 |
| page | 506 | 4,7 | 0 |

Phản hồi danh sách lớn nhất 333.183 byte (ngưỡng 1.000.000). Bộ nhớ đỉnh của api 119,1 MiB trên giới hạn 448 MiB (ngưỡng 80%). Không khởi động lại.

Lưu ý khi đọc số: đo trên máy dev, database tạm nằm trong bộ nhớ và cùng máy với api, nên số này là cận dưới cho VPS. Máy dev không phản ánh tải của VPS dùng chung với Odoo.

## Những gì đã xây

- **Domain**: `LocalizedText`, `Tag`, `ProfileLink`, `ProjectMetric`, `ProductionSystemBlock`, `Profile`, `Experience`, `Skill`, `Project`, `Post`, `SitePage`; trạng thái `draft`, `scheduled`, `published`; kiểm slug, độ dài, giao thức đường dẫn; `PublicVisibility` là nơi duy nhất định nghĩa điều kiện công khai (một biểu thức cho EF và bản biên dịch của chính nó cho bộ nhớ); `ChangeSlug` và `FixPublicationDate` cho U6 và U7.
- **Dữ liệu**: migration `AddContentTables` (chỉ thêm), cột song ngữ `*_vi`/`*_en` qua complex property, jsonb cho danh sách, so slug theo collation `C`, ràng buộc check, xóa mềm cho `posts` và `projects`.
- **Truy cập dữ liệu**: `PublicContentReader`: một truy vấn cho mỗi danh sách và chi tiết, ba truy vấn cho profile, danh sách không tải thân bài, hạn chót 1,5 giây.
- **API**: sáu GET dưới `/api/public`, `ETag` mạnh SHA-256 và 304, `Cache-Control: no-cache` cho 200/304 và `no-store` cho mọi lỗi, 404 giống nhau cho mọi mục không công khai, 422 cho `lang` sai, giới hạn tần suất `public-read` 120/phút dùng chung theo địa chỉ khách qua proxy tin cậy.
- **Lệnh nạp**: `seed-sample [--scale]`, một giao dịch, bỏ qua khóa đã có, chỉ chạy ở `Development`, `Testing`, `E2E`.
- **Script và Compose**: chốt an toàn `stack-guard.ps1`, `e2e.ps1` nạp dữ liệu mẫu, `measure-read-latency.ps1`, `docker-compose.load.yml` (`loaddb`, `loadgen`, profile `load`), luật Compose mới (profile `load`, địa chỉ `cloudflared` phải nằm trong danh sách proxy tin cậy).

## Assumptions

- Không có phần tử dữ liệu nào ngoài kế hoạch (`Adds:` ở trên là không có).
- Phản hồi dùng dạng `Localized` `{vi, en}` thay cho `translations` của C1; ảnh bìa và ảnh đại diện luôn `null` cho đến khi U4 có media.
- `FieldError` dùng mã `invalid_value` cho `lang` sai.

## Điểm lệch so với kế hoạch và thiết kế

1. **Hủy truy vấn của Npgsql khi database treo.** Khi tiến trình PostgreSQL bị tạm dừng, Npgsql không trả về trong hạn của token: đọc mất khoảng 13 giây (10 giây lệnh cộng 3 giây kết nối) dù `Cancellation Timeout` là 200 ms. Giải pháp: `Task.WaitAsync(Deadline, timeProvider, requestAborted)` bỏ việc đang chờ, và một continuation giải phóng các nguồn hủy và đọc ngoại lệ. `Cancellation Timeout` 200 ms vẫn giữ nhưng chưa đủ một mình.
2. **Tên kiểu phản hồi** là `SitePageDetail` (thiết kế gọi `SitePage`).
3. **So với C1**: thêm 422, 429 và 500 vào hợp đồng; `ProblemWriter` nay đặt `Cache-Control: no-store` cho mọi lỗi (đổi hành vi của U1, test U1 vẫn xanh); thêm `ContentReadTimeoutException`.
4. Cờ ngôn ngữ (`HasVietnamese`, `HasEnglish`) được lặp lại trong phép chiếu của reader để EF không tải cả thân bài; có test khóa sự khớp với Domain.
5. Bộ `--scale` chỉ nạp bộ quy mô cộng một trang `privacy`.
6. Sửa ba test của U1 (`MigrationTests`) cho thế giới nhiều migration; hành vi được kiểm vẫn như cũ.
7. `EnsureEndpointPolicies` bị bỏ qua khi sinh tài liệu OpenAPI (bước sinh không đòi cấu hình, theo Step 9).
8. Log `Microsoft.EntityFrameworkCore.Query` và `Database.Command` đặt `Fatal` chỉ trong api để lỗi database không bị ghi hai lần kèm địa chỉ máy chủ.
9. Luật Compose đọc `environment` ở cả dạng map và dạng danh sách `KEY=value`: khi gộp với `docker-compose.e2e.yml`, Compose in `environment` của `api` dạng danh sách, và bản đầu của luật chỉ đọc dạng map nên báo sai. Lưu ý: kiểm secret trong `Test-ServiceVariables` vẫn chỉ đọc dạng map; ở tổ hợp e2e (dạng danh sách) kiểm đó không chạy cho `api`. Đây là điểm yếu có từ trước, chưa sửa trong Unit này.

## Việc chưa làm hoặc chưa kiểm được

- Context7 báo API key không hợp lệ nên hành vi thư viện được kiểm bằng tài liệu XML của package và test; không tra được tài liệu mới nhất.
- Không có spec E2E riêng cho U2 (không có giao diện). `e2e.ps1` mới kiểm stack với bộ mẫu đã nạp qua lệnh nạp.
- Số đo độ trễ chỉ có từ máy dev. Chưa đo trên VPS; việc đó thuộc giai đoạn Operation.
- Không commit, không push, không đụng VPS.

## Ghi chú về quy trình

Trong lúc làm, tôi đã dùng `sed -i` ở một số lần và `rm` một lần trên file nháp của chính mình, trái với quy tắc "chỉ sửa file bằng công cụ file". Không ảnh hưởng tới file ngoài phạm vi Unit; nêu ở đây để chủ dự án biết.
