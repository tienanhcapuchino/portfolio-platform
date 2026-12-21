---
name: ship
description: Ghi kết quả deploy của một việc đã merge, cập nhật roadmap và CHANGELOG. Dùng khi chủ dự án gõ /ship hoặc báo đã deploy.
argument-hint: [đường dẫn file việc]
disable-model-invocation: true
---

# /ship

File việc: $ARGUMENTS (bỏ trống thì dùng file có trạng thái `chờ ship` mới nhất).

1. Hỏi hoặc đọc từ tin nhắn của chủ dự án: số PR, kết quả workflow `deploy.yml`, kết quả smoke. Claude không chạy deploy.
2. Nhắc checklist trước khi coi là xong, chỉ mục nào áp dụng:
   - [ ] Migration tương thích ngược, đã chạy qua migrator của `deploy.yml`.
   - [ ] Biến môi trường hoặc secret mới đã có trong GitHub Environments và `.env` trên VPS (runbook private).
   - [ ] Route Cloudflare mới (nếu có) đã cấu hình; không ảnh hưởng `odoo-school`.
   - [ ] Có cách rollback (`rollback.yml`).
   - [ ] Lighthouse ≥ 95 nếu đổi giao diện public.
3. Ghi mục Ship của file việc, đổi trạng thái `xong`.
4. Cập nhật `docs/roadmap.md` (trạng thái Unit, link file việc) và thêm dòng vào `CHANGELOG.md`.
5. Có quyết định kiến trúc trong việc này mà chưa thành ADR thì đề xuất ADR.
6. Trả lời ngắn: đã cập nhật file nào, còn gì mở. Không commit.
