# User Stories Assessment – U8 Liên hệ

## Decision

Execute.

## Rationale

U8 có tính năng hướng người dùng ở cả hai phía (trang công khai cho người gửi, inbox admin cho chủ site), nhiều nhóm người dùng và logic chống lạm dụng nhiều lớp, nên câu chuyện giúp chia công việc thành các lát cắt dọc kiểm thử được cho Unit và Bolt kế tiếp.

## Factors considered

- Loại công việc: tính năng mới (plan `feature`) trên nền brownfield.
- Phạm vi hướng người dùng: có (trang `/contact`, màn Tin nhắn).
- Độ phức tạp: trung bình, gồm xác minh Turnstile, giới hạn tần suất, hash IP, tác vụ nền tự xóa.
- Căn cứ: `requirements.md` (FR1–FR4, NFR1–NFR10).

## Key areas where stories add the most value

- Gửi tin và giữ nội dung khi lỗi (tránh mất tin của người gửi thật).
- Phối hợp ba lớp chống lạm dụng mà không chặn nhầm người gửi thật.
- Quản lý inbox và tự xóa dữ liệu theo giới hạn 6 tháng.

## Assumptions & Open Questions

None.
