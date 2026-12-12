# External Dependency Map – U5 Media

Đầu vào: `bolt-plan.md` (cùng thư mục), `ideation/feasibility/constraint-register.md`, `ideation/feasibility/raid-log.md`, `inception/contract-design/contract-summary.md` và `delivery-planning-questions.md`. Đây là các việc nằm ngoài Code Generation mà **Bolt** (một lượt xây một phần công việc, kết thúc bằng thứ chạy được) cần.

| Phụ thuộc | Chủ sở hữu | Thời gian | Bolt bị chặn | Nếu trễ |
|---|---|---|---|---|
| Route hostname media trên Cloudflare Tunnel (và quy tắc cache) | Chủ site | Vài phút khi deploy | Phần deploy production của Bolt 1 | Chạy cục bộ xong vẫn duyệt checkpoint Construction; deploy chờ route |
| Ảnh thật để tải thử trên production | Chủ site | Có sẵn ở máy cá nhân | Điều kiện hoàn thành của Bolt 1 | Dùng ảnh mẫu để kiểm tra, ảnh thật thêm sau |
| Image RustFS phiên bản đã chốt từ registry công khai | Bên ngoài (nhà phát hành RustFS) | Không có | Lát cắt 1 | Đổi sang Garage hoặc R2 bằng cách đổi endpoint (feasibility Q4) |
| Docker chạy trên máy dev để test Testcontainers và Compose | Chủ site | Không có | Test backend và E2E | Không chạy được `verify.ps1` đầy đủ; báo rõ |
| Dung lượng RAM còn dư trên VPS (320 MB) | Chủ site, dùng chung với Odoo | Đo khi deploy | Phần deploy | Hạ giới hạn container hoặc đổi sang R2 |

## Assumptions & Open Questions

None.
