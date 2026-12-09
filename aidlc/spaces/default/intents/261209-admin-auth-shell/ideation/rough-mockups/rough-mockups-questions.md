# Rough Mockups – câu hỏi (trang admin: đăng nhập và khung quản trị)

Nguồn đã đọc: `intent-statement.md`, `scope-document.md`, `intent-backlog.md` của piece of work này; wireframes cũ `docs/ideation/rough-mockups/wireframes.md` (A0, A1) và các câu trả lời trong `aidlc/spaces/default/intents/261202-portfolio-platform/ideation/rough-mockups/rough-mockups-questions.md`.

## Q1. What your documents already answer

Các mục dưới đây tài liệu cũ đã trả lời, nên không hỏi lại từng mục. Xác nhận một lần cho cả nhóm.

- Thiết bị cho admin: ưu tiên desktop, dùng được trên tablet. Nguồn: `261202-portfolio-platform/.../rough-mockups-questions.md` Q5, "Admin: ưu tiên desktop, dùng được trên tablet".
- Giao diện sáng/tối: có cả hai, mặc định theo hệ điều hành, có nút chuyển. Nguồn: cùng file, Q7, "mặc định theo hệ điều hành; có nút chuyển".
- Mức trợ năng: giữ Lighthouse Accessibility ≥ 95 (kiểm tra tự động: alt ảnh, tương phản, nhãn form, thứ tự heading); WCAG đầy đủ (bàn phím, screen reader) để sau. Nguồn: cùng file, Q9.
- Đường vào admin: Cloudflare Access trước, rồi màn đăng nhập (email, mật khẩu), rồi nhập mã 2FA, rồi vào trang đầu. Nguồn: `docs/ideation/rough-mockups/wireframes.md` A0, "Cloudflare Access (chỉ email chủ site) → màn đăng nhập (email, mật khẩu) → nhập mã 2FA".
- Thông báo lỗi đăng nhập: sai mật khẩu thì thông báo chung, không lộ trường nào sai; mã 2FA sai thì cho nhập lại. Nguồn: wireframes.md A0, "thông báo chung không lộ trường nào sai".
- Khung admin: header có logo, nút chuyển ngôn ngữ và menu tài khoản; sidebar trái là landmark `nav`; vùng chính bên phải. Nguồn: wireframes.md A1, "Sidebar | Noi dung chinh".

- A. All correct
- B. Some need changing (say which and how)
- X. Other (please specify)

[Answer]: A. All correct

## Q2. [Chủ sản phẩm] Ngôn ngữ giao diện admin ở bản đầu

Wireframes cũ ghi admin song ngữ (`[VI|EN]`) nhưng chỉ là giả định ([assumption] trong wireframes.md), chưa được xác nhận. Quyết định này quyết định khung admin có nút chuyển ngôn ngữ và cơ chế dịch ngay từ bản đầu hay không.

- A. Song ngữ Việt/Anh ngay từ khung này: có nút chuyển `[VI|EN]`, mọi chữ trên màn đăng nhập và khung admin có cả hai bản
- B. Chỉ tiếng Việt ở bản đầu; thêm tiếng Anh ở Unit sau
- C. Chỉ tiếng Anh ở bản đầu; thêm tiếng Việt ở Unit sau
- X. Other (please specify)

[Answer]: A. Song ngữ Việt/Anh ngay từ khung này

## Q3. [Chủ sản phẩm] Khung admin bản đầu hiển thị gì ở điều hướng và trang đầu

Phạm vi bản đầu là khung có điều hướng trống cho các màn của Unit sau (Dashboard, Profile, Kinh nghiệm, Kỹ năng, Dự án, Blog, Media, Tin nhắn). Cần chốt chủ site thấy gì khi mở các mục chưa làm và trang đầu sau khi đăng nhập là gì.

- A. Hiện đủ 8 mục trong sidebar; bấm vào mục chưa làm thì mở trang trống ghi "Sắp có"; trang đầu sau đăng nhập là trang chào ngắn (tên tài khoản, trạng thái bảo mật)
- B. Hiện đủ 8 mục nhưng mờ và không bấm được cho tới khi Unit tương ứng xong; trang đầu là trang chào ngắn
- C. Chỉ hiện mục Trang chủ và mục Bảo mật; các mục khác chỉ thêm khi Unit tương ứng xong
- X. Other (please specify)

[Answer]: B. Hiện đủ 8 mục nhưng mờ và không bấm được cho tới khi Unit tương ứng xong; trang đầu là trang chào ngắn

## Q4. [Chủ sản phẩm] Chủ site thấy gì về mã khôi phục sau lần thiết lập đầu

10 mã khôi phục chỉ dùng được mỗi mã một lần. Phạm vi bản đầu không có màn "Bảo mật tài khoản" đầy đủ (đổi mật khẩu, tạo lại mã), nên cần chốt mức hiển thị tối thiểu sau khi dùng một mã.

- A. Sau khi đăng nhập bằng một mã khôi phục, hiện thông báo "Còn N mã khôi phục"; khi còn ≤ 2 mã thì giữ một dòng cảnh báo trong khung admin cho tới khi có bộ mã mới (việc tạo bộ mã mới làm ở Unit sau)
- B. Chỉ hiện thông báo "Còn N mã khôi phục" một lần ngay sau khi dùng, không có cảnh báo lâu dài
- C. Không hiện gì thêm; chủ site tự đếm mã đã dùng
- X. Other (please specify)

[Answer]: A. Thông báo "Còn N mã khôi phục"; khi còn ≤ 2 mã thì giữ một dòng cảnh báo trong khung admin cho tới khi có bộ mã mới (việc tạo bộ mã mới làm ở Unit sau)

## Q5. [Thiết kế] Bố cục màn đăng nhập hai bước

Luồng cần có: mật khẩu rồi mã TOTP, và lối đi dùng mã khôi phục khi mất thiết bị TOTP. Cần chọn cách trình bày để người dùng một mình này không bối rối khi sai.

- A. Một thẻ ở giữa trang, hai bước trên cùng một địa chỉ: bước 1 email và mật khẩu; bước 2 ô mã 6 số, kèm liên kết "Dùng mã khôi phục" ở bước 2 đổi ô sang nhập mã khôi phục
- B. Một form duy nhất có cả email, mật khẩu và mã TOTP, kèm liên kết "Dùng mã khôi phục" thay ô TOTP
- C. Hai trang riêng (trang mật khẩu, trang TOTP) và một trang riêng cho mã khôi phục
- X. Other (please specify)

[Answer]: A. Một thẻ ở giữa trang, hai bước trên cùng một địa chỉ (bước 1 email và mật khẩu; bước 2 ô mã 6 số, liên kết "Dùng mã khôi phục" đổi ô sang nhập mã khôi phục)

## Q6. [Thiết kế] Màn thiết lập TOTP và hiển thị mã khôi phục lần đầu

Lần đầu đăng nhập chưa có TOTP, chủ site phải thiết lập: quét mã QR (hoặc nhập khóa tay), xác nhận bằng một mã 6 số, rồi nhận 10 mã khôi phục chỉ hiện một lần.

- A. Ba bước liền nhau trong một thẻ (quét QR hoặc nhập khóa, nhập mã xác nhận, xem 10 mã khôi phục); màn mã khôi phục có nút Sao chép và Tải file .txt, và bắt buộc tick "Tôi đã lưu các mã này" mới vào được khung admin
- B. Như A nhưng không bắt buộc tick; có nút Sao chép và Tải file .txt
- C. Như A nhưng thêm nút In
- X. Other (please specify)

[Answer]: A. Ba bước liền nhau trong một thẻ; màn mã khôi phục có nút Sao chép và Tải file .txt, bắt buộc tick "Tôi đã lưu các mã này" mới vào được khung admin

## Q7. [Thiết kế] Khi phiên đăng nhập hết hạn

Chủ site có thể đang soạn nội dung ở các Unit sau khi phiên hết hạn. Cần chốt hành vi, vì ảnh hưởng tới mất công việc đang làm.

- A. Chuyển về màn đăng nhập kèm thông báo "Phiên đã hết hạn, đăng nhập lại"; sau khi đăng nhập xong quay lại đúng trang đang mở
- B. Như A nhưng sau khi đăng nhập luôn vào trang đầu của admin
- C. Hiện hộp đăng nhập chồng lên trang hiện tại, không rời trang để giữ nội dung đang soạn
- X. Other (please specify)

[Answer]: B. Như A nhưng sau khi đăng nhập luôn vào trang đầu của admin

## Q8. [Bảo mật] Thông báo khi tài khoản bị khóa (sai 5 lần, khóa 60 phút)

Admin đã nằm sau Cloudflare Access và chỉ có một tài khoản. Cần cân giữa việc nói rõ cho chủ site biết khi bị khóa và việc không tiết lộ thêm cho người lạ.

- A. Nói rõ: "Tài khoản bị khóa tạm thời. Thử lại sau HH:mm" (có giờ mở khóa), cả khi nhập đúng mật khẩu trong lúc đang khóa
- B. Thông báo chung như lỗi sai mật khẩu ("Thông tin đăng nhập không đúng hoặc tài khoản đang bị khóa"), không nêu giờ mở khóa
- C. Nói rõ là đang bị khóa nhưng không nêu giờ mở khóa ("Thử lại sau ít phút")
- X. Other (please specify)

[Answer]: A. Nói rõ: "Tài khoản bị khóa tạm thời. Thử lại sau HH:mm" (có giờ mở khóa), cả khi nhập đúng mật khẩu trong lúc đang khóa

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
