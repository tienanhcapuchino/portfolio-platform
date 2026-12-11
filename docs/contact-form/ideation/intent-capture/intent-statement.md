# Intent Statement – U8 Liên hệ

## Problem Statement

- Công việc là Unit U8 `u8-contact`: bắt đầu làm kênh liên hệ của site. [desc]
- Vấn đề cần giải quyết có hai phần đi cùng nhau: site cần có kênh liên hệ, và kênh đó phải chống lạm dụng ngay từ lần ra mắt đầu. [Q1]

## Target Customer

- Người gửi tin gồm nhà tuyển dụng, HR và khách hàng tiềm năng, kèm đồng nghiệp và người đọc blog muốn trao đổi kỹ thuật. [Q2]
- Người nhận tin là chủ site, người đọc tin trong inbox của trang admin. [Q5]

## Success Metrics

- Tin hợp lệ gửi từ trang công khai tới được inbox admin, và khi có lỗi tạm thời người gửi vẫn giữ nội dung đã nhập. [Q3]
- Spam và bot bị chặn mà người gửi thật không bị chặn nhầm, kiểm bằng tay trước khi ra mắt. [Q3]
- Chủ site mở inbox, đọc, đánh dấu đã đọc và xóa được một tin, kiểm bằng tay. [Q3]

## Initiative Trigger

- Không có lý do khẩn: U8 được làm vì là Unit kế tiếp theo thứ tự trong kế hoạch. [Q4]

## Initial Scope Signal

- Plan của công việc này là `feature` (workflow-selected). [scope]
- Lần ra mắt đầu dùng lại khóa Cloudflare Turnstile của trang đăng nhập admin cho form công khai, và giới hạn tần suất ở API là lớp thứ hai độc lập với Cloudflare. [Q7]
- Lần ra mắt đầu chỉ lưu tên, email, nội dung và hash IP của người gửi (không lưu IP thô), tự xóa tin sau 6 tháng, và chủ site xóa tay được bất kỳ lúc nào. [Q8]
- Chủ site biết có tin mới bằng cách mở inbox trong admin; không có email báo tin. [Q5]

### Ngoài phạm vi của lần đầu

- Trả lời tin từ trong admin. [Q6]
- Đính kèm file trong form. [Q6]
- Email báo tin mới, phân luồng thư, gắn nhãn và tìm kiếm trong inbox. [Q6]

## Assumptions & Open Questions

None.
