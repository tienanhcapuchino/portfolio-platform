# Initiative Brief – Làm lại giao diện public site kiểu Magic UI

## Intent và vấn đề

Giao diện public site hiện tại bị coi là không chấp nhận được: hero thiếu ấn tượng, thẻ dự án và trang chi tiết nhàm, toàn site phẳng và thiếu thống nhất (`intent-statement.md`, Q1). Chủ site muốn làm lại theo phong cách Magic UI trước khi gửi link kèm CV cho nhà tuyển dụng.

## Người xem và quyết định

- Người xem chính: recruiter/HR và tech lead/CTO, ngang nhau (`stakeholder-map.md`).
- Người quyết định phạm vi: chỉ chủ site (`stakeholder-map.md`).

## Xác thực thị trường và khả thi

Market Research và Feasibility đã được bỏ khỏi plan vì công việc chỉ là restyle giao diện của một site cá nhân, không có thị trường cần nghiên cứu và cách làm (Magic UI trên Next.js) là mẫu phổ biến. Rủi ro chính được ghi ở mục dưới.

## Phạm vi

- Trong phạm vi: trang chủ, danh sách và chi tiết dự án, phần dùng chung (header/dock, footer, nút sáng/tối, chuyển ngôn ngữ), CV và chính sách riêng tư, cùng ba hiệu ứng (blur-fade, dock nổi, nền trang trí) (`scope-document.md`).
- Ngoài phạm vi: đổi API, dữ liệu, admin, hạ tầng; thêm trang hoặc tính năng mới; thư viện animation nặng (`scope-document.md`).
- Backlog theo thứ tự giá trị: Trang chủ, Dự án, Phần dùng chung, CV và chính sách riêng tư, Hiệu ứng (`intent-backlog.md`).

## Concept visuals

Wireframe 5 màn hình, hero căn giữa với ảnh tròn, nền trung tính cộng một màu nhấn, thẻ dự án có ảnh bìa và 3 số liệu, dock nổi ở cạnh dưới (`wireframes.md`). Luồng chính: Trang chủ → Dự án → Chi tiết hoặc Tải CV → Liên hệ.

## Quyết định chốt ở stage này

- Tên site là mục đầu bên trái trong dock, bấm vào về trang chủ (Q4).
- Nút Liên hệ giữ như hiện nay: chỉ hiện khi `FEATURE_CONTACT` bật và trỏ tới `/contact`; ẩn khi tắt; không tạo trang `/contact` mới (Q5).

## Rủi ro đã thừa nhận

- Hiệu ứng có thể làm Lighthouse giảm hoặc vướng CSP; giảm thiểu bằng cách đo Lighthouse trên trang chủ EN và VI sau khi thêm hiệu ứng (Q2).
- Dock thay header cần chốt chi tiết (mục Liên hệ/Blog, nhãn nav, vùng chạm) ở Refined Mockups (Q2).
- Năm góp ý của reviewer ở Rough Mockups chưa sửa trong wireframes; sẽ xử lý ở Refined Mockups (Q2).

## Đội và nguồn lực

Một người làm, không có ngày cứng, tiến độ theo thời gian rảnh của chủ site (Q3).

## Khuyến nghị go/no-go

Go. Chủ site đồng ý intent và phạm vi, wireframe đủ để sang Inception (Q1, Q6).

## Assumptions & Open Questions

None.
