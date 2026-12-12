# Architecture Decision Records – U5 Media

Nguồn: `components.md` (cùng thư mục), `inception/requirements-analysis/requirements.md`, `domain-design-questions.md` ([Q1], [Q2]) và ADR-009 của chương trình (`docs/inception/domain-design/decisions.md`), được giữ nguyên hiệu lực. Các ADR dưới đây được ghi sau khi chủ site xác nhận tóm tắt quyết định.

## ADR-001: Content sở hữu việc đặt và gỡ ảnh bìa

## Status: Accepted

- **Context** — `Project.CoverMediaId` là dữ liệu của Content. Media không được gọi ngược Content theo ADR-009; U6 sẽ cần cùng hành vi này khi sửa dự án. [Q1]
- **Decision** — Content cung cấp hành vi đặt và gỡ ảnh bìa, rồi đăng ký hoặc hủy đăng ký chỗ dùng với Media. Endpoint riêng cho ảnh bìa, tách khỏi việc sửa nội dung dự án.
- **Consequences** — Tích cực: đồ thị gọi không vòng; U6 dùng lại hành vi. Tiêu cực: màn hình Media (AdminApp) gọi cả Media và Content.
- **Alternatives Rejected** — Media sở hữu: tập trung nhưng Media phải gọi ngược Content, phá ADR-009.

## ADR-002: Đặt ảnh bìa và xóa ảnh nhất quán bằng giao dịch và khóa dòng

## Status: Accepted

- **Context** — Hai thao tác đồng thời (xóa ảnh, đặt ảnh bìa bằng ảnh đó) không được cùng thành công (AC7.3.4, AC7.4.5). Mọi dữ liệu nằm cùng một PostgreSQL. [Q2]
- **Decision** — Đổi `CoverMediaId` và ghi chỗ dùng trong cùng một giao dịch; xóa ảnh kiểm tra chỗ dùng trong giao dịch có khóa dòng ảnh. Một trong hai bị từ chối với lỗi rõ ràng.
- **Consequences** — Tích cực: đúng tuyệt đối, không cần cơ chế phụ. Tiêu cực: phải viết và kiểm thử đường đồng thời; xóa file RustFS phải sau khi giao dịch xóa bản ghi thành công.
- **Alternatives Rejected** — Chỉ kiểm tra ở tầng ứng dụng: đơn giản nhưng có khe hở, dù ít xảy ra vì chỉ có một admin.

## ADR-003: Ảnh bìa của dự án xóa mềm vẫn giữ chỗ dùng

## Status: Accepted

- **Context** — Dự án xóa mềm khôi phục được (FR6.4); khôi phục không được làm ảnh bìa biến mất (FR7.12).
- **Decision** — Xóa mềm không hủy đăng ký chỗ dùng; chỗ dùng chỉ hủy khi gỡ ảnh bìa hoặc xóa hẳn dự án. Danh sách chặn xóa ghi "(đã xóa mềm)".
- **Consequences** — Tích cực: khôi phục dự án an toàn. Tiêu cực: ảnh của dự án trong thùng rác không xóa được cho đến khi gỡ ảnh bìa hoặc xóa hẳn dự án.
- **Alternatives Rejected** — Hủy chỗ dùng khi xóa mềm: cho xóa ảnh sớm nhưng khôi phục dự án sẽ mất ảnh bìa.

## ADR-004: Mỗi lần tải là một ảnh mới, không khử trùng lặp

## Status: Accepted

- **Context** — Cần đường dẫn ổn định và tên ảnh để phân biệt (mockups); khử trùng lặp phức tạp thêm và chưa có yêu cầu.
- **Decision** — Mỗi lần tải sinh `MediaAsset` mới với id và đường dẫn riêng; `fileName` là tên file gốc đã làm sạch, cho phép trùng, hiển thị kèm ngày giờ tải để phân biệt.
- **Consequences** — Tích cực: đường dẫn bất biến, đơn giản. Tiêu cực: cùng một file tải hai lần chiếm hai chỗ lưu.
- **Alternatives Rejected** — Khử trùng lặp theo hash nội dung: tiết kiệm chỗ nhưng làm phức tạp việc xóa và theo dõi chỗ dùng.

## ADR-005: Alt của ảnh là tùy chọn, mặc định tên dự án khi hiển thị

## Status: Accepted

- **Context** — Thiết kế chương trình ghi alt "bắt buộc nhập trước khi đưa vào bài", nhưng U5 chốt alt hai ngôn ngữ là Could và mặc định dùng tên dự án khi chưa có (FR7A.1, FR7C.5). Quyết định này thay thế quy định "alt bắt buộc" ở dòng hành vi của Media trong `docs/inception/domain-design/components.md` (khoảng dòng 220) cho phạm vi U5, đồng thời đổi trường `altText` đơn thành hai trường `altVi` và `altEn`; U6 và các Unit sau đọc theo bản này. [Q4 của Requirements Analysis]
- **Decision** — `altVi` và `altEn` tùy chọn; PublicSite dùng alt theo ngôn ngữ trang nếu có, nếu không dùng tên dự án.
- **Consequences** — Tích cực: không chặn đặt ảnh bìa; có thể cắt US7.7. Tiêu cực: chất lượng alt phụ thuộc chủ site tự nhập khi có tính năng.
- **Alternatives Rejected** — Bắt buộc nhập alt khi đặt ảnh bìa: chặt hơn về trợ năng nhưng thêm bước và buộc phải làm US7.7.

## Assumptions & Open Questions

None.
