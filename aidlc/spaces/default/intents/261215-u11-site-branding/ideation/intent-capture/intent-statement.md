# Intent Statement – U11 Logo, theme và bản quyền cho Public site và Admin

## Problem Statement

- Logo, giao diện (theme) và dòng bản quyền của Public site và trang Admin hiện nằm cứng trong code, nên mỗi lần đổi chủ site phải sửa code và deploy lại. [Q1]
- Chủ site muốn tự cấu hình logo, theme và dòng bản quyền của cả Public site lẫn trang Admin từ một màn hình Cài đặt trong Admin. [desc]
- Chủ site cần bộ nhận diện (logo, màu) riêng cho một đợt sắp tới. [Q1]

## Target Customer

- Người dùng là chủ site, người duy nhất dùng màn hình Cài đặt; họ đổi các giá trị này hiếm, khoảng vài lần mỗi năm. [Q2]
- Chủ dự án là người duy nhất quyết định phạm vi và duyệt kết quả; chưa có bên liên quan nào khác được xác nhận. [Q9]

## Success Metrics

- Khi đổi logo, theme hoặc bản quyền trong Admin, Public site hiện thay đổi trong vòng 10 giây mà không cần deploy lại. [Q7]
- Điểm Lighthouse giữ ở mức ≥ 95 (gồm Accessibility ≥ 95) và không có lỗi trợ năng (a11y) nghiêm trọng, với theme mặc định và với các theme chọn được. [Q7] [memory:M1]
- Khi chưa cấu hình gì, giao diện của cả hai site giống hệt hiện tại sau khi deploy. [Q7]

## Initiative Trigger

- Lý do là cả hai: muốn tự đổi logo, theme, bản quyền trong Admin không cần sửa code hay deploy lại, và có một đợt sắp tới cần bộ nhận diện riêng. [Q1]

## Initial Scope Signal

- Workflow-selected scope: `feature`. [scope]
- Phạm vi sản phẩm đã xác nhận, logo: logo chọn từ thư viện Media; mặc định dùng chung một logo cho cả hai site và cho phép đặt logo riêng cho từng site khi cần; có bản cho giao diện tối (dark mode) và favicon. [Q3] [Q10]
- Phạm vi sản phẩm đã xác nhận, theme: chọn trong vài bộ theme dựng sẵn bằng một lần bấm; theme của Public site và của Admin được chọn độc lập. [Q4] [Q5]
- Phạm vi sản phẩm đã xác nhận, bản quyền: một chuỗi duy nhất dùng cho cả hai ngôn ngữ. [Q6]
- Ngoài phạm vi bản đầu: theme tự đổi theo lịch hoặc theo ngày; nhập CSS tùy ý hoặc tải phông chữ riêng; branding khác nhau theo từng trang hoặc từng ngôn ngữ. [Q8]

## Assumptions & Open Questions

None.
