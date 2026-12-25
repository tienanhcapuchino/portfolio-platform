# Quy trình làm việc với Claude Code

Cập nhật: 25/12/2026. Bản tiếng Anh cho người đọc ngoài: [workflow.md](workflow.md). Thay cho `03-quy-trinh-ai-dlc.md` (quy trình AI-DLC đầy đủ, đã lưu trữ ở tag `aidlc-archive-2026-12`).

Quy trình giữ ý cốt lõi của AI-DLC: AI lập kế hoạch, hỏi điều cần chốt, chỉ làm sau khi người duyệt; kế hoạch và quyết định nằm trong repo. Phần bỏ đi là các stage, gate và tài liệu không đổi được gì cho một dự án một người.

## 1. Chọn cỡ việc

| Cỡ | Khi nào | File việc | Lần duyệt |
| --- | --- | --- | --- |
| S | Sửa lỗi, chỉnh nhỏ trong một khu vực | Không; kế hoạch vài dòng trong chat | 1: xem diff |
| M | Một tính năng trong một Unit (ví dụ U11 branding) | `docs/work/<yymmdd>-<slug>.md` | 2: kế hoạch, kết quả |
| L | Khu vực mới, nhiều Unit, đổi kiến trúc | Như M, thêm Mục tiêu, Thiết kế, ADR | 3: mục tiêu và thiết kế, kế hoạch, kết quả |

Không chắc thì chọn cỡ lớn hơn; Claude nói cỡ đã chọn ở câu trả lời đầu.

## 2. Các bước (M và L)

1. **Plan** (`/plan <việc>`): Claude đọc code và tài liệu liên quan, viết file việc theo `docs/work/_template.md`: Hiện trạng (file:dòng), Tiêu chí chấp nhận, Thiết kế nếu cần, Task, Câu hỏi cần chốt. Với L, bạn duyệt Mục tiêu và Thiết kế trước khi Claude chia task. **Gate: bạn duyệt kế hoạch.**
2. **Build** (`/build`): Claude làm từng task, viết test đi kèm, đánh dấu task xong, ghi quyết định phát sinh, và cập nhật luôn `CHANGELOG.md`, `docs/roadmap.md`, ADR mới trong cùng PR. Sau mỗi task Claude tự chạy `pwsh scripts/quick.ps1 -Uncommitted`, xong cả kế hoạch thì chạy `pwsh scripts/quick.ps1` tới khi xanh; không chạy verify, e2e hay Lighthouse (mục 3). Việc đụng xác thực hoặc phân quyền, migration, secret, hạ tầng thì review bởi agent reviewer là bắt buộc; việc khác `/review` là tùy chọn. Cuối bước ghi mục "Cần bạn chạy".
3. **Kiểm chứng (bạn làm)**: chạy các lệnh trong "Cần bạn chạy", báo Claude "xanh" hoặc "đỏ", không cần dán log. Đỏ thì Claude tự đọc file tóm tắt, sửa mọi lỗi trong một lượt, chạy lại đúng test đỏ và `quick.ps1`, rồi đưa lệnh chạy lại ngắn nhất. **Gate: kết quả xanh, bạn xem diff, commit, mở PR.**
4. **Ship** (`/ship`): sau khi merge, bạn chạy `deploy.yml` và smoke; gửi kết quả. Claude ghi vào file việc và ngày deploy trong `docs/roadmap.md`; thay đổi nhỏ này đi cùng nhánh của việc kế tiếp, không cần PR riêng.

## 3. Kiểm chứng: ba tầng

Mục tiêu: bạn chỉ chạy bộ đầy đủ một lần cho mỗi lượt giao, và lần đó xanh. Lỗi nào tìm được bằng lệnh nhanh thì Claude tự tìm.

| Tầng | Ai chạy | Lệnh | Khi nào |
| --- | --- | --- | --- |
| 1 | Claude | `pwsh scripts/quick.ps1` (chỉ kiểm file đổi so với `main`; `-Uncommitted` khi đang sửa; thêm `-Integration '<bộ lọc>'` khi đụng DB, migration, API) | Trước mỗi lần giao; phải xanh |
| 2 | Claude | Đúng test đang đỏ: vitest một file, `dotnet test` có `--filter`, `pwsh scripts/design-parity.ps1 -SkipPrototype -Route <màn>` | Khi sửa một lỗi đã biết |
| 3 | Bạn | `pwsh scripts/verify.ps1` | Mọi thay đổi code, một lần mỗi lượt giao |
| 3 | Bạn | `pwsh scripts/e2e.ps1`, hoặc chỉ spec liên quan: `-Spec <file> -Isolated` | Khi đổi UI, luồng người dùng, API mà web hoặc admin gọi |
| 3 | Bạn | `pwsh scripts/lighthouse.ps1` | Khi đổi giao diện public (giữ Lighthouse ≥ 95) |
| 3 | Bạn | Workflow `test.yml` | Trước deploy, hoặc thay cho chạy e2e trên máy |

- Claude không chạy lệnh tầng 3 dưới bất kỳ dạng nào. `.claude/settings.json` từ chối các dạng thường gặp; luật prefix không kín tuyệt đối nên luật trong `CLAUDE.md` mới là luật chính.
- Mỗi lần chạy ghi một file tóm tắt mọi lỗi, Claude tự đọc: `.verify-tmp/quick/summary.md`, `.verify-tmp/verify/summary.md`, `test-results/e2e/summary.md`, `tests/e2e/parity/__summary__/summary.md`.
- Chạy lại phần đỏ: `verify.ps1 -Only '<các bước đỏ>'`, `e2e.ps1 -Spec <file> -Isolated`, `e2e.ps1 -LastFailed`.
- Không sửa test, nới ngưỡng hay thêm `skip` để cho qua. Claude không nói tầng 3 "đã xanh" khi chưa có file tóm tắt hoặc kết quả bạn gửi.

## 4. Nhịp hằng ngày

- Mỗi việc M/L một nhánh (`feat/<slug>`, `fix/<slug>`) và một PR vào `main`.
- File việc là bản ghi: trạng thái, quyết định, kết quả. Không cần audit log riêng.
- Quyết định kiến trúc mới: viết `docs/adr/NNNN-<slug>.md` theo số tiếp theo và thêm một dòng vào `docs/adr/README.md` (quyết định đổi quy trình này là [ADR-0043](adr/0043-lean-workflow.md)).
- Luật lâu dài: khi bạn sửa cách làm của Claude, Claude đề xuất một dòng NEVER/ALWAYS cho `CLAUDE.md`; chỉ thêm khi bạn đồng ý.

| Lệnh | Tác dụng |
| --- | --- |
| `/plan <việc>` | Viết file việc, dừng chờ duyệt |
| `/build [file việc]` | Làm các task của kế hoạch đã duyệt |
| `/review [file việc]` | Reviewer đọc diff theo checklist |
| `/ship [file việc]` | Ghi kết quả deploy, cập nhật roadmap, CHANGELOG |
