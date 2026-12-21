# Quy trình làm việc với Claude Code

Cập nhật: 21/12/2026. Bản tiếng Anh cho người đọc ngoài: [workflow.md](workflow.md). Thay cho `03-quy-trinh-ai-dlc.md` (quy trình AI-DLC đầy đủ, đã lưu trữ ở tag `aidlc-archive-2026-12`).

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
2. **Build** (`/build`): Claude làm từng task, viết test đi kèm, đánh dấu task xong, ghi quyết định phát sinh, và cập nhật luôn `CHANGELOG.md`, `docs/roadmap.md`, ADR mới trong cùng PR. Không chạy verify hay test. Việc đụng xác thực hoặc phân quyền, migration, secret, hạ tầng thì review bởi agent reviewer là bắt buộc; việc khác `/review` là tùy chọn. Cuối bước ghi mục "Cần bạn chạy".
3. **Kiểm chứng (bạn làm)**: chạy các lệnh trong "Cần bạn chạy", gửi kết quả cho Claude (log lỗi hoặc "xanh"). Lỗi thì Claude sửa theo log và cập nhật lệnh cần chạy lại. **Gate: kết quả xanh, bạn xem diff, commit, mở PR.**
4. **Ship** (`/ship`): sau khi merge, bạn chạy `deploy.yml` và smoke; gửi kết quả. Claude ghi vào file việc và ngày deploy trong `docs/roadmap.md`; thay đổi nhỏ này đi cùng nhánh của việc kế tiếp, không cần PR riêng.

## 3. Kiểm chứng

| Lệnh | Khi nào |
| --- | --- |
| `pwsh -File scripts/verify.ps1` | Mọi thay đổi code trước khi commit |
| `pwsh -File scripts/e2e.ps1` (hoặc chỉ spec liên quan) | Khi đổi UI, luồng người dùng, API mà web hoặc admin gọi |
| `pwsh -File scripts/lighthouse.ps1` | Khi đổi giao diện public (giữ Lighthouse ≥ 95) |
| Workflow `test.yml` | Trước deploy, hoặc thay cho chạy e2e trên máy |

Claude không chạy các lệnh trên dưới bất kỳ dạng nào. `.claude/settings.json` từ chối các dạng thường gặp; luật prefix không kín tuyệt đối nên luật trong `CLAUDE.md` mới là luật chính. Claude chỉ ghi lệnh nào cần chạy và vì sao.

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
