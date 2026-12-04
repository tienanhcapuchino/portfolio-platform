# Domain Design – Câu hỏi làm rõ

Đầu vào: `requirements.md` (FR1–FR13, NFR1–NFR12), `stories.md` (US1.1–US4.10), `team-practices.md`, và các tài liệu Refined Mockups đã duyệt. Điều đã chốt ở bước trước không hỏi lại: stack (Next.js web, Vite + React admin, .NET 10 Minimal API, PostgreSQL 17 của host, RustFS + R2), trang public lấy dữ liệu qua API, CV PDF được sinh từ dữ liệu profile/kinh nghiệm, admin chỉ tiếng Việt, soft delete cho dự án và blog.

Phần dưới gồm hai nhóm: cách chia thành các khối xây dựng (Q1–Q2), và các trường hợp biên mà các story đã để lại cho bước này quyết định (Q3–Q11: bảy trường hợp biên R-03 và phạm vi chính sách riêng tư R-07). Mọi con số trong các lựa chọn là đề xuất của bước này; chọn lựa chọn nào tức là bạn xác nhận con số đó.

## Q1. [Kiến trúc] Chia hệ thống thành những khối xây dựng (component) nào
Một component là phần mã bạn viết, có logic, dữ liệu và vòng đời riêng. Database, RustFS, Umami, Turnstile là thứ các component dùng, không phải component. Cách chia quyết định mỗi thực thể (profile, dự án, bài viết, tin nhắn, ảnh, phiên đăng nhập...) thuộc về ai, và là đầu vào để Units Generation gom thành Unit.

- A. Tám component. Hai ứng dụng giao diện: PublicSite (Next.js) và AdminApp (Vite + React). Sáu component backend: Content (profile, kinh nghiệm, kỹ năng, dự án, bài viết, trạng thái xuất bản, lịch, sinh CV PDF), Identity (tài khoản admin, phiên, 2FA, mã khôi phục, khóa đăng nhập), Media (ảnh, xử lý ảnh, theo dõi chỗ đang dùng), Contact (tin nhắn, xóa sau 6 tháng), Analytics (lượt tải CV, tổng hợp số liệu), LaunchReadiness (danh sách kiểm tra ra mắt). Khớp với proto-Unit U2–U9 và dễ chia Unit; mỗi bên đổi theo lý do riêng.
- B. Năm component. PublicSite, AdminApp, và ba component backend gộp rộng hơn: Content (gồm Media và Contact), Identity, Operations (Analytics + LaunchReadiness). Ít ranh giới hơn nhưng Content phình to, gộp thứ có vòng đời khác nhau (ảnh, tin nhắn tự xóa).
- C. Ba component: PublicSite, AdminApp và một component backend "Core" chứa mọi thứ. Ít mã khung nhất, nhưng không có ranh giới nội bộ nên U2–U9 sửa chung một khối và dễ phụ thuộc lẫn nhau.
- X. Other (please specify)

[Answer]: A

## Q2. [Kiến trúc] Số liệu lượt xem và lượt tải CV nằm ở đâu
Dashboard admin (US3.19) cần lượt xem, trang xem nhiều, lượt xem theo `utm_campaign` và lượt tải CV. Hướng dẫn kỹ thuật dùng Umami để đo lượt xem, nhưng yêu cầu FR3.2 và US2.2 đòi mỗi lượt tải CV thành công có bản ghi kèm ngôn ngữ và `utm_campaign`. Người chặn analytics sẽ không được Umami đếm (FR9.3, đã chấp nhận).

- A. Umami là nguồn của lượt xem, trang xem nhiều và UTM; API tự ghi bản ghi lượt tải CV (DownloadEvent) vào database portfolio, nên đếm đúng cả khi người xem chặn script. Component Analytics gom hai nguồn cho dashboard.
- B. API tự ghi mọi thứ (cả lượt xem) vào database portfolio, không dùng Umami cho dashboard. Một nguồn duy nhất, nhưng phải tự viết thu thập lượt xem, tăng mã và bảo trì.
- C. Chỉ Umami: lượt tải CV gửi như sự kiện tùy chỉnh lên Umami, không có bản ghi trong database. Ít mã nhất, nhưng lượt tải của người chặn analytics không được đếm, lệch với FR3.2.
- X. Other (please specify)

[Answer]: A

## Q3. [Bảo mật] Khóa đăng nhập admin sau nhiều lần sai (R-03, US3.1)
Admin có một tài khoản duy nhất và đã nằm sau Cloudflare Access. Khóa tài khoản chặn dò mật khẩu, nhưng chính nó cũng cho kẻ tấn công một cách khóa chủ site ra ngoài. Lỗi hiển thị cho người dùng vẫn là lỗi chung, không lộ tài khoản tồn tại hay không (AC3.1.3).

- A. Sau 5 lần sai liên tiếp khóa 15 phút; mỗi lần bị khóa liên tiếp tiếp theo gấp đôi thời gian, tối đa 24 giờ; đăng nhập đúng thì đặt lại bộ đếm. Mọi lần khóa ghi vào log.
- B. Sau 10 lần sai khóa cố định 30 phút. Đơn giản hơn, ít bị khóa nhầm hơn, nhưng chống dò mật khẩu yếu hơn.
- C. Không khóa tài khoản; chỉ giới hạn tần suất theo IP ở API và Cloudflare. Không có chuyện bị khóa ra ngoài, nhưng một mật khẩu bị dò vẫn bị thử liên tục từ nhiều IP.
- X. Other (please specify)

[Answer]: A

## Q4. [Bảo mật] Khôi phục khi mất cả thiết bị 2FA lẫn 10 mã khôi phục (R-03, US3.3)
Hệ thống chưa có dịch vụ email (email báo tin nhắn mới là việc sau ra mắt), và chỉ có một admin. Cần một đường vào cuối cùng mà không mở cửa sau cho người lạ.

- A. Lệnh dòng lệnh chạy trên VPS (cần quyền SSH của user `deploy`, vốn đã nằm sau Cloudflare Access): đặt lại 2FA của admin, buộc thiết lập lại và cấp 10 mã mới; mỗi lần chạy ghi audit log. Không có đường nào qua web. Cần thêm một lệnh nhỏ trong Identity.
- B. Không thêm mã: ghi thủ tục trong tài liệu khôi phục (xóa bản ghi 2FA bằng SQL trên PostgreSQL của host, rồi đăng nhập lại để thiết lập mới). Không có thêm mã để bảo trì, nhưng dễ sai khi thao tác tay lúc khẩn cấp.
- C. Đặt lại qua email. Cần dịch vụ email, nghĩa là thêm yêu cầu mới ngoài phạm vi hiện tại, và email trở thành điểm yếu của 2FA.
- X. Other (please specify)

[Answer]: A

## Q5. [Nội dung] Hai tab sửa cùng một bài (R-03, US3.5)
Nếu mở cùng một bài ở hai tab, tab lưu sau có thể ghi đè thay đổi của tab lưu trước mà không ai biết.

- A. Khóa lạc quan: mỗi bản ghi có số phiên bản; lưu ở tab sau bị từ chối kèm thông báo "bản này đã được sửa ở nơi khác", cho chọn tải lại hoặc ghi đè, và nội dung đang gõ không mất. Cần thêm trường phiên bản.
- B. Bản lưu sau thắng, im lặng. Không thêm mã, nhưng có thể mất nội dung mà không biết.
- C. Chỉ một tab được sửa tại một thời điểm (khóa soạn thảo); tab khác chỉ xem. An toàn nhưng phức tạp hơn và dễ bị kẹt khóa nếu tab đóng đột ngột.
- X. Other (please specify)

[Answer]: A

## Q6. [Nội dung] Xuất bản khi mới có một ngôn ngữ (R-03, US3.8)
Điều kiện ra mắt đòi đủ hai ngôn ngữ (FR13.1), nhưng trong lúc viết có thể mới xong một bản. US1.2 đã quy định bản chưa có thì hiện thông báo, không lỗi 404.

- A. Cho xuất bản khi có ít nhất một ngôn ngữ; admin hiện cảnh báo "thiếu bản tiếng ..." lúc xuất bản; public hiện thông báo ở bản thiếu; danh sách kiểm tra ra mắt vẫn đòi đủ hai ngôn ngữ cho case study và blog.
- B. Chỉ cho xuất bản khi đủ cả hai ngôn ngữ (nháp thì lưu được một ngôn ngữ). Không bao giờ có trang thiếu bản, nhưng không đăng nhanh được một bản rồi dịch sau.
- C. Như A, nhưng bắt chủ site tick xác nhận "xuất bản chỉ một ngôn ngữ" mới cho lưu.
- X. Other (please specify)

[Answer]: A

## Q7. [Nội dung] Slug trùng, kể cả với mục đã xóa mềm (R-03, US3.8)
Hai ngôn ngữ dùng chung một slug (FR1.2), nên slug phải duy nhất trong từng loại nội dung (dự án, bài viết). Câu hỏi là mục đã xóa mềm (nằm trong thùng rác, khôi phục được, US3.11) có còn "giữ" slug hay không.

- A. Slug duy nhất trong từng loại nội dung, tính cả mục trong thùng rác; trùng thì từ chối và gợi ý slug khác. Khôi phục không bao giờ gặp xung đột.
- B. Slug chỉ duy nhất giữa các mục chưa xóa; slug của mục trong thùng rác dùng lại được, và khôi phục mà trùng thì phải đổi slug trước.
- C. Tự thêm hậu tố (`-2`) khi trùng, không từ chối. Ít bị cản trở nhất nhưng đường dẫn công khai không còn như chủ site đặt, ảnh hưởng link CV đã gửi.
- X. Other (please specify)

[Answer]: A

## Q8. [Nội dung] Xóa ảnh đang được dùng trong bài hoặc dự án (R-03, US3.16)
FR7.4 chỉ yêu cầu cảnh báo khi xóa media đang dùng; US3.16 để mở việc chặn hẳn hay cho tiếp tục.

- A. Chặn: liệt kê các bài/dự án đang dùng ảnh và chỉ cho xóa sau khi gỡ ảnh khỏi các nội dung đó. Không bao giờ có ảnh vỡ trên public.
- B. Cảnh báo kèm danh sách nội dung đang dùng, nhưng cho xóa tiếp nếu chủ site xác nhận; ảnh trong nội dung đó sẽ vỡ. Đúng nguyên văn FR7.4, nhiều linh hoạt nhưng có thể làm vỡ trang public.
- C. Chặn nếu ảnh được dùng trong nội dung đã xuất bản; cho xóa nếu chỉ được dùng trong nháp hoặc thùng rác (kèm cảnh báo).
- X. Other (please specify)

[Answer]: A

## Q9. [Dữ liệu] Tin nhắn đã bị xóa còn nằm trong backup bao lâu (R-03, US3.18)
Tin nhắn liên hệ tự xóa sau 6 tháng (FR4.4), nhưng bản dump database hằng ngày lên R2 (FR11.1) vẫn chứa tin đã xóa cho tới khi chính bản dump đó bị xoay vòng. Chính sách riêng tư (FR2.3) phải nêu đúng thời gian này. Backup lưu trên R2 gần như không tốn chi phí lưu trữ.

- A. Giữ backup 30 ngày (xoay vòng). Tin đã xóa biến khỏi mọi backup sau tối đa 30 ngày; chính sách nêu "6 tháng, và tối đa thêm 30 ngày trong backup". Cân bằng giữa số điểm khôi phục và thời gian lưu dữ liệu cá nhân.
- B. Giữ backup 7 ngày. Dữ liệu đã xóa biến nhanh nhất, nhưng chỉ có 7 điểm khôi phục, lỗi dữ liệu phát hiện muộn hơn 7 ngày thì không quay lại được.
- C. Giữ backup 90 ngày. Nhiều điểm khôi phục nhất; tin đã xóa còn tới khoảng 9 tháng, chính sách phải nêu "6 tháng, và tối đa thêm 90 ngày trong backup".
- X. Other (please specify)

[Answer]: B

## Q10. [Vận hành] Báo cho chủ site khi backup hằng ngày thất bại (R-03, US4.1)
Backup chạy trên VPS trước 04:00 giờ Việt Nam. Nếu nó lỗi âm thầm thì RPO 24 giờ (NFR4) không còn đúng. Chưa có dịch vụ email; chủ site đã cần một dịch vụ giám sát bên ngoài VPS cho uptime (FR12.4).

- A. Dùng "heartbeat" của dịch vụ giám sát bên ngoài đó: backup gọi một URL khi chạy xong; không nhận được tín hiệu đúng giờ thì dịch vụ cảnh báo chủ site. Bắt được cả lỗi và trường hợp VPS không chạy được, trong vòng một ngày. Cần dịch vụ có hỗ trợ heartbeat.
- B. Ghi lỗi vào Seq trên VPS và đặt cảnh báo trong Seq. Không thêm dịch vụ, nhưng nếu VPS hỏng hoặc Seq hỏng thì không có cảnh báo.
- C. Chỉ dựa vào `backup-check.yml` hằng tuần: workflow lỗi thì GitHub gửi email. Không thêm gì, nhưng phát hiện chậm tới 7 ngày.
- X. Other (please specify)

[Answer]: A

## Q11. [Riêng tư] Phạm vi trang chính sách riêng tư và banner cookie (R-07, US1.13)
Site đo lượt xem bằng Umami (không dùng cookie, dựa trên chủ yếu số liệu tổng hợp), nhận tham số UTM, lưu hash IP trong tin nhắn liên hệ, dùng Cloudflare Turnstile và Cloudflare ở biên. Cookie của ứng dụng chỉ có phiên admin. Đây là mô tả kỹ thuật, không phải tư vấn pháp lý; chủ site tự chịu trách nhiệm về nội dung chính sách.

- A. Chính sách nêu: dữ liệu form liên hệ (tên, email, nội dung, hash IP) lưu 6 tháng (cộng thời gian trong backup theo Q9); số liệu lượt xem ẩn danh qua Umami và tham số UTM; Cloudflare và Turnstile xử lý ở biên; không dùng cookie theo dõi. Không có banner cookie.
- B. Như A, kèm một dòng thông báo nhỏ (không chặn) khi lần đầu vào site, nói site đo lượt xem ẩn danh và có thể chặn analytics.
- C. Tối thiểu: chỉ nêu dữ liệu form liên hệ và thời gian lưu 6 tháng (đúng FR2.3), không đề cập analytics, UTM hay Cloudflare.
- X. Other (please specify)

[Answer]: A

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

- Phạm vi từng Unit và thứ tự xây dựng thuộc Units Generation; ngưỡng giới hạn tần suất và danh sách header bảo mật thuộc NFR Design; cấu hình Compose, `cloudflared` và ngân sách tài nguyên thuộc Infrastructure Design. Không hỏi ở đây.
- Mỗi component sẽ được đề xuất kèm thực thể sở hữu ở dạng "sở hữu và hình dạng" (không có kiểu dữ liệu); bạn duyệt toàn bộ ở cổng cuối stage.
- ADR cho việc dùng PostgreSQL của host thay vì container riêng (OQ4 của `requirements.md`) được viết trong `decisions.md`; không cần hỏi vì ràng buộc C-T6 đã chốt.

## Sources

- `inception/requirements-analysis/requirements.md`
- `inception/user-stories/stories.md`
- `inception/practices-discovery/team-practices.md`
- `docs/ideation/scope-definition/intent-backlog.md`
- `docs/01-guideline-ky-thuat.md`
- `inception/refined-mockups/mockups.md`

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
