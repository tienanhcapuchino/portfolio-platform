# User Stories – Đăng nhập admin và khung admin (U4)

Đầu vào: `requirements.md` (FR1–FR11, NFR1–NFR9), `personas.md`, `business-overview.md`, `component-inventory.md`, `team-practices.md`, và các quyết định [Q1]–[Q3] trong `user-stories-questions.md`.

## Quy ước

- Persona: P1 Chủ site (trình duyệt), P2 Người vận hành VPS (xem `personas.md`) [Q1]. Story chia theo luồng người dùng [Q2]. Nhóm 1 = đăng nhập (US1), 2 = thiết lập 2FA (US2), 3 = khóa tài khoản (US3), 4 = phiên (US4), 5 = khung admin (US5), 6 = ngôn ngữ (US6), 7 = vận hành VPS (US7), 8 = chống lạm dụng (US8).
- Mức ưu tiên MoSCoW theo [Q3]: gần như tất cả Must; chỉ nhắc "còn N mã" đóng được (US5.2) và nút sáng/tối (AC5.1.4) là Could. Ranh giới MVP do Delivery Planning quyết định.
- Mỗi AC ghi theo Given/When/Then; nhánh lỗi nằm trong AC. Số liệu và mã lỗi lấy từ `requirements.md`; các giá trị là giả định của requirements (xem mục Assumptions) được ghi rõ theo FR tương ứng.

## Nhóm 1 – Đăng nhập

### US1.1 Đăng nhập bước 1: email và mật khẩu (Must, P1)

As a chủ site, I want nhập email và mật khẩu ở bước 1, so that hệ thống xác minh tôi trước khi hỏi mã 2FA. (FR2.1–FR2.3; FR6.9)

- **AC1.1.1** Given tôi ở màn đăng nhập, When tôi nhập email (không phân biệt hoa thường) và mật khẩu đúng và tài khoản đã bật 2FA, Then thẻ đổi sang bước 2 và chưa có phiên đầy đủ nào được tạo.
- **AC1.1.2** Given tôi nhập sai email hoặc sai mật khẩu, When tôi gửi, Then API trả `invalid_credentials`, thẻ hiện một thông báo chung không nói trường nào sai, giữ email đã gõ và xóa mật khẩu.
- **AC1.1.3** Given một trường để trống, When tôi gửi, Then lỗi hiện ngay dưới ô và không gửi request.
- **AC1.1.4** Given đang gửi, When tôi bấm Tiếp tục lần nữa, Then nút bị khóa với chỉ báo đang xử lý nên không gửi hai lần; lỗi mạng hiện "không kết nối được" kèm nút thử lại.
- **AC1.1.5** Given tôi đã qua bước 1, When đã quá hạn tuyệt đối kể từ lúc qua bước 1 (5 phút cho bước 2 đăng nhập, 15 phút cho thiết lập 2FA, không gia hạn khi thao tác) và tôi gửi mã hoặc bấm tiếp ở bước đó, Then trạng thái chờ đã hết hạn, tôi quay về bước 1 và phải nhập lại mật khẩu. [FR6.9; Domain Design Q4]
- **AC1.1.6** Given tôi đã qua bước 1, When tôi nhập sai mã ở bước 2, Then tôi được thử lại trong cùng trạng thái chờ cho tới hết hạn hoặc bị khóa (US3.1); khi đăng nhập thành công, trạng thái chờ bị hủy và không dùng lại được. [assumption FR6.9]

### US1.2 Đăng nhập bước 2: mã TOTP (Must, P1)

As a chủ site, I want nhập mã 6 số từ ứng dụng xác thực, so that tôi vào được admin với xác thực hai bước. (FR3.1, FR3.2, FR3.4; FR6.9)

- **AC1.2.1** Given tôi đã qua bước 1, When tôi nhập mã TOTP đúng (6 số, 30 giây, lệch ±1 chu kỳ), Then phiên được tạo và tôi vào trang chủ admin.
- **AC1.2.2** Given mã sai, When tôi gửi, Then API trả `invalid_code` và thẻ hiện thông báo chung, ở lại bước 2.
- **AC1.2.3** Given một mã TOTP vừa dùng thành công, When ai đó dùng lại đúng mã đó trong cùng cửa sổ thời gian, Then bị từ chối `invalid_code`.
- **AC1.2.4** Given tôi bấm "Quay lại" ở bước 2, When thẻ về bước 1, Then tiến độ bước 1 bị xóa.
- **AC1.2.5** Given tôi dùng bước 2, When tôi dùng bàn phím, Then ô mã tự có focus, Enter gửi, và khi đổi chế độ mã khôi phục, focus chuyển vào ô mới kèm thông báo `aria-live`.

### US1.3 Đăng nhập bằng mã khôi phục (Must, P1)

As a chủ site, I want dùng một mã khôi phục khi không có ứng dụng xác thực, so that tôi vẫn vào được admin. (FR3.3, FR5.1)

- **AC1.3.1** Given tôi ở bước 2 và chọn dùng mã khôi phục, When tôi nhập một mã chưa dùng, Then phiên được tạo, mã đó bị đánh dấu đã dùng, và tôi vào trang chủ admin.
- **AC1.3.2** Given một mã khôi phục đã dùng hoặc không tồn tại, When tôi gửi, Then API trả `invalid_code` với thông báo chung "không hợp lệ", không phân biệt "đã dùng" hay "sai".
- **AC1.3.3** Given tôi đã dùng mã khôi phục, When tôi đăng nhập thêm lần nữa với đúng mã đó, Then bị từ chối (mỗi mã chỉ dùng một lần).

## Nhóm 2 – Thiết lập 2FA

### US2.1 Thiết lập 2FA lần đầu (Must, P1)

As a chủ site, I want thiết lập 2FA ở lần đăng nhập đầu và nhận 10 mã khôi phục, so that tài khoản được bảo vệ và tôi có đường khôi phục. (FR2.4, FR4.1–FR4.3, FR5.1)

- **AC2.1.1** Given tài khoản chưa bật 2FA, When tôi đúng mật khẩu ở bước 1, Then tôi vào thiết lập 3 bước và chưa có phiên đầy đủ.
- **AC2.1.2** Given bước 1 của thiết lập, When tôi mở nó, Then tôi thấy mã QR (có văn bản thay thế) và khóa nhập tay để thêm vào ứng dụng xác thực.
- **AC2.1.3** Given bước 2, When tôi nhập một mã TOTP đúng, Then sang bước 3; mã sai trả `invalid_code` và vẫn ở bước 2.
- **AC2.1.4** Given bước 3, When màn hình hiện 10 mã khôi phục, Then nút hoàn tất chỉ bật khi tôi tick "đã lưu mã"; mã chỉ hiện dạng rõ một lần.
- **AC2.1.5** Given tôi bỏ giữa chừng trước khi hoàn tất bước 3 (đóng tab hoặc rời đi), When tôi đăng nhập lại, Then thiết lập bắt đầu lại từ đầu với khóa bí mật mới và 2FA chưa có hiệu lực; trước khi rời bước 3 có cảnh báo.
- **AC2.1.6** Given thiết lập hoàn tất, When kiểm tra lưu trữ, Then khóa TOTP được lưu mã hóa và các mã khôi phục lưu dạng hash.

## Nhóm 3 – Khóa tài khoản

### US3.1 Khóa tài khoản sau lần sai liên tiếp (Must, P1)

As a chủ site, I want tài khoản bị khóa tạm khi có người đoán mật khẩu hoặc mã, so that kẻ tấn công không dò được tài khoản. (FR6.1–FR6.9)

- **AC3.1.1** Given 5 lần sai liên tiếp (tính chung cho mật khẩu sai, mã TOTP sai và mã khôi phục sai), When lần thứ 5 sai, Then tài khoản bị khóa 60 phút.
- **AC3.1.2** Given tài khoản đang bị khóa, When ai đó gửi đăng nhập (kể cả mật khẩu đúng), Then API trả `account_locked` (HTTP 423) kèm `Retry-After`, và thời điểm mở khóa không đổi.
- **AC3.1.3** Given đang bị khóa, When tôi mở màn đăng nhập và gửi, Then thẻ hiện thông báo khóa kèm giờ mở khóa dạng HH:mm, form vẫn hiển thị.
- **AC3.1.4** Given đăng nhập đúng qua cả hai bước, When phiên được tạo, Then bộ đếm lỗi về 0; sau khi hết 60 phút bộ đếm cũng về 0.
- **AC3.1.5** Given mã TOTP sai ở bước xác nhận của thiết lập 2FA, When lỗi, Then nó cũng tính vào bộ đếm; email không tồn tại trả cùng `invalid_credentials` và không tạo bộ đếm riêng.
- **AC3.1.6** Given tài khoản vừa bị khóa, When kiểm tra, Then có một SecurityEvent ghi lần khóa, không chứa mật khẩu hay mã.

## Nhóm 4 – Phiên

### US4.1 Phiên có hạn và đăng xuất (Must, P1)

As a chủ site, I want phiên tự hết hạn và có nút đăng xuất, so that người khác không dùng lại phiên của tôi. (FR7.1–FR7.4, FR8.2)

- **AC4.1.1** Given tôi đã đăng nhập, When tôi không hoạt động 8 giờ hoặc phiên đã quá 7 ngày kể từ lúc đăng nhập, Then phiên hết hạn.
- **AC4.1.2** Given phiên hết hạn lúc đang dùng, When admin gọi API, Then API trả `session_expired` (hết hạn) hoặc `unauthenticated` (không có phiên); admin chuyển về màn đăng nhập kèm thông báo, và sau khi đăng nhập lại tôi vào trang chủ admin (không quay lại trang đang mở).
- **AC4.1.3** Given tôi bấm Đăng xuất (cuối sidebar hoặc trong menu tài khoản), When thành công, Then phiên bị hủy phía máy chủ và tôi về màn đăng nhập kèm thông báo ngắn.
- **AC4.1.4** Given tôi chưa có phiên hợp lệ, When tôi mở bất kỳ trang admin nào trừ đăng nhập, Then tôi bị chuyển về đăng nhập.
- **AC4.1.5** Given phiên được tạo, When kiểm tra cookie, Then có cờ `HttpOnly`, `Secure`, `SameSite`, và request thay đổi dữ liệu thiếu token CSRF bị từ chối.

## Nhóm 5 – Khung admin

### US5.1 Trang chủ và khung admin (Must, P1)

As a chủ site, I want thấy khung admin và trang chủ sau khi đăng nhập, so that tôi biết trạng thái bảo mật và các mục sắp có. (FR5.2, FR8.1, FR8.3)

- **AC5.1.1** Given đăng nhập thành công, When trang chủ hiện, Then có lời chào kèm tên tài khoản, trạng thái bảo mật (2FA đã bật, số mã khôi phục còn lại), và header có logo, nút ngôn ngữ, menu tài khoản (nút sáng/tối là Could, xem AC5.1.4).
- **AC5.1.2** Given sidebar, When tôi nhìn, Then có 8 mục (Dashboard, Profile, Kinh nghiệm, Kỹ năng, Dự án, Blog, Media, Tin nhắn) ở dạng mờ, không bấm được (`aria-disabled`, kèm chữ "Sắp có" cho trình đọc màn hình), và mục Đăng xuất bấm được.
- **AC5.1.3** Given còn từ 2 mã khôi phục trở xuống, When trang chủ hiện, Then có dòng cảnh báo nổi bật (`role="status"`) phía dưới header.
- **AC5.1.4** (Could) Given tôi bấm nút sáng/tối, When đổi, Then giao diện đổi chế độ; mặc định theo hệ điều hành.
- **AC5.1.5** Given tải thông tin tài khoản đang chạy hoặc lỗi, When trang chủ hiện, Then khung vẫn chạy, vùng chào hiện khung chờ hoặc thông báo kèm nút Thử lại.
- **AC5.1.6** Given màn hình đăng nhập ở chiều rộng 360 px trở lên hoặc khung admin ở 1024 px trở lên, When tôi dùng, Then không bị cuộn ngang và không có lỗi a11y nghiêm trọng (axe).

### US5.2 Nhắc "còn N mã" sau khi dùng mã khôi phục (Could, P1)

As a chủ site, I want được báo số mã còn lại sau khi đăng nhập bằng mã khôi phục, so that tôi biết khi nào cần tạo lại. (FR5.2)

- **AC5.2.1** Given tôi vừa đăng nhập bằng một mã khôi phục, When vào trang chủ, Then có thông báo "còn N mã" đóng được.
- **AC5.2.2** Given tôi đóng thông báo, When tải lại trang chủ trong cùng phiên, Then nó không hiện lại; cảnh báo ≤ 2 mã (AC5.1.3) vẫn hiện.

## Nhóm 6 – Ngôn ngữ

### US6.1 Admin song ngữ Việt/Anh (Must, P1)

As a chủ site, I want admin hiện đúng ngôn ngữ của tôi và nhớ lựa chọn, so that tôi không phải chọn lại mỗi lần. (FR9.1–FR9.3)

- **AC6.1.1** Given lần đầu mở admin, When ngôn ngữ trình duyệt là tiếng Việt hoặc tiếng Anh, Then admin hiện đúng ngôn ngữ đó; ngôn ngữ khác thì tiếng Anh.
- **AC6.1.2** Given tôi chọn ngôn ngữ bằng nút chuyển, When tôi tải lại hoặc mở lại, Then lựa chọn được nhớ trong trình duyệt.
- **AC6.1.3** Given API trả lỗi với mã ổn định, When admin hiển thị, Then thông báo được dịch theo mã lỗi, không lấy chữ từ API.

## Nhóm 7 – Vận hành VPS

### US7.1 Lệnh seed tài khoản admin (Must, P2)

As a người vận hành VPS, I want một lệnh tạo hoặc cập nhật tài khoản admin từ biến môi trường, so that tôi tạo tài khoản và đổi mật khẩu mà không có màn đổi mật khẩu. (FR1.1–FR1.3, FR10.1, FR10.3; NFR1)

- **AC7.1.1** Given email và mật khẩu khởi tạo trong biến môi trường, When tôi chạy lệnh qua Docker Compose, Then tài khoản admin duy nhất được tạo với mật khẩu lưu dạng hash có salt.
- **AC7.1.2** Given tài khoản đã tồn tại, When tôi chạy lại lệnh với mật khẩu mới, Then mật khẩu đổi và 2FA hiện có được giữ nguyên.
- **AC7.1.3** Given thiếu hoặc rỗng biến môi trường bắt buộc, When tôi chạy lệnh, Then lệnh dừng với mã thoát khác 0 và thông báo rõ, không ghi gì.
- **AC7.1.5** Given lệnh seed đổi mật khẩu, When hoàn tất, Then mọi phiên đang hoạt động bị hủy; bộ đếm lỗi và trạng thái khóa không bị thay đổi (cách mở khóa duy nhất là chờ hết 60 phút). [assumption]
- **AC7.1.6** Given tài khoản admin đã tồn tại với email khác, When tôi chạy seed với email mới, Then lệnh dừng với mã thoát khác 0 và báo rõ vì chỉ có một tài khoản admin; không tạo tài khoản thứ hai. [assumption]
- **AC7.1.4** Given lệnh chạy, When kiểm tra log, repo, ảnh Docker và CSDL, Then không có mật khẩu rõ hay khóa bí mật; không publish port và không ảnh hưởng Odoo `odoo-school`.

### US7.2 Lệnh đặt lại 2FA (Must, P2)

As a người vận hành VPS, I want đặt lại 2FA bằng một lệnh, so that khi mất thiết bị và hết mã khôi phục tôi vẫn vào lại được. (FR5.3, FR10.2, FR10.3)

- **AC7.2.1** Given tài khoản đã bật 2FA, When tôi chạy lệnh đặt lại 2FA, Then khóa TOTP và các mã khôi phục bị xóa và 2FA chuyển về chưa bật.
- **AC7.2.2** Given 2FA đã đặt lại, When tôi đăng nhập đúng mật khẩu, Then tôi vào thiết lập 2FA lần đầu (US2.1) và nhận 10 mã mới.
- **AC7.2.4** Given lệnh đặt lại 2FA chạy, When hoàn tất, Then mọi phiên đang hoạt động bị hủy; bộ đếm lỗi và trạng thái khóa không bị thay đổi. [assumption]
- **AC7.2.5** Given tài khoản chưa từng bật 2FA, When tôi chạy lệnh đặt lại, Then lệnh thành công không đổi gì (idempotent) và báo "2FA chưa bật". [assumption]
- **AC7.2.3** Given lệnh chạy, When hoàn tất, Then có một SecurityEvent ghi lần đặt lại, và lệnh không ảnh hưởng dịch vụ khác trên VPS.

## Nhóm 8 – Chống lạm dụng

### US8.1 Giới hạn tần suất ở endpoint đăng nhập (Must, P1)

As a chủ site, I want các endpoint đăng nhập bị giới hạn tần suất theo IP, so that việc dò mật khẩu bị chậm lại ngay cả trước khi tài khoản bị khóa. (FR11.1)

- **AC8.1.1** Given một IP gửi quá 10 request/phút tới một endpoint đăng nhập, When request vượt ngưỡng, Then API trả HTTP 429 mã `rate_limited` kèm `Retry-After`.
- **AC8.1.2** Given ngưỡng đặt trong config, When test thay ngưỡng, Then hành vi theo config mà không đổi code.
- **AC8.1.3** Given request đi qua Cloudflare Tunnel, When tính IP, Then lấy IP thật từ header Cloudflare đã tin cậy, không phải IP của proxy.

## Assumptions & Open Questions

### Assumptions

- Các giá trị đánh dấu [assumption] ở requirements.md (băm mật khẩu, TOTP ±1 chu kỳ, chống phát lại, cookie/CSRF, chờ giữa các bước 5 phút (bước 2) và 15 phút (thiết lập 2FA), 10 request/phút/IP, nhiều phiên đồng thời) được dùng nguyên trong các AC trên; xác nhận lại ở Domain Design.
- Các AC7.1.5, AC7.1.6, AC7.2.4, AC7.2.5 và AC1.1.5–AC1.1.6 là mặc định thiết kế của AI để lấp các góc reviewer nêu; chưa hỏi chủ site, xác nhận ở Domain Design.
- Email không tồn tại không tạo bộ đếm riêng (chỉ có một tài khoản) và request vượt giới hạn tần suất (429) được xét trước khi tính lần sai; giờ mở khóa HH:mm theo múi giờ của trình duyệt; danh sách endpoint bị giới hạn tần suất, mã lỗi CSRF, nơi nhớ thông báo đã đóng chốt ở Contract Design/Functional Design.
- Mã nào trả khi phiên hết hạn (`session_expired` hay `unauthenticated`) chốt ở Contract Design (AC4.1.2).

### Open questions

- Định dạng mã khôi phục và chính sách độ mạnh mật khẩu của lệnh seed: chốt ở Functional Design (OQ0 của requirements).

## Sources

- `inception/requirements-analysis/requirements.md`
- `inception/user-stories/user-stories-questions.md` ([Q1]–[Q3])
- `ideation/rough-mockups/wireframes.md`
- `aidlc/spaces/default/codekb/portfolio-platform/business-overview.md`
- `aidlc/spaces/default/codekb/portfolio-platform/component-inventory.md`
- `inception/practices-discovery/team-practices.md`
