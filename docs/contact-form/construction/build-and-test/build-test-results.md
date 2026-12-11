# Build and Test Results – U8 (261211-contact-form)

## Nguồn bằng chứng

Mã nguồn không đổi giữa các lượt dưới đây và thời điểm ghi tài liệu (một tệp chỉ bị chạm mốc thời gian, nội dung trùng bản đã review).

| Lượt | Thời điểm (giờ máy) | Kết quả |
|---|---|---|
| `pwsh -File scripts/verify.ps1` (lượt chốt `u3-contact-page`) | 2026-12-11 21:24–21:30 | `verify passed`, mã thoát 0 |
| `scripts/e2e.ps1` trên PostgreSQL tạm | 2026-12-11, trước lượt chốt | 126/126 qua, mã thoát 0 (Chromium, Playwright) |
| `scripts/verify.ps1` chạy lại cho bước này, từ PowerShell | 2026-12-11, sau 21:33 | **Đỏ** ở `scripts/tests/deployment-pipeline.tests.ps1`: `bash` trỏ sang WSL, không có `/bin/bash`. Các bước sau test script không chạy |

Lượt đỏ là lỗi môi trường của cách chạy (người review gặp đúng lỗi này và qua khi chạy từ Git Bash). Lượt chạy lại từ Git Bash bị hook của AI-DLC chặn nên chưa thực hiện.

## Số liệu

- Test backend: 561/561 đơn vị, 404/404 tích hợp. UI: web 540/540, admin 234/234, design-tokens 58/58 (số lượng lấy từ lượt của builder và người review trên cùng mã backend và web).
- Độ phủ dòng (lượt chốt): backend 94,97% (6094/6417); đăng nhập admin 94,91% (1959/2064); web 98,14% (1056/1076); admin 96,61% (1027/1063).
- Bundle (lượt chốt): `/[locale]/contact` 142,7 KB, 9 trang trong 150 KB; admin 116,4 KB trong 250 KB.
- Quét secret: không phát hiện.

Các lệnh test riêng theo từng unit không chạy riêng ở bước này: chúng là tập con của bộ test trong `verify.ps1`.

## Test chập chờn đã thấy

- `ContentApiTests.A_database_that_is_down_answers_500_and_logs_only_the_type_and_the_sqlstate`.
- `SeedSampleTests.Existing_records_are_never_overwritten...`.

Cả hai không thuộc mã trang liên hệ, chạy lại thì qua, chưa rõ nguyên nhân.
