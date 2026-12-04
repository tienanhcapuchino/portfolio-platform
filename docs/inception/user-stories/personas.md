# Personas – Portfolio cá nhân cho Senior Backend Dev

Nguồn: intent-statement và scope-document (ba nhóm người dùng gốc), `requirements.md` (FR3, FR9), và quyết định [Q1] trong `user-stories-questions.md` (4 persona, thêm "Người nhận link CV").

## Xếp hạng ưu tiên

- P1 Recruiter/HR: người dùng public quan trọng nhất; quyết định có liên hệ hay không.
- P4 Chủ site: người duy nhất vận hành hệ thống; mọi nội dung đi qua họ.
- P2 Tech lead/CTO: đánh giá chiều sâu kỹ thuật, đọc case study và blog.
- P3 Người nhận link CV: nhóm con của P1/P2 vào qua link kèm `utm_source=cv`; đáng chú ý vì dashboard đếm theo họ.

## P1 – Recruiter/HR ("Linh")

- **Vai trò**: tuyển dụng IT tại công ty phần mềm, xem nhiều hồ sơ mỗi ngày.
- **Mục tiêu**: nắm trong vài phút ứng viên làm được gì, ở mức nào, và tải CV để chuyển tiếp.
- **Nỗi đau**: portfolio dài dòng, tải chậm, CV không đúng ngôn ngữ, khó tìm cách liên hệ.
- **Ngữ cảnh**: dùng điện thoại hoặc laptop; có thể đọc tiếng Việt hoặc tiếng Anh.

## P2 – Tech lead/CTO ("Minh")

- **Vai trò**: người đánh giá kỹ thuật cuối cùng cho vị trí Senior Backend.
- **Mục tiêu**: thấy kiến trúc, trade-off và kết quả đo được; kiểm chứng rằng hệ thống chạy thật.
- **Nỗi đau**: case study chỉ có lời mô tả, không có bằng chứng; blog thiếu chiều sâu.
- **Ngữ cảnh**: laptop, đọc kỹ; thường ưu tiên bản tiếng Anh.

## P3 – Người nhận link CV ("Hà")

- **Vai trò**: bất kỳ ai (P1 hoặc P2) nhận CV kèm link, ví dụ `?utm_source=cv&utm_campaign=fpt-software`.
- **Mục tiêu**: bấm link và thấy ngay nội dung liên quan, không phải tìm.
- **Nỗi đau**: link dẫn tới trang lỗi hoặc trang quá chung chung; bị chặn bởi thử thách bot khó hiểu.
- **Ngữ cảnh**: thường là điện thoại hoặc email client; có thể chặn analytics (giới hạn đã chấp nhận, FR9.3).

## P4 – Chủ site ("Tiến Anh", admin duy nhất)

- **Vai trò**: Senior Backend Dev, đồng thời là nhà phát triển và người vận hành.
- **Mục tiêu**: tự cập nhật nội dung song ngữ qua admin, không sửa code hay deploy; biết công ty nào đã mở link; hệ thống an toàn và khôi phục được.
- **Nỗi đau**: dưới 5 giờ/tuần, một mình vận hành VPS dùng chung với Odoo; sợ khóa mình ngoài admin hoặc mất dữ liệu.
- **Ngữ cảnh**: desktop; giao diện admin tiếng Việt ([Q5]).

## Quan hệ giữa các persona

- P3 là nhóm con của P1 và P2; story của P3 chỉ thêm phần nhận biết nguồn (UTM), mọi story public khác áp dụng cho cả ba.
- P4 tạo nội dung mà P1, P2, P3 tiêu thụ; mọi story xuất bản của P4 có story đối ứng ở phía public.

## Sources

- `ideation/intent-capture/intent-statement.md`, `ideation/scope-definition/scope-document.md`
- `inception/requirements-analysis/requirements.md` (FR3, FR9, FR13)
- `inception/user-stories/user-stories-questions.md` ([Q1], [Q5])
