---
name: ship
description: Ghi kết quả deploy của một việc đã merge vào file việc. Chủ dự án gọi bằng /ship.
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
3. Ghi mục Ship của file việc (PR, deploy, smoke), đổi trạng thái `xong`, và đổi ngày deploy của Unit trong `docs/roadmap.md`. Roadmap, CHANGELOG và ADR đã được cập nhật trong PR tính năng ở bước `/build`.
4. Thay đổi nhỏ này không cần PR riêng: nó đi cùng nhánh của việc kế tiếp.
5. Nhắc cập nhật `operation/trang-thai-trien-khai.md` trong repo private `portfolio-runbook` (clone cạnh repo này): ngày deploy, việc làm tay sau deploy, việc còn mở. Không ghi secret, IP hay token. Chỉ sửa repo đó khi chủ dự án yêu cầu, qua nhánh và PR.
6. Trả lời ngắn: đã cập nhật file nào, còn gì mở. Không commit.
