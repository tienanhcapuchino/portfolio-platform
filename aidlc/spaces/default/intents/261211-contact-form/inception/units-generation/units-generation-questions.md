# Units Generation – Kế hoạch và câu hỏi (U8 liên hệ)

Căn cứ: `requirements.md` (FR1–FR4, NFR1–NFR10), `stories.md` (US1.1–US4.1), `mockups.md`, `interaction-spec.md`, `intent-backlog.md` (thứ tự dependency-first: API và dữ liệu, rồi inbox admin, rồi trang công khai). Component `Contact` đã duyệt ở `docs/inception/domain-design/components.md` (Domain Design bỏ qua). Stage này chỉ cho biết đơn vị nào phụ thuộc đơn vị nào; thứ tự và nhịp xây do Delivery Planning quyết định.

## Q1. [Hỏi người dùng] Cách chia Unit

- A. Ba Unit theo lát cắt dọc: `u1-contact-api` (service: endpoint nhận tin, chống lạm dụng, lưu, tự xóa, hợp đồng), `u2-admin-inbox` (ui: endpoint admin của inbox và màn Tin nhắn), `u3-contact-page` (ui: trang `/contact`, lối vào, CSP, sitemap)
- B. Bốn Unit: như A nhưng tách tự xóa 6 tháng thành `u2-retention-job` riêng
- C. Một Unit duy nhất cho cả U8
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q2. [Hỏi người dùng] Nhánh và Pull Request

Quy trình nhóm: mỗi Unit một nhánh `unit/<tên>` do chủ dự án tạo, rồi mở Pull Request vào `main`.

- A. Mỗi Unit một nhánh và một Pull Request
- B. Một nhánh và một Pull Request cho cả intent U8
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
