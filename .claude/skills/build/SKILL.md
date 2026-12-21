---
name: build
description: Thực hiện các task của một kế hoạch đã được duyệt trong docs/work/. Dùng khi chủ dự án gõ /build hoặc bảo bắt đầu làm sau khi duyệt kế hoạch.
argument-hint: [đường dẫn file việc]
disable-model-invocation: true
---

# /build

File việc: $ARGUMENTS (bỏ trống thì dùng file trong `docs/work/` có trạng thái `chờ duyệt` hoặc `build` mới nhất, và nói rõ file đã chọn).

1. **Kiểm tra đã duyệt**: chủ dự án phải đã duyệt kế hoạch trong cuộc trò chuyện này hoặc ghi trong mục Quyết định. Chưa duyệt thì dừng và hỏi.
2. Đổi trạng thái thành `build`. Tạo nhánh nếu chủ dự án yêu cầu; không thì nhắc tên nhánh đề xuất.
3. **Làm từng task theo thứ tự**: sửa code, viết hoặc sửa test đi kèm, đánh dấu `[x]`. Đổi API thì sửa OpenAPI trong `contracts/` cùng lúc.
4. **Gặp điều ngoài kế hoạch** (thêm phạm vi, đổi thiết kế, đổi dữ liệu): dừng, hỏi, ghi câu trả lời vào mục Quyết định.
5. **Không chạy** `scripts/verify.ps1`, `scripts/e2e.ps1`, Playwright, `dotnet test`, `pnpm test`. Thay vào đó cập nhật mục "Cần bạn chạy": lệnh verify, đúng các spec e2e bị ảnh hưởng, `scripts/lighthouse.ps1` nếu đổi giao diện public, kèm lý do ngắn.
6. Đổi trạng thái thành `chờ kiểm chứng`. Trả lời: task đã xong, file đã đổi, danh sách lệnh cần chạy. Việc đụng auth, dữ liệu hay hạ tầng thì gợi ý chạy `/review`.

Khi chủ dự án gửi kết quả:
- Xanh: ghi vào "Kết quả bạn gửi", đổi trạng thái `chờ ship`, nhắc commit và mở PR.
- Đỏ: đọc log, sửa đúng chỗ lỗi, ghi lại lệnh cần chạy lại (chỉ phần liên quan nếu được). Log thiếu thì xin đúng phần log cần, không đoán.
- Không bao giờ nói "đã qua test" khi chưa có kết quả chủ dự án gửi.
