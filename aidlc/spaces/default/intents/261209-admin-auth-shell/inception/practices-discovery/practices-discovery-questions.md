# Practices Discovery – câu hỏi (chạy lại, trang admin U4)

Bối cảnh: đây là lần chạy lại. Các thực hành đã chốt nằm ở `aidlc/spaces/default/memory/team.md`; bản nháp ở `team-practices.md` mang toàn bộ phần còn đúng và đánh dấu những chỗ bằng chứng trong repo lệch với baseline (chi tiết ở `evidence.md`). Chỉ hỏi những gì bằng chứng không tự quyết được.

## Q1. [Quy trình] Các chỉnh sửa baseline do bằng chứng trong repo

Bản nháp đề xuất: (1) bỏ ghi chú "thư mục chưa phải git repository" (repo đã có remote và 17 PR merge vào `main`); (2) ghi tên check bắt buộc là `ci-gate` theo `ci.yml` (chưa xác minh được cài đặt thật trên GitHub); (3) nới commit scope từ "tên Unit" thành "Unit hoặc vùng thay đổi", vì lịch sử có `feat(content)`, `docs(operation)`; (4) bổ sung các kiểm tra thật của `ci.yml` (compose-rules, quét secret trên commit của PR, path filter, không chạy test) và của `verify.ps1` (api contract, script tests, format, coverage floor, bundle size, secret scan); (5) lần deploy thật đầu tiên và việc chuyển route apex đã xảy ra (production chạy từ 08/12/2026), đổi sang thì quá khứ.

- A. Đồng ý cả năm chỉnh sửa
- B. Đồng ý một phần (ghi rõ mục nào đổi hoặc bỏ ở mục Other)
- X. Other (please specify)

[Answer]: A. Đồng ý cả năm chỉnh sửa

## Q2. [Quy trình] Release Please, `codeql.yml`, `backup-check.yml`

Baseline ghi các mục này như thực hành đang chạy, nhưng không có trong repo (chỉ có trong tài liệu). Dependabot thì có thật (thêm cả `docker-compose`).

- A. Giữ trong baseline nhưng ghi rõ "dự định, chưa triển khai"
- B. Bỏ khỏi baseline cho tới khi thật sự triển khai
- X. Other (please specify)

[Answer]: A. Giữ trong baseline nhưng ghi rõ "dự định, chưa triển khai"

## Q3. [Bảo mật] Bí mật mới của phần đăng nhập

Phần đăng nhập cần bí mật mới (khóa mã hóa TOTP, khóa ký cookie hoặc key ring, mật khẩu admin ban đầu). Container API chạy chỉ đọc, chỉ ghi được `/tmp`. Quy tắc hiện có: bí mật nằm ở GitHub Environments hoặc `.env` quyền 600, không vào repo.

- A. Giữ quy tắc hiện có, không thêm quy tắc mới; cách lưu khóa sẽ chốt ở thiết kế
- B. Thêm quy tắc: ALWAYS cấp khóa mã hóa TOTP, khóa ký cookie và mật khẩu admin ban đầu qua biến môi trường như mọi bí mật khác; NEVER ghi chúng vào repo, ảnh Docker hay cơ sở dữ liệu ở dạng rõ
- X. Other (please specify)

[Answer]: B. Thêm quy tắc: ALWAYS cấp khóa mã hóa TOTP, khóa ký cookie và mật khẩu admin ban đầu qua biến môi trường như mọi bí mật khác; NEVER ghi chúng vào repo, ảnh Docker hay cơ sở dữ liệu ở dạng rõ

## Q4. [Bảo mật] Ghi log dữ liệu nhạy cảm

Mật khẩu, mã TOTP, mã khôi phục, mã phiên và cookie không được lọt vào log, audit hay Seq.

- A. Thêm quy tắc: NEVER ghi mật khẩu, mã TOTP, mã khôi phục, mã phiên hoặc cookie vào log, audit hay Seq
- B. Không thêm quy tắc; để thiết kế và review xử lý
- X. Other (please specify)

[Answer]: A. Thêm quy tắc: NEVER ghi mật khẩu, mã TOTP, mã khôi phục, mã phiên hoặc cookie vào log, audit hay Seq

## Q5. [Chất lượng] Loại test bắt buộc cho phần đăng nhập

Stack E2E hiện chạy trên Docker image thật, với tài khoản admin seed và `storageState`. Đăng nhập có TOTP cần cách tính mã trong test (secret seed cố định).

- A. Bắt buộc E2E Playwright cho luồng đăng nhập (mật khẩu, TOTP, mã khôi phục, khóa sau 5 lần sai) với secret TOTP seed cố định ở môi trường test, cộng test bảo mật (khóa, rate limit, cờ cookie) ở tầng API
- B. Chỉ test đơn vị và tích hợp ở U4; E2E đăng nhập làm sau
- X. Other (please specify)

[Answer]: A. Bắt buộc E2E Playwright cho luồng đăng nhập (mật khẩu, TOTP, mã khôi phục, khóa sau 5 lần sai) với secret TOTP seed cố định ở môi trường test, cộng test bảo mật (khóa, rate limit, cờ cookie) ở tầng API

## Q6. [Chất lượng] Sàn coverage cho mã đăng nhập mới

Baseline: tối thiểu 80% line coverage cho toàn bộ backend và UI, không được hạ.

- A. Giữ nguyên 80% cho mã mới
- B. Tối thiểu 90% cho các module đăng nhập (tài khoản, TOTP, mã khôi phục, khóa, phiên), 80% cho phần còn lại
- X. Other (please specify)

[Answer]: B. Tối thiểu 90% cho các module đăng nhập (tài khoản, TOTP, mã khôi phục, khóa, phiên), 80% cho phần còn lại

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
