# Security Design – u5-media

Đầu vào: `security-requirements.md`, `tech-stack-decisions.md` (nfr-requirements), `functional-spec.md`, `contract-summary.md`, `project.md` và [Q1] trong `nfr-design-questions.md`.

## Xác thực và ủy quyền (NFR6.1)

Mọi endpoint của U5 nằm trong nhóm `/api/admin` đã có bộ lọc quản trị: chính sách `RequireAdmin`, `X-Portfolio-Admin: 1` và kiểm tra `Origin`. Endpoint mới chỉ kế thừa nhóm, không tự viết kiểm tra riêng. Test tích hợp gọi từng endpoint khi chưa đăng nhập, thiếu header và sai Origin, kỳ vọng 401 hoặc 403 và không có thay đổi dữ liệu.

## Kiểm tra file và xử lý an toàn (NFR6.2, NFR6.5)

- Loại xác định bằng chữ ký nội dung do ImageSharp nhận dạng, không tin tên, đuôi hay `Content-Type` của client.
- Mọi ảnh được mã hóa lại sang WebP nên script, trường ẩn và EXIF không còn trong đầu ra; SVG không nằm trong danh sách được nhận.
- Metadata (EXIF, ICC không cần thiết, XMP) bị loại khi mã hóa.

## Bí mật và mạng (NFR6.3, NFR6.4)

Khóa truy cập RustFS (access key, secret key) qua biến môi trường từ `.env` quyền 600 hoặc GitHub Environments, thêm vào danh sách bí mật của `compose-rules.ps1` chỉ cho `api` (và container RustFS). RustFS không publish port; API gọi RustFS qua mạng nội bộ Compose. Console web của RustFS tắt hoặc không định tuyến ra ngoài. Cloudflare Tunnel không lọc theo phương thức hay đường dẫn, nên ảnh công khai không đi thẳng vào RustFS: Tunnel trỏ tới nginx (hoặc API) chỉ cho `GET` và `HEAD` theo đúng mẫu đường dẫn ảnh rồi chuyển vào RustFS qua mạng nội bộ; bucket không cho liệt kê ẩn danh và không cho ghi ẩn danh. Ràng buộc cho Infrastructure Design, kèm test PUT, DELETE và liệt kê từ ngoài đều bị từ chối.

## Tên file và log (NFR6.6)

Tên gốc được làm sạch (bỏ ký tự điều khiển và đường dẫn, tối đa 200 ký tự) trước khi lưu và hiển thị; khóa lưu trữ do hệ thống sinh, không dùng tên người dùng. Log không ghi cookie, khóa hay nội dung ảnh.

## CSP (NFR15.1)

`img-src` thêm đúng nguồn ảnh media ở cả ba tầng đang đặt CSP (nginx web, Next.js, admin nếu cần); quyết hostname riêng hay cùng origin ở Infrastructure Design và thêm test kiểm tra tiêu đề.

## Sources

- `nfr-requirements/security-requirements.md`, `tech-stack-decisions.md`
- `functional-spec.md`, `contract-summary.md`
- `nfr-design-questions.md` ([Q1])

## Assumptions & Open Questions

None.
