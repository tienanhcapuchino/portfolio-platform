# Requirements – U8 Liên hệ

## Sources

- Intent: `intent-statement.md` [desc] [Q1] [Q2] [Q3] [Q5] [Q6] [Q7] [Q8] của stage Intent Capture
- Phạm vi: `scope-document.md` (mục Must, ngoài phạm vi, value stream) và `intent-backlog.md`
- Hiện trạng code: `business-overview.md`, `architecture.md`, `code-structure.md` trong codekb (lần quét tập trung 11/12/2026)
- Câu trả lời của chủ dự án: `requirements-analysis-questions.md` Q1–Q9 (ghi là [Q1]…[Q9] trong tài liệu này)
- Giai đoạn Ideation: `approval-handoff-questions.md` (Q2: giữ nút "Đánh dấu chưa đọc" và số tin chưa đọc) và `wireframes.md` (P7, A4, gồm hai ghi chú: chính sách riêng tư trên form, tin tự xóa sau 6 tháng trên màn Tin nhắn)
- Quy tắc dự án: `team.md` (test-after, độ phủ ≥ 80%, Lighthouse ≥ 95) và `project.md` (không lưu bí mật, không ghi PII vào log)

## Intent analysis

Chủ site cần một kênh liên hệ trên site công khai, nhận tin vào inbox trong trang admin, và kênh đó phải chống lạm dụng ngay từ lần ra mắt đầu. Người gửi là nhà tuyển dụng, HR, khách hàng tiềm năng, đồng nghiệp và người đọc blog. Dữ liệu cá nhân của người gửi được giữ ở mức tối thiểu và tự xóa sau 6 tháng.

## Functional requirements

### FR1. Trang Liên hệ công khai

- **FR1.1** Trang `/contact` có form gồm Tên, Email, Nội dung (đều bắt buộc) và một ô ẩn honeypot; trang dùng được trên mọi cỡ màn hình và bằng bàn phím. Dưới form có ghi chú một dòng: thông tin chỉ dùng để phản hồi và tin tự xóa sau 6 tháng, kèm liên kết tới Chính sách riêng tư khi trang đó tồn tại (theo wireframe P7 đã duyệt).
- **FR1.2** Form kiểm tra hợp lệ ở trình duyệt theo giới hạn của FR2.2 và hiện lỗi cụ thể bằng chữ dưới từng ô, song ngữ vi/en; nội dung đã gõ luôn được giữ nguyên khi có lỗi. [Q1]
- **FR1.3** Form có widget Cloudflare Turnstile; gửi tin chỉ được phép khi Turnstile đã cấp token; khi Turnstile không tải hoặc không qua, hiện thông báo và cho thử lại, nội dung còn nguyên.
- **FR1.4** Khi đang gửi, nút Gửi bị vô hiệu và hiện trạng thái "Đang gửi"; bấm đúp chỉ tạo đúng một lần gửi từ trình duyệt. Phía máy chủ không chống trùng: token Turnstile dùng được một lần nên lần gửi lại cần token mới, và nếu một tin đã lưu nhưng người gửi không nhận được phản hồi thì gửi lại có thể tạo tin thứ hai (chấp nhận được).
- **FR1.5** Gửi thành công thì hiện lời cảm ơn tại chỗ trong vùng thông báo (đọc được bằng trình đọc màn hình), form được làm trống, không chuyển trang.
- **FR1.6** Khi API từ chối vì vượt giới hạn tần suất hoặc lỗi tạm thời ở máy chủ, trang hiện thông báo song ngữ tương ứng và giữ nguyên nội dung; mọi mã lỗi mà trang không nhận diện riêng (413, 400, 503 xác minh, 503 lưu trữ, không có IP tin cậy) đều hiện một thông báo lỗi tạm thời chung, song ngữ, cho thử lại và giữ nội dung. [Q2]
- **FR1.7** Lối vào trang: mục Liên hệ trên thanh điều hướng của mọi trang công khai, cộng nút kêu gọi "Liên hệ với tôi" ở trang chủ và trang CV.
- **FR1.8** Tính năng nằm sau cờ `FEATURE_CONTACT`: cờ tắt thì `/contact` trả 404 và mục điều hướng cùng nút kêu gọi bị ẩn; mặc định bật khi triển khai U8. [Q5]
- **FR1.9** `/contact` nằm trong sitemap và cho phép lập chỉ mục khi cờ bật. [Q9]

### FR2. API nhận tin

- **FR2.1** Endpoint công khai `POST /api/public/contact` nhận tên, email, nội dung, token Turnstile và giá trị ô honeypot.
- **FR2.1a** Body của endpoint công khai tối đa 32 KB (chứa được trường hợp xấu nhất hợp lệ: 5000 ký tự tiếng Việt có dấu tới khoảng 15 KB, cộng tên, email và token Turnstile dài vài KB): body lớn hơn bị từ chối bằng HTTP 413 và mã lỗi riêng trước khi đọc nội dung; JSON sai định dạng bị từ chối bằng HTTP 400 và mã lỗi riêng; cả hai không lưu gì. Có test biên: tin 5000 ký tự tiếng Việt có dấu kèm token dài vẫn được nhận; body vượt 32 KB bị từ chối.
- **FR2.2** API kiểm tra hợp lệ: Tên 1–100 ký tự, Email tối đa 254 ký tự và đúng quy tắc định dạng chung của trình duyệt và API (đúng một dấu `@`, phần trước và phần sau `@` không rỗng, phần tên miền có ít nhất một dấu chấm, không có khoảng trắng; hợp lệ: `a@b.co`; không hợp lệ: `a@b`, `a b@c.co`, `@c.co`), Nội dung 10–5000 ký tự sau khi cắt khoảng trắng hai đầu; trường rỗng hoặc chỉ khoảng trắng bị từ chối; lỗi trả về mã lỗi theo từng trường. [Q1]
- **FR2.3** API xác minh token Turnstile ở máy chủ trước khi lưu; token thiếu, sai hoặc hết hạn bị từ chối; khi dịch vụ Turnstile không trả lời trong 5 giây hoặc báo lỗi, API từ chối (đóng) bằng HTTP 503 với mã lỗi riêng "dịch vụ xác minh không khả dụng", không lưu tin; lỗi lưu trữ (DB) cũng trả HTTP 503 nhưng với mã lỗi riêng "lỗi lưu trữ", để trang hiện thông báo thử lại khác với lỗi tần suất.
- **FR2.4** API giới hạn 3 yêu cầu mỗi giờ cho mỗi IP theo cửa sổ cố định 1 giờ; mọi yêu cầu `POST /api/public/contact` qua được kiểm tra FR2.1a đều tính vào hạn mức, kể cả tin bị honeypot, bị Turnstile từ chối hoặc không hợp lệ; vượt giới hạn thì trả HTTP 429 cùng mã lỗi riêng và thời gian chờ, độc lập với Cloudflare. IP lấy từ header của proxy Cloudflare chỉ khi yêu cầu đi qua proxy tin cậy theo cơ chế sẵn có của API; yêu cầu không có IP tin cậy bị từ chối bằng HTTP 400 với mã lỗi riêng thay vì dùng chung một bộ đếm. Môi trường E2E có nguồn IP tin cậy giả lập và hạn mức nâng cao hơn hoặc đặt lại được giữa các ca, chỉ qua cấu hình của môi trường test; cấu hình production giữ đúng 3 yêu cầu mỗi giờ và có một test riêng chứng minh điều đó (yêu cầu thứ 4 trong cùng giờ nhận 429). Một người gửi thật gặp lỗi Turnstile phía trình duyệt rồi thử lại vẫn bị tính vào hạn mức (hệ quả được chấp nhận). Bộ đếm nằm trong bộ nhớ nên được đặt lại khi API khởi động lại (chấp nhận vì lưu lượng thấp và Turnstile vẫn chặn). [Q2]
- **FR2.4a** Thứ tự xử lý của endpoint: kiểm tra cờ `FEATURE_CONTACT` (FR2.7; cờ tắt thì trả 404 và không tăng bộ đếm), rồi giới hạn body và JSON (FR2.1a), rồi giới hạn tần suất (FR2.4), rồi honeypot (FR2.6), rồi kiểm tra hợp lệ (FR2.2), rồi Turnstile (FR2.3), rồi lưu (FR3.1); lớp từ chối trước quyết định phản hồi. Ví dụ: yêu cầu có honeypot nhưng đã vượt hạn mức nhận 429, không nhận phản hồi giả thành công.
- **FR2.5** Không bao giờ lưu IP thô; API chỉ lưu hash SHA-256 của IP kèm salt ngẫu nhiên riêng cho từng tin (salt lưu cùng bản ghi). [Q3]
- **FR2.6** Tin có điền ô honeypot bị loại âm thầm: API trả phản hồi giống thành công nhưng không lưu gì. [Q8]
- **FR2.7** Khi cờ `FEATURE_CONTACT` tắt, endpoint trả 404. [Q5]
- **FR2.8** Mã lỗi mới được khai báo trong danh sách mã lỗi chung, và hợp đồng OpenAPI cùng client sinh ra được cập nhật trong cùng thay đổi.

### FR3. Lưu trữ và tự xóa

- **FR3.1** Mỗi tin lưu: mã tin, tên, email, nội dung, hash IP, salt, thời điểm nhận, cờ đã đọc.
- **FR3.2** Một tác vụ nền trong API chạy mỗi ngày và xóa vĩnh viễn mọi tin có thời điểm nhận sớm hơn 6 tháng lịch so với thời điểm chạy; một tin có thể tồn tại thêm tối đa 1 ngày sau mốc 6 tháng do chu kỳ chạy hằng ngày. [Q4]
- **FR3.3** Tác vụ xóa tự động an toàn khi chạy lặp, lỗi một lần chạy không làm dừng API hay các lần chạy sau, và chỉ ghi số tin đã xóa vào log (không ghi tên, email, nội dung hay IP).

### FR4. Inbox admin

- **FR4.1** Màn Tin nhắn chỉ dùng được khi đã đăng nhập admin; mục "Tin nhắn" trên thanh bên có số tin chưa đọc. [Q2 của approval-handoff-questions]
- **FR4.2** Danh sách tin theo thứ tự mới nhất trước, phân trang phía máy chủ 20 tin mỗi trang; mỗi dòng hiện người gửi, trích nội dung, ngày nhận và dấu chưa đọc; cuối màn có ghi chú tin tự xóa sau 6 tháng kể từ ngày nhận (theo wireframe A4 đã duyệt). [Q6]
- **FR4.3** Chọn một tin thì khung chi tiết hiện đủ tên, email, thời điểm nhận và nội dung; tin tự được đánh dấu đã đọc; có nút "Đánh dấu chưa đọc".
- **FR4.4** Xóa một tin cần xác nhận có nêu tên người gửi và xóa vĩnh viễn ngay. [Q7]
- **FR4.5** Nội dung tin luôn hiển thị như chữ thuần, không bao giờ diễn giải thành HTML hay liên kết tự chạy.
- **FR4.6** Các trạng thái có thông báo: hộp thư trống, chưa chọn tin, đang tải, lỗi tải, lỗi khi xóa hoặc đánh dấu (cho thử lại), và sau khi xóa tin đang chọn thì khung chi tiết quay về lời nhắc chọn tin.
- **FR4.7** Các endpoint admin của inbox dùng chung cơ chế bảo vệ của nhóm admin (phiên, chống CSRF, giới hạn kích thước body).

## Non-functional requirements

- **NFR1 Bảo mật dữ liệu**: log, audit và Seq không bao giờ chứa tên, email, nội dung tin hay địa chỉ IP; khóa hoặc bí mật mới (nếu có) chỉ cấp qua biến môi trường. Kiểm bằng test log và quét secret của `verify.ps1`.
- **NFR2 Chống lạm dụng**: ba lớp cùng hoạt động (Turnstile hai phía, giới hạn 3 tin/giờ/IP, honeypot); không có tin nào được lưu khi một lớp từ chối.
- **NFR3 Chính sách bảo mật nội dung (CSP)**: CSP của web cho phép đúng `https://challenges.cloudflare.com` cho script và frame để Turnstile chạy, không mở rộng gì khác; test header được cập nhật.
- **NFR4 Trợ năng**: Lighthouse Accessibility ≥ 95 cho `/contact`; không có lỗi axe mức nghiêm trọng ở trang `/contact` và màn Tin nhắn; thao tác trọn vẹn bằng bàn phím; lỗi không chỉ dựa vào màu.
- **NFR5 Hiệu năng**: điểm Lighthouse Performance của `/contact` ≥ 95 theo ngưỡng chung của dự án; dung lượng bundle trong giới hạn của `verify.ps1`.
- **NFR6 Kiểm thử**: độ phủ dòng của code mới ≥ 80% (backend và UI); E2E Playwright cho luồng gửi tin thành công, thiếu trường, Turnstile test key và đọc, đánh dấu, xóa tin trong admin.
- **NFR7 Migration**: migration DB tương thích ngược để image của SHA trước vẫn chạy đúng trên schema mới khi rollback.
- **NFR8 Chất lượng build**: `pwsh -File scripts/verify.ps1` xanh, build `-warnaserror`, hợp đồng API khớp mã.
- **NFR9 Quyền riêng tư**: dữ liệu người gửi không được giữ quá 6 tháng lịch cộng 1 ngày kể từ ngày nhận (dung sai của FR3.2); sau khi tải `/contact`, một test liệt kê cookie chỉ thấy cookie của Cloudflare Turnstile và không có cookie nào khác.
- **NFR10 Vận hành**: không publish port mới, không thay đổi gì ảnh hưởng Odoo `odoo-school` trên VPS dùng chung; tác vụ nền không cần quyền DB cao hơn quyền hiện có của API.

## Constraints

- Turnstile dùng lại khóa của trang đăng nhập admin; chỉ bắt buộc khóa khi tính năng liên hệ bật. [Q7 của intent-capture]
- Hạ tầng: Docker Compose, Cloudflare Tunnel/Access; container API chỉ đọc nên tác vụ nền không ghi file cục bộ.
- Không dùng dịch vụ AWS; không thêm dịch vụ bên ngoài mới (không có gửi email).
- Thứ tự xây là dependency-first: API và dữ liệu trước, rồi inbox admin, rồi trang công khai. [Q4 của scope-definition]

## Assumptions

- Giới hạn tần suất tính theo IP thật của người gửi lấy từ proxy tin cậy của Cloudflare; hash IP của từng tin có salt riêng nên không dùng để so khớp giữa các tin, và bộ đếm tần suất nằm trong bộ nhớ API (mất khi API khởi động lại). Lý do: câu trả lời Q3 chọn salt từng tin.
- Các ngưỡng 32 KB cho body, 5 giây chờ Turnstile, cửa sổ cố định 1 giờ và quy tắc email đơn giản là mặc định hợp lý do bước phân tích đề xuất sau góp ý của reviewer, không phải câu trả lời Q1–Q9; chủ dự án có thể sửa chúng khi duyệt.
- Một người quản trị duy nhất (chủ site); không có phân quyền riêng cho inbox.
- Tin nhắn chỉ được đọc trong admin, không có thông báo ra ngoài (không email, không webhook).
- Mức hiệu năng NFR5 dùng ngưỡng Lighthouse sẵn có của dự án; không đặt thêm mục tiêu độ trễ API riêng vì lưu lượng của site cá nhân rất thấp.

## Out of scope

- Trả lời tin từ trong admin, đính kèm file, email báo tin mới, phân luồng thư, gắn nhãn, tìm kiếm trong inbox (theo Intent Capture).
- Hiển thị admin trên màn hình hẹp (admin chỉ máy tính).
- Xóa mềm hoặc khôi phục tin đã xóa. [Q7]
- Đối soát IP giữa các tin để chặn người gửi lặp (do salt từng tin). [Q3]

## Open questions

None.

## Assumptions & Open Questions

None.
