# Mục lục tài liệu

## Tài liệu nền

- [vision.md](vision.md), [technical-environment.md](technical-environment.md): đầu vào của AI-DLC.
- [01-guideline-ky-thuat.md](01-guideline-ky-thuat.md), [02-runbook-cloudflare-vps.md](02-runbook-cloudflare-vps.md), [03-quy-trinh-ai-dlc.md](03-quy-trinh-ai-dlc.md).

## Tài liệu đã duyệt theo giai đoạn

| Thư mục | Nội dung |
| --- | --- |
| [ideation/](ideation/) | Intent, nghiên cứu thị trường, khả thi, phạm vi, wireframe, bàn giao |
| [inception/](inception/) | Practices, yêu cầu, user story, mockup, domain design, Unit, hợp đồng, kế hoạch bolt |
| [construction/u1-skeleton/](construction/u1-skeleton/) | Functional design, NFR, hạ tầng, kế hoạch và tóm tắt code của U1 |
| [construction/u2-content-api/](construction/u2-content-api/) | Functional design, NFR, hạ tầng, kế hoạch và tóm tắt code của U2 |
| [construction/u3-public-site/](construction/u3-public-site/) | Functional design, NFR, hạ tầng, kế hoạch và tóm tắt code của U3 |
| [operation/deployment-pipeline/](operation/deployment-pipeline/) | Cấu hình CD, chiến lược triển khai và runbook rollback (workflow `test.yml`, `deploy.yml`, `rollback.yml`); bản gốc còn ở `aidlc/` vì các stage Operation sau còn đọc |
| [operation/environment-provisioning/](operation/environment-provisioning/) | Danh mục môi trường production và báo cáo kiểm chứng (nay đã provision, xem trạng thái ở dưới); bản gốc còn ở `aidlc/` |
| [operation/deployment-execution/](operation/deployment-execution/) | Nhật ký deploy, kết quả smoke test và báo cáo sức khỏe của lần deploy thật đầu tiên (08/12/2026); bản gốc còn ở `aidlc/` (kèm file câu hỏi) |
| [operation/trang-thai-trien-khai.md](operation/trang-thai-trien-khai.md) | **Trạng thái triển khai production hiện tại** (đã chạy ngày 08/12/2026), cấu hình đang chạy, việc còn lại, cách vận hành; điểm vào để làm tiếp |
| [operation/huong-dan-cai-dat-production.md](operation/huong-dan-cai-dat-production.md) | Quy trình cài VPS, Cloudflare và GitHub từng bước, đã sửa theo lần chạy thật |
| [public-site-redesign/](public-site-redesign/) | Công việc "làm lại giao diện public site kiểu Magic UI" (intent `261207-public-site-redesign`): tài liệu đã duyệt theo giai đoạn |
| [admin-auth-shell/](admin-auth-shell/) | Công việc "trang admin: đăng nhập, 2FA, khung quản trị" (intent `261209-admin-auth-shell`, U4): tài liệu đã duyệt theo giai đoạn (ideation, `inception/reverse-engineering/` kèm bản sao `codekb/`, `inception/practices-discovery/`, `inception/requirements-analysis/`, `inception/user-stories/`, `inception/refined-mockups/`, `inception/domain-design/`, `inception/units-generation/`, `inception/contract-design/`, `inception/delivery-planning/`, `construction/u1-password-login/` (`functional-design/`, `nfr-requirements/`, `nfr-design/`, `infrastructure-design/`, `code-generation/`: 21 tài liệu đã duyệt ở checkpoint skeleton của U1, là bản sao; bản gốc vẫn ở `aidlc/` cho tới khi Construction kết thúc), `u2-two-factor/` (cùng năm thư mục: 21 tài liệu đã duyệt ở checkpoint Unit của U2, là bản sao; bản gốc vẫn ở `aidlc/` cho tới khi Construction kết thúc), `u3-lockout-limits/` (cùng năm thư mục: 21 tài liệu đã duyệt ở checkpoint Unit của U3, là bản sao; bản gốc vẫn ở `aidlc/` cho tới khi Construction kết thúc), `u4-admin-shell/` (cùng năm thư mục: 21 tài liệu đã duyệt ở checkpoint Unit của U4, là bản sao; bản gốc vẫn ở `aidlc/` cho tới khi Construction kết thúc), `construction/build-and-test/` (5 tài liệu đã duyệt của Build and Test: hướng dẫn build, hướng dẫn test tích hợp, kết quả test, tóm tắt với bảng 119 mục tiêu, truy vết chéo giữa các Unit; là bản sao, bản gốc vẫn ở `aidlc/` vì CI Pipeline và Deployment Execution còn đọc), `verification/`); tài liệu Inception đã chuyển hẳn sang `docs/` (chỉ để lại `MOVED.md` trong `aidlc/`), trừ `requirements.md`, `stories.md`, `mockups.md`, `interaction-spec.md`, `team-practices.md`, `components.md`, `decisions.md`, `unit-of-work*.md`, `contract-summary.md` và `codekb/` còn bản gốc ở `aidlc/` vì các stage sau còn đọc; mỗi stage được duyệt sẽ thêm vào đây |

## Bản gốc và bản sao

Các đường dẫn viết dạng `inception/...` hoặc `construction/...` trong tài liệu tính từ thư mục `docs/`. File câu hỏi (`*-questions.md`), review, `memory.md` và `traceability.json` nằm trong `aidlc/spaces/default/intents/261202-portfolio-platform/`.

**Tài liệu chỉ có ở `docs/`** (đã chuyển đi, thư mục cũ có `MOVED.md`): toàn bộ `ideation/`, và trong `inception/`:

- `practices-discovery/`: cả ba file;
- `refined-mockups/`: cả bốn file;
- `delivery-planning/`: cả bốn file;
- `user-stories/personas.md`, `user-stories/user-stories-assessment.md`;
- `domain-design/decisions.md`.

**Bản sao** (bản gốc vẫn ở `aidlc/` vì AI-DLC đọc tại đó; chép ngày 04/12/2026):

- `inception/requirements-analysis/requirements.md`
- `inception/user-stories/stories.md`
- `inception/domain-design/components.md`
- `inception/units-generation/` (ba file)
- `inception/contract-design/contract-summary.md`
- toàn bộ `construction/u1-skeleton/` (ba tài liệu `code-generation/` chép lại sau khi U1 được duyệt lại ngày 04/12/2026)
- toàn bộ `construction/u2-content-api/` (chép ngày 05/12/2026, sau khi checkpoint U2 được duyệt)
- toàn bộ `construction/u3-public-site/` (chép ngày 06/12/2026, sau khi checkpoint U3 được duyệt)

Với các bản sao, khi hai bản khác nhau thì bản trong `aidlc/` là đúng. Đừng sửa bản sao; sau khi bản gốc đổi, chép lại.

## Quy tắc khi tài liệu được duyệt

Theo rule trong [project.md](../aidlc/spaces/default/memory/project.md): tài liệu được duyệt thì đưa sang `docs/` ngay (chuyển hẳn nếu AI-DLC không còn đọc nó tại `aidlc/`, nếu còn đọc thì sao chép và chép lại sau mỗi lần sửa được duyệt), rồi cập nhật mục lục này. Muốn xem tài liệu đã duyệt thì đọc ở `docs/`. `aidlc/` giữ trạng thái để làm tiếp.
