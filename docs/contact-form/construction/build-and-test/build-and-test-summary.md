# Build and Test Summary – U8 (261211-contact-form)

Nguồn: code-generation-plan, unit-test-instructions và code-summary của `u1-contact-api`, `u2-admin-inbox`, `u3-contact-page`. Kết quả chi tiết ở `build-test-results.md`; cách chạy ở `build-instructions.md` và `integration-test-instructions.md`.

## Trạng thái

Build và test đạt: lượt `verify.ps1` chốt u3, E2E 126/126, và workflow `test.yml` trên CI (lượt 48806385488, commit `59308c1`, thành công, gồm verify, Trivy, E2E, Lighthouse, smoke). Đã merge (PR 27) và deploy ngày 11/12/2026 (lượt 48811490554, SHA `4d1f0d3`); chủ site đã kiểm trên production. Chủ dự án đã duyệt bước này ngày 11/12/2026.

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
| T-LH | u3 NFR5.1, NFR4.1; team.md | Lighthouse ≥ 95 | Bước Lighthouse trên CI đạt | `test.yml` lượt 48806385488 | build-and-test | Met |
| T-CI | Testing Contract | test chạy trong CI trước khi merge | `test.yml` xanh trước khi merge PR 27 | lượt 48806385488 | ci-pipeline | Met |

## Còn mở

- Kiểm tra độ phủ yêu cầu chéo unit (`cross-unit-traceability.md`) chưa làm.
- Nội dung `/privacy` chưa được xác nhận có nói về tin nhắn liên hệ.
