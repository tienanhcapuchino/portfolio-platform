# Tech Stack Decisions – u5-media

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md`, `technology-stack.md` (stack đã chốt) và ràng buộc không AWS trong `project.md`.

| Hạng mục | Quyết định | Lý do | Trạng thái |
|---|---|---|---|
| Kho ảnh | RustFS (S3 API) chạy như service Docker Compose với volume, không publish port | Đã chốt ở stack; một VPS | Chốt |
| Client kho ảnh | `AWSSDK.S3` chỉ như client S3 chuẩn tới RustFS | Chuẩn, đổi endpoint sang Garage hoặc R2 được; không dùng dịch vụ AWS | Chốt |
| Metadata | PostgreSQL 17 sẵn có, bảng `media` và chỗ dùng, snake_case, khóa Guid v7 | Stack hiện có | Chốt |
| Xử lý ảnh | Thư viện .NET giải mã và mã hóa WebP, xóa EXIF | Chọn cụ thể và kiểm tra giấy phép ở NFR Design | Mở (NFR Design) |
| Phục vụ ảnh công khai | Qua hostname media hoặc cùng origin | Quyết ở Infrastructure Design | Mở |
| Giao diện | shadcn/ui, Tailwind, Vite React (admin); Next.js (web) | Stack hiện có | Chốt |
| Test | xUnit và Testcontainers (RustFS thật hoặc tương thích S3), Vitest, Playwright | team.md | Chốt |

Không đề xuất dịch vụ AWS nào.

## Sources

- `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md`, `technology-stack.md`

## Assumptions & Open Questions

None.
