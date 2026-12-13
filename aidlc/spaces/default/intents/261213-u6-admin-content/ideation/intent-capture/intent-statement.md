# Intent Statement – U6 `u6-admin-content`

## Problem Statement

- Chủ site không tự sửa được nội dung song ngữ (vi/en) trong admin, nên mỗi thay đổi nội dung đều phải đi đường vòng. [Q1]
- Việc sửa nội dung cũng cần được bảo vệ khỏi mất dữ liệu và ghi đè lẫn nhau. [Q1]

## Target Customer

- Người dùng trực tiếp là chủ site, một quản trị viên duy nhất; họ cần sửa nhanh mà không làm hỏng trang đang chạy. [Q2]

## Success Metrics

- Nội dung đã xuất bản hiện trên site công khai trong tối đa 10 giây sau khi lưu. [Q3]
- Lưu một bản cũ đè lên bản mới hơn luôn bị từ chối, nên dữ liệu không mất một cách âm thầm. [Q3]
- Bản nháp chưa lưu được giữ lại khi phiên đăng nhập hết hạn. [Q3]

## Initiative Trigger

- U6 là Unit kế tiếp trong thứ tự đã duyệt của chương trình, sau U5 `u5-media`; U6 cũng là nơi U5 chờ để đăng ký và hủy đăng ký ảnh đang dùng. [Q4]

## Initial Scope Signal

- Kế hoạch quy trình đã chọn cho công việc này: `feature` (workflow-selected). [scope]
- Ranh giới sản phẩm do chủ dự án xác nhận: bản đầu không làm blog (thuộc U7). [Q7]
- Bản đầu không làm lại thư viện ảnh; dùng lại phần đăng ký ảnh đang dùng của U5. [Q7]
- Bản đầu không có nhiều biên tập viên hay phân quyền; chỉ một quản trị viên. [Q7]

## Assumptions & Open Questions

None.
