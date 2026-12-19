# Hotfix: sửa theo review portfolio (19/12/2026)

Một đợt sửa gộp, làm trên nhánh `hotfix/portfolio-review`, merge và deploy một lần. Đợt này **không đi theo quy trình AI-DLC**: AI sửa trực tiếp từng bước, chủ dự án review và test, rồi cập nhật tài liệu và deploy thử. Vì vậy không có bản ghi trong `aidlc/`; tài liệu này là bản ghi của đợt sửa.

Nguồn: file review tổng hợp (`portfolio-review-consolidated.md`, cập nhật 18/12/2026, gộp review site, design, repo, bảo mật và danh sách việc code). Nhật ký thay đổi theo từng dòng: [CHANGELOG.md](../../CHANGELOG.md).

## Các bước và kết quả

| Bước | Nội dung | Kết quả |
| --- | --- | --- |
| 1 | Bảo mật và dọn repo | Runbook VPS/Cloudflare, hướng dẫn cài, trạng thái triển khai và hồ sơ Operation đã rút khỏi repo public (bản gốc lưu ngoài repo); thêm `docs/operation/README.md` đã lược chi tiết; xóa `.mcp.json` và `extras/odoo-school/`; thêm `LICENSE` (MIT) |
| 2 | Cách trình bày repo | `README.md` tiếng Anh (bản tiếng Việt là `README.vi.md`); mục "How this was built"; log ADR chung `docs/adr/README.md` (42 ADR, số ổn định); ADR-004 đánh dấu Superseded |
| 3 | CI và chất lượng | `ci.yml` chạy test đơn vị, tích hợp và UI trên mọi PR; `nightly.yml`; architecture test (`LayeringTests`); `CommandDispatcher` thay bốn khối lặp trong `Program.cs`; `CHANGELOG.md` |
| 4 | Code ứng dụng | Trường dự án (featured, link, chủ đề, số liệu, khối hệ thống đang chạy) trong API và admin; numbers strip tối đa 4 số; avatar trong API public; email trên `/contact`; bỏ dòng uptime giả (thay bằng link `STATUS_PAGE_URL` nếu có); sửa tiêu đề "Context" và nhãn Work/Education |
| 5 | Giao diện | Hero căn trái, không vòng tròn chữ khi chưa có ảnh; bớt card ở strip, skills, production; reveal chỉ là fade ngắn; thêm khoảng trống cuối trang |
| 6 | Tài liệu | Tài liệu này; cập nhật mô tả CI trong guideline và quy trình |

## Đối chiếu với review

| Mục của review | Trạng thái |
| --- | --- |
| Repo public chứa runbook production (mục 5) | Đã rút khỏi bản hiện tại. **Lịch sử git vẫn còn bản cũ** |
| SSH key cũ còn trên server | Đã xóa khóa riêng còn trên VPS (chủ dự án xác nhận 19/12/2026). Lịch sử git chỉ lộ đường dẫn và cách tạo khóa, không có nội dung khóa (đã quét), nên không thay khóa |
| Waiver CVE nginx hết hạn 22/12/2026 | **Chưa làm: việc của chủ dự án** (cập nhật digest, xóa 4 dòng trong `.trivyignore`) |
| Pipeline Odoo, `.mcp.json` trong repo | Đã xóa |
| Email cá nhân trong commit | **Chưa làm**: cần cấu hình `git config user.email` sang địa chỉ noreply cho các commit sau |
| README, mục AI, ADR (4.2 mục 1, 2, 6) | Đã làm. Chưa gom `CLAUDE.md`, `aidlc/`, `.claude/` vào chỗ riêng vì AI-DLC đọc các đường dẫn này |
| PR không chạy test (4.2 mục 3) | Đã làm. Cần kiểm trên GitHub lần chạy đầu |
| Backup, uptime monitor ngoài (4.2 mục 4) | **Chưa làm**; README ghi rõ là đã thiết kế, chưa xây |
| OpenTelemetry (4.2 mục 7) | Chưa làm |
| Lighthouse `/projects` flaky (4.2 mục 8) | Chưa điều tra; `nightly.yml` cho lịch sử để đánh giá |
| Architecture test, `Program.cs`, tag, changelog, LICENSE (4.2 mục 10) | Đã làm, trừ **tag và GitHub release** (chủ dự án tạo sau deploy) |
| Hero, Experience, Skills, Strip, chuyển động (mục 3, việc 1–3, 7) | Đã làm một phần (bước 5) |
| Cover đồng bộ, logo công ty, top bar desktop, number ticker (mục 3, việc 4, 6, 8) | Chưa làm |
| Việc trong admin (mục 7.1) | Việc của chủ dự án |

## Trước khi merge

1. `pwsh -File scripts/verify.ps1` phải xanh.
2. Mở PR vào `main`: `ci-gate` phải xanh, và đây là lần đầu `ci.yml` chạy test trên runner (kiểm thời gian chạy; job `backend` có trần 30 phút).
3. **Ảnh chuẩn Playwright sẽ lệch** (hero, numbers strip, dòng uptime, khoảng cách): chạy workflow `test` với `update_snapshots` bật, tải artifact `e2e-baselines`, chép vào `tests/e2e/specs/`, commit.
4. Chạy `test.yml` trên nhánh; axe và Lighthouse có thể đổi do màu chữ trên nền trang (không còn nền card).

## Sau khi deploy

1. Không có migration mới: rollback về image cũ vẫn chạy.
2. Trong admin, nhập dữ liệu: số liệu, Featured, Results, chủ đề, link mã nguồn cho các dự án; xóa Live demo sai của Smart Cabinet và NHG; chọn ảnh đại diện; nhập liên kết email trong Profile.
3. Tùy chọn: đặt `STATUS_PAGE_URL` (https) trong `.env` của VPS khi đã có trang status.
4. Lưu ý: form admin gửi đủ các trường dự án mỗi lần lưu, nên một lần lưu sẽ ghi đè các giá trị đã nhập bằng đường khác (ví dụ `seed-cv`).
5. Tạo tag và GitHub release đầu tiên theo [CHANGELOG.md](../../CHANGELOG.md).

## Việc còn lại sau đợt này

- Cập nhật digest nginx; xử lý lịch sử git nếu muốn xóa hẳn tài liệu hạ tầng cũ.
- Backup hằng đêm lên R2 kèm heartbeat, uptime check ngoài, diễn tập restore.
- OpenTelemetry và cảnh báo.
- Điều tra Lighthouse `/projects`.
- Giao diện: cover đồng bộ, logo công ty, điều hướng desktop.
- `aidlc/active-memory/team.md` (và nguồn `aidlc/spaces/default/memory/team.md`) vẫn ghi `ci.yml` không chạy test; sửa khi qua cổng practices của AI-DLC.
