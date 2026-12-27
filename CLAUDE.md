# CLAUDE.md – portfolio-platform

Dự án portfolio cá nhân cho Senior Backend Dev. Một người làm (chủ dự án), Claude Code hỗ trợ theo quy trình gọn ở `docs/workflow.md`.

## Đọc trước khi làm
1. `docs/technical-environment.md`: ràng buộc và stack đã chốt (KHÔNG dùng AWS).
2. `docs/01-guideline-ky-thuat.md`: kiến trúc, API, DB, Docker, CI/CD, bảo mật.
3. `docs/roadmap.md`: các Unit, thứ tự, trạng thái.
4. `docs/adr/`: quyết định kiến trúc đã chốt; không hỏi lại điều đã có ADR.
5. `docs/operation/README.md`: tổng quan triển khai; runbook VPS và Cloudflare nằm ở repo private `portfolio-runbook`.

## Quy trình (chi tiết: `docs/workflow.md`)
Chọn cỡ việc trước khi làm, và nói cỡ đã chọn trong câu trả lời đầu tiên:
- **S** (sửa lỗi, chỉnh nhỏ trong một khu vực): nêu kế hoạch vài dòng trong chat, sửa, ghi lệnh test cần chạy, thêm một dòng CHANGELOG. Không tạo file việc.
- **M** (một tính năng trong một Unit): `/plan` → chủ dự án duyệt → `/build` → chủ dự án chạy kiểm chứng → commit, PR → `/ship`.
- **L** (khu vực mới, nhiều Unit, đổi kiến trúc): như M, nhưng duyệt Mục tiêu và Thiết kế trước khi chia task; có ADR; cập nhật `docs/roadmap.md`.

Gate bắt buộc:
- Không viết code cho việc M/L khi kế hoạch trong `docs/work/` chưa được chủ dự án duyệt.
- Việc đụng xác thực hoặc phân quyền, migration cơ sở dữ liệu, secret, hoặc hạ tầng (Dockerfile, Compose, `.github/workflows/`, Cloudflare) phải chạy `/review` trước khi giao; ghi kết quả review vào file việc.
- Quyết định kiến trúc mới: viết `docs/adr/NNNN-<slug>.md` theo số tiếp theo trong `docs/adr/README.md` và thêm một dòng vào log đó, trong cùng PR.

## Kiểm chứng: ba tầng
Mục tiêu: chủ dự án chỉ chạy bộ đầy đủ một lần cho mỗi lượt giao, và lần đó xanh. Mọi lỗi tìm được bằng lệnh nhanh thì Claude tự tìm.

**Tầng 1, Claude tự chạy, bắt buộc trước khi giao (thường dưới 3 phút):** `pwsh scripts/quick.ps1`. Lệnh chỉ kiểm file đổi so với `main`: prettier, eslint, typecheck của package đổi và package dùng nó, vitest `related`, `dotnet build`, `dotnet format` trên file `.cs` đổi, unit test .NET. Đọc kết quả ở `.verify-tmp/quick/summary.md`. Chỉ được giao (báo xong, ghi "Cần bạn chạy") khi quick xanh, và dán bảng tóm tắt của nó vào câu trả lời.
- Trong vòng sửa một lỗi: `pwsh scripts/quick.ps1 -Uncommitted` (chỉ phần chưa commit, vài giây).
- Đụng DB, migration hay API: thêm `-Integration '<bộ lọc>'`, ví dụ `-Integration 'FullyQualifiedName~Branding'` (cần Docker). Không chạy integration test không có bộ lọc.

**Tầng 2, Claude tự chạy khi sửa đúng một lỗi đã biết:** chạy lại đúng cái đỏ, không chạy cả bộ.
- vitest một file: `pnpm --dir apps/web exec vitest run <file>` (tương tự `apps/admin`, `packages/*`).
- .NET: `dotnet test tests/Portfolio.UnitTests --filter <tên>`; integration như trên, luôn có `--filter`.
- Ảnh giao diện public (ADR-0046): `tests/e2e/specs/web-visual.spec.ts`, chạy qua `e2e.ps1` ở tầng 3. Ảnh khác vì đổi design có chủ ý thì chủ dự án xem và đồng ý rồi mới cập nhật bằng `-UpdateSnapshots`.
- Quy trình sửa lỗi: thấy test đỏ ở máy mình trước, sửa code, thấy nó xanh, rồi chạy tầng 1. Không giao một bản sửa mà chưa tự thấy xanh.

**Tầng 3, chủ dự án chạy, một lần mỗi lượt giao:** `pwsh scripts/verify.ps1`, `pwsh scripts/e2e.ps1` (hoặc đúng spec liên quan: `-Spec <file> -Isolated` chạy riêng spec đó không kéo cả chuỗi phụ thuộc; `-LastFailed`; `-NoBuild` khi chỉ đổi spec), `pwsh scripts/lighthouse.ps1` nếu đổi giao diện public. Claude không chạy các lệnh này, dưới bất kỳ dạng nào, và không chạy `pnpm run test:coverage`, Playwright e2e, hay `gh workflow run`.
- Verify không dừng ở lỗi đầu: một lần chạy cho thấy mọi bước đỏ. Kết quả ở `.verify-tmp/verify/summary.md` (kèm log đầy đủ từng bước đỏ), e2e ở `test-results/e2e/summary.md`. Khi chủ dự án báo đỏ, Claude **tự đọc các file này**, không xin dán log.
- Sửa **mọi** lỗi trong summary trong một lượt (mỗi lỗi qua tầng 2), chạy lại tầng 1, rồi mới đưa lệnh chạy lại ngắn nhất: `verify.ps1 -Only '<các bước đỏ>'` (dòng cuối của summary đã ghi sẵn), `e2e.ps1 -Spec <file đỏ> -Isolated` (spec admin chạy lại riêng: 1 spec setup rồi đúng spec đó, thay vì cả chuỗi khoảng 133 test), `e2e.ps1 -LastFailed` khi đỏ nhiều file.
- Sau khi chủ dự án push, Claude đọc CI bằng `gh pr checks` và `gh run view <id> --log-failed`, không chờ chủ dự án dán.

Luôn đúng:
- Không nói "đã xanh", "đã qua test" cho tầng 3 khi chưa có summary hay kết quả chủ dự án gửi. Với tầng 1 và 2, chỉ nói xanh khi vừa chạy và dán số liệu.
- Không sửa test, nới ngưỡng, thêm ngoại lệ hay `skip` để cho qua. Test sai thì nói vì sao, chờ chủ dự án đồng ý rồi mới sửa test.
- Sau khi sửa code mà test cũ nói về nó, chạy lại test đó (tầng 2) trước khi commit.

## Quy tắc
- Máy dev Windows: lệnh ví dụ dùng PowerShell 7; script dùng chung viết `.ps1` (pwsh); `.sh` và Dockerfile luôn LF.
- Hạ tầng = Docker Compose + Cloudflare Tunnel/Access + GitHub Actions; secret trong GitHub Environments hoặc `.env` quyền 600.
- Khi chủ dự án sửa cách làm của Claude theo cách lâu dài, đề xuất một dòng thêm vào mục Luật dưới đây; chỉ thêm khi họ đồng ý.

### NEVER
- Đề xuất hoặc dùng dịch vụ AWS (S3, RDS, Lambda, CloudFormation, CDK, SSM…).
- Publish port trong Docker Compose (Docker bỏ qua UFW).
- Commit secret vào repository.
- Tự commit hoặc push: chỉ làm khi chủ dự án yêu cầu trong phiên (lệnh luôn hỏi xác nhận), và commit đó có dòng `Co-Authored-By`.
- Để portfolio hoặc bất kỳ thao tác nào trên VPS ảnh hưởng tới Odoo `odoo-school` hay các service khác cùng chạy trên VPS.
- Ghi khóa mã hóa TOTP, khóa ký cookie hoặc mật khẩu admin ban đầu vào repository, ảnh Docker hay cơ sở dữ liệu ở dạng rõ.
- Ghi mật khẩu, mã TOTP, mã khôi phục, mã phiên hoặc cookie vào log, audit hay Seq.

### ALWAYS
- Viết script dùng chung bằng PowerShell 7 (`.ps1`, chạy bằng `pwsh`).
- Giữ file `.sh` và Dockerfile ở line ending LF.
- Triển khai hạ tầng dưới dạng service trong Docker Compose, route Cloudflare Tunnel/Access hoặc workflow GitHub Actions.
- Cấp khóa mã hóa TOTP, khóa ký cookie và mật khẩu admin ban đầu qua biến môi trường như mọi bí mật khác.
- Sửa OpenAPI trong `contracts/` cùng PR khi đổi API.
- Sau deploy, cập nhật mọi tài liệu đang dùng ở repo này và `portfolio-runbook` cho khớp code, không chỉ trạng thái triển khai.
