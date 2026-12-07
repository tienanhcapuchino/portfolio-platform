# Scope Definition – Câu hỏi: làm lại giao diện public site kiểu Magic UI

Bối cảnh đã biết từ code: trang chủ hiện có các khối Hero, thanh số liệu, khối "site này là hệ thống production", dự án nổi bật, timeline kinh nghiệm và nhóm kỹ năng; ngoài ra có các trang danh sách/chi tiết dự án, CV và chính sách riêng tư. Chưa có trang blog. Timeline kinh nghiệm đã tồn tại, nên làm lại nó là restyle, không phải tính năng mới.

## Q1. [Sản phẩm] Trang nào phải làm lại trong bản này (must-have)? (chọn tất cả phù hợp)

- A. Trang chủ (Hero, số liệu, production, dự án nổi bật, timeline, kỹ năng)
- B. Danh sách dự án và trang chi tiết dự án
- C. Header, footer, nút sáng/tối và chuyển ngôn ngữ dùng chung
- D. Trang CV và trang chính sách riêng tư
- E. Chưa xác định
- X. Other (please specify)

[Answer]: A, B, C, D

## Q2. [Sản phẩm] Hiệu ứng kiểu Magic UI nào là nice-to-have, làm nếu còn dư sức? (chọn tất cả phù hợp)

- A. Hiệu ứng xuất hiện nhẹ khi cuộn (blur-fade bằng CSS)
- B. Dock điều hướng nổi ở cạnh dưới màn hình
- C. Nền trang trí (lưới chấm, gradient) bằng CSS
- D. Không muốn hiệu ứng nào ngoài giao diện tĩnh đẹp
- E. Chưa xác định
- X. Other (please specify)

[Answer]: A, B, C, D (chọn kèm D mâu thuẫn; đã làm rõ ở Q7)

## Q3. [Sản phẩm] Thứ tự làm ưu tiên là gì?

- A. Theo giá trị: trang chủ trước, rồi dự án, rồi phần dùng chung
- B. Theo phụ thuộc: phần dùng chung (token, header, footer, thẻ) trước, rồi các trang
- C. Làm tất cả trong một Unit duy nhất rồi duyệt một lần
- D. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q4. [Sản phẩm] Có mốc thời gian nào ràng buộc không?

- A. Có, cần xong trước một ngày cụ thể (ghi ngày ở mục Other)
- B. Không có ngày cứng; xong khi nào đạt chuẩn thì gửi link kèm CV
- C. Chưa xác định
- X. Other (please specify)

[Answer]: B

## Q5. [Sản phẩm] "Trông chuyên nghiệp" sẽ được chủ site đánh giá bằng cách nào?

- A. Chủ site xem ảnh chụp/trang chạy thử và tự duyệt ở bước mockup, rồi ở bước hoàn tất
- B. Có thêm danh sách tiêu chí kiểm tra cụ thể (hero, thẻ dự án, timeline, header/footer đồng nhất) tôi sẽ soạn ở bước yêu cầu
- C. Cả A và B
- D. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q6. [Sản phẩm] Lighthouse ≥ 95 áp dụng cho trang nào, thiết bị nào?

- A. Trang chủ EN `/` và VI `/vi`, cả mobile và desktop, chế độ sáng
- B. Mọi trang public, cả mobile và desktop, cả sáng và tối
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q7. [Sản phẩm] Làm rõ Q2: hiệu ứng nào được làm?

Bạn chọn cả ba hiệu ứng lẫn "Không hiệu ứng" ở Q2, hai lựa chọn mâu thuẫn nhau.

- A. Làm cả ba: blur-fade, dock điều hướng nổi, nền trang trí (CSS nhẹ, tôn trọng prefers-reduced-motion)
- B. Chỉ blur-fade và nền trang trí
- C. Không hiệu ứng
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
