# Competitive Analysis – Portfolio cá nhân

Đầu vào: `ideation/intent-capture/intent-statement.md` (vấn đề, người dùng, tiêu chí thành công) và `market-research-questions.md` (Q1–Q6).

## Các kênh cạnh tranh sự chú ý của nhà tuyển dụng

Nhà tuyển dụng và tech lead so sánh ứng viên qua ba kênh (Q2). Portfolio không thay thế các kênh này mà phải làm được điều chúng không làm được: cho thấy năng lực thiết kế và vận hành hệ thống bằng số liệu và một hệ thống thật đang chạy (intent-statement, Problem Statement).

| Kênh | Điểm mạnh | Điểm yếu với một Senior Backend Dev | Mức cạnh tranh |
| --- | --- | --- | --- |
| Hồ sơ LinkedIn / GitHub | Recruiter đã quen dùng; tìm kiếm được; miễn phí | Chỉ liệt kê vị trí và kỹ năng; không kể được bối cảnh, quy mô, trade-off; code công việc thường không public | Cao (kênh mặc định) |
| Blog trên nền tảng có sẵn (Viblo, dev.to, Hashnode, Medium) | Lượng người đọc sẵn có; không tốn công vận hành | Không gắn với CV và case study; không đo được công ty nào đã đọc; nền tảng sở hữu kênh phân phối | Trung bình |
| Portfolio dựng từ template của developer khác | Đẹp, nhanh có | Thường thiên frontend, nội dung cứng trong code, ít chiều sâu backend và vận hành | Trung bình |

## Bảng so sánh năng lực

Đánh giá: Strong / Adequate / Weak / Absent.

| Năng lực (từ tiêu chí thành công) | Portfolio này (mục tiêu) | LinkedIn / GitHub | Blog nền tảng | Portfolio template |
| --- | --- | --- | --- | --- |
| CV xem nhanh + tải PDF 1 click | Strong | Adequate | Absent | Adequate |
| Case study có số liệu, kiến trúc, trade-off | Strong | Weak | Adequate | Weak |
| Song ngữ Việt/Anh đầy đủ | Strong | Adequate | Weak | Weak |
| Tự cập nhật nội dung không cần deploy (≤ 10 giây) | Strong | Strong | Strong | Weak |
| Biết công ty nào đã xem (UTM) | Strong | Weak | Absent | Absent |
| Bằng chứng vận hành hệ thống thật (uptime, CI/CD, bảo mật) | Adequate (source private, Q4) | Absent | Absent | Weak |

## Table stakes và điểm khác biệt

**Table stakes** (thiếu là thua ngay so với các kênh trên):

- Trang tải nhanh, đạt Lighthouse ≥ 95 (intent-statement, Success Metrics).
- CV xem được ngay và tải PDF trong 1 click (intent-statement, Target Customer).
- Thông tin kinh nghiệm, kỹ năng nhất quán với LinkedIn.

**Ứng viên điểm khác biệt** (chưa chốt – Q3 để mở):

- Case study có số liệu đo được, sơ đồ kiến trúc và trade-off.
- Chính website là hệ thống production có bằng chứng vận hành.
- Blog kể lại quá trình xây hệ thống này, kể cả cách dùng AI-DLC.

## Định vị và ảnh hưởng của các quyết định

- Thị trường: công ty trong nước và nước ngoài/remote ngang nhau (Q6), nên song ngữ đầy đủ là đúng hướng và SEO phải phủ cả hai ngôn ngữ.
- Source code giữ private (Q4): tech lead không đọc được code, nên bằng chứng "website là một case study" phải nằm trong nội dung công khai (case study về chính hệ thống, sơ đồ, số liệu uptime/hiệu năng). Đây là đánh đổi so với khuyến nghị public repo trong 01-guideline-ky-thuat.md.
- Blog chỉ đăng trên portfolio tới khi ra mắt; việc đăng lại lên nền tảng khác với canonical URL tính sau (Q5).

## Assumptions & Open Questions

- Điểm khác biệt chính người xem phải nhận ra trong vài phút đầu chưa chốt; chủ site sẽ cập nhật sau (Q3). Cần chốt trước Rough Mockups vì nó quyết định nội dung trang chủ.
- Đánh giá Strong/Adequate/Weak trong bảng là nhận định định tính của bước này, chưa có số liệu khảo sát nhà tuyển dụng. [assumption]
