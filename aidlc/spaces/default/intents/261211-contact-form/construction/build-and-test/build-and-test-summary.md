# Build and Test Summary – U8 (261211-contact-form)

Nguồn: code-generation-plan, unit-test-instructions và code-summary của `u1-contact-api`, `u2-admin-inbox`, `u3-contact-page`. Kết quả chi tiết ở `build-test-results.md`; cách chạy ở `build-instructions.md` và `integration-test-instructions.md`.

## Trạng thái

Build và test đạt trên mã hiện tại theo lượt `verify.ps1` chốt u3 và E2E 126/126. Chưa sẵn sàng đánh dấu hoàn tất bước: Lighthouse chưa có bằng chứng lưu lại.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T-COV | Testing Contract, team.md | Độ phủ dòng ≥ 80%; đăng nhập ≥ 90% | 94,97% / 98,14% / 96,61%; đăng nhập 94,91% | lượt chốt verify | build-and-test | Met |
| T-BUNDLE | u2 NFR5.1, u3 NFR5.2 | admin ≤ 250 KB; trang web ≤ 150 KB | 116,4 KB; tối đa 142,7 KB | lượt chốt verify | build-and-test | Met |
| T-U1-SEC | u1 NFR1.1–1.7, 2.1–2.4, 9.1 | test theo từng yêu cầu đạt | đạt | test backend trong verify | build-and-test | Met |
| T-U1-PERF | u1 NFR5.1–5.7 | p95 < 200 ms; chịu tải 200 yêu cầu/giây | đạt (`ContactPerformanceTests`, `ContactLoadTests`) | test tích hợp trong verify | build-and-test | Met |
| T-U1-REL | u1 NFR7.1, 10.1–10.6 | migration chỉ thêm; lỗi không làm API dừng | đạt | test backend, kiểm tra Compose | build-and-test | Met |
| T-U2 | u2 NFR1.1–1.9, 5.2–5.3, 7.1, 10.1–10.5 | test đạt; p95 < 500 ms với 10 000 tin | đạt (p95 khoảng 3 ms theo code-summary u2) | test backend, Vitest, E2E | build-and-test | Met |
| T-U3-SEC | u3 NFR1.1–1.3, 3.1–3.3, 9.1 | không rò dữ liệu, CSP đúng, không cookie lạ | đạt | Vitest, E2E (Chromium) | build-and-test | Met |
| T-U3-A11Y | u3 NFR4.1 (axe), NFR4.2 | không lỗi axe nghiêm trọng; gửi được bằng bàn phím | đạt | E2E (Chromium) | build-and-test | Met |
| T-U3-LOAD | u3 NFR5.3, 5.4 | không gọi Cloudflare trước khi gõ; không xê dịch | đạt | Vitest, E2E (Chromium) | build-and-test | Met |
| T-U3-COVNEW | u3 NFR6.1, 6.2 | web mới ≥ 80%; E2E các luồng | web 98,14% toàn bộ; E2E đạt | verify, E2E | build-and-test | Met |
| T-LH | u3 NFR5.1, NFR4.1; team.md | Lighthouse ≥ 95 | Chưa đo lại ở bước này. Builder báo qua cả 7 trang, `/contact` 96, `/vi/contact` 99 (Performance) | không lưu output | build-and-test | Unverified |
| T-CI | Testing Contract | test chạy trong CI trước khi merge | – | CI Pipeline, bước sau trong kế hoạch | ci-pipeline | N/A |

## Còn mở

- Đo lại Lighthouse để có bằng chứng.
- Chưa chạy `test.yml` (Trivy, smoke), chưa thử khóa Turnstile thật, ảnh chuẩn E2E tạo trên máy dev.
- Kiểm tra độ phủ yêu cầu chéo unit (`cross-unit-traceability.md`) chưa làm.
- Trước khi bật `FEATURE_CONTACT` ở production: kiểm nội dung `/privacy`, đặt `CONTACT_TURNSTILE_HOSTNAME`.
- `code-summary.md` của u3 còn ghi E2E đỏ và máy không có `deploy/.env`; cả hai không còn đúng.
