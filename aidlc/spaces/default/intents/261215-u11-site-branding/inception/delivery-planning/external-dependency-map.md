# External Dependency Map – U11 Site Branding

Đầu vào: `bolt-plan.md` (cùng thư mục), `inception/contract-design/contract-summary.md` và `delivery-planning-questions.md`. Đây là các việc nằm ngoài Code Generation mà **Bolt** (một lượt xây một phần công việc, kết thúc bằng thứ chạy được) cần.

| Phụ thuộc | Chủ sở hữu | Thời gian | Bolt bị chặn | Nếu trễ |
|---|---|---|---|---|
| Docker chạy trên máy dev để test Testcontainers và Compose | Chủ site | Không có | Test backend và E2E của Bolt 1 | Không chạy được `verify.ps1` đầy đủ; báo rõ |
| Đường làm mới có ký của site web (contract C8, đã có từ U3) và thẻ `branding` thêm vào `STATIC_TAGS` của web | Chương trình (U3), U11 (thẻ mới) | Không có | Lát cắt 1 (làm mới cache) | Dùng bản `IRevalidationNotifier` no-op khi test cục bộ; thẻ `branding` phải ra cùng API, nếu không giá trị mới không hiện trong ≤ 10 giây |
| Mở rộng route 4 của Cloudflare Tunnel cho host admin thành `^/api/(admin\|public/(media\|branding))/` (contract C11) | Chủ site | Vài phút trong Cloudflare, trước hoặc cùng lần deploy | Phần deploy production của Bolt 1 (trang đăng nhập Admin) | Trang đăng nhập Admin dùng giao diện mặc định (không logo, theme, bản quyền riêng); đăng nhập không bị chặn; ghi vào `deploy/README.md` mục 3.4 |
| `deploy.yml` chạy tay và duyệt GitHub Environment `production` | Chủ site | Vài phút khi deploy | Phần deploy production của Bolt 1 | Chạy cục bộ xong vẫn duyệt checkpoint Construction; deploy chờ chủ site |
| Ảnh logo và favicon thật để đặt thử trên production (ảnh raster, favicon vuông đủ lớn) | Chủ site | Có sẵn | Điều kiện hoàn thành của Bolt 1 | Dùng ảnh mẫu để kiểm tra, ảnh thật thêm sau |
| Migration DB tương thích ngược trên PostgreSQL dùng chung (bảng SiteSettings mới, nới ràng buộc Media) | Chủ site | Khi deploy | Phần deploy | Rollback bằng SHA trước (NFR25) |

## Assumptions & Open Questions

None.
