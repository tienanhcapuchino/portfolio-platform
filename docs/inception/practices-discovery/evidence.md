# Bằng chứng – Practices Discovery

> Lead: `aidlc-pipeline-deploy-agent`, làm việc một mình (không có support agent, không có file đóng góp).
> Tích hợp sau phỏng vấn chủ dự án Q1–Q10 (`practices-discovery-questions.md`, xác nhận tổng hợp: "Looks correct").

## 1. Bối cảnh

- Loại dự án: **Greenfield** (`aidlc-state.md`: Project Type Greenfield, Scope `feature`, Depth Standard, Test Strategy Standard).
- Thư mục dự án **chưa phải git repository**: không có lịch sử commit, cấu hình CI hay code để quan sát. Bản nháp dựa hoàn toàn vào tài liệu chủ dự án và mặc định org.md; phỏng vấn đã chốt từng mục.
- `aidlc/spaces/default/memory/team.md` và `project.md`: mọi section đều trống → lần chạy đầu, không có baseline đã xác nhận.
- Scope `feature` khai báo `skeleton: on` (`.claude/scopes/aidlc-feature.md`).

## 2. Nguồn đã đọc

| Nguồn | Nội dung dùng |
| --- | --- |
| `aidlc/spaces/default/memory/org.md` (5 section) | Gợi ý mặc định: trunk-based + squash vào `main`; walking skeleton theo scope; test-after + sàn 80% line coverage và test trong CI trước merge cho `feature`; deploy-on-merge lên staging; theo linter/formatter của dự án |
| `CLAUDE.md` (gốc dự án) | Windows + PowerShell 7, `.ps1`; `.sh`/Dockerfile LF; không AWS; không publish port; không commit secret; AI không tự commit/push; mọi thay đổi qua `verify.ps1`; VPS dùng chung với Odoo `odoo-school` và site `tienanh2709.id.vn` |
| `docs/03-quy-trinh-ai-dlc.md` mục 2, 4, 5, 6, 8 | `.gitattributes`; trunk-based + PR vào `main`, Conventional Commits, `ci.yml` tự động, `test.yml`/`deploy.yml` chạy tay, C# chuẩn, ESLint + Prettier; U1 walking skeleton; unit-major tuần tự; nội dung `verify.ps1`; nhánh `unit/<tên>`, PR sau checkpoint; commit `aidlc/` cùng code; không bật `AIDLC_SKIP_HUMAN_PRESENCE_GUARD` |
| `docs/01-guideline-ky-thuat.md` mục 5.1 | Các tầng test UI, "không chạy theo coverage 100%", E2E trên image deploy, seed cố định |
| `docs/01-guideline-ky-thuat.md` mục 7 | snake_case, Guid v7, soft delete |
| `docs/01-guideline-ky-thuat.md` mục 9 | Secrets ở GitHub Environments + `.env` 600; Dependabot; CodeQL hằng tuần; Trivy |
| `docs/01-guideline-ky-thuat.md` mục 12 | `ci.yml` trên PR, `test.yml`/`deploy.yml`/`rollback.yml` chạy tay, deploy theo SHA, rollback = deploy lại SHA cũ, branch protection, Conventional Commits, Release Please, Dependabot, pin action theo SHA, không `ssh-keyscan` |
| `docs/technical-environment.md` | Stack đã chốt, VPS duy nhất, hạ tầng chỉ Compose/Tunnel/Actions, verification command |
| `ideation/approval-handoff/decision-log.md` | D-06 (portfolio thay site cũ trên `tienanh2709.id.vn`), D-09 (repo private), D-18 (9 Unit / 5 bolt), D-19 (một người) |
| `.claude/knowledge/aidlc-pipeline-deploy-agent/branching-strategies.md` | Ánh xạ chiến lược nhánh; tên nhánh worktree `bolt-<id8>_<slug>` |
| `inception/practices-discovery/practices-discovery-questions.md` | Câu trả lời đã xác nhận Q1–Q10 |

## 3. Suy luận (từ bản nháp, đã được phỏng vấn xác nhận hoặc điều chỉnh)

- **Way of Working**: trunk-based có PR, nhánh ngắn theo Unit. Integration branch: `main`.
- **Walking Skeleton**: U1 là skeleton, khớp `skeleton: on` của scope `feature`.
- **Testing Posture**: không có dấu hiệu TDD/BDD; `verify.ps1` chạy test sau build → test-after (Q4 xác nhận).
- **Deployment**: một production, deploy chạy tay có duyệt môi trường, rollback theo SHA (Q7 xác nhận).
- **Code Style**: `.editorconfig` + `dotnet format` + `-warnaserror` (C#), ESLint + Prettier (TS), chặn PR (Q8 xác nhận).
- **Quy tắc cứng**: chỉ lấy ràng buộc chủ dự án viết rõ (CLAUDE.md, technical-environment, mục 8 của quy trình, mục 9 guideline) cộng quyết định Q9/Q10. Các khuyến nghị (Release Please, pin SHA, không `ssh-keyscan`) để ở `team-practices.md`, không nâng thành quy tắc cứng.

## 4. Quyết định phỏng vấn

| Câu | Lựa chọn (nguyên văn) | Ghi vào |
| --- | --- | --- |
| Q1 Nhánh và merge | "B. Như A nhưng merge PR kiểu merge commit (giữ lịch sử từng commit)" (A = "Bạn tự tạo nhánh `unit/<tên>` và mở PR vào `main`; AI chỉ sửa file trong working tree") | Way of Working |
| Q2 Định dạng commit | "A. Conventional Commits, scope là Unit (ví dụ `feat(u1-skeleton): ...`), để sau này dùng Release Please" | Way of Working, Code Style |
| Q3 Lát cắt mỏng trước | "B. Có; U1 xong khi `verify.ps1` xanh và chạy `docker compose` cục bộ được; deploy thật làm ở Operation" | Walking Skeleton |
| Q4 Viết test khi nào | "A. Viết code xong mới viết test cho từng lớp (test-after) – mặc định của framework" | Testing Posture (`test-after`) |
| Q5 Ngưỡng độ phủ | "B. 80% line coverage cho toàn bộ backend và UI" | Testing Posture |
| Q6 Test trước merge | "A. `verify.ps1` (có `dotnet test` và `pnpm test`) phải xanh trước khi duyệt; chạy `test.yml` trước khi merge PR của mỗi Unit" | Testing Posture |
| Q7 Môi trường và deploy | "A. Chỉ production; `deploy.yml` chạy tay qua GitHub Environment `production`; tag image theo SHA; smoke test lỗi thì rollback; migration phải tương thích ngược" | Deployment |
| Q8 Định dạng và lint | "A. C#: `.editorconfig` + `dotnet format` + build `-warnaserror`; TS: ESLint + Prettier; lint/format chạy trong `ci.yml` và chặn PR" | Code Style |
| Q9 Quy tắc site `tienanh2709.id.vn` | "A. NEVER ảnh hưởng Odoo `odoo-school`; site cũ trên apex được thay bằng portfolio khi chuyển route Tunnel ở bolt đầu" | `discovered-rules.md` |
| Q10 Thời điểm chuyển apex | "A. Giữ checkpoint U1 cục bộ; chuyển apex sang portfolio ở lần deploy thật đầu tiên (Operation), không phải bolt đầu" | Walking Skeleton, Deployment, `discovered-rules.md` |

- Q9 và Q10 được đọc cùng nhau: Q9 chốt nội dung quy tắc (không ảnh hưởng Odoo; site cũ trên apex được thay bằng portfolio khi chuyển route Tunnel), còn Q10 – trả lời sau – chốt thời điểm chuyển route là lần deploy thật đầu tiên trong Operation, thay cho cụm "ở bolt đầu" của Q9. Quy tắc cũ "không ảnh hưởng site `tienanh2709.id.vn`" trong `CLAUDE.md` không được giữ làm quy tắc cứng.

## 5. Cách giải quyết mâu thuẫn giữa org.md và chủ dự án

| # | Chủ đề | org.md | Chủ dự án | Kết quả |
| --- | --- | --- | --- | --- |
| C1 | Deployment | Deploy-on-merge lên staging; production duyệt tay | Không staging; `deploy.yml` chạy tay lên một production | Theo chủ dự án (Q7 = A): chỉ production, deploy chạy tay qua Environment `production` |
| C2 | Độ phủ test | Sàn 80% line coverage cho `feature` | "Không chạy theo coverage 100%" | Sàn 80% line coverage cho toàn bộ backend và UI (Q5 = B), chặt hơn đề xuất nháp; không được hạ ở Build and Test |
| C3 | Test trong CI trước merge | Bắt buộc cho `feature` | `ci.yml` chỉ build/lint; test chạy tay | `verify.ps1` xanh trước khi duyệt + chạy `test.yml` (xanh) trước khi merge PR mỗi Unit (Q6 = A); `ci.yml` = build + lint/format/typecheck, chặn PR. Yêu cầu "CI trước merge" của org.md được đáp ứng bằng `test.yml` chạy trên GitHub Actions trước merge, thay vì tự động trên PR |
| C4 | Ai tạo commit merge | AI-DLC squash-merge worktree Bolt vào `main` | AI không tự commit/push | Chủ dự án tự tạo nhánh `unit/<tên>`, mở PR và merge; AI chỉ sửa working tree (Q1) |
| C5 | Kiểu merge / tên commit | Squash, commit đặt theo slug Bolt | Conventional Commits + Release Please | Merge commit, không squash (Q1 = B); Conventional Commits với scope là Unit (Q2 = A) |
| C6 | Tên nhánh | `bolt-<id8>_<slug>` | `unit/<tên>` | `unit/<tên>` (Q1) |

## 6. Mâu thuẫn trong tài liệu chủ dự án đã được chốt

- **A1 – Site `tienanh2709.id.vn`**: `CLAUDE.md` nói không ảnh hưởng site; D-06 nói portfolio thay site đó. Chốt theo Q9 + Q10: chỉ Odoo `odoo-school` là bất khả xâm phạm; apex được chuyển sang portfolio ở lần deploy thật đầu tiên (Operation).
- **A2 – Kiểm chứng skeleton**: chốt theo Q3 + Q10: checkpoint U1 = `verify.ps1` xanh + `docker compose` chạy cục bộ; deploy thật ở Operation.
- **A3 – Squash hay merge commit**: merge commit (Q1).
- **A4 – Quy ước C#**: `.editorconfig` + `dotnet format` + `-warnaserror` (Q8).
- **A5 – Migration tương thích ngược**: bắt buộc (Q7).

## 7. Điều còn chưa chắc chắn

- **Intent backlog / D-06 lệch với Q10**: `intent-backlog` và D-06 ở Ideation ghi kết quả U1 là "site chạy trên `tienanh2709.id.vn` qua Tunnel" từ bolt đầu. Theo Q10, điều này dời sang lần deploy thật đầu tiên ở Operation; các stage sau (Requirements, Units Generation, Delivery Planning) cần cập nhật kết quả mong đợi của U1/bolt 1 cho khớp.
- **Lệnh kiểm chứng skeleton**: `verify.ps1` theo mô tả hiện tại chỉ build/test/lint, không tự chạy `docker compose up` và kiểm tra `/health`. Checkpoint U1 cần cả hai; Delivery Planning (chọn Construction Verification Command) nên chốt là mở rộng `verify.ps1` hay thêm bước/ script riêng cho Compose cục bộ.
- **Sàn 80% cho UI**: guideline mục 5.1 ghi "không chạy theo coverage 100%"; sàn 80% cho UI (web template tĩnh, admin) đã được chủ dự án chọn, nhưng cách đo (Vitest coverage, loại trừ file sinh tự động như client OpenAPI) chưa được định nghĩa — cần chốt ở Build and Test/Code Generation, không được hạ ngưỡng.
- **Repo chưa khởi tạo**: chưa có git, branch protection, GitHub Environment `production`; các thực hành trên là cam kết, chưa quan sát được.

## 8. Độ tin cậy

- Cao: toàn bộ năm section và quy tắc cứng — đều được chủ dự án xác nhận trực tiếp qua Q1–Q10.
- Trung bình: chi tiết vận hành lấy từ guideline (thứ tự bước trong `deploy.yml`, công cụ test) — viết rõ trong tài liệu nhưng chưa được hỏi riêng.
