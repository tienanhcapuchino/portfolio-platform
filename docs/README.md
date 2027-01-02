# Mục lục tài liệu

Cập nhật 02/01/2027. Quy trình làm việc: [workflow.md](workflow.md) (tiếng Anh, cho người đọc ngoài) và [workflow.vi.md](workflow.vi.md). Thứ tự và trạng thái các Unit: [roadmap.md](roadmap.md). Mỗi tính năng từ 21/12/2026 có một file việc trong [work/](work/).

Các thư mục theo giai đoạn và theo intent bên dưới là tài liệu đã duyệt của giai đoạn dùng AI-DLC đầy đủ (02–19/12/2026). Bản ghi gốc (`aidlc/`: câu hỏi, review, audit) đã lưu ở tag git `aidlc-archive-2026-12`.

## Tài liệu nền

Tài liệu đang dùng, sửa theo code: [01-guideline-ky-thuat.md](01-guideline-ky-thuat.md), [technical-environment.md](technical-environment.md), [operation/README.md](operation/README.md), [../deploy/README.md](../deploy/README.md), [roadmap.md](roadmap.md). Các thư mục theo giai đoạn và intent là bản lưu, không cập nhật.

- [vision.md](vision.md), [technical-environment.md](technical-environment.md): đầu vào của AI-DLC.
- [hotfix-portfolio-review/README.md](hotfix-portfolio-review/README.md) (đợt sửa theo review 19/12/2026, làm ngoài AI-DLC), [adr/README.md](adr/README.md) (log ADR chung, tiếng Anh), [01-guideline-ky-thuat.md](01-guideline-ky-thuat.md), [03-quy-trinh-ai-dlc.md](03-quy-trinh-ai-dlc.md) (quy trình AI-DLC đầy đủ, đã lưu trữ).

## Trạng thái các Unit

Bảng dưới ghi trạng thái tới 19/12/2026 của bảy công việc (intent) chạy theo AI-DLC đầy đủ; trạng thái mới nhất ở [roadmap.md](roadmap.md).

| Intent | Trạng thái | Tài liệu |
| --- | --- | --- |
| `261202-portfolio-platform` (chương trình gốc, 14 Unit: U11–U14 thêm 15/12/2026) | Đang chạy: U1–U5 và U8 xong, đã deploy; U6 đã deploy (14/12), bản vá lỗi hiển thị trạng thái đã deploy (15/12); U11 đã deploy (19/12); U12 đã merge (02/01/2027), chưa deploy; U14, U7, U10, U9, U13 chưa làm. Operation: ba stage đầu (Deployment Pipeline, Environment Provisioning, Deployment Execution) đã duyệt, bốn stage sau chưa làm | `ideation/`, `inception/`, `construction/`, `operation/`, `verification/` |
| `261207-public-site-redesign` | Hoàn tất, đã deploy (nằm trong bản deploy 08/12/2026) | [public-site-redesign/](public-site-redesign/) |
| `261209-admin-auth-shell` (thay Unit U4 gốc, tách bốn Unit con) | Hoàn tất, đã deploy (10–11/12/2026); các stage Operation bỏ qua vì deploy đã làm | [admin-auth-shell/](admin-auth-shell/) |
| `261211-contact-form` (U8, ba Unit con) | Hoàn tất, đã deploy (11/12/2026); các stage từ CI Pipeline trở đi đánh dấu bỏ qua | [contact-form/](contact-form/) |
| `261211-u5-media` (U5) | Xong, đã deploy (13/12); engine dừng ở NFR Design, phần còn lại làm ngoài quy trình | [u5-media/](u5-media/) |
| `261213-u6-admin-content` (U6) | Xong, đã deploy (14/12), bản vá hiển thị trạng thái đã deploy (15/12); engine dừng ở Build and Test | [u6-admin-content/](u6-admin-content/) |
| `261215-u11-site-branding` (U11) | Xong, đã deploy và kiểm trên production (19/12); engine dừng ở Code Generation, Build and Test chưa duyệt qua engine | [u11-site-branding/](u11-site-branding/) |

| Bolt | Unit | Trạng thái |
| --- | --- | --- |
| 1 | U1 `u1-skeleton` | Xong, đã deploy |
| 2 | U2 `u2-content-api` | Xong, đã deploy |
| 3 | U3 `u3-public-site` | Xong, đã deploy |
| 4 | U4 `u4-auth-admin-shell` | Xong, đã deploy: `u1-password-login`, `u2-two-factor`, `u3-lockout-limits` (10/12), `u4-admin-shell` (11/12) |
| 5 | U8 `u8-contact` | Xong, đã deploy (11/12): `u1-contact-api`, `u2-admin-inbox`, `u3-contact-page` |
| 6 | U5 `u5-media` | Xong, đã deploy (13/12): ảnh tải lên và ảnh bìa dự án chạy trên production; còn đo RAM RustFS, thử OOM 40 megapixel và sao lưu volume ảnh lên R2 |
| 7 | U6 `u6-admin-content` | Xong, đã deploy (14/12); bản vá lỗi hiển thị trạng thái (enum chữ thường) đã deploy (15/12) |
| 8 | U11 `u11-site-branding` | Xong, đã deploy (19/12): logo, favicon, 5 theme, tên site và bản quyền song ngữ cấu hình từ admin cho Public site và Admin |
| 9 | U12 `u12-cv-studio` | Đã merge 02/01/2027, chưa deploy ([kế hoạch](work/270101-u12-cv-studio.md)) |
| 10 | U14 `u14-home-bot-verify` | Chưa (thêm 15/12: Cloudflare bot verify khi vào trang chủ) |
| 11 | U7 `u7-blog` | Chưa |
| 12 | U10 `u10-launch-readiness` | Chưa |
| 13 | U9 `u9-analytics` | Chưa |
| 14 | U13 `u13-change-password` | Chưa (thêm 15/12: admin đổi mật khẩu, ưu tiên thấp, làm cuối) |

Làm lại giao diện public site (`261207`): `u1-theme-dock-hero`, `u2-home-and-cards`, `u3-pages-and-states`, cả ba xong.

## Tài liệu đã duyệt theo giai đoạn

| Thư mục | Nội dung |
| --- | --- |
| [ideation/](ideation/) | Intent, nghiên cứu thị trường, khả thi, phạm vi, wireframe, bàn giao (kèm `approval-handoff/decision-log.md`) |
| [inception/](inception/) | Practices, yêu cầu, user story, mockup, domain design, Unit, hợp đồng, kế hoạch bolt |
| [construction/u1-skeleton/](construction/u1-skeleton/) | Functional design, NFR, hạ tầng, kế hoạch và tóm tắt code của U1 |
| [construction/u2-content-api/](construction/u2-content-api/) | Như trên, cho U2 |
| [construction/u3-public-site/](construction/u3-public-site/) | Như trên, cho U3 |
| [verification/](verification/) | Phase check Ideation và Inception của intent gốc |
| [operation/README.md](operation/README.md) | Tổng quan vận hành production (đã lược bỏ chi tiết hạ tầng). Runbook VPS và Cloudflare, hướng dẫn cài đặt, trạng thái triển khai, nhật ký deploy và danh mục môi trường nằm trong repo private `portfolio-runbook` của chủ dự án |
| [public-site-redesign/](public-site-redesign/) | Intent `261207-public-site-redesign`: ideation, inception (yêu cầu, mockup, domain design, Unit), construction (ba Unit và Build and Test), verification |
| [contact-form/](contact-form/) | Intent `261211-contact-form` (U8, đã deploy): Ideation và toàn bộ Inception (đến Delivery Planning) đã duyệt, và Construction của các Unit `u1-contact-api`, `u2-admin-inbox`, `u3-contact-page` (duyệt 11/12: [construction/u1-contact-api/](contact-form/construction/u1-contact-api/), [construction/u2-admin-inbox/](contact-form/construction/u2-admin-inbox/), [construction/u3-contact-page/](contact-form/construction/u3-contact-page/)), cùng [construction/build-and-test/](contact-form/construction/build-and-test/) |
| [u5-media/](u5-media/) | Intent `261211-u5-media` (U5, đã deploy 13/12): Ideation, Inception và Code Generation (kèm checkpoint của Unit) đã duyệt; ảnh tải lên và ảnh bìa dự án chạy trên production; còn đo RAM RustFS khi có tải, thử OOM 40 megapixel và sao lưu volume ảnh lên R2 |
| [u11-site-branding/](u11-site-branding/) | Intent `261215-u11-site-branding` (U11, đã deploy và kiểm trên production 19/12): Ideation đã duyệt (15/12: intent-capture, scope-definition, approval-handoff; bốn stage còn lại bỏ qua vì không áp dụng) và kiểm tra chuyển giai đoạn; Inception đã duyệt xong (15–16/12: requirements-analysis, refined-mockups, domain-design, units-generation, contract-design, delivery-planning; bỏ qua reverse-engineering, practices-discovery, user-stories) và kiểm tra chuyển giai đoạn; Construction của Unit `u11-site-branding` (18/12: [construction/u11-site-branding/](u11-site-branding/construction/u11-site-branding/): functional-design, nfr-requirements, nfr-design, infrastructure-design, code-generation). Build and Test **chưa duyệt qua engine** (bản nháp: [construction/build-and-test/](u11-site-branding/construction/build-and-test/)): `verify` và E2E đạt, Lighthouse 5 theme × 2 chế độ chạy ở `test.yml`; 22 mục tiêu chất lượng chưa có bằng chứng riêng (p95 và runbook thuộc các stage Operation sau). Deploy theo `deploy/README.md` mục 3.8 (route 4 của Tunnel mở rộng thêm `public/branding` trước deploy). Hai bản vá sau merge: đóng kết nối rảnh của test tích hợp (Postgres hết slot trên CI) và chạy Lighthouse bất đồng bộ (proxy theme bị chặn). Engine dừng ở Code Generation; bản ghi engine của U11 nằm ở tag `aidlc-archive-2026-12` |
| [u6-admin-content/](u6-admin-content/) | Intent `261213-u6-admin-content` (U6, đã deploy 14/12, bản vá 15/12): Ideation đã duyệt (intent-capture, scope-definition, approval-handoff; bốn stage còn lại bỏ qua vì không áp dụng) và kiểm tra chuyển giai đoạn; Inception đã duyệt xong (requirements-analysis, user-stories, refined-mockups, domain-design, units-generation, contract-design, delivery-planning); Construction: functional-design, nfr-requirements, nfr-design, infrastructure-design đã duyệt (13/12), code-generation xong, Build and Test chưa duyệt qua engine (verify và E2E đạt 14/12, đã deploy); sau NFR Requirements, danh sách Dự án và Kỹ năng phân trang 20 dòng nên stories, requirements, contract-summary và mockups đã sửa và đồng bộ lại |
| [admin-auth-shell/](admin-auth-shell/) | Intent `261209-admin-auth-shell`: ideation, inception (reverse engineering kèm `codekb/`, practices, yêu cầu, user story, mockup, domain design, Unit, hợp đồng, kế hoạch bolt), construction (`u1-password-login`, `u2-two-factor`, `u3-lockout-limits`, `u4-admin-shell`, mỗi Unit có `functional-design/`, `nfr-requirements/`, `nfr-design/`, `infrastructure-design/`, `code-generation/`; và `build-and-test/`), verification |

## Quy ước

Các đường dẫn viết dạng `inception/...` hoặc `construction/...` trong tài liệu tính từ thư mục `docs/` (với intent `261207` và `261209`, tính từ thư mục con của intent). File câu hỏi (`*-questions.md`), review, `memory.md` và `traceability.json` của giai đoạn đó nằm trong `aidlc/` ở tag `aidlc-archive-2026-12`.
