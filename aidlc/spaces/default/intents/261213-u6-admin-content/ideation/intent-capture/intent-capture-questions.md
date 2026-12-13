# Intent Capture – Câu hỏi làm rõ (U6 `u6-admin-content`)

## Sources

- [desc] Initial description: "bắt đầu U6 u6-admin-content"
- [scope] Workflow-selected scope: `feature`.
- [memory:M1] `aidlc/spaces/default/memory/project.md#Forbidden`: "NEVER đề xuất hoặc sử dụng dịch vụ AWS (S3, RDS, Lambda, CloudFormation, CDK, SSM…). (affirmed 2026-12-02)"
- [memory:M2] `aidlc/spaces/default/memory/project.md#Mandated`: "ALWAYS chạy `pwsh -File scripts/verify.ps1` và để nó xanh trước khi đề nghị duyệt bất kỳ thay đổi nào. (affirmed 2026-12-02)"

Ngữ cảnh: Unit này là một phần của chương trình `261202-portfolio-platform`. Tài liệu đã duyệt `docs/inception/units-generation/unit-of-work.md` mô tả U6 là "quản lý nội dung song ngữ trong admin, trừ blog" (Profile, Experience, Skill, Project và trang chính sách). Các câu hỏi dưới đây xác nhận lại ý định cho riêng U6; gợi ý trong từng câu lấy từ tài liệu đó và chỉ là gợi ý, bạn quyết định.

## Q1. [Chủ sản phẩm] Vấn đề cần giải quyết
Hiện nội dung trên site (hồ sơ, kinh nghiệm, kỹ năng, dự án, trang chính sách) được tạo bằng dữ liệu mẫu và chưa có màn hình nào để chủ site tự sửa trong admin. Vấn đề chính U6 cần giải quyết là gì?

- A. Chủ site không tự sửa được nội dung song ngữ (vi/en): mỗi thay đổi phải nhờ sửa dữ liệu trực tiếp.
- B. Sửa được nhưng dễ mất dữ liệu hoặc ghi đè nhau (không có kiểm soát phiên bản, không giữ bản nháp).
- C. Cả A và B.
- D. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: C. Cả A và B.

## Q2. [Chủ sản phẩm] Người dùng chính và nỗi đau
Ai là người dùng trực tiếp của U6, và họ gặp khó khăn gì khi cập nhật nội dung?

- A. Chỉ chủ site (một quản trị viên): cần sửa nhanh, không sợ hỏng trang đang chạy.
- B. Chủ site và người xem site (người xem cần thấy nội dung đúng ngôn ngữ, không lỗi sau khi sửa).
- C. Nhiều biên tập viên cùng sửa.
- D. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: A. Chỉ chủ site (một quản trị viên).

## Q3. [Chủ sản phẩm] Thế nào là thành công
Số đo nào cho biết U6 thành công? (Tài liệu chương trình nêu: nội dung đổi hiện trên site trong tối đa 10 giây sau khi lưu, ở US3.12.)

- A. Nội dung đã xuất bản hiện trên site công khai trong tối đa 10 giây sau khi lưu.
- B. Như A, và lưu một bản cũ đè lên bản mới hơn luôn bị từ chối (không mất dữ liệu âm thầm).
- C. Như B, và bản nháp chưa lưu được giữ lại khi hết phiên đăng nhập.
- D. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: C. Như B, và bản nháp chưa lưu được giữ lại khi hết phiên đăng nhập.

## Q4. [Chủ sản phẩm] Vì sao làm ngay bây giờ
Điều gì khiến U6 được làm lúc này?

- A. Là Unit kế tiếp trong thứ tự đã duyệt (sau U5 `u5-media`, đã deploy ngày 2026-12-13); U6 cũng là chỗ U5 chờ để đăng ký và hủy đăng ký ảnh đang dùng.
- B. Cần cập nhật nội dung thật cho site đang chạy (không còn dùng dữ liệu mẫu).
- C. Cả A và B.
- D. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: A. Là Unit kế tiếp trong thứ tự đã duyệt (sau U5).

## Q5. [Chủ sản phẩm] Người quyết định phạm vi và ưu tiên
Ai quyết định phạm vi và thứ tự ưu tiên của U6, và ai chỉ góp ý?

- A. Chủ dự án (một người) quyết định tất cả; không có người góp ý khác.
- B. Chủ dự án quyết định; có người góp ý bên ngoài (ví dụ người xem thử, người hướng dẫn).
- C. Not identified (chưa xác định).
- X. Other (please specify)

[Answer]: A. Chủ dự án (một người) quyết định tất cả; không có người góp ý khác.

## Q6. [Chủ sản phẩm] Giao tiếp và báo cáo tiến độ
Có yêu cầu báo cáo hay nhịp trao đổi nào cho U6 không?

- A. None: chủ dự án tự theo dõi qua các cổng duyệt của quy trình.
- B. Có báo cáo định kỳ cho một người khác (nêu ai và bao lâu một lần).
- C. Not applicable (không áp dụng).
- X. Other (please specify)

[Answer]: A. None: chủ dự án tự theo dõi qua các cổng duyệt của quy trình.

## Q7. [Chủ sản phẩm] Bản đầu của U6 chưa làm gì
Theo tài liệu, blog thuộc U7 và thư viện ảnh thuộc U5 (đã xong). Bản đầu của U6 nên **không** làm những gì? (chọn tất cả đáp án phù hợp)

- A. Không làm blog (bài viết, lịch xuất bản, RSS): thuộc U7.
- B. Không làm lại thư viện ảnh: dùng lại phần đăng ký ảnh đang dùng của U5.
- C. Không làm nhiều biên tập viên và phân quyền: chỉ một quản trị viên.
- D. None (không loại trừ gì thêm).
- X. Other (please specify)

[Answer]: A, B, C.

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
