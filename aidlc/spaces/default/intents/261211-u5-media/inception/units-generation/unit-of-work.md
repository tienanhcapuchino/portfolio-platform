# Unit of Work – U5 Media

Đầu vào: `inception/domain-design/components.md` và `decisions.md` (ADR-001 đến ADR-005), `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md`, `inception/refined-mockups/mockups.md` và `interaction-spec.md`, và [Q1]–[Q2] trong `units-generation-questions.md`. Intent này chỉ thực hiện một Unit của chương trình gốc (`docs/inception/units-generation/unit-of-work.md`).

## Danh sách Unit

| Unit ID | Directory | Kind | Độ phức tạp | Mô hình triển khai |
|---|---|---|---|---|
| U5 | u5-media | service | L | Mở rộng ảnh API, admin và web hiện có; thêm service RustFS vào Docker Compose |

## U5 – u5-media

**Mô tả.** Cho chủ site tải ảnh lên, lưu trên RustFS với đường dẫn công khai ổn định, theo dõi ảnh đang dùng và chặn xóa, quản lý trong admin, và đặt hoặc gỡ ảnh bìa của dự án để site hiển thị ảnh thật. [Q1]

**Ranh giới.** Backend Media và Content (phần ảnh bìa), hạ tầng RustFS, màn hình Media và các hộp thoại trong admin, ảnh bìa ở thẻ và trang chi tiết dự án trên web. Không gồm sao lưu ảnh lên R2, trình sửa nội dung dự án (U6) và ảnh cho bài viết hoặc profile (U7, U6).

**Trách nhiệm.**

- Component Media (ADR-004: mỗi lần tải là một ảnh mới, không khử trùng lặp): kiểm tra loại bằng nội dung và kích thước (JPEG, PNG, WebP, GIF, tối đa 5 MB), giải mã trong giới hạn, nén, chuyển WebP, xóa EXIF, lưu RustFS, đường dẫn công khai ổn định, theo dõi chỗ dùng, chặn xóa với giao dịch và khóa dòng (FR7.1 đến FR7.12, NFR13, NFR14, ADR-002).
- Component Content: hành vi đặt và gỡ ảnh bìa, đăng ký và hủy đăng ký chỗ dùng với Media, làm mới cache public (FR7C.1 đến FR7C.3, NFR2, ADR-001, ADR-003).
- Component AdminApp: màn hình Media (MediaUploader, MediaGrid, MediaCard), SetCoverDialog, RemoveCoverDialog, hộp xóa và hộp chặn xóa, form sửa mô tả (A3, A3a đến A3d trong `mockups.md`).
- Component PublicSite (ADR-005: alt tùy chọn, mặc định tên dự án): `ProjectCover` ở thẻ dự án và trang chi tiết (FR7C.4 đến FR7C.6, P1 trong `mockups.md`).
- Hạ tầng: service RustFS trong Docker Compose, không publish port, giới hạn bộ nhớ trong ngân sách 448 MB, khóa truy cập qua biến môi trường, cấu hình giới hạn body và CSP `img-src` (NFR6, NFR9, NFR14, NFR15).
- Alt hai ngôn ngữ (US7.7) là Could và có thể cắt nếu cần.

**Quyết định kế thừa.** ADR-009 của chương trình (chặn xóa ảnh đang dùng), và ADR-001 đến ADR-005 của intent này.

**Ghi chú triển khai và ràng buộc.**

- Ảnh chỉ nằm trên VPS đến Operation; chủ site giữ bản gốc ở máy riêng (rủi ro đã chấp nhận).
- Hostname media và route Tunnel do chủ site tạo khi deploy; đo RAM thật của RustFS trước khi mở cho dùng.
- Migration DB tương thích ngược để rollback được (NFR12).
- Thứ tự bên trong: rủi ro trước, do Delivery Planning chốt.

## Assumptions & Open Questions

None.
