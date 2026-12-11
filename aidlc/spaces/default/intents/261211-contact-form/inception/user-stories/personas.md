# Personas – U8 Liên hệ

Căn cứ: `intent-statement.md` (người gửi và người nhận), `requirements.md` và câu trả lời Q1 của `user-stories-questions.md` (tách từng nhóm người gửi).

## Danh sách persona

| ID | Persona | Mục tiêu | Điều khó chịu | Bối cảnh |
| --- | --- | --- | --- | --- |
| P1 | Nhà tuyển dụng | Liên hệ nhanh chủ site về một vị trí mà không cần tài khoản hay email riêng | Form lỗi làm mất đoạn giới thiệu dài đã soạn | Thường dùng máy tính, đôi khi điện thoại, thường qua mạng công ty (cùng một IP ra ngoài) |
| P2 | HR | Gửi lời mời phỏng vấn hoặc hỏi thông tin hồ sơ | Bị chặn nhầm vì nhiều đồng nghiệp cùng IP; không biết tin đã đi chưa | Mạng công ty dùng chung IP |
| P3 | Khách hàng tiềm năng | Hỏi về dịch vụ hoặc dự án và biết tin đã được nhận | Thông báo lỗi mơ hồ, không biết phải làm gì | Có thể dùng điện thoại, có thể tiếng Anh hoặc tiếng Việt |
| P4 | Đồng nghiệp | Trao đổi kỹ thuật ngắn, thường gõ có dấu và đoạn code ngắn | Giới hạn độ dài thiếu rõ làm mất nội dung | Quen dùng bàn phím, kỳ vọng thao tác nhanh |
| P5 | Người đọc blog | Hỏi hoặc góp ý sau khi đọc một bài | Phải qua quá nhiều bước xác minh | Đến từ trang blog hoặc tìm kiếm |
| P6 | Chủ site | Đọc, đánh dấu và xóa tin; không muốn spam; giữ ít dữ liệu cá nhân | Hộp thư đầy spam, tin cũ tồn đọng, dữ liệu người gửi lưu quá lâu | Dùng máy tính trong trang admin, một người dùng duy nhất |

## Quan hệ và thứ tự ưu tiên

1. P6 Chủ site: người nhận và người chịu trách nhiệm dữ liệu; mọi câu chuyện quản lý và xóa dữ liệu thuộc về P6.
2. P1, P2 (nhà tuyển dụng, HR): nhóm người gửi giá trị nhất theo Ideation; được dùng làm persona chính cho câu chuyện gửi tin.
3. P3, P4, P5: nhóm người gửi còn lại, dùng chung các câu chuyện gửi tin; mỗi nhóm bổ sung một góc kiểm thử (khách quốc tế, nội dung dài có dấu, đường vào từ blog).

## Assumptions & Open Questions

None.
