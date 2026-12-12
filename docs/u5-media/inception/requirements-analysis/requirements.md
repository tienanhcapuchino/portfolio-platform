# Requirements – U5 Media

Đầu vào: `ideation/intent-capture/intent-statement.md`, `ideation/scope-definition/scope-document.md`, `ideation/rough-mockups/wireframes.md`, `ideation/approval-handoff/initiative-brief.md`, codekb `business-overview.md`, `architecture.md`, `code-structure.md`, và 4 câu trả lời trong `requirements-analysis-questions.md` (viết tắt `[Q1]`–`[Q4]`). Yêu cầu chung của chương trình ở `docs/inception/requirements-analysis/requirements.md` được giữ nguyên ID: tài liệu này kế thừa FR7.1–FR7.4 và NFR2, NFR6, NFR9, NFR12, rồi bổ sung phần riêng của U5 dưới cùng khóa FR7 và NFR.

## Intent analysis

- **Mục tiêu**: chủ site tải ảnh lên, ảnh được nén WebP và lưu trên RustFS với đường dẫn công khai ổn định, quản lý trong admin, và dùng làm ảnh bìa của dự án để site có ảnh thật (intent-statement; scope-document).
- **Người dùng**: chủ site (admin duy nhất) và người xem site public (intent-statement).
- **Độ phức tạp**: vừa. Cần một service hạ tầng mới (RustFS), một bảng và endpoint mới, và sửa nhỏ ở admin và web. Hiện chưa có bảng `media`, service `rustfs` hay thư viện ảnh nào (codekb architecture.md).
- **Thứ tự làm**: rủi ro trước, lưu và phục vụ ảnh qua RustFS chạy được trước (scope-document).

## Functional Requirements

### FR7 – Media (yêu cầu của U5)

Kế thừa từ chương trình, giữ nguyên ID:

- **FR7.1** Chỉ nhận ảnh JPEG, PNG, WebP, GIF; từ chối mọi loại khác, trong đó có SVG, bằng thông báo lỗi rõ ràng. (requirements gốc)
- **FR7.2** Mỗi file tối đa 5 MB; vượt thì từ chối trước khi lưu. (requirements gốc)
- **FR7.3** Ảnh upload được tự nén và chuyển sang WebP; file gốc không phục vụ ra public. (requirements gốc)
- **FR7.4** Media lưu trên RustFS và phục vụ qua một đường dẫn công khai ổn định. (requirements gốc)

Bổ sung cho U5:

- **FR7.5** Khi chuyển sang WebP, hệ thống luôn xóa thông tin ẩn (EXIF, như vị trí chụp) khỏi ảnh. (feasibility-questions Q5; constraint-register C-R1)
- **FR7.6** Kiểm tra loại ảnh bằng nội dung file, không chỉ bằng tên hay phần mở rộng; file có nội dung không phải ảnh bị từ chối. (corner-checklist; NFR6)
- **FR7.7** Đường dẫn công khai của một ảnh không đổi sau khi tải lên, kể cả khi ảnh được đặt hoặc gỡ ảnh bìa. (scope-document)
- **FR7.8** Tải nhiều ảnh cùng lúc: ảnh hợp lệ vẫn được lưu; ảnh lỗi báo riêng từng file kèm tên file và lý do (loại không hợp lệ hoặc quá 5 MB). [Q3]
- **FR7.9** Màn hình Media trong admin có vùng tải lên (bấm hoặc kéo thả, có nút thay thế bàn phím), thanh tiến độ cho từng file, lưới ảnh có nút Sao chép URL, Đặt làm ảnh bìa, Xóa, và số nơi đang dùng. Trạng thái trống, đang tải, lỗi và nhiều ảnh đều có thông báo rõ. (wireframes A3)
- **FR7.10** Hệ thống theo dõi ảnh nào đang được dùng ở đâu (ảnh bìa của dự án; profile và bài viết khi các Unit sau dùng). (scope-document; ADR-009)
- **FR7.11** Xóa ảnh đang được dùng bị chặn hẳn; thông báo liệt kê nội dung đang dùng ảnh (ví dụ tên dự án). Xóa ảnh không dùng cần xác nhận. (wireframes A3b; ADR-009)
- **FR7.12** Ảnh bìa của dự án đã xóa mềm vẫn tính là đang dùng và chặn xóa ảnh, cho đến khi dự án bị xóa hẳn hoặc được gỡ ảnh bìa. [Q1]

### FR7C – Ảnh bìa dự án

- **FR7C.1** Từ màn hình Media, chủ site chọn một ảnh, bấm "Đặt làm ảnh bìa dự án", chọn dự án trong hộp thoại, rồi xác nhận. (wireframes A3a; rough-mockups-questions Q1)
- **FR7C.2** Dự án đã có ảnh bìa thì hộp thoại ghi chú "đặt mới sẽ thay thế"; ảnh cũ trở về trạng thái không dùng (nếu không còn nơi nào khác dùng). (wireframes A3a)
- **FR7C.3** Chủ site gỡ được ảnh bìa khỏi dự án (có xác nhận) để ảnh đó xóa được. (approval-handoff-questions Q1)
- **FR7C.4** Thẻ dự án trong danh sách và trang chi tiết dự án trên site hiển thị ảnh bìa, đúng định dạng WebP qua đường dẫn công khai. Dự án chưa có ảnh bìa thì hiển thị bố cục không ảnh, không chừa khoảng trống. (rough-mockups-questions Q2; wireframes P1)
- **FR7C.5** Ảnh bìa có mô tả (alt) theo ngôn ngữ của trang; khi chưa có alt thì dùng tên dự án. [Q4]
- **FR7C.6** Ảnh bìa không tải được thì hiển thị nền trung tính và giữ chiều cao để bố cục không giật. (wireframes P1)

### FR7A – Mô tả ảnh (Could)

- **FR7A.1** Mỗi ảnh có mô tả (alt) tiếng Việt và tiếng Anh, nhập được trong màn hình Media. Phần này là nice-to-have và được phép để lại sau nếu phải cắt; khi cắt thì áp dụng FR7C.5. (scope-document; [Q4])

## Non-Functional Requirements

- **NFR2 – Độ trễ xuất bản (kế thừa)**: ≤ 10 giây từ lúc API trả về lưu thành công tới lần tải trang public kế tiếp hiện nội dung mới. Áp dụng cho đặt, thay và gỡ ảnh bìa. [Q2]
- **NFR6 – Bảo mật (kế thừa, bổ sung)**: không cho SVG và loại file khác ngoài ảnh; các endpoint ghi của Media chỉ cho quản trị (chính sách `RequireAdmin`); khóa truy cập RustFS qua biến môi trường, không ghi vào repo hay log. (requirements gốc; project.md)
- **NFR9 – Tài nguyên (kế thừa)**: RustFS cùng Umami nằm trong ngân sách 448 MB dành riêng; phải đo RAM thật trước khi mở cho dùng; không ảnh hưởng Odoo `odoo-school`. (feasibility-questions Q3; codekb architecture.md)
- **NFR12 – Bảo trì (kế thừa)**: migration DB tương thích ngược; API có tài liệu OpenAPI và client TypeScript được sinh lại. (requirements gốc)
- **NFR13 – An toàn khi giải mã ảnh**: có giới hạn kích thước và số điểm ảnh khi xử lý để một ảnh lớn không làm cạn bộ nhớ container API; lỗi xử lý ảnh trả về lỗi rõ ràng, không làm sập API. (codekb code-quality-assessment.md; constraint-register C-O1)
- **NFR14 – Giới hạn body tải lên**: endpoint tải ảnh nhận được file đến 5 MB; cấu hình giới hạn body của API, nginx admin và Cloudflare phải khớp, không để lỗi chung chung. (codekb api-documentation.md)
- **NFR15 – Chính sách nội dung công khai**: CSP `img-src` cho phép nguồn của ảnh media mà không nới thêm nguồn không cần thiết. (codekb architecture.md)
- **NFR16 – Trợ năng**: màn hình Media dùng được bằng bàn phím; hộp thoại có `role="dialog"`, khóa focus, Esc để đóng, trả focus; trạng thái tiến độ và lỗi được thông báo cho trình đọc màn hình; lỗi axe nghiêm trọng bằng 0. (wireframes; NFR8)

## Constraints

- Ảnh chỉ nằm trên VPS đến giai đoạn Operation; không có bản sao ngoài VPS, rủi ro đã chấp nhận. (feasibility-questions Q1)
- Không publish port trong Docker Compose; RustFS chỉ truy cập qua mạng nội bộ Compose và Cloudflare Tunnel. (project.md)
- Hostname media chưa có route; chủ site tạo khi deploy. (feasibility-questions Q2)
- Có lối thoát sang Garage hoặc R2 bằng cách đổi endpoint nếu RustFS lỗi nặng. (feasibility-questions Q4)
- Không AWS (AWSSDK.S3 chỉ dùng như client S3 chuẩn tới RustFS). (project.md)

## Assumptions & Open Questions

### Assumptions

- Số lượng ảnh dự kiến nhỏ (vài chục), nên phân trang đơn giản là đủ. Giả định này lấy từ wireframes.md. [assumption]

### Open questions

- **OQ1** Hostname media và quy tắc cache: dùng hostname riêng hay cùng origin qua đường dẫn `/media/*`, và cách nới CSP. Chốt ở Infrastructure Design.
- **OQ2** Thư viện xử lý ảnh (giấy phép ImageSharp, tương thích Alpine) và giới hạn bộ nhớ cụ thể. Chốt ở NFR Design.
- **OQ3** Cách tạo bucket ban đầu cho RustFS. Chốt ở Infrastructure Design.

## Out of scope

- Sao lưu ảnh lên R2 (làm ở Operation). (intent-statement)
- Trình sửa nội dung dự án (U6) và ảnh cho bài viết (U7). (scope-document)
- Upload SVG, PDF và các loại file khác ngoài ảnh. (requirements gốc)
- Ảnh cho profile, kinh nghiệm và blog trong U5. (scope-document)

## Sources

- `ideation/intent-capture/intent-statement.md`
- `ideation/scope-definition/scope-document.md`
- `ideation/feasibility/constraint-register.md`
- `ideation/rough-mockups/wireframes.md`
- `ideation/approval-handoff/initiative-brief.md`
- `inception/requirements-analysis/requirements-analysis-questions.md` ([Q1]–[Q4])
- `docs/inception/requirements-analysis/requirements.md`
- `docs/inception/domain-design/decisions.md` (ADR-009)
- `aidlc/spaces/default/codekb/portfolio-platform/architecture.md`
