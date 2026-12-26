---
name: plan
description: Lập kế hoạch cho một việc cỡ M hoặc L và dừng chờ chủ dự án duyệt. Chủ dự án gọi bằng /plan.
argument-hint: <mô tả việc>
disable-model-invocation: true
---

# /plan

Việc cần lập kế hoạch: $ARGUMENTS

1. **Chọn cỡ** theo `docs/workflow.vi.md`. Nếu là cỡ S, nói vậy, nêu kế hoạch vài dòng trong chat và dừng (không tạo file).
2. **Đọc trước khi viết**: `AGENTS.md`, `docs/roadmap.md`, ADR liên quan trong `docs/adr/`, và code thật của khu vực sẽ đổi. Mọi khẳng định về hiện trạng phải có `file:dòng`.
3. **Tạo file** `docs/work/<yymmdd>-<slug>.md` từ `docs/work/_template.md`, trạng thái `chờ duyệt`:
   - Hiện trạng: bảng chỗ cần đổi, code hiện tại, cần đổi gì.
   - Tiêu chí chấp nhận: kiểm tra được, đánh số AC1, AC2…
   - Thiết kế: chỉ phần áp dụng (API, DB, UI, bảo mật, hạ tầng). Quyết định kiến trúc mới thì phác `docs/adr/NNNN-<slug>.md` (số tiếp theo trong `docs/adr/README.md`) và ghi rõ là bản nháp.
   - Task: nhỏ, mỗi task ghi AC nó đáp ứng và test sẽ viết kèm.
   - Câu hỏi cần chốt: chỉ câu ảnh hưởng tới kết quả; mỗi câu kèm đề xuất của bạn.
   - Cần bạn chạy: lệnh kiểm chứng dự kiến.
   - Review: ghi "bắt buộc" nếu việc đụng xác thực hoặc phân quyền, migration, secret hoặc hạ tầng.
4. **Cỡ L**: viết Mục tiêu và Thiết kế trước, dừng xin duyệt, rồi mới chia Task.
5. **Dừng**. Trả lời ngắn: cỡ việc, đường dẫn file, các câu hỏi cần chốt. Không viết code, không sửa file nào khác.

Không làm: không chạy verify, test hay e2e; không commit; không đề xuất dịch vụ AWS.
