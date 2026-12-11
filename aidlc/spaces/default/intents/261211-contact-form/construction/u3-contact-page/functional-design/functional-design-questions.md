# Functional Design – Câu hỏi (u3-contact-page)

Căn cứ: `unit-of-work.md` (U3), `requirements.md` (FR1, NFR3–NFR5, NFR9), `stories.md` (US1.1–US1.4, US2.2), `contract-summary.md` (C1, C6), `mockups.md` (P7), `interaction-spec.md`. Phần lớn đã được chốt ở các bước trước; chỉ hỏi những điểm còn thiếu.

## Q1. [Chủ sản phẩm] Cờ liên hệ bật nhưng web thiếu khóa công khai (site key) của Turnstile

Không có khóa thì form không gửi được tin nào.

- A. Coi như cờ tắt: `/contact` trả 404, ẩn mục Liên hệ và nút, ghi một lỗi vào log; phần còn lại của site chạy bình thường
- B. Vẫn hiện trang, thay form bằng thông báo "Tạm thời không gửi được tin"
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q2. [Chủ sản phẩm] Khi nào tải script Turnstile của Cloudflare

Ảnh hưởng tới điểm Lighthouse Performance của `/contact` (ngưỡng 95) và cảm giác khi gửi.

- A. Tải ngay khi mở trang, sau khi trang đã hiển thị: bấm Gửi là thường đã có token
- B. Chỉ tải khi người xem bắt đầu nhập form: trang nhẹ hơn, nhưng người gõ nhanh có thể phải chờ xác minh
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Consolidated Summary Confirmation

- Cờ liên hệ bật nhưng web thiếu site key Turnstile: coi như cờ tắt (`/contact` trả 404, ẩn mục Liên hệ và nút), ghi một lỗi vào log; phần còn lại của site chạy bình thường.
- Script Turnstile chỉ tải khi người xem bắt đầu nhập form; trước đó chỗ của widget được giữ sẵn để trang không nhảy. Bấm Gửi khi chưa có token thì hiện thông báo "chưa xác minh xong", không gọi API, giữ nguyên nội dung.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
