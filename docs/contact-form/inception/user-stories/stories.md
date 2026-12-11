# User Stories – U8 Liên hệ

Căn cứ: `requirements.md` (FR1–FR4, NFR1–NFR10), `personas.md` (P1–P6) và `user-stories-questions.md` (Q1: tách persona; Q2: chia theo luồng; Q3: mức chi tiết vừa). Ưu tiên theo MoSCoW; ranh giới MVP chốt ở Delivery Planning. Tiêu chí chấp nhận theo Given/When/Then.

## Nhóm 1. Gửi tin

### US1.1 Tìm thấy trang Liên hệ

- **Persona:** P1 Nhà tuyển dụng, P5 Người đọc blog
- **Story:** As a Nhà tuyển dụng, I want thấy mục Liên hệ trên thanh điều hướng và nút "Liên hệ với tôi" ở trang chủ và trang CV, so that tôi vào được form mà không phải đoán đường dẫn.
- **Priority:** Must Have
- **Requirements:** FR1.7, FR1.8, FR1.9
- **Acceptance criteria:**
  - **AC1.1.1** Given cờ `FEATURE_CONTACT` bật, When tôi mở bất kỳ trang công khai, Then thanh điều hướng có mục Liên hệ dẫn tới `/contact`.
  - **AC1.1.2** Given cờ bật, When tôi mở trang chủ hoặc trang CV, Then có nút "Liên hệ với tôi" dẫn tới `/contact`.
  - **AC1.1.3** Given cờ tắt, When tôi mở `/contact`, Then trang trả 404 và mục điều hướng cùng nút kêu gọi không hiện.
  - **AC1.1.4** Given cờ bật, When công cụ tìm kiếm đọc sitemap, Then `/contact` có trong sitemap và không bị đặt noindex.
- **INVEST:** độc lập với các câu chuyện còn lại; kiểm thử được bằng test điều hướng và test sitemap.

### US1.2 Gửi tin thành công

- **Persona:** P3 Khách hàng tiềm năng (chính); các persona gửi tin còn lại dùng chung luồng này. Ràng buộc kỹ thuật CSP, migration và trợ năng (AC1.2.4–AC1.2.6) được giữ cùng câu chuyện vì chúng chỉ kiểm được trên đúng luồng gửi tin này.
- **Story:** As a Khách hàng tiềm năng, I want điền tên, email, nội dung, qua Turnstile và gửi, so that chủ site nhận được tin của tôi và tôi biết tin đã đi.
- **Priority:** Must Have
- **Requirements:** FR1.1, FR1.3, FR1.5, FR2.1, FR2.3, FR3.1, NFR3, NFR4, NFR5, NFR7, NFR9
- **Acceptance criteria:**
  - **AC1.2.1** Given tôi ở `/contact` với ba ô hợp lệ và Turnstile đã cấp token, When tôi bấm Gửi, Then API lưu một tin gồm tên, email, nội dung, hash IP, salt, thời điểm nhận và trạng thái chưa đọc.
  - **AC1.2.2** Given tin đã lưu, When phản hồi trả về, Then trang hiện lời cảm ơn tại chỗ trong vùng thông báo đọc được bằng trình đọc màn hình, form trống và không chuyển trang.
  - **AC1.2.3** Given token Turnstile thiếu, sai hoặc hết hạn, When tôi gửi, Then API từ chối và không lưu tin.
  - **AC1.2.4** Given tôi mở `/contact` trên trình duyệt, When trang tải, Then Turnstile chạy được với CSP mới chỉ mở `https://challenges.cloudflare.com` cho script và frame.
  - **AC1.2.5** Given trang `/contact`, When chạy Lighthouse và axe, Then Accessibility ≥ 95 và Performance ≥ 95, không có lỗi axe nghiêm trọng, dung lượng bundle trong giới hạn của `verify.ps1`, và thao tác trọn vẹn bằng bàn phím.
  - **AC1.2.7** Given tôi ở `/contact`, When trang tải trên màn hình điện thoại và màn hình máy tính, Then form dùng được ở cả hai cỡ, và dưới form có ghi chú một dòng về mục đích sử dụng thông tin và tin tự xóa sau 6 tháng, kèm liên kết Chính sách riêng tư khi trang đó tồn tại.
  - **AC1.2.8** Given tôi vừa tải `/contact`, When một test liệt kê cookie, Then chỉ có cookie của Cloudflare Turnstile (NFR9).
  - **AC1.2.6** Given migration của bảng tin, When chạy image của SHA trước trên schema mới, Then image cũ vẫn chạy đúng.
- **INVEST:** lát cắt dọc từ form tới DB; kiểm thử bằng test API, test component và E2E.

### US1.3 Báo lỗi hợp lệ và giữ nội dung

- **Persona:** P4 Đồng nghiệp, P1 Nhà tuyển dụng
- **Story:** As a Đồng nghiệp, I want thấy lỗi cụ thể dưới từng ô khi nhập sai và không mất nội dung đã gõ, so that tôi sửa nhanh mà không phải gõ lại.
- **Priority:** Must Have
- **Requirements:** FR1.2, FR2.2
- **Acceptance criteria:**
  - **AC1.3.1** Given tôi để trống hoặc chỉ nhập khoảng trắng ở một ô bắt buộc, When tôi gửi, Then lỗi bằng chữ hiện dưới đúng ô đó, song ngữ vi/en, và focus chuyển tới ô lỗi đầu tiên.
  - **AC1.3.2** Given email sai quy tắc (`a@b`, `a b@c.co`, `@c.co`), When tôi gửi, Then lỗi email hiện ở trình duyệt và API cũng từ chối cùng kết quả; `a@b.co` được chấp nhận.
  - **AC1.3.3** Given tên dài hơn 100 ký tự, email dài hơn 254 ký tự hoặc nội dung ngắn hơn 10 hoặc dài hơn 5000 ký tự (tính sau khi cắt khoảng trắng hai đầu), When tôi gửi, Then lỗi theo từng trường hiện ra ở cả trình duyệt và API (mã lỗi theo trường); các giá trị biên 9 ký tự bị từ chối, 10 và 5000 ký tự được nhận, 5001 ký tự bị từ chối; tên 100 ký tự được nhận, 101 bị từ chối.
  - **AC1.3.4** Given có bất kỳ lỗi nào, When trang hiện lỗi, Then mọi nội dung đã gõ vẫn còn nguyên.
  - **AC1.3.5** Given nội dung 5000 ký tự tiếng Việt có dấu kèm token Turnstile dài, When tôi gửi, Then tin được nhận (không bị từ chối vì kích thước).
- **INVEST:** độc lập với chống lạm dụng; kiểm thử bằng test component, test API và E2E.

### US1.4 Gửi lại khi lỗi tạm thời

- **Persona:** P3 Khách hàng tiềm năng, P2 HR
- **Story:** As a HR, I want nhận thông báo rõ ràng khi gửi không thành công do lỗi tạm thời hoặc giới hạn tần suất và được thử lại với nội dung còn nguyên, so that tôi không mất lời nhắn.
- **Priority:** Must Have
- **Requirements:** FR1.4, FR1.6, FR2.3
- **Acceptance criteria:**
  - **AC1.4.1** Given tôi vừa bấm Gửi, When yêu cầu đang xử lý, Then nút Gửi bị vô hiệu và hiện "Đang gửi"; bấm đúp chỉ tạo một lần gửi từ trình duyệt.
  - **AC1.4.2** Given API trả 429, When trang nhận phản hồi, Then hiện thông báo vượt giới hạn song ngữ và giữ nội dung.
  - **AC1.4.3** Given API trả 503 (xác minh không khả dụng hoặc lỗi lưu trữ), 413, 400 hoặc từ chối vì không có IP tin cậy, When trang nhận phản hồi, Then hiện một thông báo lỗi tạm thời chung, song ngữ, cho thử lại và giữ nội dung.
  - **AC1.4.4** Given Turnstile không tải hoặc không qua ở trình duyệt, When tôi cố gửi, Then trang hiện thông báo và cho thử lại, nội dung còn nguyên.
  - **AC1.4.5** Given Turnstile không trả lời trong 5 giây ở máy chủ, When API nhận tin, Then API trả 503 với mã "dịch vụ xác minh không khả dụng" và không lưu tin; lỗi DB trả 503 với mã "lỗi lưu trữ".
- **INVEST:** phụ thuộc US1.2 cho luồng thành công; kiểm thử bằng test API và test component với MSW.

## Nhóm 2. Chống lạm dụng

### US2.1 Giới hạn tần suất gửi

- **Persona:** P6 Chủ site
- **Story:** As a Chủ site, I want API giới hạn 3 yêu cầu mỗi giờ cho mỗi IP, so that một nguồn không thể làm ngập inbox của tôi.
- **Priority:** Must Have
- **Requirements:** FR2.4, FR2.4a, FR2.7, NFR2
- **Acceptance criteria:**
  - **AC2.1.1** Given cấu hình production và một IP tin cậy, When IP đó gửi yêu cầu thứ 4 trong cùng cửa sổ 1 giờ, Then API trả 429 với mã riêng và thời gian chờ.
  - **AC2.1.2** Given yêu cầu bị honeypot, bị Turnstile từ chối hoặc không hợp lệ, When nó qua kiểm tra body, Then nó vẫn tính vào hạn mức.
  - **AC2.1.3** Given yêu cầu không có IP tin cậy, When API nhận, Then trả HTTP 400 với mã riêng và không dùng chung một bộ đếm.
  - **AC2.1.4** Given cờ `FEATURE_CONTACT` tắt, When có yêu cầu tới, Then API trả 404 trước mọi kiểm tra khác và không tăng bộ đếm.
  - **AC2.1.5** Given môi trường E2E, When chạy nhiều ca cùng một IP giả lập, Then hạn mức nâng cao hoặc đặt lại được nên các ca không bị 429, và cấu hình này không bật ở production.
  - **AC2.1.6** Given yêu cầu có honeypot và đã vượt hạn mức, When API xử lý, Then trả 429, không trả phản hồi giả thành công.
- **INVEST:** kiểm thử bằng test API với cấu hình production và test.

### US2.2 Loại bot bằng ô ẩn

- **Persona:** P6 Chủ site
- **Story:** As a Chủ site, I want tin có điền ô ẩn bị loại âm thầm, so that bot đơn giản không vào được inbox mà không biết mình bị loại.
- **Priority:** Must Have
- **Requirements:** FR2.6, FR1.1
- **Acceptance criteria:**
  - **AC2.2.1** Given ô honeypot có giá trị, When API nhận tin hợp lệ về mọi mặt khác và chưa vượt hạn mức, Then API trả phản hồi giống thành công và không lưu gì.
  - **AC2.2.3** Given ô honeypot có giá trị và tin còn sai định dạng (ví dụ email `a@b`), When API nhận và chưa vượt hạn mức, Then API trả phản hồi giống thành công, không trả lỗi trường và không lưu gì (honeypot đứng trước kiểm tra hợp lệ, theo FR2.4a).
  - **AC2.2.2** Given người dùng thật, When họ dùng bàn phím hoặc trình đọc màn hình, Then ô ẩn không hiện, không nhận focus và không bị điền.
- **INVEST:** độc lập; kiểm thử bằng test API và test component.

### US2.3 Không lưu IP thô

- **Persona:** P6 Chủ site, P2 HR
- **Story:** As a Chủ site, I want chỉ lưu hash IP có salt riêng cho từng tin và không ghi dữ liệu cá nhân vào log, so that dữ liệu người gửi được giữ ở mức tối thiểu.
- **Priority:** Must Have
- **Requirements:** FR2.5, NFR1
- **Acceptance criteria:**
  - **AC2.3.1** Given một tin đã lưu, When đọc bản ghi, Then không có cột nào chứa IP thô; có hash SHA-256 và salt ngẫu nhiên riêng của tin.
  - **AC2.3.2** Given hai tin từ cùng một IP, When so sánh bản ghi, Then hai hash khác nhau.
  - **AC2.3.3** Given mọi yêu cầu tới endpoint, When kiểm tra log, audit và Seq, Then không có tên, email, nội dung hay IP.
- **INVEST:** kiểm thử bằng test Infrastructure và test log.

### US2.4 Từ chối body bất thường và công bố hợp đồng

- **Persona:** P6 Chủ site
- **Story:** As a Chủ site, I want API từ chối body quá lớn hoặc JSON sai rồi công bố mã lỗi trong hợp đồng, so that endpoint công khai không bị dùng để nhồi dữ liệu.
- **Priority:** Must Have
- **Requirements:** FR2.1a, FR2.8
- **Acceptance criteria:**
  - **AC2.4.1** Given body lớn hơn 32 KB, When API nhận, Then trả HTTP 413 với mã riêng và không lưu gì.
  - **AC2.4.2** Given JSON sai định dạng, When API nhận, Then trả HTTP 400 với mã riêng và không lưu gì.
  - **AC2.4.3** Given các mã lỗi mới, When chạy test hợp đồng, Then mã lỗi có trong danh sách chung và OpenAPI cùng client sinh ra khớp mã.
- **INVEST:** độc lập; kiểm thử bằng test API và kiểm tra hợp đồng.

## Nhóm 3. Quản lý inbox

### US3.1 Xem danh sách tin

- **Persona:** P6 Chủ site
- **Story:** As a Chủ site, I want xem danh sách tin mới nhất trước, 20 tin mỗi trang và số tin chưa đọc ở thanh bên, so that tôi biết có tin mới.
- **Priority:** Must Have
- **Requirements:** FR4.1, FR4.2
- **Acceptance criteria:**
  - **AC3.1.1** Given tôi chưa đăng nhập admin, When tôi mở màn Tin nhắn hoặc gọi endpoint của nó, Then bị chuyển tới đăng nhập hoặc nhận 401.
  - **AC3.1.2** Given có hơn 20 tin, When tôi mở Tin nhắn, Then thấy 20 tin mới nhất và có thể sang trang kế (phân trang phía máy chủ).
  - **AC3.1.3** Given danh sách, When hiển thị mỗi dòng, Then có người gửi, trích nội dung, ngày nhận và dấu chưa đọc; cuối màn có ghi chú tin tự xóa sau 6 tháng.
  - **AC3.1.4** Given có tin chưa đọc, When tôi nhìn thanh bên, Then mục Tin nhắn hiện đúng số tin chưa đọc.
- **INVEST:** kiểm thử bằng test API, test component và E2E.

### US3.2 Đọc tin và đánh dấu đã đọc, chưa đọc

- **Persona:** P6 Chủ site
- **Story:** As a Chủ site, I want chọn một tin để đọc đủ nội dung, tin tự được đánh dấu đã đọc và tôi có thể đánh dấu lại là chưa đọc, so that tôi theo dõi được tin cần phản hồi.
- **Priority:** Must Have
- **Requirements:** FR4.3
- **Acceptance criteria:**
  - **AC3.2.1** Given danh sách, When tôi chọn một tin, Then khung chi tiết hiện tên, email, thời điểm nhận và nội dung đầy đủ.
  - **AC3.2.2** Given tin chưa đọc, When tôi mở nó, Then tin được đánh dấu đã đọc và số tin chưa đọc giảm.
  - **AC3.2.3** Given tin đã đọc, When tôi bấm "Đánh dấu chưa đọc", Then tin quay về chưa đọc và số tin chưa đọc tăng.
- **INVEST:** phụ thuộc US3.1; kiểm thử bằng test API và E2E.

### US3.3 Xóa tin

- **Persona:** P6 Chủ site
- **Story:** As a Chủ site, I want xóa vĩnh viễn một tin sau khi xác nhận, so that tôi bỏ được spam và dữ liệu không cần.
- **Priority:** Must Have
- **Requirements:** FR4.4
- **Acceptance criteria:**
  - **AC3.3.1** Given một tin đang chọn, When tôi bấm Xóa, Then hộp xác nhận nêu tên người gửi và giữ focus trong hộp.
  - **AC3.3.2** Given tôi xác nhận, When yêu cầu xóa thành công, Then tin bị xóa vĩnh viễn khỏi DB và khung chi tiết quay về lời nhắc chọn tin.
  - **AC3.3.3** Given tôi hủy hộp xác nhận, When đóng hộp, Then tin còn nguyên.
- **INVEST:** phụ thuộc US3.1; kiểm thử bằng test API và E2E.

### US3.4 Hiển thị an toàn và trạng thái của inbox

- **Persona:** P6 Chủ site
- **Story:** As a Chủ site, I want nội dung tin chỉ hiển thị như chữ thuần và mọi trạng thái trống, tải, lỗi có thông báo, so that tôi không bị tấn công qua nội dung và luôn biết hệ thống đang ở trạng thái nào.
- **Priority:** Must Have
- **Requirements:** FR4.5, FR4.6, FR4.7, NFR4
- **Acceptance criteria:**
  - **AC3.4.1** Given tin có nội dung dạng HTML hoặc script, When hiển thị trong admin, Then nó hiện nguyên văn như chữ thuần và không chạy.
  - **AC3.4.2** Given không có tin, chưa chọn tin, đang tải hoặc lỗi tải, When màn hiển thị, Then có thông báo tương ứng và cho thử lại khi lỗi.
  - **AC3.4.3** Given xóa hoặc đánh dấu bị lỗi, When yêu cầu thất bại, Then có thông báo lỗi và cho thử lại.
  - **AC3.4.4** Given endpoint admin của inbox, When gọi không có phiên, không có CSRF hợp lệ hoặc body quá lớn, Then bị từ chối như nhóm admin hiện có.
  - **AC3.4.5** Given màn Tin nhắn, When chạy axe và dùng bàn phím, Then không có lỗi nghiêm trọng và thao tác trọn vẹn bằng bàn phím.
- **INVEST:** kiểm thử bằng test component, test API và axe.

## Nhóm 4. Tự xóa dữ liệu

### US4.1 Tự xóa tin sau 6 tháng

- **Persona:** P6 Chủ site, P2 HR
- **Story:** As a Chủ site, I want tin tự xóa sau 6 tháng kể từ ngày nhận, so that dữ liệu người gửi không bị giữ lâu hơn cần thiết.
- **Priority:** Must Have
- **Requirements:** FR3.2, FR3.3, NFR1, NFR9, NFR10 (NFR9: dung sai 6 tháng ở AC4.1.4; cookie ở AC1.2.8)
- **Acceptance criteria:**
  - **AC4.1.1** Given tin nhận sớm hơn 6 tháng lịch so với lúc chạy, When tác vụ nền chạy hằng ngày, Then tin bị xóa vĩnh viễn và tin mới hơn còn nguyên.
  - **AC4.1.2** Given tác vụ chạy lặp hoặc một lần chạy lỗi, When lần chạy sau tới, Then API vẫn hoạt động và lần chạy sau xóa đúng các tin quá hạn.
  - **AC4.1.3** Given một lần chạy, When kiểm tra log, Then chỉ ghi số tin đã xóa, không ghi tên, email, nội dung hay IP.
  - **AC4.1.4** Given tin nhận đúng 6 tháng lịch trừ 1 ngày trước lúc chạy, When tác vụ chạy, Then tin còn; Given tin nhận quá 6 tháng lịch cộng 1 ngày, When tác vụ chạy, Then tin đã bị xóa (dung sai của NFR9).
  - **AC4.1.5** Given tác vụ nền, When chạy trong container API chỉ đọc với quyền DB hiện có, Then không cần ghi file cục bộ hay quyền DB cao hơn; việc không publish port mới và không ảnh hưởng Odoo `odoo-school` (NFR10) được kiểm ở cấu hình Compose và bước quét của `verify.ps1`.
- **INVEST:** độc lập với giao diện; kiểm thử bằng test Application và Infrastructure.

## Phụ thuộc giữa các câu chuyện

- US1.2 là nền: US1.3, US1.4, US2.1, US2.2 thêm hành vi lên cùng endpoint.
- US3.2 và US3.3 phụ thuộc US3.1; US3.1 phụ thuộc dữ liệu từ US1.2.
- US4.1 phụ thuộc cấu trúc lưu trữ của US1.2.

## Sources

- `requirements.md` (FR1–FR4, NFR1–NFR10), `personas.md`, `user-stories-questions.md` Q1–Q3

## Assumptions & Open Questions

None.
