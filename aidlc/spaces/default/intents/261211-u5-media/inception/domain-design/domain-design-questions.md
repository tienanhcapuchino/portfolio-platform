# Câu hỏi Domain Design – U5 Media

Thiết kế miền của chương trình đã duyệt ở `docs/inception/domain-design/components.md` và `decisions.md`: component Media sở hữu `MediaAsset` và `MediaUsage`, Content đăng ký và hủy đăng ký chỗ dùng ảnh mỗi khi lưu, Media không gọi ngược Content (ADR-009). U5 dùng lại thiết kế đó. Các câu dưới chỉ chốt những điểm U5 làm cụ thể hơn: ai sở hữu việc đặt và gỡ ảnh bìa, và cách giữ nhất quán khi đặt và xóa cùng lúc.

## Q1. [Kiến trúc] Việc đặt và gỡ ảnh bìa của dự án thuộc component nào?

A. Content sở hữu (vì `Project.CoverMediaId` là dữ liệu của Content): Content đổi ảnh bìa rồi đăng ký hoặc hủy đăng ký chỗ dùng với Media, đúng ADR-009; U6 dùng lại cùng hành vi này
B. Media sở hữu: Media tự ghi `CoverMediaId` của dự án và chỗ dùng, nhưng phải gọi ngược Content (phá đồ thị không vòng của ADR-009)
X. Other (please specify)

[Answer]: A

## Q2. [Kiến trúc] Làm sao đảm bảo "xóa ảnh" và "đặt ảnh bìa bằng ảnh đó" không cùng thành công khi xảy ra đồng thời?

A. Dùng chung một cơ sở dữ liệu: đổi ảnh bìa và ghi chỗ dùng trong cùng một giao dịch; xóa ảnh kiểm tra chỗ dùng trong giao dịch có khóa dòng ảnh, nên một trong hai bị từ chối (AC7.3.4, AC7.4.5)
B. Chỉ kiểm tra ở tầng ứng dụng trước khi ghi, chấp nhận khe hở rất nhỏ vì chỉ có một admin
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Content sở hữu việc đặt và gỡ ảnh bìa dự án, rồi đăng ký hoặc hủy đăng ký chỗ dùng với Media (đúng ADR-009, Media không gọi ngược Content).
- Q2: Đổi ảnh bìa và ghi chỗ dùng trong cùng một giao dịch; xóa ảnh kiểm tra trong giao dịch có khóa dòng ảnh, nên đặt và xóa đồng thời thì một trong hai bị từ chối.

- Looks correct
- Request changes

[Answer]: Looks correct
