# Tóm tắt Build and Test – admin-auth-shell (U1–U4)

Đầu vào: `code-generation-plan.md`, `unit-test-instructions.md` và `code-summary.md` của U1–U4 (xem `cross-unit-traceability.md` và `test-results.md` cho chi tiết). Bằng chứng: lượt `test.yml` run 48602174085, commit `760dd4e`, kết luận `success`.

## Trạng thái tổng

- Build: thành công (`verify passed`; năm ảnh Docker dựng và qua Trivy).
- Test: 417 xUnit đơn vị, 321 xUnit tích hợp, 201 + 433 + 58 Vitest, 115 E2E Playwright (Chromium thật) đều qua; Lighthouse 5/5 trang web ≥ 95; smoke qua.
- Độ phủ: backend 94,36% (sàn 80%), backend đăng nhập admin 94,91% (sàn 90%), web 98,21%, admin 96,91% (sàn 80%).
- **Chưa đạt toàn bộ:** `U4:NFR3.25` là `Unverified` (phép đo Lighthouse cho trang đăng nhập admin bị bỏ theo quyết định của chủ dự án) và `cross-unit-traceability.md` kết luận **Fail** với 9 ID chưa phủ trong bản ghi truy vết. Cả hai được nêu ở cổng duyệt.

## Loại test đã tạo

| Loại | Tệp |
|---|---|
| Hướng dẫn build | `build-instructions.md` |
| Test tích hợp (Standard) | `integration-test-instructions.md` |
| Test đơn vị, UI, script | theo từng Unit: `unit-test-instructions.md` |
| Hiệu năng, bảo mật | không tạo tệp riêng (Standard): hiệu năng và bảo mật được phủ bằng test tích hợp và E2E ở bảng mục tiêu |

## Kỳ vọng độ phủ

| Phạm vi | Sàn |
|---|---|
| Toàn bộ backend, web, admin | 80% line coverage |
| Module đăng nhập (tài khoản, TOTP, mã khôi phục, khóa, phiên, Turnstile) | 90% |

Ngưỡng Lighthouse ≥ 95 (gồm Accessibility), bundle admin ≤ 250 KB gzip và bundle trang web ≤ 150 KB không bị hạ.

## Target Verification Matrix

Quy ước cột "Evidence" (mức bộ test; xem Known limitations): **BE-U** xUnit đơn vị 417/417, **BE-I** xUnit tích hợp 321/321, **UI** Vitest admin 201/201, **SCR** test script PowerShell/Node, **E2E** Playwright 115/115, **LH** Lighthouse, **SMK** smoke, **VER** các cổng của `verify.ps1` (quét secret, Compose, bundle, lint…), **REV** review tài liệu/mã/thiết kế (review của Code Generation và đọc `deploy/README.md`). Mọi lần chạy nằm trong run 48602174085. Owning Stage của mọi mục tiêu đã có bằng chứng là `build-and-test`.

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| U1:NFR1.1 | U1 security | seed chỉ từ biến môi trường, không lộ | đạt | VER secret scan, BE-I (lệnh seed) | build-and-test | Met |
| U1:NFR1.2 | U1 security | PBKDF2-SHA512, ≥ 210.000 vòng | đạt | BE-U | build-and-test | Met |
| U1:NFR1.3 | U1 security | mã phiên 32 byte, lưu SHA-256, đổi mỗi lần đăng nhập | đạt | BE-U, BE-I | build-and-test | Met |
| U1:NFR1.4 | U1 security | cookie `pf_session` đủ cờ | đạt | BE-I | build-and-test | Met |
| U1:NFR1.5 | U1 security | CSRF header và Origin khớp, nếu không 403 | đạt | BE-I | build-and-test | Met |
| U1:NFR1.6 | U1 security | sai email và sai mật khẩu cùng phản hồi | đạt | BE-I | build-and-test | Met |
| U1:NFR1.7 | U1 security | thiếu AllowedOrigin thì không khởi động | đạt | BE-I | build-and-test | Met |
| U1:NFR1.8 | U1 security | `/api/admin/` có `Cache-Control: no-store` | đạt | BE-I | build-and-test | Met |
| U1:NFR2.1 | U1 security | không ghi bí mật vào log | đạt | BE-I (log với giá trị đánh dấu) | build-and-test | Met |
| U1:NFR3.1 | U1 security | chạy trên API `read_only` | đạt | E2E (ảnh Docker) | build-and-test | Met |
| U1:NFR5.2 | U1 security | test bảo mật API cho U1 | đạt | BE-I | build-and-test | Met |
| U1:NFR1.9 | U1 security | giới hạn thân/trường trước khi băm | đạt | BE-I | build-and-test | Met |
| U1:NFR6.2 | U1 security | dùng thư viện chuẩn, không tự viết mật mã | đạt | REV (review Code Generation U1) | build-and-test | Met |
| U1:NFR2.2 | U1 observability | log auth chỉ phương thức, đường dẫn, mã, thời gian | đạt | BE-I | build-and-test | Met |
| U1:NFR2.3 | U1 observability | đăng nhập thất bại/thành công ghi một dòng | đạt | BE-I | build-and-test | Met |
| U1:NFR2.4 | U1 observability | lỗi hệ thống ghi cảnh báo/lỗi, không bí mật | đạt | BE-I | build-and-test | Met |
| U1:NFR2.5 | U1 observability | lệnh seed in một dòng, mã thoát 0–3 | đạt | BE-I | build-and-test | Met |
| U1:NFR2.6 | U1 observability | dùng `/health/ready`, không thêm công cụ | đạt | SMK, REV | build-and-test | Met |
| U1:NFR9.2 | U1 performance | p95 ≤ 500 ms mỗi endpoint | đạt | BE-I (đo thời gian) | build-and-test | Met |
| U1:NFR9.2a | U1 performance | `login` đúng một lần băm, kể cả email lạ | đạt | BE-I | build-and-test | Met |
| U1:NFR9.2b | U1 performance | `GET session` chỉ ghi `lastSeenAt` khi quá 1 phút | đạt | BE-I | build-and-test | Met |
| U1:NFR9.10 | U1 performance | bundle admin ≤ 250 KB gzip | 111,4 KB | VER bundle size | build-and-test | Met |
| U1:NFR8.1 | U1 reliability | migration chỉ thêm, tương thích ngược | đạt | BE-I (migration), REV | build-and-test | Met |
| U1:NFR8.2 | U1 reliability | phiên sống sót khi khởi động lại API | đạt | BE-I | build-and-test | Met |
| U1:NFR8.3 | U1 reliability | sẵn sàng theo `/health/ready` | p95 16,1 ms | SMK | build-and-test | Met |
| U1:NFR8.4 | U1 reliability | dọn phiên lỗi không làm hỏng đăng nhập | đạt | BE-I | build-and-test | Met |
| U1:NFR8.5 | U1 reliability | seed nguyên tử, song song an toàn | đạt | BE-I | build-and-test | Met |
| U1:NFR8.6 | U1 reliability | lỗi hạ tầng trả 5xx không lộ chi tiết | đạt | BE-I, UI | build-and-test | Met |
| U1:NFR3.2 | U1 reliability | không phụ thuộc đĩa container | đạt | E2E | build-and-test | Met |
| U1:NFR9.3 | U1 scalability | tải một người dùng, không cần replica/cache | đạt | REV (kiểm qua test NFR9.2) | build-and-test | Met |
| U1:NFR9.4 | U1 scalability | dọn tối đa 100 phiên hết hạn mỗi lần tạo | đạt | BE-I | build-and-test | Met |
| U1:NFR9.5 | U1 scalability | hai đăng nhập đồng thời trong p95 | đạt | BE-I | build-and-test | Met |
| U1:NFR9.6 | U1 scalability | không thêm dịch vụ/cổng/container | đạt | VER (quy tắc Compose) | build-and-test | Met |
| U2:NFR1.10 | U2 security | khóa TOTP AES-256-GCM, khóa từ biến môi trường | đạt | BE-U, VER secret scan | build-and-test | Met |
| U2:NFR1.11 | U2 security | khóa thiếu/sai thì không khởi động | đạt | BE-I | build-and-test | Met |
| U2:NFR1.12 | U2 security | mã khôi phục HMAC-SHA256, vé băm SHA-256 | đạt | BE-U | build-and-test | Met |
| U2:NFR1.13 | U2 security | mã khôi phục 10 ký tự, mười mã khác nhau | đạt | BE-U | build-and-test | Met |
| U2:NFR1.14 | U2 security | TOTP đúng RFC 6238, so sánh thời gian cố định | đạt | BE-U (vector chuẩn) | build-and-test | Met |
| U2:NFR1.15 | U2 security | chống phát lại và song song | đạt | BE-I | build-and-test | Met |
| U2:NFR1.16 | U2 security | cookie `pf_pending` đủ cờ | đạt | BE-I | build-and-test | Met |
| U2:NFR1.17 | U2 security | mã sai/dùng rồi cùng `invalid_code`; vé hỏng `session_expired` | đạt | BE-I | build-and-test | Met |
| U2:NFR1.18 | U2 security | `2fa/*` kiểm CSRF, giới hạn thân, `no-store` | đạt | BE-I | build-and-test | Met |
| U2:NFR1.20 | U2 security | README ghi giữ `AdminAuth__Enabled` tắt đến khi U3 xong, cấm rollback U1 | README dòng 172, 220 | REV (`deploy/README.md`) | build-and-test | Met |
| U2:NFR2.2 | U2 security | không bí mật trong log; `reset-admin-2fa` một dòng | đạt | BE-I | build-and-test | Met |
| U2:NFR3.2 | U2 security | chạy trên API `read_only` | đạt | E2E | build-and-test | Met |
| U2:NFR5.5 | U2 security | test bảo mật API cho U2 | đạt | BE-I | build-and-test | Met |
| U2:NFR6.7 | U2 security | mật mã từ thư viện chuẩn, Base32/TOTP kiểm vector | đạt | BE-U, REV | build-and-test | Met |
| U2:NFR8.7 | U2 security | migration thêm ba bảng và một cột mặc định | đạt | BE-I (migration), REV | build-and-test | Met |
| U2:NFR2.3 | U2 observability | log bước 2 chỉ loại sự kiện + mã tương quan | đạt | BE-I | build-and-test | Met |
| U2:NFR2.4 | U2 observability | lỗi giải mã ghi lỗi hệ thống không lộ khóa | đạt | BE-I | build-and-test | Met |
| U2:NFR2.5 | U2 observability | `reset-admin-2fa` in một dòng cố định | đạt | BE-I | build-and-test | Met |
| U2:NFR2.6 | U2 observability | health check không đổi, không phụ thuộc khóa admin | đạt | SMK | build-and-test | Met |
| U2:NFR9.11 | U2 performance | `2fa/*` p95 ≤ 300 ms (≥ 50 lần gọi); `login` ≤ 500 ms | đạt | BE-I | build-and-test | Met |
| U2:NFR9.12 | U2 performance | `verify` không quá 6 câu SQL | đạt | BE-I (đếm câu lệnh) | build-and-test | Met |
| U2:NFR9.13 | U2 performance | dọn vé tối đa 100 hàng, ngoài giao dịch | đạt | BE-I | build-and-test | Met |
| U2:NFR9.14 | U2 performance | QR dựng ở trình duyệt, bundle trong ngân sách | 111,4 KB | VER bundle size, UI | build-and-test | Met |
| U2:NFR8.8 | U2 reliability | chuyển trạng thái là một giao dịch | đạt | BE-I | build-and-test | Met |
| U2:NFR8.9 | U2 reliability | dọn phiên U1 nuốt lỗi | đạt | BE-I | build-and-test | Met |
| U2:NFR8.10 | U2 reliability | khóa sai trả 500, không đánh dấu mã đã dùng | đạt | BE-I | build-and-test | Met |
| U2:NFR8.11 | U2 reliability | bỏ dở thiết lập không để lại trạng thái hỏng | đạt | BE-I | build-and-test | Met |
| U2:NFR8.12 | U2 reliability | `reset-admin-2fa` idempotent | đạt | BE-I | build-and-test | Met |
| U2:NFR8.13 | U2 reliability | khóa mã hóa ngoài sao lưu, README ghi rõ | README dòng 183 | REV (`deploy/README.md`) | build-and-test | Met |
| U2:NFR9.15 | U2 scalability | tối đa 1 TOTP, 10 mã khôi phục, 1 vé mỗi tài khoản | đạt | BE-I (ràng buộc duy nhất) | build-and-test | Met |
| U2:NFR9.16 | U2 scalability | không cần chỉ mục ngoài khóa duy nhất | đạt | REV (migration) | build-and-test | Met |
| U3:NFR1.21 | U3 security | N ≥ 20 lần sai song song cho đúng một lần khóa | đạt | BE-I | build-and-test | Met |
| U3:NFR1.22 | U3 security | tài khoản đang khóa không có phiên mới | đạt | BE-I (lặp song song) | build-and-test | Met |
| U3:NFR1.23 | U3 security | `423`/`401` không lộ email, số lần sai; `Retry-After` | đạt | BE-I | build-and-test | Met |
| U3:NFR1.24 | U3 security | tin `CF-Connecting-IP` chỉ từ proxy tin cậy | đạt | BE-U, SCR (luật Compose) | build-and-test | Met |
| U3:NFR1.25 | U3 security | giới hạn 10 request/phút/IP/endpoint, `429` trước băm | đạt | BE-I | build-and-test | Met |
| U3:NFR1.26 | U3 security | khóa trả 423 trước vé và băm; băm giả cho email lạ | đạt | BE-U | build-and-test | Met |
| U3:NFR1.27 | U3 security | SecurityEvent/log không chứa bí mật, IP, email | đạt | BE-I, VER secret scan | build-and-test | Met |
| U3:NFR1.28 | U3 security | cấu hình khóa/giới hạn có cận, sai thì không khởi động | đạt | BE-I | build-and-test | Met |
| U3:NFR3.3 | U3 security | không thêm nơi ghi cho container `read_only` | đạt | VER (quy tắc Compose), E2E | build-and-test | Met |
| U3:NFR5.7 | U3 security | E2E khóa sau 5 lần sai (mật khẩu, TOTP, mã khôi phục) | đạt | E2E | build-and-test | Met |
| U3:NFR2.8 | U3 observability | mỗi lần khóa một dòng log `account_locked` | đạt | BE-I | build-and-test | Met |
| U3:NFR2.9 | U3 observability | 423/429 xuất hiện trong dòng tóm tắt request | đạt | BE-I | build-and-test | Met |
| U3:NFR2.10 | U3 observability | seed/đặt lại 2FA ghi log loại và SecurityEvent | đạt | BE-I | build-and-test | Met |
| U3:NFR2.11 | U3 observability | cách tra lần khóa ghi trong `deploy/README.md` | README dòng 213–216 | REV | build-and-test | Met |
| U3:NFR9.18 | U3 performance | lần sai đúng một câu cập nhật có điều kiện | đạt | BE-I | build-and-test | Met |
| U3:NFR9.19 | U3 performance | đường khóa/429 không băm; 429 không chạm CSDL | đạt | BE-I | build-and-test | Met |
| U3:NFR9.20 | U3 performance | kiểm tần suất O(1) trong bộ nhớ, dọn xô nhàn rỗi | đạt | BE-U | build-and-test | Met |
| U3:NFR9.21 | U3 performance | số câu ghi tối đa theo endpoint | đạt | BE-I | build-and-test | Met |
| U3:NFR8.14 | U3 reliability | migration thêm cột/bảng, `Down` chạy được | đạt | BE-I | build-and-test | Met |
| U3:NFR8.15 | U3 reliability | khóa fail-closed khi lỗi CSDL | đạt | BE-I | build-and-test | Met |
| U3:NFR8.16 | U3 reliability | giao dịch khóa là một | đạt | BE-I | build-and-test | Met |
| U3:NFR8.17 | U3 reliability | không deadlock, thử lại đúng một lần | đạt | BE-I | build-and-test | Met |
| U3:NFR8.18 | U3 reliability | lần sai commit trước phản hồi, bỏ qua token hủy | đạt | BE-I | build-and-test | Met |
| U3:NFR8.19 | U3 reliability | khóa hết bằng so sánh thời gian, khởi động lại không mất khóa | đạt | BE-I | build-and-test | Met |
| U3:NFR8.20 | U3 reliability | README ghi không rollback về U2 khi đang bị tấn công | README dòng 220 | REV (`deploy/README.md`) | build-and-test | Met |
| U3:NFR9.22 | U3 scalability | một tài khoản, hai cột cố định, SecurityEvent tăng ít | đạt | REV (migration) | build-and-test | Met |
| U3:NFR9.23 | U3 scalability | khóa đúng khi nhiều bản API; giới hạn tần suất tính riêng | đạt | REV (ghi chú thiết kế) | build-and-test | Met |
| U4:NFR1.29 | U4 security | `login` chỉ đi tiếp khi `siteverify` thành công; lỗi là `403 turnstile_failed` | đạt | BE-U, BE-I | build-and-test | Met |
| U4:NFR1.30 | U4 security | thứ tự `login`; Turnstile từ chối không đổi bộ đếm | đạt | BE-I | build-and-test | Met |
| U4:NFR1.31 | U4 security | `siteverify` 5 giây, không thử lại, tối đa 20 đồng thời | đạt | BE-I | build-and-test | Met |
| U4:NFR1.32 | U4 security | khóa bí mật Turnstile chỉ từ biến môi trường, không lộ | đạt | BE-I, VER secret scan, SCR | build-and-test | Met |
| U4:NFR1.33 | U4 security | Production từ chối khởi động thiếu khóa Turnstile | đạt | BE-I | build-and-test | Met |
| U4:NFR1.34 | U4 security | CSP admin đúng chuỗi, hai tệp nginx cùng CSP | đạt | SCR, UI (`container-files.test.ts`), E2E | build-and-test | Met |
| U4:NFR1.35 | U4 security | `sessionStorage`/`localStorage` không chứa bí mật; không script nội tuyến | đạt | UI, E2E | build-and-test | Met |
| U4:NFR1.36 | U4 security | toast dịch theo mã lỗi; cấm `dangerouslySetInnerHTML` | đạt | UI, VER lint | build-and-test | Met |
| U4:NFR1.37 | U4 security | nhãn trợ năng, `aria-describedby`, token không vào log | đạt | UI, BE-I | build-and-test | Met |
| U4:NFR2.12 | U4 observability | lỗi Turnstile ghi log đúng mức, không bí mật | đạt | BE-U | build-and-test | Met |
| U4:NFR2.13 | U4 observability | `403 turnstile_failed` trong dòng tóm tắt request | đạt | BE-I | build-and-test | Met |
| U4:NFR2.14 | U4 observability | khung admin không thêm theo dõi phía trình duyệt | đạt | UI | build-and-test | Met |
| U4:NFR2.15 | U4 observability | cách tra Turnstile cấu hình sai ghi trong `deploy/README.md` | README dòng 224–227 | REV | build-and-test | Met |
| U4:NFR3.20 | U4 performance | bundle admin trong giới hạn, không nâng ngưỡng | 111,4 KB ≤ 250 KB | VER bundle size | build-and-test | Met |
| U4:NFR3.21 | U4 performance | script Turnstile nạp lúc chạy, chỉ ở L1 | đạt | UI | build-and-test | Met |
| U4:NFR3.22 | U4 performance | `siteverify` thêm tối đa 5 giây vào `login` | đạt | BE-I | build-and-test | Met |
| U4:NFR3.23 | U4 performance | kiểm nền tab đúng một lời gọi, không `setInterval` | đạt | UI | build-and-test | Met |
| U4:NFR3.24 | U4 performance | lớp `light`/`dark` đặt trước khi bundle chạy | đạt | E2E | build-and-test | Met |
| U4:NFR3.25 | U4 performance | Lighthouse Accessibility ≥ 95 cho trang đăng nhập admin | không đo | không có: phép đo admin bị bỏ theo quyết định của chủ dự án; chưa có stage sau nào sở hữu | chưa có (chủ dự án: sau khi hoàn thành admin page) | Unverified |
| U4:NFR8.21 | U4 reliability | không migration; rollback về U3 chỉ cần bỏ biến Turnstile | đạt | SCR, REV (README dòng 230) | build-and-test | Met |
| U4:NFR8.22 | U4 reliability | smoke thêm `login` token giả mong `403` khi đăng nhập admin bật | đạt | SCR (`smoke.test.mjs`), SMK | build-and-test | Met |
| U4:NFR8.23 | U4 reliability | Cloudflare sự cố không làm sập API | đạt | BE-I | build-and-test | Met |
| U4:NFR8.24 | U4 reliability | `session` lỗi tải đầu cho Alert + Thử lại | đạt | UI | build-and-test | Met |
| U4:NFR8.25 | U4 reliability | hết phiên xóa trạng thái, về L1 kèm toast | đạt | UI, E2E | build-and-test | Met |
| U4:NFR8.26 | U4 reliability | kiểm nền không gọi chồng, cách ≥ 30 giây | đạt | UI | build-and-test | Met |
| U4:NFR8.27 | U4 reliability | script bị chặn hiện Alert kèm nút tải lại | đạt | UI, E2E | build-and-test | Met |
| U4:NFR9.24 | U4 scalability | một người dùng, không thêm bảng/cột/tác vụ nền | đạt | REV (ghi chú thiết kế) | build-and-test | Met |
| U4:NFR9.25 | U4 scalability | giới hạn 20 lời gọi `siteverify` tính riêng từng bản API | đạt | REV (ghi chú thiết kế) | build-and-test | Met |

Tổng: 119 mục tiêu; 118 `Met`, 1 `Unverified` (`U4:NFR3.25`), 0 `Not Met`. Không còn `Pending`. Các mục tiêu độ phủ và ngưỡng toàn dự án (sàn 80%, sàn 90% cho đăng nhập, bundle) được kiểm ở mục "Độ phủ" của `test-results.md`: đều đạt.

## Đánh giá sẵn sàng

| Hạng mục | Kết quả |
|---|---|
| Build-ready | Có (`verify passed`, năm ảnh Docker dựng và qua Trivy) |
| Test-ready | Có, trừ mục tiêu `U4:NFR3.25` (chưa đo) |
| Deployment-ready | Chưa đánh giá ở stage này: thuộc CI Pipeline và các stage Operation sau |

## Known limitations

- **Bằng chứng ở mức bộ test:** mỗi hàng của ma trận dẫn tới bộ test được nêu trong cột "Check" của nguồn NFR và bộ test đó xanh; mình chưa dò từng mục tiêu xuống tên test riêng lẻ. Các hàng `REV` dựa trên review của Code Generation và đọc `deploy/README.md`, không phải trên test chạy.
- **Trình duyệt:** mọi khẳng định về hành vi trình duyệt dựa trên E2E chạy trong Chromium do Playwright điều khiển (trình duyệt thật). Test Vitest chạy trong jsdom, chỉ là bằng chứng tích hợp.
- `U4:NFR3.25` chưa đo: chủ dự án quyết định hoãn phép đo Lighthouse cho trang đăng nhập admin đến sau khi hoàn thành admin page; hiện không có stage sau trong kế hoạch sở hữu mục tiêu này.
- 9 ID chưa phủ trong bản ghi truy vết (xem `cross-unit-traceability.md`).
- Cập nhật `requirements.md` cho sự nới CSP (NFR1.34) dành cho "cuối Construction" theo nguồn NFR; chưa làm trong stage này.
