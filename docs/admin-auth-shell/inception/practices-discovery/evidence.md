# Evidence – Practices Discovery (chạy lại, brownfield, U4 admin-auth-shell)

Lead soạn một mình (không có support agent). Đây là bản nháp trước phỏng vấn.

## Đã kiểm tra

- Baseline: năm section của `aidlc/spaces/default/memory/team.md`; `project.md` (Mandated/Forbidden đã affirm, không lặp lại); `org.md`.
- Git (chỉ đọc): `git rev-parse HEAD` = 1a13922, `git branch -a`, `git log`. 44 commit, 17 merge commit; mọi Unit trước (`unit/deployment-pipeline`, `unit/seed-cv`, `unit/cv-projects`) được merge vào `main` bằng PR + merge commit; nhánh hiện tại `unit/u4-auth-admin-shell`.
- `.github/workflows/`: chỉ có `ci.yml`, `deploy.yml`, `rollback.yml`, `test.yml`; `.github/CODEOWNERS`, `.github/dependabot.yml`; `.gitattributes`.
- `scripts/verify.ps1` và `scripts/checks/*`; `deploy/`; `scripts/deploy/lib/remote.ps1`.
- Knowledge base RE: `code-quality-assessment.md` (đủ để xác nhận CI/test/coverage); các tệp khác chỉ dùng để đối chiếu ngữ cảnh.

## Drift giữa baseline và thực tế (đề xuất sửa, hiển thị rõ, chưa chốt)

1. **Way of Working – ghi chú "chưa phải git repository"**: SAI. Repo tồn tại, có remote `origin`, 17 PR đã merge vào `main`. Đã thay bằng một dòng nêu repo, `.gitattributes`, `CODEOWNERS` đã có.
2. **Way of Working – branch protection `ci.yml`**: baseline nói "bắt buộc check của `ci.yml`"; thực tế `ci.yml` ghi rõ `ci-gate` là check duy nhất mà branch protection yêu cầu. Đã ghi tên check. Chưa xác minh được cài đặt thật trên GitHub (chỉ suy từ comment trong `ci.yml` và CODEOWNERS).
3. **Commit scope**: lịch sử có `feat(content)`, `docs(operation)`, `fix:` không scope; scope không luôn là tên Unit. Đã nới thành "Unit hoặc vùng thay đổi". Cần người dùng xác nhận.
4. **Testing – `ci.yml`**: baseline nói "build + lint/format/typecheck"; thực tế còn có kiểm tra Compose, quét secret trên commit của PR và bộ lọc đường dẫn. Đã bổ sung. `ci.yml` không chạy test (theo thiết kế, ghi trong file).
5. **Testing – `verify.ps1`**: baseline liệt kê 5 bước; thực tế còn compose rules, secret scan, api contract, script tests, format, coverage floor, bundle size. Đã mở rộng danh sách.
6. **Testing – `test.yml`**: chạy tay (`workflow_dispatch`) hoặc `workflow_call`, gồm smoke; đã ghi.
7. **Deployment – Release Please, `codeql.yml`, `backup-check.yml`**: baseline nói như đang có; trong repo KHÔNG có workflow `codeql.yml`, `backup-check.yml` và không có cấu hình Release Please (chỉ xuất hiện trong tài liệu `docs/`). Đã đổi thành "dự định, chưa triển khai". Cần người dùng quyết định: giữ như kế hoạch, hay bỏ khỏi baseline.
8. **Deployment – "Lần deploy thật đầu tiên (Operation) là lúc chuyển route"**: đã xảy ra (production live từ 2026-12-08 theo trí nhớ dự án và lịch sử `docs(operation)`). Đã đổi sang thì quá khứ.
9. **Code Style**: bổ sung chi tiết xác nhận được (`Directory.Build.props`, ESLint 9 flat config, Dependabot có thêm `docker-compose`).

Các bullet khác của baseline (trunk-based, merge commit, AI không tự commit, `unit/<tên>`, skeleton U1, test-after, sàn 80%, E2E, một môi trường production, tag = SHA, SSH/ControlMaster/`SSH_KNOWN_HOSTS`, migration tương thích ngược, line ending) được xác nhận khớp thực tế hoặc không có bằng chứng ngược, nên giữ nguyên.

## Quyết định phỏng vấn

Phỏng vấn đã hoàn tất và được chủ dự án xác nhận (sáu câu, `practices-discovery-questions.md`). Lead đã áp dụng:

- **Q1 = A**: chấp nhận cả năm đề xuất sửa baseline (drift 1-5 và các mục liên quan) như đã soạn.
- **Q2 = A**: giữ Release Please, `codeql.yml`, `backup-check.yml` trong Deployment, đánh dấu rõ "dự định, chưa triển khai"; Dependabot ghi là đã có.
- **Q3 = B**: thêm một Mandated (cấp khóa mã hóa TOTP, khóa ký cookie, mật khẩu admin ban đầu qua biến môi trường) và một Forbidden (không ghi các bí mật đó dạng rõ vào repository, ảnh Docker, cơ sở dữ liệu).
- **Q4 = A**: thêm Forbidden: không ghi mật khẩu, mã TOTP, mã khôi phục, mã phiên, cookie vào log, audit hay Seq.
- **Q5 = A**: Testing Posture bổ sung E2E Playwright bắt buộc cho các luồng đăng nhập (mật khẩu, TOTP, mã khôi phục, khóa sau 5 lần sai) với seed TOTP cố định, cộng test bảo mật mức API (khóa tài khoản, giới hạn tốc độ, cờ cookie).
- **Q6 = B**: sàn 80% giữ nguyên cho toàn bộ backend và UI; nâng lên tối thiểu 90% cho các module đăng nhập; không được hạ để cho bước qua.

Các quy tắc mới không lặp lại quy tắc đã có trong `project.md` (bí mật trong GitHub Environments/`.env` đã có, nhưng chưa nói về khóa TOTP/cookie hay log).

## Điều chưa chắc chắn

- Cài đặt thật của branch protection trên GitHub và "Require review from Code Owners" (không kiểm tra được từ repo).
- Việc làm thật của Release Please/CodeQL/backup-check: có kế hoạch trong `docs/` nhưng chưa có mã.
- Chưa có bằng chứng thực hành cho auth: chưa có test, cấu hình secret hay logging cho phiên, cookie, TOTP.
