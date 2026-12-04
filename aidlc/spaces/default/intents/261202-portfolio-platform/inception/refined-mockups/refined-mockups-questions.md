# Refined Mockups – Câu hỏi làm rõ

Đầu vào: `stories.md` (US1.1–US4.10), `requirements.md` (FR1–FR13, NFR1–NFR12), `team-practices.md`, và wireframe/user flow đã duyệt ở Ideation (nay nằm trong `docs/ideation/rough-mockups/`). Các điều đã chốt ở bước trước (song ngữ `/` và `/vi`, một slug chung, Lighthouse ≥ 95, không có lỗi a11y nghiêm trọng theo axe, admin ưu tiên desktop) được dùng lại, không hỏi lại. Các câu dưới đây là những điểm còn mở hoặc mâu thuẫn giữa wireframe và user stories.

## Q1. [Thiết kế] Các breakpoint responsive của trang public
Bước User Stories (US1.4) để mở danh sách breakpoint cho bước này chốt; wireframe chỉ nói "mobile trước, dưới 768px thu menu, lưới card thành một cột". Chọn bộ breakpoint dùng cho cả site public.

- A. Ba mốc: 640px (điện thoại lớn), 1024px (máy tính bảng ngang/laptop nhỏ), 1280px (desktop); thiết kế gốc cho 360px
- B. Bốn mốc: 480px, 768px, 1024px, 1280px; thiết kế gốc cho 360px (khớp với wireframe "dưới 768px thu menu")
- C. Hai mốc: 768px và 1280px; thiết kế gốc cho 360px
- X. Other (please specify)

[Answer]: B

## Q2. [Thiết kế] Kích thước tối thiểu của vùng chạm trên màn hình cảm ứng
US1.4 yêu cầu menu và nút `[EN|VI]` "đủ lớn để bấm" nhưng chưa có số cụ thể. Chọn ngưỡng áp dụng cho nút, link trong menu, nút chuyển ngôn ngữ, nút chuyển sáng/tối và các điều khiển của form liên hệ.

- A. 44×44 px (khuyến nghị của Apple; thỏa WCAG 2.5.5)
- B. 48×48 px (khuyến nghị của Material Design)
- C. 24×24 px (mức tối thiểu của WCAG 2.2 AA, sát nhau hơn nhưng khó bấm)
- X. Other (please specify)

[Answer]: A

## Q3. [Thiết kế] Trình duyệt và thiết bị dùng để kiểm thử giao diện
Danh sách trình duyệt kiểm thử cũng chưa chốt (R-02). Nó quyết định các ảnh chụp so sánh (`toHaveScreenshot()`) của Playwright và độ phủ của kiểm thử trợ năng.

- A. Hai phiên bản mới nhất của Chrome, Edge, Firefox trên desktop; Safari iOS và Chrome Android trên điện thoại
- B. Chỉ Chrome (desktop + Android) và Safari (macOS + iOS): hai nhóm người xem chính của recruiter
- C. Chỉ Chromium trong Playwright cho mọi kiểm thử tự động, kiểm tra Safari/Firefox bằng tay trước khi ra mắt
- X. Other (please specify)

[Answer]: A

## Q4. [Lập trình] Thư viện giao diện và design system
Tài liệu `docs/03-quy-trinh-ai-dlc.md` ghi quy tắc dự án "UI shadcn/ui". Web (Next.js) và admin (Vite + React) là hai ứng dụng riêng. Chọn cách dùng chung thành phần giao diện giữa chúng.

- A. shadcn/ui + Tailwind CSS ở cả web và admin, dùng chung một gói design token (màu, cỡ chữ, khoảng cách) trong monorepo; thành phần được sao vào từng ứng dụng
- B. shadcn/ui + Tailwind CSS ở cả hai, dùng chung cả gói thành phần (một package `ui` trong monorepo)
- C. shadcn/ui cho admin; web tự viết giao diện nhẹ hơn (ít JS, ưu tiên Lighthouse Performance ≥ 95)
- X. Other (please specify)

[Answer]: A

## Q5. [Thiết kế] Chế độ sáng/tối: chỉ theo hệ điều hành hay có nút chuyển
US1.3 viết "giao diện theo chế độ sáng/tối của hệ điều hành", còn wireframe (P1) có nút chuyển sáng/tối trên header. Hai chỗ chưa khớp nhau.

- A. Mặc định theo hệ điều hành và có nút chuyển thủ công; lựa chọn thủ công được nhớ ở trình duyệt (cần bổ sung US1.3)
- B. Chỉ theo hệ điều hành, bỏ nút chuyển khỏi header (đúng nguyên văn US1.3, ít thành phần hơn)
- C. Có nút chuyển 3 trạng thái: Sáng / Tối / Theo hệ thống
- X. Other (please specify)

[Answer]: A

## Q6. [Thiết kế] Ngôn ngữ giao diện admin
Wireframe (A1) vẽ nút `[VI|EN]` trên header admin, nhưng US3.6 (theo quyết định đã chốt) nói toàn bộ giao diện admin bằng tiếng Việt. Nội dung soạn trong admin vẫn có hai tab English/Tiếng Việt (US3.8).

- A. Giao diện admin chỉ bằng tiếng Việt; bỏ nút `[VI|EN]` khỏi header (đúng US3.6)
- B. Giao diện admin mặc định tiếng Việt và vẫn có nút chuyển sang tiếng Anh
- X. Other (please specify)

[Answer]: A

## Q7. [Thiết kế] Màn hình nhỏ và bố cục editor trong admin
Admin "ưu tiên desktop" (FR1.4) nhưng chưa nói giới hạn dưới. Editor MDX trong wireframe A2 có hai cột: soạn thảo bên trái, xem trước bên phải.

- A. Hỗ trợ từ 1024px trở lên; dưới đó hiện thông báo "mở bằng màn hình rộng hơn"; editor luôn hai cột
- B. Hỗ trợ từ 768px (máy tính bảng); từ 1024px trở lên hai cột, dưới đó editor và xem trước thành hai tab chuyển qua lại
- C. Admin responsive như trang public (từ 360px); editor hai cột chỉ ở desktop, điện thoại dùng tab
- X. Other (please specify)

[Answer]: C

## Q8. [Thiết kế] Cách xác nhận khi xóa và phản hồi sau khi lưu
Có hai loại xóa: xóa mềm bài blog/dự án (khôi phục được, US3.11) và xóa hẳn tin nhắn, media (US3.17, US3.16). Wireframe đang dùng hộp xác nhận cho mọi lần xóa và thông báo "Đã lưu, trang public cập nhật trong vài giây" sau khi lưu.

- A. Xóa mềm: không hỏi trước, hiện thanh thông báo có nút "Hoàn tác" vài giây; xóa hẳn (tin nhắn, media): hộp xác nhận nêu tên mục
- B. Hộp xác nhận cho mọi lần xóa, kể cả xóa mềm (đúng wireframe hiện tại)
- C. Xóa mềm có hộp xác nhận nhẹ; xóa hẳn phải gõ lại tên mục để xác nhận
- X. Other (please specify)

[Answer]: B

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

- Ngưỡng số request/phút của giới hạn tần suất, danh sách header bảo mật, 7 trường hợp biên của R-03 và phạm vi chính sách riêng tư vẫn thuộc Domain Design và NFR Design, không hỏi ở đây.
- Wireframe và user flow đã được chuyển sang `docs/ideation/rough-mockups/` sau khi Ideation được duyệt; bước này đọc chúng từ đó.

## Sources

- `inception/user-stories/stories.md`
- `inception/requirements-analysis/requirements.md`
- `inception/practices-discovery/team-practices.md`
- `docs/ideation/rough-mockups/wireframes.md`
- `docs/ideation/rough-mockups/user-flow.md`
- `docs/03-quy-trinh-ai-dlc.md` (quy tắc dự án "UI shadcn/ui")

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
