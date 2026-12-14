# Unit of Work – U6 Admin Content

Đầu vào: `inception/domain-design/components.md` và `decisions.md` (U6-ADR-001 đến U6-ADR-005), `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md`, `inception/refined-mockups/mockups.md` và `interaction-spec.md`, và [Q1]–[Q2] trong `units-generation-questions.md`. Intent này chỉ thực hiện một Unit của chương trình gốc (`docs/inception/units-generation/unit-of-work.md`, nơi U6 được ghi là loại `ui`; ở đây đổi thành `service` theo [Q2]).

## Danh sách Unit

| Unit ID | Directory | Kind | Độ phức tạp | Mô hình triển khai |
|---|---|---|---|---|
| U6 | u6-admin-content | service | L | Mở rộng API (Content, Media), admin và web hiện có; không thêm service mới vào Docker Compose |

## U6 – u6-admin-content

**Mô tả.** Cho chủ site soạn và quản lý toàn bộ nội dung song ngữ của site trong admin: Hồ sơ, Kinh nghiệm, Kỹ năng, Dự án (có nháp, xuất bản theo ngôn ngữ, thùng rác) và các trang chính sách; mọi lần ghi có khóa phiên bản, ảnh dùng trong nội dung được theo dõi, và trang công khai thấy nội dung mới trong ≤ 10 giây. [Q1]

**Ranh giới.** Backend Content (ghi, xuất bản, xóa mềm, khôi phục, xóa hẳn, đổi thứ tự, khóa phiên bản, slug, dựng và kiểm tra Markdown, endpoint xem trước), component CacheRefresh, mở rộng loại chỗ dùng ảnh của Media, hạ tầng giới hạn thân yêu cầu (API, nginx admin, Cloudflare), các màn hình soạn trong admin (A7 đến A13, A3b-U6 trong `mockups.md`), phần dựng Markdown, thông báo thiếu ngôn ngữ và ẩn nội dung nháp trên PublicSite (P9-U6). Không gồm: bài viết Blog và lịch xuất bản (U7), CV PDF (đã có ở chương trình, chỉ đọc dữ liệu Content), upload ảnh (U5), đăng nhập (U4), phân tích truy cập và liên hệ.

**Trách nhiệm.**

- Component Content (U6-ADR-003: một component cho cả năm loại): ghi, xuất bản, gỡ xuất bản, xóa mềm, khôi phục, xóa hẳn và đổi thứ tự cho Hồ sơ, Kinh nghiệm, Kỹ năng, Dự án, trang chính sách; khóa phiên bản trên mọi lần ghi (FR6B, ADR-006 của chương trình); slug và điều kiện xuất bản theo ngôn ngữ (FR6A, FR6C, FR6D); dựng, làm sạch và kiểm tra Markdown phía máy chủ, endpoint xem trước (FR6E, U6-ADR-001); đăng ký và hủy đăng ký chỗ dùng ảnh trong cùng giao dịch (FR6F, U6-ADR-005); giới hạn kích thước (NFR17); phát tín hiệu làm mới cache sau khi lưu (FR6H).
- Component CacheRefresh (U6-ADR-002): dựng tag, gửi yêu cầu làm mới có ký tới đường làm mới của site web (contract C8 của chương trình), thử lại tối đa 3 lần, ghi cảnh báo khi thất bại; cách bù khi mất tín hiệu chốt ở NFR Design (OQ-U6-7).
- Component Media: thêm các loại chỗ dùng ảnh (ảnh trong nội dung Dự án, ảnh trong trang chính sách, ảnh đại diện Hồ sơ); migration tương thích ngược (OQ-U6-2).
- Component AdminApp (U6-ADR-004): màn hình Hồ sơ (A7), danh sách Dự án và thùng rác (A8), danh sách Kinh nghiệm và Kỹ năng với hộp thoại (A8b, A8c, A8d), trình sửa Dự án (A9), hộp chọn ảnh (A9b), hộp xung đột phiên bản (A9c), banner bản chưa lưu ở trình duyệt (A9d), trang chính sách (A12), hộp xác nhận xóa (A13), hộp chặn xóa ảnh đang dùng (A3b-U6); module nội bộ dùng chung cho màn hình soạn; bản giữ ở trình duyệt (FR6G).
- Component PublicSite: dựng Markdown bằng mã Next.js với cùng danh sách thành phần được phép; thông báo bản ngôn ngữ chưa có; ẩn nội dung nháp và dự án trong thùng rác (P9-U6; FR1.2, FR8.2).
- Hạ tầng: giới hạn thân yêu cầu 1 MiB ở API, nginx admin và Cloudflare (NFR17); không publish port; không thêm secret mới.
- Chất lượng: E2E Playwright cho luồng soạn, xuất bản, xung đột phiên bản và khôi phục bản giữ; test bảo mật ở mức API; Lighthouse ≥ 95 và axe không lỗi nghiêm trọng cho trang U6 (NFR18 đến NFR20).

**Quyết định kế thừa.** ADR-001, ADR-006 đến ADR-009 của chương trình, ADR-001 đến ADR-005 của U5, và U6-ADR-001 đến U6-ADR-005 của intent này.

**Ghi chú triển khai và ràng buộc.**

- Điều kiện chặn của Functional Design: OQ-U6-6 (dùng chung danh sách thành phần Markdown giữa Content và PublicSite, kèm kiểm thử bằng bộ mẫu chung). Của NFR Design: OQ-U6-7 (bù khi mất tín hiệu làm mới) và OQ-U6-8 (độ trễ, tần suất, kích thước của endpoint xem trước).
- Migration DB tương thích ngược để rollback được (NFR12).
- Dữ liệu nội dung và ảnh nằm trên VPS; không thêm dịch vụ ngoài; không ảnh hưởng Odoo `odoo-school`.
- Thứ tự bên trong: dependency-first, phần lưu an toàn trước, màn hình sau; Delivery Planning chốt thứ tự cụ thể.

## Assumptions & Open Questions

None.
