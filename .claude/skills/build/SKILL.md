---
name: build
description: Thực hiện các task của một kế hoạch đã được duyệt trong docs/work/. Chủ dự án gọi bằng /build.
argument-hint: [đường dẫn file việc]
disable-model-invocation: true
---

# /build

File việc: $ARGUMENTS (bỏ trống thì dùng file trong `docs/work/` có trạng thái `chờ duyệt` hoặc `build` mới nhất, và nói rõ file đã chọn).

1. **Kiểm tra đã duyệt**: chủ dự án phải đã duyệt kế hoạch trong cuộc trò chuyện này hoặc ghi trong mục Quyết định. Chưa duyệt thì dừng và hỏi.
2. Đổi trạng thái thành `build`. Tạo nhánh nếu chủ dự án yêu cầu; không thì nhắc tên nhánh đề xuất.
3. **Làm từng task theo thứ tự**: sửa code, viết hoặc sửa test đi kèm, đánh dấu `[x]`. Đổi API thì sửa OpenAPI trong `contracts/` cùng lúc.
4. **Gặp điều ngoài kế hoạch** (thêm phạm vi, đổi thiết kế, đổi dữ liệu): dừng, hỏi, ghi câu trả lời vào mục Quyết định.
5. **Cập nhật trong cùng PR**: dòng `CHANGELOG.md` (mục Unreleased), trạng thái Unit trong `docs/roadmap.md`, ADR mới nếu có (file `docs/adr/NNNN-<slug>.md` và một dòng trong `docs/adr/README.md`). Như vậy không cần commit riêng sau khi merge.
6. **Tự kiểm trước khi giao** (CLAUDE.md, "Kiểm chứng: ba tầng"): sau mỗi task chạy `pwsh scripts/quick.ps1 -Uncommitted`; xong cả kế hoạch chạy `pwsh scripts/quick.ps1` (thêm `-Integration '<bộ lọc>'` nếu đụng DB, migration, API) tới khi xanh. Sửa lỗi thì chạy lại đúng test đó trước. Cập nhật mục "Cần bạn chạy": lệnh tầng 3 ngắn nhất cần chạy (verify, đúng spec e2e với `-Spec`, `scripts/lighthouse.ps1` nếu đổi giao diện public), kèm lý do ngắn. Không chạy lệnh tầng 3.
7. **Review bắt buộc** khi việc đụng xác thực hoặc phân quyền, migration, secret hoặc hạ tầng (Dockerfile, Compose, `.github/workflows/`, Cloudflare): gọi agent `reviewer`, sửa mục "Phải sửa", ghi kết quả vào mục Review của file việc. Việc khác: `/review` là tùy chọn.
8. Đổi trạng thái thành `chờ kiểm chứng`. Trả lời: task đã xong, file đã đổi, kết quả review nếu có, danh sách lệnh cần chạy.

Khi chủ dự án gửi kết quả:
- Xanh: ghi vào "Kết quả bạn gửi", đổi trạng thái `chờ ship`, nhắc commit và mở PR.
- Đỏ: tự đọc `.verify-tmp/verify/summary.md`, `test-results/e2e/summary.md`, `tests/e2e/parity/__summary__/summary.md` (và log bên cạnh), không xin dán log. Sửa mọi lỗi trong đó trong một lượt, mỗi lỗi: thấy đỏ bằng tầng 2, sửa, thấy xanh. Rồi chạy `pwsh scripts/quick.ps1`, và đưa lệnh chạy lại ngắn nhất (`verify.ps1 -Only '…'`, `e2e.ps1 -Spec <file> -Isolated`, `e2e.ps1 -LastFailed`).
- Không bao giờ nói "đã qua test" cho tầng 3 khi chưa có kết quả chủ dự án gửi. Không sửa test hay nới ngưỡng để cho qua.
