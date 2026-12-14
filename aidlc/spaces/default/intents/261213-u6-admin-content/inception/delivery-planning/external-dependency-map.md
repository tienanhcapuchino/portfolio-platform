# External Dependency Map – U6 Admin Content

Đầu vào: `bolt-plan.md` (cùng thư mục), `inception/contract-design/contract-summary.md` và `delivery-planning-questions.md`. Đây là các việc nằm ngoài Code Generation mà **Bolt** (một lượt xây một phần công việc, kết thúc bằng thứ chạy được) cần.

| Phụ thuộc | Chủ sở hữu | Thời gian | Bolt bị chặn | Nếu trễ |
|---|---|---|---|---|
| Docker chạy trên máy dev để test Testcontainers và Compose | Chủ site | Không có | Test backend và E2E của Bolt 1 | Không chạy được `verify.ps1` đầy đủ; báo rõ |
| Đường làm mới có ký của site web (contract C8, đã có từ U3) | Chương trình (U3) | Không có | Lát cắt 2 (làm mới cache) | Dùng bản `IRevalidationNotifier` no-op khi test cục bộ; thẻ `page:<slug>` cần web chấp nhận |
| `deploy.yml` chạy tay và duyệt GitHub Environment `production` | Chủ site | Vài phút khi deploy | Phần deploy production của Bolt 1 | Chạy cục bộ xong vẫn duyệt checkpoint Construction; deploy chờ chủ site |
| Nội dung thật để soạn thử trên production | Chủ site | Có sẵn | Điều kiện hoàn thành của Bolt 1 | Dùng nội dung mẫu để kiểm tra, nội dung thật thêm sau |
| Migration DB tương thích ngược trên PostgreSQL dùng chung | Chủ site | Khi deploy | Phần deploy | Rollback bằng SHA trước (NFR12) |

## Assumptions & Open Questions

None.
