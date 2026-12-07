# Decision Log – Phase Ideation: làm lại giao diện public site

| # | Quyết định | Lý do / bối cảnh | Nguồn |
|---|---|---|---|
| D1 | Chọn hướng A: khôi phục phong cách Magic UI, làm lại đàng hoàng; giữ API, i18n, token và test | Cách rủi ro thấp nhất, đúng quyết định đã chốt trong guideline | Yêu cầu của chủ site |
| D2 | Làm trên nhánh riêng, không làm trực tiếp trên `main`, theo quy trình AI-DLC | Yêu cầu của chủ site | Yêu cầu của chủ site |
| D3 | Dùng plan `feature`, sau đó rút gọn còn 15 stage trong phạm vi | Công việc chỉ đổi giao diện web; bỏ stage hạ tầng, vận hành và các stage không cần | Plan compose, chủ site duyệt |
| D4 | Bỏ Market Research, Feasibility, Team Formation | Site cá nhân, một người làm, không có thị trường cần nghiên cứu | Plan compose |
| D5 | Vấn đề: hero, thẻ dự án/blog/chi tiết nhàm, toàn site thiếu thống nhất | Giao diện hiện tại không chấp nhận được | Intent Capture Q1 |
| D6 | Người xem: recruiter/HR và tech lead/CTO ngang nhau | | Intent Capture Q2 |
| D7 | Thành công: chuyên nghiệp kiểu Magic UI; Lighthouse ≥ 95 và không lỗi bố cục; giữ dữ liệu API, song ngữ, sáng/tối, test xanh | | Intent Capture Q3 |
| D8 | Không làm: đổi API/dữ liệu/admin/hạ tầng; thêm trang/tính năng mới; animation nặng | | Intent Capture Q6 |
| D9 | Phải làm lại: trang chủ, dự án, phần dùng chung, CV và chính sách riêng tư | | Scope Definition Q1 |
| D10 | Làm cả ba hiệu ứng: blur-fade, dock nổi, nền trang trí (CSS, `prefers-reduced-motion`) | Chủ site làm rõ mâu thuẫn ở câu trả lời trước | Scope Definition Q2, Q7 |
| D11 | Thứ tự theo giá trị: trang chủ → dự án → phần dùng chung | | Scope Definition Q3 |
| D12 | Không có ngày cứng; chủ site tự duyệt "chuyên nghiệp" ở bước mockup và hoàn tất | | Scope Definition Q4, Q5 |
| D13 | Lighthouse ≥ 95 áp dụng cho trang chủ EN `/` và VI `/vi`, mobile và desktop, chế độ sáng | | Scope Definition Q6 |
| D14 | Hero căn giữa với ảnh tròn; ảnh lấy từ dữ liệu hồ sơ; nền trung tính cộng một màu nhấn | | Rough Mockups Q1–Q3 |
| D15 | Dock nổi ở cạnh dưới mọi kích cỡ, thay menu ngang | | Rough Mockups Q4 |
| D16 | Thẻ dự án có ảnh bìa, tên, mô tả, tag, 3 số liệu | | Rough Mockups Q5 |
| D17 | Truy cập: Lighthouse Accessibility ≥ 95, dùng được bằng bàn phím, tôn trọng `prefers-reduced-motion`; WCAG đầy đủ để sau | | Rough Mockups Q6 |
| D18 | Tên site là mục đầu bên trái trong dock | Làm rõ R-01 của Rough Mockups | Approval & Handoff Q4 |
| D19 | Nút Liên hệ giữ như hiện nay, không tạo trang `/contact` mới | Làm rõ R-02 của Rough Mockups | Approval & Handoff Q5 |

## Assumptions & Open Questions

None.
