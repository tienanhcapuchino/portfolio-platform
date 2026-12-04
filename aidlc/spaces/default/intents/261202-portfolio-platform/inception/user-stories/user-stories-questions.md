# User Stories – Câu hỏi lập kế hoạch

Đầu vào: `inception/requirements-analysis/requirements.md` (FR1–FR13, NFR1–NFR12, OQ1–OQ6), `inception/practices-discovery/team-practices.md`. Những gì đã chốt ở các bước trước (persona gốc trong intent-statement, quyết định Q1–Q8 của Requirements Analysis) được dùng lại, không hỏi lại.

Quyết định thực hiện (xem `user-stories-assessment.md`): **Execute**; site có giao diện công khai, giao diện admin và nhiều nhóm người dùng.

## Q1. [Sản phẩm] Bộ persona

Intent-statement đã nêu ba nhóm người dùng: recruiter/HR, tech lead/CTO (xem public) và chủ site (admin duy nhất). Câu hỏi này chốt số persona dùng để viết story; số persona quyết định story được viết từ góc nhìn của ai.

- A. 3 persona như intent-statement: Recruiter/HR, Tech lead/CTO, Chủ site (admin)
- B. 4 persona: như A, thêm "Người nhận link CV" (vào site qua `utm_campaign`, cần thấy CV và case study nhanh nhất)
- C. 2 persona: gộp Recruiter/HR và Tech lead/CTO thành "Khách xem public", cộng Chủ site
- X. Other (please specify)

[Answer]: B

## Q2. [Sản phẩm] Cách chia nhóm story (breakdown)

Có 13 nhóm yêu cầu chức năng (FR1–FR13) nên cần một cách nhóm ổn định cho ID `US{group}.{seq}`.

- A. Theo nhóm yêu cầu chức năng (mỗi FR là một epic, ví dụ US1.x cho Song ngữ, US4.x cho Liên hệ), gắn persona cho từng story
- B. Theo persona (epic cho khách xem public, epic cho chủ site), bên trong chia theo hành trình
- C. Theo miền nghiệp vụ (Nội dung, Tương tác, Vận hành, Hạ tầng)
- X. Other (please specify)

[Answer]: B

## Q3. [Sản phẩm] Độ chi tiết của story

Chủ dự án làm một mình, dưới 5 giờ/tuần, nên story nhỏ giúp kế hoạch Unit/bolt sau này sát thực tế; story quá nhỏ làm tài liệu nặng.

- A. Mịn: tách CRUD, tách từng luồng lỗi (khoảng 45–60 story, mỗi story làm xong trong 1–3 giờ)
- B. Vừa: mỗi nhóm con của FR (ví dụ FR4.1–FR4.4) thành một story, sad path nằm trong tiêu chí chấp nhận (khoảng 30–40 story)
- C. Thô: mỗi FR một story lớn (khoảng 13–15 story)
- X. Other (please specify)

[Answer]: B

## Q4. [Sản phẩm] Cách gán mức ưu tiên (MoSCoW)

Điều kiện ra mắt (FR13) đòi 3 case study, 2 bài blog, CV hai ngôn ngữ và trang chính sách riêng tư. Mức ưu tiên của story sẽ là đầu vào để Delivery Planning chốt ranh giới MVP.

- A. Must = mọi thứ cần có trước khi chuyển apex (toàn bộ FR1–FR8, FR10, FR11, FR13); Should = thống kê/UTM (FR9) và theo dõi uptime (FR12.4); Could = phần còn lại
- B. Must = lõi nhỏ nhất (trang public, song ngữ, CRUD nội dung, xuất bản không cần deploy, đăng nhập admin); Should = form liên hệ, tải CV, media; Could = thống kê, backup tự động
- C. Để tôi (agent) đề xuất theo FR13 và bạn chỉnh ở bước duyệt
- X. Other (please specify)

[Answer]: B

## Q5. [Sản phẩm] Ngôn ngữ giao diện admin (câu hỏi mở OQ5 của Requirements Analysis)

Requirements đang mặc định tiếng Anh cho admin (FR6.6) và hẹn xác nhận ở bước này.

- A. Chỉ tiếng Anh
- B. Chỉ tiếng Việt
- C. Song ngữ, chủ site đổi được trong admin
- X. Other (please specify)

[Answer]: B

## Q6. [Sản phẩm] Điểm khác biệt chính trên trang chủ (câu hỏi mở OQ6)

Scope-document yêu cầu chốt điều này trước Domain Design/User Stories; nó quyết định story cho phần đầu trang chủ mà người xem nhìn thấy đầu tiên.

- A. Hệ thống đang chạy là bằng chứng: portfolio chính là case study (API, admin, CI/CD, hạ tầng, đo được)
- B. Con số và kết quả từ các dự án backend thật (quy mô, hiệu năng, tác động)
- C. Blog kỹ thuật: thể hiện cách suy nghĩ và trade-off
- X. Other (please specify)

[Answer]: A và B (hệ thống đang chạy là bằng chứng, kèm số liệu từ dự án backend thật)

## Q7. [Sản phẩm] Các trường hợp biên reviewer đã nêu (R-03 của review Requirements Analysis)

Reviewer chỉ ra bảy trường hợp biên chưa chốt. Story cần tiêu chí chấp nhận cho chúng. Hành vi đề xuất cho từng điểm:

- Mất cả thiết bị 2FA lẫn mã khôi phục: chủ site chạy lệnh reset 2FA trên VPS (qua SSH, sau Cloudflare Access); không có đường khôi phục qua giao diện web
- Đăng nhập sai: khóa 15 phút sau 5 lần sai liên tiếp
- Hai tab sửa cùng một bài: lưu sau thấy cảnh báo xung đột và chọn ghi đè hoặc tải lại; không ghi đè âm thầm
- Xuất bản bài chỉ có một ngôn ngữ: cho phép, bản ngôn ngữ kia hiện thông báo theo FR1.2; slug trùng thì bị từ chối với thông báo rõ
- Tin nhắn liên hệ quá 6 tháng đã xóa: bản backup cũ giữ tối đa 30 ngày rồi bị xóa, nên dữ liệu biến mất hoàn toàn trong ≤ 7 tháng
- `backup-check.yml` lệch: báo qua kênh chủ site đã dùng cho cảnh báo uptime (xem câu hỏi tiếp theo trong Domain/Infra)
- Xóa media đang được dùng: chặn xóa và liệt kê nội dung đang dùng nó

- A. Chấp nhận toàn bộ hành vi đề xuất trên làm tiêu chí chấp nhận
- B. Chấp nhận phần lớn, tôi sẽ nêu điểm cần đổi ở bước tóm tắt
- C. Chưa chốt: để Domain Design quyết, story chỉ ghi "theo chính sách sẽ chốt"
- X. Other (please specify)

[Answer]: C

## Q8. [Sản phẩm] Yêu cầu vận hành (backup, deploy, uptime) có thành story không

FR11 (backup/khôi phục), FR12 (triển khai, uptime) và nhiều NFR mô tả việc hệ thống phải làm, không phải việc người dùng thao tác trên giao diện.

- A. Viết thành story từ góc nhìn chủ site ("Là chủ site, tôi muốn có bản backup mỗi ngày để khôi phục được trong 8 giờ"), có tiêu chí Given/When/Then
- B. Không viết story; ghi `Deferred` trong traceability sang các stage Infrastructure Design / Observability / Deployment, vì đó là việc kỹ thuật
- C. Chỉ viết story cho phần chủ site thấy được (nhận cảnh báo uptime, nhận báo lỗi backup-check); phần còn lại `Deferred`
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
