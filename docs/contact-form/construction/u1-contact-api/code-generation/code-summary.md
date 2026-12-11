# Code Summary – u1-contact-api

## Đã xây

Endpoint công khai `POST /api/public/contact` (tên `submitContact`), thực thể `ContactMessage` kèm migration `AddContactMessages`, và tác vụ nền xóa tin quá 6 tháng. Thứ tự xử lý theo FR2.4a: cờ (404) → giới hạn 32 KB (413) → JSON (400) → IP tin cậy (400 `untrusted_client`) → bộ đếm riêng 3 yêu cầu/giờ/IP (429 + `Retry-After`) → honeypot `website` (202 im lặng) → kiểm tra hợp lệ (422) → Turnstile (403/503) → lưu (503 `storage_unavailable`) → 202 không nội dung.

## File tạo mới

- Domain: `src/Portfolio.Domain/Contact/ContactMessage.cs`.
- Application (`src/Portfolio.Application/Contact/`): `ContactSettings`, `ContactRequestValidator` (kèm `ContactEmailRule`), `IpHasher`, `ContactClientResolver`, `ContactRateLimiter`, `ContactTurnstileGate`, `ContactSubmissionService`, `IContactMessageStore`.
- Infrastructure (`src/Portfolio.Infrastructure/Contact/`): `ContactModelConfiguration`, `ContactMessageStore`, `ContactPurgeService`, `ContactRateLimiterReporter` (log mỗi giờ số khóa và số cửa sổ bỏ sớm, NFR1.7), `ContactRegistration` (`AddPortfolioContact`).
- Api: `src/Portfolio.Api/Endpoints/ContactEndpoints.cs`.
- Migration `20261211045004_AddContactMessages` (+ Designer, cập nhật snapshot): chỉ thêm bảng `contact_messages` và chỉ mục `ix_contact_messages_received_at`; không có cột IP thô.
- Test: `tests/Portfolio.UnitTests/Contact/*`, `tests/Portfolio.IntegrationTests/Contact/*`.

## File sửa

`Program.cs` (nạp `ContactSettings`, đăng ký), `PortfolioDbContext.cs` (DbSet, `ApplyContactModel`), `ErrorCodes.cs` (3 mã mới, cả hằng và `All`), `TurnstileSettings.cs` (+ `TurnstileResult.Capacity`, + `ITurnstileVerifier.VerifyForHostAsync`), `TurnstileVerifier.cs`, `deploy/docker-compose.yml` (`Contact__Enabled: ${FEATURE_CONTACT:-false}`, `Contact__ExpectedHostname: ${CONTACT_TURNSTILE_HOSTNAME:-}`), `scripts/lib/compose-rules.ps1` (phân loại `CONTACT_TURNSTILE_HOSTNAME` là biến thường), `deploy/.env.example`, `deploy/README.md` (mục 1.11), `FakeTurnstileVerifier.cs` (thêm phương thức mới của giao diện), hợp đồng `packages/api-client/openapi/portfolio-api.json` và `src/schema.d.ts` (sinh bằng `scripts/update-contract.ps1`). Test có sẵn phải sửa: `TurnstileVerifierTests` (ca hết chỗ nay là `Capacity`; hai mã sai secret nay là `Unavailable`) và `ContentSchemaTests` (danh sách bảng thêm `contact_messages`).

## Cách chạy

- Bật: `FEATURE_CONTACT=true` (api: `Contact__Enabled`); cần `TURNSTILE_SECRET_KEY` (thiếu thì api không khởi động, trừ Development). Production từ chối `Contact__PermitLimit` ≠ 3 và `Contact__Window` ≠ 1 giờ, và khi form bật thì từ chối cả khóa thử Cloudflare công bố.
- Khi bật form ở production: đặt `CONTACT_TURNSTILE_HOSTNAME=tienanh2709.id.vn` (tùy chọn; trống thì form không so tên máy).
- Test đơn vị: `dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --filter "FullyQualifiedName~Portfolio.UnitTests.Contact"`.
- Test tích hợp (cần Docker): `dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "FullyQualifiedName~Portfolio.IntegrationTests.Contact"`.

## Quyết định

- Khóa cấu hình `Contact:*`; trần Turnstile riêng 10 chỗ (1–20); chỉ `FEATURE_CONTACT` và `CONTACT_TURNSTILE_HOSTNAME` có biến Compose.
- Tên máy Turnstile: form và đăng nhập admin chạy trên hai host khác nhau nên mỗi bên so một tên máy riêng (`Contact:ExpectedHostname` và `Turnstile:ExpectedHostname`). Cả hai vẫn dùng chung một bộ xác minh, cùng khóa và cùng trần 20 lệnh gọi; đăng nhập admin không đổi hành vi.
- Kiểm tra hợp lệ: `name`, `email`, `body` có ký tự điều khiển khác xuống dòng và tab (kể cả NUL) trả 422 `invalid_format`. Unit u3 nên áp cùng quy tắc ở trình duyệt.
- Chống rò: `ip_hash` = SHA-256(salt 16 byte + IP chuẩn hóa đầy đủ) dạng hex thường; khóa bộ đếm IPv6 gộp /64.
- Bộ đếm: một khóa `Lock`, hàng đợi theo thời điểm bắt đầu, mã thế hệ cho hoàn lượt, trần 100 000 khóa (bỏ cửa sổ cũ nhất, không từ chối IP mới).
- Endpoint dùng `[FromServices]` cho `ContactSettings` và `TrustedProxies` (không có thì Minimal API suy ra là body và trả 400).
- `ContactPurgeService`: 18:00 UTC, không chạy lúc khởi động, lô 1000, thử lại mỗi giờ tối đa 6 lần, `StopAsync` chờ tối đa 10 giây; đăng ký cả khi cờ tắt để tin đã có vẫn bị xóa đúng hạn.

## Sai khác so với kế hoạch (và lý do)

1. **`TurnstileVerifier`: `missing-input-secret`/`invalid-input-secret` nay trả `Unavailable` thay vì `Rejected`** (log vẫn mức Error). Kế hoạch chỉ nêu thêm `Capacity`, nhưng BR5.1/BR5.2 yêu cầu khóa bí mật sai là 503 `verification_unavailable`. Đăng nhập admin không đổi hành vi (cả hai đều 403). Hai ca test cũ được tách ra thành theory riêng.
2. Thêm `ContactRateLimiterReporter` (không có bước riêng trong kế hoạch) để đáp ứng NFR1.7 của NFR Design.
3. Thêm `ContactPerformanceTests` (NFR5.1, p95 < 200 ms, 200 yêu cầu, đồng thời 10) ngoài danh sách Step 12.
4. Khởi tạo bắt buộc khóa Turnstile khi bật form áp dụng mọi môi trường trừ Development (không chỉ production).
5. **Không có thiết lập "nguồn IP tin cậy giả lập"** mà BR2.3, `security-design.md` (NFR2.3) và `unit-of-work.md` nhắc tới. `ContactClientResolver` luôn đọc `CF-Connecting-IP` và chỉ tin header khi kết nối đến từ proxy trong `ClientAddress:TrustedProxies`. Vì không có thiết lập đó nên cũng không có phép kiểm tra production từ chối nó; test khởi động production chỉ phủ hạn mức, cửa sổ và khóa Turnstile. Unit u3 giả lập IP ở E2E bằng cách đặt `ClientAddress__TrustedProxies` của api thành địa chỉ của bên gửi trong stack test và gửi header `CF-Connecting-IP`, hoặc chỉ nâng `Contact__PermitLimit` (ngoài production).
6. Thêm `ContactLoadTests` (NFR5.4) và biến `CONTACT_TURNSTILE_HOSTNAME`, ngoài các bước của kế hoạch.

## Chưa làm / lưu ý

- Test tải NFR5.4 chạy máy chủ trong cùng tiến trình với bên sinh tải: số đo bộ nhớ gồm cả bên sinh tải và log giữ lại (cao hơn riêng API), thời gian đo không gồm mạng hay Cloudflare Tunnel, và nó không đo container production với giới hạn tài nguyên của Compose. Test thêm khoảng 40 giây vào bộ test và phụ thuộc tốc độ máy chạy.
- Test UI/E2E, giá trị E2E (hạn mức cao, IP giả lập), các AC giao diện: thuộc Unit u3-contact-page.
- Bản sao lưu cơ sở dữ liệu có thể giữ tin quá 6 tháng (đã ghi ở README, để Operation cân nhắc).

## Kết quả test

Đo ngày 2026-12-11 trên máy dev Windows (7,6 GB RAM, Docker chạy được).

- `pwsh -File scripts/verify.ps1`: **đạt** (`verify passed`).
  - Backend: 538/538 test đơn vị, 383/383 test tích hợp.
  - UI: design-tokens 58/58, web 433/433, admin 201/201.
  - Độ phủ dòng: backend 94,84% (sàn 80%), đăng nhập admin 94,81% (sàn 90%), web 98,21%, admin 96,91%.
- Riêng Unit: test đơn vị Contact cùng `TurnstileVerifierTests` 143/143; test tích hợp Contact 62/62.
- Độ phủ mã mới (các file `Contact` ở Domain, Application, Infrastructure và Api, không tính migration): 639/650 dòng, 98,3%; `TurnstileVerifier.cs` 129/130. Số này lấy từ báo cáo cobertura của một lượt `verify.ps1` trên cùng mã.
- Test tải NFR5.4 (một lượt đo): gửi 6000 yêu cầu trong 30,0 giây; 60 trả 202, 5940 trả 503 do hết chỗ ở cổng form; 267 lần gọi `/health/ready` đều 200, p95 0,9 ms; tiến trình tăng 22,9 MB.
- Lỗi chập chờn ngoài Unit: trong các lượt chạy cả bộ tích hợp có lượt 1 test trượt. Lượt lấy được tên là `ContentApiTests.A_database_that_is_down_answers_500_and_logs_only_the_type_and_the_sqlstate` (u2), lỗi `Can't close, connection is in state Connecting` từ Npgsql. Chạy riêng 6 lần đều đạt; lượt `verify.ps1` được ghi ở trên đạt toàn bộ. Test và mã của nó không bị sửa trong Unit này.
