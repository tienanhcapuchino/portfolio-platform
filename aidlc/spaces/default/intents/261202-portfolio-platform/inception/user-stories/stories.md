# User Stories – Portfolio cá nhân cho Senior Backend Dev

Đầu vào: `requirements.md` (FR1–FR13, NFR1–NFR12), `personas.md`, và các quyết định [Q1]–[Q8] trong `user-stories-questions.md`.

## Quy ước

- Persona: P1 Recruiter/HR, P2 Tech lead/CTO, P3 Người nhận link CV, P4 Chủ site (xem `personas.md`). Chia nhóm theo persona [Q2]: nhóm 1 = khách xem public (P1/P2), nhóm 2 = người nhận link CV (P3), nhóm 3 = chủ site quản trị nội dung (P4), nhóm 4 = chủ site vận hành (P4).
- Mức ưu tiên MoSCoW theo [Q4] (Must = lõi nhỏ nhất: trang public, song ngữ, CRUD, xuất bản, đăng nhập admin). Ranh giới MVP do Delivery Planning quyết định.
- Mỗi story một nhóm con của FR [Q3]; sad path nằm trong tiêu chí chấp nhận (AC). Mỗi AC ghi theo Given/When/Then.
- Trường hợp biên reviewer đã nêu (R-03) **chưa chốt** [Q7]: story ghi "theo chính sách sẽ chốt ở Domain Design" và không tự đặt số liệu hay hành vi.
- Một số ràng buộc FR13 (CV PDF, trang chính sách riêng tư) nằm trong điều kiện ra mắt nhưng ưu tiên Should theo [Q4]; ràng buộc được ghi rõ ở từng story.

---

## Nhóm 1 – Khách xem public (P1, P2)

### US1.1 Xem site bằng tiếng Anh hoặc tiếng Việt
**As a** P1 Recruiter/HR, **I want** đọc toàn bộ site bằng tiếng Anh ở `/` hoặc tiếng Việt ở `/vi`, **so that** tôi đọc bằng ngôn ngữ mình thoải mái nhất. **Ưu tiên:** Must. **Yêu cầu:** FR1.1.
- **AC1.1.1** **Given** tôi mở `/`, **When** trang tải, **Then** mọi nhãn giao diện, trang tĩnh, CV, profile, case study và blog hiện bằng tiếng Anh.
- **AC1.1.2** **Given** tôi mở `/vi`, **When** trang tải, **Then** cùng nội dung hiện bằng tiếng Việt.
- **AC1.1.3** **Given** một mục nội dung chưa có bản ngôn ngữ đang xem, **When** tôi mở nó, **Then** tôi thấy thông báo thay vì lỗi 404 (xem US1.2).

### US1.2 Chuyển ngôn ngữ giữ nguyên trang
**As a** P2 Tech lead/CTO, **I want** nút `[EN|VI]` giữ tôi ở cùng trang, **so that** tôi không phải tìm lại nội dung. **Ưu tiên:** Must. **Yêu cầu:** FR1.2.
- **AC1.2.1** **Given** tôi đang xem `/projects/x`, **When** tôi bấm VI, **Then** tôi tới `/vi/projects/x` (cùng slug).
- **AC1.2.2** **Given** bài `x` chưa có bản tiếng Việt, **When** tôi bấm VI, **Then** tôi thấy thông báo "chưa có bản tiếng Việt" và đường dẫn quay lại bản đang có, không phải 404.
- **AC1.2.3** **Given** slug của hai bản trùng nhau, **When** hệ thống dựng sitemap, **Then** hai bản được liên kết bằng hreflang (xem US1.14).

### US1.3 Chế độ sáng và tối
**As a** P1 Recruiter/HR, **I want** giao diện theo chế độ sáng/tối của hệ điều hành, **so that** đọc dễ chịu và không chói mắt. **Ưu tiên:** Should. **Yêu cầu:** FR1.3.
- **AC1.3.1** **Given** hệ điều hành đặt chế độ tối, **When** tôi mở site, **Then** giao diện hiện chế độ tối.
- **AC1.3.2** **Given** tôi đổi chế độ hệ điều hành khi đang mở site, **When** chế độ đổi, **Then** giao diện đổi theo mà không tải lại trang.
- **AC1.3.3** **Given** chế độ tối, **When** kiểm tra tương phản, **Then** không có lỗi a11y nghiêm trọng theo axe (NFR8).

### US1.4 Dùng tốt trên điện thoại và máy tính
**As a** P1 Recruiter/HR, **I want** trang public hiển thị đúng trên điện thoại và máy tính, **so that** tôi xem hồ sơ ở bất cứ đâu. **Ưu tiên:** Must. **Yêu cầu:** FR1.4.
- **AC1.4.1** **Given** viewport thuộc danh sách breakpoint đã chốt ở Refined Mockups, **When** tôi mở mọi trang public, **Then** không có thanh cuộn ngang và không có nội dung bị cắt.
- **AC1.4.2** **Given** màn hình cảm ứng, **When** tôi dùng menu và nút `[EN|VI]`, **Then** vùng chạm đủ lớn để bấm (ngưỡng cụ thể chốt ở Refined Mockups).
- **Ghi chú:** danh sách breakpoint và trình duyệt kiểm thử chưa chốt (R-02); chốt ở Refined Mockups, không đặt số ở đây.

### US1.5 Trang chủ nói rõ điểm khác biệt
**As a** P1 Recruiter/HR, **I want** phần đầu trang chủ cho thấy hệ thống thật đang chạy và số liệu từ dự án backend thật, **so that** tôi hiểu ngay vì sao ứng viên đáng gọi. **Ưu tiên:** Must. **Yêu cầu:** FR2.1; quyết định [Q6].
- **AC1.5.1** **Given** tôi mở trang chủ, **When** trang tải, **Then** phần đầu trang nêu rằng chính portfolio là một hệ thống đang chạy (API, admin, CI/CD, hạ tầng) và dẫn tới case study tương ứng.
- **AC1.5.2** **Given** trang chủ, **When** tôi nhìn phần đầu trang, **Then** có ít nhất một số liệu đo được từ dự án backend thật, kèm liên kết tới case study chứa nó.
- **AC1.5.3** **Given** nội dung trang chủ đổi trong admin, **When** lưu, **Then** trang chủ phản ánh trong ≤ 10 giây (US3.12).

### US1.6 Xem case study
**As a** P2 Tech lead/CTO, **I want** xem danh sách và chi tiết từng case study, **so that** tôi đánh giá chiều sâu kỹ thuật. **Ưu tiên:** Must. **Yêu cầu:** FR2.1.
- **AC1.6.1** **Given** có case study đã xuất bản, **When** tôi mở danh sách, **Then** chỉ các case study đã xuất bản hiện ra.
- **AC1.6.2** **Given** tôi bấm vào một case study, **When** trang tải, **Then** tôi thấy nội dung đầy đủ theo ngôn ngữ đang xem.
- **AC1.6.3** **Given** case study ở trạng thái nháp, **When** tôi truy cập đường dẫn của nó, **Then** tôi không thấy nội dung (xem US3.13).

### US1.7 Khối "hệ thống đang chạy" trong case study
**As a** P2 Tech lead/CTO, **I want** mỗi case study có khối nêu quy mô, kiến trúc, trade-off và kết quả đo được, **so that** tôi kiểm chứng bằng số liệu thay vì lời tự khen. **Ưu tiên:** Must. **Yêu cầu:** FR2.2.
- **AC1.7.1** **Given** một case study có khối này, **When** tôi mở nó, **Then** tôi thấy đủ bốn mục: quy mô, kiến trúc, trade-off, kết quả đo được.
- **AC1.7.2** **Given** chủ site chưa điền mục nào, **When** case study được xuất bản, **Then** mục trống không hiển thị tiêu đề rỗng.

### US1.8 Đọc blog
**As a** P2 Tech lead/CTO, **I want** xem danh sách và chi tiết bài blog, **so that** tôi thấy cách ứng viên suy nghĩ về kỹ thuật. **Ưu tiên:** Must. **Yêu cầu:** FR2.1.
- **AC1.8.1** **Given** có bài đã xuất bản, **When** tôi mở danh sách blog, **Then** bài hiện theo thứ tự mới nhất trước.
- **AC1.8.2** **Given** tôi mở một bài, **When** trang tải, **Then** nội dung Markdown/MDX hiển thị đúng, kể cả khối mã.
- **AC1.8.3** **Given** bài chưa tới giờ đã đặt lịch, **When** tôi mở danh sách, **Then** bài không hiện (xem US3.13, US3.14).

### US1.9 Xem CV và tải bản đúng ngôn ngữ
**As a** P1 Recruiter/HR, **I want** nút tải CV PDF đúng ngôn ngữ tôi đang xem, **so that** tôi chuyển tiếp CV cho hội đồng tuyển mà không phải đổi bản. **Ưu tiên:** Should (ràng buộc: CV PDF hai ngôn ngữ là điều kiện ra mắt, FR13.1). **Yêu cầu:** FR3.1.
- **AC1.9.1** **Given** tôi đang ở `/cv`, **When** tôi bấm tải, **Then** tôi nhận file PDF tiếng Anh.
- **AC1.9.2** **Given** tôi đang ở `/vi/cv`, **When** tôi bấm tải, **Then** tôi nhận file PDF tiếng Việt.
- **AC1.9.3** **Given** thiếu file PDF của ngôn ngữ đang xem, **When** tôi mở trang CV, **Then** nút tải bị ẩn hoặc báo rõ chưa có, không phải lỗi 404.

### US1.10 Báo rõ khi tải CV quá nhanh
**As a** P1 Recruiter/HR, **I want** thấy thông báo ngay trong trang khi tải CV vượt giới hạn, **so that** tôi biết phải thử lại sau thay vì thấy trang lỗi. **Ưu tiên:** Should. **Yêu cầu:** FR3.3, FR10.3.
- **AC1.10.1** **Given** API đã chặn do vượt giới hạn tần suất, **When** tôi bấm tải CV, **Then** tôi thấy thông báo song ngữ ngay trong trang, không chuyển sang trang lỗi.
- **AC1.10.2** **Given** thông báo đã hiện, **When** hết thời gian chờ, **Then** tôi tải lại được bình thường.
- **Ghi chú:** ngưỡng số request/phút chưa chốt (R-02); chốt ở NFR Design.

### US1.11 Gửi tin nhắn liên hệ
**As a** P1 Recruiter/HR, **I want** gửi tên, email và nội dung qua form liên hệ, **so that** tôi mời ứng viên phỏng vấn. **Ưu tiên:** Should. **Yêu cầu:** FR4.1, FR4.2.
- **AC1.11.1** **Given** tôi điền đủ tên, email hợp lệ và nội dung, và qua được xác minh bot, **When** tôi gửi, **Then** tôi thấy xác nhận đã gửi và tin nhắn xuất hiện trong inbox admin (US3.17).
- **AC1.11.2** **Given** tôi bỏ trống một trường hoặc nhập email sai, **When** tôi gửi, **Then** tôi thấy lỗi cụ thể ở trường đó, ở cả trình duyệt và khi API từ chối.
- **AC1.11.3** **Given** tin nhắn đã lưu, **When** kiểm tra dữ liệu, **Then** có hash IP và không có IP thô.

### US1.12 Lỗi form liên hệ không làm mất nội dung
**As a** P1 Recruiter/HR, **I want** nội dung đã nhập còn nguyên khi bị chặn tần suất hoặc xác minh bot thất bại, **so that** tôi không phải gõ lại. **Ưu tiên:** Should. **Yêu cầu:** FR4.3, FR10.3.
- **AC1.12.1** **Given** vượt giới hạn tần suất, **When** tôi gửi, **Then** form hiện thông báo song ngữ trong trang và giữ nguyên nội dung đã nhập.
- **AC1.12.2** **Given** xác minh bot thất bại, **When** tôi gửi, **Then** form hiện thông báo và cho thử lại, nội dung vẫn còn.

### US1.13 Trang chính sách riêng tư
**As a** P1 Recruiter/HR, **I want** đọc chính sách riêng tư song ngữ, **so that** tôi biết dữ liệu tôi gửi được dùng và lưu thế nào. **Ưu tiên:** Should (ràng buộc: điều kiện ra mắt, FR13.1). **Yêu cầu:** FR2.3, NFR7.
- **AC1.13.1** **Given** tôi mở trang chính sách ở `/` hoặc `/vi`, **When** trang tải, **Then** tôi thấy bản đúng ngôn ngữ.
- **AC1.13.2** **Given** trang chính sách, **When** tôi đọc, **Then** có nêu tin nhắn liên hệ được lưu 6 tháng.
- **Ghi chú:** phạm vi nội dung về analytics/UTM và banner cookie chưa xác nhận (R-07); quyết định ở Domain Design.

### US1.14 RSS, sitemap và robots
**As a** P2 Tech lead/CTO, **I want** theo dõi blog qua RSS và để máy tìm kiếm lập chỉ mục đúng ngôn ngữ, **so that** tôi nhận bài mới và người khác tìm thấy site. **Ưu tiên:** Should. **Yêu cầu:** FR2.4.
- **AC1.14.1** **Given** có bài đã xuất bản, **When** tôi mở RSS của một ngôn ngữ, **Then** chỉ có bài của ngôn ngữ đó.
- **AC1.14.2** **Given** `sitemap.xml`, **When** tôi đọc, **Then** mỗi trang có liên kết hreflang giữa hai ngôn ngữ.
- **AC1.14.3** **Given** nội dung nháp hoặc chưa tới lịch, **When** tôi đọc RSS và sitemap, **Then** không có nó (FR8.2).

### US1.15 Site vẫn đúng khi chặn analytics
**As a** P3 Người nhận link CV, **I want** site hoạt động bình thường khi tôi chặn analytics, **so that** tôi không gặp lỗi chỉ vì chọn bảo vệ riêng tư. **Ưu tiên:** Should. **Yêu cầu:** FR2.6, FR9.3.
- **AC1.15.1** **Given** trình duyệt chặn script analytics, **When** tôi mở mọi trang public, **Then** không có lỗi hiển thị và không có lỗi chặn trong console của trang.
- **AC1.15.2** **Given** tôi chặn analytics, **When** tôi xem trang, **Then** lượt xem không được đếm; đây là giới hạn đã chấp nhận, không coi là lỗi.

### US1.16 Bảo vệ ở biên
**As a** P4 Chủ site, **I want** mọi trang public có xác minh bot và giới hạn tần suất ở Cloudflare, **so that** site không bị lạm dụng. **Ưu tiên:** Should. **Yêu cầu:** FR10.1, FR10.2.
- **AC1.16.1** **Given** một client vượt ngưỡng ở Cloudflare, **When** nó gửi thêm request, **Then** nó thấy trang mặc định của Cloudflare (thử thách hoặc 429), không phải trang tự thiết kế.
- **AC1.16.2** **Given** form liên hệ và các trang quan trọng, **When** kiểm tra cấu hình, **Then** có quy tắc chặt hơn so với trang thường.
- **Ghi chú:** ngưỡng chưa chốt (R-02); chốt ở NFR Design/Infrastructure Design.

### US1.17 Trang nhanh và dễ tiếp cận
**As a** P1 Recruiter/HR, **I want** trang tải nhanh và dùng được bằng bàn phím và trình đọc màn hình, **so that** tôi duyệt nhiều hồ sơ mà không chờ và mọi người đều dùng được. **Ưu tiên:** Should. **Yêu cầu:** NFR1, NFR8.
- **AC1.17.1** **Given** Lighthouse CI chạy trên trang public, **When** `test.yml` hoàn tất, **Then** cả bốn hạng mục (Performance, Accessibility, Best Practices, SEO) đạt ≥ 95.
- **AC1.17.2** **Given** axe chạy trên các trang chính, **When** `test.yml` hoàn tất, **Then** không có lỗi a11y nghiêm trọng.
- **AC1.17.3** **Given** tôi chỉ dùng bàn phím, **When** tôi đi qua menu, nút `[EN|VI]` và form liên hệ, **Then** mọi thành phần tương tác đều focus được và thấy rõ vị trí focus.

---

## Nhóm 2 – Người nhận link CV (P3)

### US2.1 Link CV theo công ty
**As a** P4 Chủ site (người gửi link), **I want** gắn `utm_source=cv` và `utm_campaign=<slug-cong-ty>` vào link gửi kèm CV, **so that** tôi biết công ty nào đã mở link. **Ưu tiên:** Could. **Yêu cầu:** FR9.1.
- **AC2.1.1** **Given** link `...?utm_source=cv&utm_campaign=fpt-software`, **When** P3 mở, **Then** trang hiển thị bình thường như không có tham số.
- **AC2.1.2** **Given** `utm_campaign` không đúng quy ước (hoa, khoảng trắng), **When** P3 mở, **Then** trang vẫn hiển thị và lượt xem được ghi với giá trị đã chuẩn hóa hoặc nhóm "không rõ".
- **AC2.1.3** **Given** quy ước đặt tên, **When** chủ site đọc tài liệu quy ước, **Then** có ví dụ chuẩn: chữ thường, gạch nối.

### US2.2 Ghi nhận lượt tải CV
**As a** P4 Chủ site, **I want** mỗi lượt tải CV được ghi nhận, **so that** tôi đếm được CV được tải bao nhiêu lần. **Ưu tiên:** Could. **Yêu cầu:** FR3.2.
- **AC2.2.1** **Given** một khách tải CV thành công, **When** tải xong, **Then** có một bản ghi lượt tải kèm ngôn ngữ và `utm_campaign` nếu có.
- **AC2.2.2** **Given** một lượt tải bị chặn tần suất, **When** bị chặn, **Then** không có bản ghi lượt tải.

---

## Nhóm 3 – Chủ site quản trị nội dung (P4)

### US3.1 Đăng nhập admin hai lớp
**As a** P4 Chủ site, **I want** admin nằm sau Cloudflare Access và có đăng nhập riêng của ứng dụng, **so that** không ai khác vào được. **Ưu tiên:** Must. **Yêu cầu:** FR5.1.
- **AC3.1.1** **Given** tôi chưa qua Cloudflare Access, **When** tôi mở `portfolio-admin.tienanh2709.id.vn`, **Then** tôi bị yêu cầu xác thực của Cloudflare Access trước.
- **AC3.1.2** **Given** tôi đã qua Cloudflare Access, **When** tôi chưa đăng nhập ứng dụng, **Then** tôi chỉ thấy màn hình đăng nhập của ứng dụng.
- **AC3.1.3** **Given** đăng nhập sai mật khẩu, **When** tôi gửi, **Then** tôi thấy lỗi chung (không lộ tài khoản có tồn tại hay không). Chính sách khóa sau nhiều lần sai theo chính sách sẽ chốt ở Domain Design (R-03).

### US3.2 Tạo tài khoản admin bằng lệnh seed
**As a** P4 Chủ site, **I want** tạo tài khoản admin duy nhất bằng lệnh seed một lần với mật khẩu qua biến môi trường, **so that** không có mật khẩu nào nằm trong repo. **Ưu tiên:** Must. **Yêu cầu:** FR5.2.
- **AC3.2.1** **Given** biến môi trường chứa mật khẩu khởi tạo, **When** tôi chạy lệnh seed, **Then** tài khoản admin được tạo.
- **AC3.2.2** **Given** đã có tài khoản admin, **When** tôi chạy lại lệnh seed, **Then** lệnh không tạo tài khoản thứ hai và không ghi đè.
- **AC3.2.3** **Given** repo, **When** quét secret, **Then** không có mật khẩu khởi tạo nào trong repo.

### US3.3 Thiết lập 2FA và mã khôi phục
**As a** P4 Chủ site, **I want** lần đăng nhập đầu bắt buộc thiết lập 2FA và nhận 10 mã khôi phục dùng một lần, **so that** tài khoản được bảo vệ và tôi có đường lùi. **Ưu tiên:** Must. **Yêu cầu:** FR5.3.
- **AC3.3.1** **Given** tôi đăng nhập lần đầu, **When** mật khẩu đúng, **Then** tôi bị buộc thiết lập 2FA trước khi vào admin.
- **AC3.3.2** **Given** thiết lập xong, **When** hệ thống hiện mã khôi phục, **Then** có đúng 10 mã.
- **AC3.3.3** **Given** một mã khôi phục đã dùng, **When** tôi dùng lại mã đó, **Then** bị từ chối.
- **AC3.3.4** **Given** tôi mất cả thiết bị 2FA và hết mã, **When** tôi cần vào admin, **Then** theo quy trình khôi phục sẽ chốt ở Domain Design (R-03): story này không tự đặt quy trình.

### US3.4 Phiên đăng nhập hết hạn
**As a** P4 Chủ site, **I want** phiên hết hạn sau 8 giờ không hoạt động và tối đa 7 ngày, **so that** phiên bị bỏ quên không bị lạm dụng. **Ưu tiên:** Must. **Yêu cầu:** FR5.4.
- **AC3.4.1** **Given** tôi không thao tác 8 giờ, **When** tôi gửi request tiếp theo, **Then** tôi bị đưa về màn hình đăng nhập.
- **AC3.4.2** **Given** tôi đăng nhập liên tục 7 ngày, **When** tới ngày thứ 7, **Then** phiên kết thúc dù vẫn hoạt động.
- **AC3.4.3** **Given** cookie phiên, **When** kiểm tra thuộc tính, **Then** có `HttpOnly`, `Secure`, `SameSite` (NFR6).

### US3.5 Giữ nội dung chưa lưu khi phiên hết hạn
**As a** P4 Chủ site, **I want** nội dung đang soạn được giữ ở trình duyệt khi phiên hết hạn và khôi phục sau khi đăng nhập lại, **so that** tôi không mất bài đang viết. **Ưu tiên:** Should. **Yêu cầu:** FR5.5.
- **AC3.5.1** **Given** phiên hết hạn lúc tôi đang sửa, **When** tôi bấm lưu, **Then** tôi được đưa tới đăng nhập và bản nháp chưa lưu vẫn được giữ.
- **AC3.5.2** **Given** tôi đăng nhập lại, **When** tôi quay về màn hình sửa, **Then** nội dung chưa lưu được khôi phục để tôi lưu.
- **AC3.5.3** **Given** hai tab sửa cùng một bài, **When** tôi lưu ở tab sau, **Then** hành vi xung đột theo chính sách sẽ chốt ở Domain Design (R-03).

### US3.6 Admin bằng tiếng Việt
**As a** P4 Chủ site, **I want** toàn bộ giao diện admin bằng tiếng Việt, **so that** tôi thao tác nhanh và không dịch trong đầu. **Ưu tiên:** Must. **Yêu cầu:** FR6.6; quyết định [Q5].
- **AC3.6.1** **Given** tôi đăng nhập admin, **When** tôi mở mọi màn hình, **Then** nhãn, nút và thông báo hệ thống hiện bằng tiếng Việt.
- **AC3.6.2** **Given** màn hình soạn nội dung, **When** tôi nhập bản tiếng Anh và tiếng Việt của nội dung, **Then** hai bản vẫn nhập được dù giao diện admin là tiếng Việt (US3.8).

### US3.7 Quản lý Profile, Kinh nghiệm và Kỹ năng
**As a** P4 Chủ site, **I want** thêm, sửa, xóa Profile, Kinh nghiệm & học vấn (kéo thả để sắp xếp) và Kỹ năng, **so that** CV trên site luôn đúng mà không cần deploy. **Ưu tiên:** Must. **Yêu cầu:** FR6.1.
- **AC3.7.1** **Given** tôi thêm một mục Kinh nghiệm, **When** tôi lưu, **Then** nó hiện ở trang CV và profile theo thứ tự đã đặt.
- **AC3.7.2** **Given** tôi kéo thả để đổi thứ tự, **When** tôi lưu, **Then** thứ tự mới được giữ sau khi tải lại.
- **AC3.7.3** **Given** tôi xóa một mục, **When** tôi xác nhận, **Then** mục biến khỏi trang public.

### US3.8 Quản lý dự án (case study) song ngữ
**As a** P4 Chủ site, **I want** sửa bản tiếng Việt và tiếng Anh của một dự án trong cùng màn hình và đặt trạng thái nháp hoặc đã xuất bản, **so that** tôi không phải làm hai lần ở hai nơi. **Ưu tiên:** Must. **Yêu cầu:** FR6.1, FR6.2.
- **AC3.8.1** **Given** tôi tạo dự án mới, **When** tôi lưu với trạng thái nháp, **Then** nó chỉ xuất hiện trong admin.
- **AC3.8.2** **Given** dự án có hai bản ngôn ngữ, **When** tôi xuất bản, **Then** cả hai bản hiện ở đúng đường dẫn `/projects/<slug>` và `/vi/projects/<slug>`.
- **AC3.8.3** **Given** dự án chỉ có một ngôn ngữ, **When** tôi xuất bản, **Then** hành vi theo chính sách sẽ chốt ở Domain Design (R-03); slug trùng phải bị từ chối với thông báo rõ [chính sách sẽ chốt].

### US3.9 Quản lý blog song ngữ
**As a** P4 Chủ site, **I want** viết, sửa, đặt nháp hoặc xuất bản bài blog hai ngôn ngữ trong cùng màn hình, **so that** blog luôn cập nhật. **Ưu tiên:** Must. **Yêu cầu:** FR6.1, FR6.2.
- **AC3.9.1** **Given** tôi tạo bài mới, **When** tôi lưu nháp, **Then** bài không xuất hiện ở public.
- **AC3.9.2** **Given** bài có hai bản ngôn ngữ, **When** tôi xuất bản, **Then** cả hai bản hiện ở public.
- **AC3.9.3** **Given** tôi sửa một bài đã xuất bản, **When** tôi lưu, **Then** thay đổi hiện ở public (US3.12).

### US3.10 Editor Markdown/MDX có xem trước
**As a** P4 Chủ site, **I want** editor Markdown/MDX có xem trước, **so that** tôi thấy bài trông thế nào trước khi xuất bản. **Ưu tiên:** Must. **Yêu cầu:** FR6.3.
- **AC3.10.1** **Given** tôi gõ Markdown, **When** tôi mở xem trước, **Then** bản xem trước giống cách trang public hiển thị.
- **AC3.10.2** **Given** MDX không hợp lệ, **When** tôi mở xem trước, **Then** tôi thấy lỗi cụ thể và không mất nội dung đang gõ.

### US3.11 Xóa mềm và khôi phục
**As a** P4 Chủ site, **I want** dự án và blog bị xóa mềm và khôi phục được, **so that** xóa nhầm không mất vĩnh viễn. **Ưu tiên:** Should. **Yêu cầu:** FR6.4.
- **AC3.11.1** **Given** tôi xóa một bài, **When** tôi xác nhận, **Then** bài biến khỏi public, RSS và sitemap nhưng còn trong thùng rác admin.
- **AC3.11.2** **Given** bài trong thùng rác, **When** tôi khôi phục, **Then** bài trở lại ở trạng thái trước khi xóa.

### US3.12 Xuất bản không cần deploy
**As a** P4 Chủ site, **I want** nội dung mới hiện trên trang public trong ≤ 10 giây sau khi lưu thành công, **so that** tôi cập nhật mà không cần deploy. **Ưu tiên:** Must. **Yêu cầu:** FR8.1, NFR2.
- **AC3.12.1** **Given** tôi lưu thành công một bài đã xuất bản, **When** tôi tải trang public của nó (bỏ qua cache trình duyệt) trong ≤ 10 giây, **Then** tôi thấy nội dung mới.
- **AC3.12.2** **Given** lưu thất bại, **When** tôi tải trang public, **Then** nội dung cũ vẫn hiển thị nguyên vẹn.

### US3.13 Nháp và chưa tới lịch không lộ ra
**As a** P4 Chủ site, **I want** nội dung nháp hoặc chưa tới giờ đặt lịch không bao giờ xuất hiện ở public, RSS hay sitemap, **so that** bài dở dang không bị lộ. **Ưu tiên:** Must. **Yêu cầu:** FR8.2.
- **AC3.13.1** **Given** bài nháp, **When** ai đó truy cập đường dẫn của nó, **Then** không thấy nội dung (404).
- **AC3.13.2** **Given** bài nháp hoặc chưa tới lịch, **When** đọc danh sách, RSS và sitemap, **Then** không có bài đó.

### US3.14 Đặt lịch xuất bản
**As a** P4 Chủ site, **I want** đặt giờ xuất bản cho bài blog, **so that** bài tự hiện đúng giờ mà tôi không phải thao tác. **Ưu tiên:** Should. **Yêu cầu:** FR2.5.
- **AC3.14.1** **Given** bài đặt lịch ở thời điểm T, **When** đến T, **Then** bài tự hiện ở public mà không cần thao tác thêm.
- **AC3.14.2** **Given** thời điểm chưa tới, **When** tôi xem admin, **Then** bài hiển thị trạng thái "đã đặt lịch" và giờ xuất bản.

### US3.15 Tải ảnh lên
**As a** P4 Chủ site, **I want** tải ảnh lên cho bài và dự án, **so that** nội dung có hình minh họa. **Ưu tiên:** Should. **Yêu cầu:** FR7.1, FR7.2, FR7.3.
- **AC3.15.1** **Given** tôi chọn file JPEG, PNG, WebP hoặc GIF không quá 5 MB, **When** tôi tải lên, **Then** ảnh được lưu, tự nén và chuyển sang WebP.
- **AC3.15.2** **Given** tôi chọn SVG hoặc loại khác, **When** tôi tải lên, **Then** bị từ chối với thông báo lỗi rõ ràng.
- **AC3.15.3** **Given** file lớn hơn 5 MB, **When** tôi tải lên, **Then** bị từ chối trước khi lưu.
- **AC3.15.4** **Given** ảnh đã xử lý, **When** có người truy cập, **Then** file gốc không được phục vụ ra public.

### US3.16 Quản lý media và xóa media đang dùng
**As a** P4 Chủ site, **I want** media có đường dẫn công khai ổn định và được cảnh báo khi xóa media đang dùng, **so that** tôi không làm vỡ ảnh trong bài. **Ưu tiên:** Should. **Yêu cầu:** FR7.4.
- **AC3.16.1** **Given** một ảnh đã tải, **When** tôi mở lại đường dẫn sau khi deploy, **Then** đường dẫn vẫn không đổi.
- **AC3.16.2** **Given** ảnh đang được nội dung dùng, **When** tôi xóa nó, **Then** hệ thống cảnh báo và liệt kê nội dung đang dùng. Việc chặn hoàn toàn hay cho phép tiếp tục theo chính sách sẽ chốt ở Domain Design (R-03).

### US3.17 Inbox tin nhắn liên hệ
**As a** P4 Chủ site, **I want** xem, đánh dấu đã đọc và xóa tin nhắn liên hệ, **so that** tôi không bỏ sót lời mời. **Ưu tiên:** Should. **Yêu cầu:** FR6.5, FR4.2.
- **AC3.17.1** **Given** có tin nhắn mới, **When** tôi mở inbox, **Then** tin hiện kèm tên, email, nội dung, thời gian và trạng thái chưa đọc.
- **AC3.17.2** **Given** một tin, **When** tôi đánh dấu đã đọc, **Then** trạng thái đổi và được giữ sau khi tải lại.
- **AC3.17.3** **Given** một tin, **When** tôi xóa nó, **Then** nó biến khỏi inbox.

### US3.18 Tin nhắn tự xóa sau 6 tháng
**As a** P4 Chủ site, **I want** tin nhắn tự xóa sau 6 tháng kể từ ngày nhận, **so that** tôi chỉ giữ dữ liệu tối thiểu. **Ưu tiên:** Should. **Yêu cầu:** FR4.4, NFR7.
- **AC3.18.1** **Given** một tin nhận cách đây hơn 6 tháng, **When** chạy tác vụ dọn dẹp, **Then** tin bị xóa.
- **AC3.18.2** **Given** một tin chưa quá 6 tháng, **When** chạy tác vụ dọn dẹp, **Then** tin được giữ.
- **AC3.18.3** **Given** bản backup đã chứa tin đã xóa, **When** xem xét vòng đời dữ liệu, **Then** thời gian giữ trong backup theo chính sách sẽ chốt ở Domain Design (R-03).

### US3.19 Dashboard thống kê cơ bản
**As a** P4 Chủ site, **I want** dashboard hiện lượt xem, trang xem nhiều, lượt tải CV và lượt xem theo `utm_campaign`, **so that** tôi biết công ty nào đã mở link. **Ưu tiên:** Could. **Yêu cầu:** FR9.2, FR9.4.
- **AC3.19.1** **Given** có lượt xem, **When** tôi mở dashboard, **Then** tôi thấy tổng lượt xem và danh sách trang/bài xem nhiều.
- **AC3.19.2** **Given** có lượt xem với `utm_campaign`, **When** tôi mở dashboard, **Then** lượt xem được nhóm theo từng campaign.
- **AC3.19.3** **Given** dashboard, **When** tôi tìm phân tích nâng cao, **Then** không có (ngoài phạm vi, FR9.4).

### US3.20 Danh sách kiểm tra ra mắt
**As a** P4 Chủ site, **I want** một danh sách kiểm tra ra mắt cho biết còn thiếu gì, **so that** tôi chỉ chuyển apex khi đủ điều kiện. **Ưu tiên:** Should. **Yêu cầu:** FR13.1, FR13.2.
- **AC3.20.1** **Given** chưa đủ 3 case study và 2 bài blog **đã xuất bản**, mỗi bài đủ hai ngôn ngữ, **When** tôi chạy kiểm tra, **Then** danh sách báo thiếu và không cho phép chuyển apex.
- **AC3.20.2** **Given** thiếu CV PDF một trong hai ngôn ngữ hoặc trang chính sách riêng tư, **When** tôi chạy kiểm tra, **Then** danh sách báo thiếu mục đó.
- **AC3.20.3** **Given** đủ mọi mục, **When** tôi chạy kiểm tra, **Then** danh sách báo đạt và người duyệt xác nhận trước khi chuyển apex.
- **Ghi chú:** việc kiểm tra bằng script hay thủ công chưa chốt (R-06); chốt ở Delivery Planning.

---

## Nhóm 4 – Chủ site vận hành (P4)

### US4.1 Backup hằng ngày
**As a** P4 Chủ site, **I want** mỗi ngày trước 04:00 giờ Việt Nam có bản dump database và bản đồng bộ media lên R2, **so that** mất VPS tôi vẫn còn dữ liệu. **Ưu tiên:** Could. **Yêu cầu:** FR11.1, NFR4.
- **AC4.1.1** **Given** đến 04:00 giờ Việt Nam, **When** tác vụ backup đã chạy, **Then** có bản dump database mới và media đã đồng bộ trên R2.
- **AC4.1.2** **Given** backup thất bại, **When** tác vụ kết thúc, **Then** chủ site được báo; kênh báo theo chính sách sẽ chốt (R-03).

### US4.2 Kiểm tra backup hằng tuần
**As a** P4 Chủ site, **I want** `backup-check.yml` restore bản mới nhất vào Postgres tạm và so số dòng hằng tuần, **so that** tôi biết backup dùng được. **Ưu tiên:** Could. **Yêu cầu:** FR11.2.
- **AC4.2.1** **Given** bản backup mới nhất, **When** workflow chạy, **Then** nó restore vào Postgres tạm và so số dòng các bảng chính.
- **AC4.2.2** **Given** số dòng lệch, **When** workflow kết thúc, **Then** workflow lỗi và chủ site được báo.

### US4.3 Tài liệu khôi phục toàn bộ
**As a** P4 Chủ site, **I want** tài liệu thao tác khôi phục toàn bộ, **so that** tôi khôi phục trong ≤ 8 giờ kể cả khi đã lâu không đụng tới. **Ưu tiên:** Could. **Yêu cầu:** FR11.3, NFR4.
- **AC4.3.1** **Given** tài liệu khôi phục, **When** một người làm theo từng bước trên VPS mới, **Then** site chạy lại trong ≤ 8 giờ (RTO) với dữ liệu mất tối đa 24 giờ (RPO).
- **AC4.3.2** **Given** một lần diễn tập khôi phục, **When** ghi lại thời gian, **Then** kết quả được lưu để so với RTO.

### US4.4 Deploy bằng tay có smoke test và rollback
**As a** P4 Chủ site, **I want** deploy bằng `deploy.yml` chạy tay với smoke test và rollback về SHA trước, **so that** tôi ra bản mới mà không sợ làm hỏng site. **Ưu tiên:** Should (ràng buộc: cần thiết để bất kỳ story nào lên VPS). **Yêu cầu:** FR12.3, NFR12.
- **AC4.4.1** **Given** tôi chạy `deploy.yml` với `ref` hợp lệ, **When** workflow xong, **Then** `/health/ready` và trang chủ trả về thành công.
- **AC4.4.2** **Given** smoke test lỗi, **When** workflow kết thúc, **Then** có đường rollback về SHA trước bằng `rollback.yml`.
- **AC4.4.3** **Given** một migration DB mới, **When** rollback về image SHA trước, **Then** image cũ vẫn chạy đúng trên schema mới (migration tương thích ngược).

### US4.5 Chạy chung VPS mà không ảnh hưởng Odoo
**As a** P4 Chủ site, **I want** stack chạy bằng Docker Compose qua Cloudflare Tunnel, không publish port, dùng PostgreSQL 17 của host với database riêng, **so that** portfolio không ảnh hưởng Odoo `odoo-school`. **Ưu tiên:** Should (ràng buộc cứng của dự án). **Yêu cầu:** FR12.1, FR12.2, NFR9.
- **AC4.5.1** **Given** file Compose của portfolio, **When** quét cấu hình, **Then** không có mục `ports` publish.
- **AC4.5.2** **Given** portfolio đang chạy, **When** kiểm tra database, **Then** portfolio dùng database và user riêng.
- **AC4.5.3** **Given** một lần deploy, **When** kiểm tra Odoo `odoo-school` trước và sau, **Then** Odoo vẫn chạy và không bị khởi động lại.
- **Ghi chú:** ngân sách tài nguyên và cấu hình VPS thật chưa thống nhất (R-01); chốt ở Infrastructure Design.

### US4.6 Chuyển apex khi đủ điều kiện
**As a** P4 Chủ site, **I want** chuyển route apex `tienanh2709.id.vn` sang portfolio ở lần deploy thật đầu tiên, sau khi chạy thử ở hostname tạm, **so that** site cũ chỉ bị thay khi portfolio sẵn sàng. **Ưu tiên:** Should. **Yêu cầu:** FR12.5.
- **AC4.6.1** **Given** portfolio chạy ở `portfolio-<tên>.tienanh2709.id.vn`, **When** danh sách kiểm tra ra mắt đạt (US3.20), **Then** tôi chuyển route apex sang portfolio.
- **AC4.6.2** **Given** danh sách kiểm tra chưa đạt, **When** tôi định chuyển apex, **Then** việc chuyển bị chặn.
- **AC4.6.3** **Given** chuyển route xong, **When** kiểm tra, **Then** site `tienanh2709.id.vn` hiển thị portfolio và route cũ có đường quay lại.

### US4.7 Cảnh báo khi site ngừng phản hồi
**As a** P4 Chủ site, **I want** dịch vụ giám sát bên ngoài VPS cảnh báo khi site ngừng phản hồi, **so that** tôi biết ngay mà không phải kiểm tra thủ công. **Ưu tiên:** Could. **Yêu cầu:** FR12.4, NFR3.
- **AC4.7.1** **Given** site không phản hồi, **When** dịch vụ giám sát phát hiện, **Then** chủ site nhận cảnh báo.
- **AC4.7.2** **Given** cửa sổ trượt 30 ngày, **When** tính uptime, **Then** có số đo; mục tiêu ≥ 99.5%.

### US4.8 Log, health check và lỗi API nhất quán
**As a** P4 Chủ site, **I want** log có cấu trúc gửi về Seq, health check cho từng dịch vụ và lỗi API dạng chuẩn thống nhất, **so that** tôi tìm lỗi nhanh khi có sự cố. **Ưu tiên:** Could. **Yêu cầu:** NFR10.
- **AC4.8.1** **Given** một request lỗi, **When** tôi tìm trong Seq, **Then** có log có cấu trúc kèm mã tương quan.
- **AC4.8.2** **Given** mỗi dịch vụ, **When** kiểm tra health, **Then** có endpoint trả về trạng thái.
- **AC4.8.3** **Given** API lỗi, **When** client nhận phản hồi, **Then** lỗi theo một định dạng chuẩn duy nhất (định dạng cụ thể chốt ở Domain Design/NFR Design, R-02).

### US4.9 Mọi thay đổi qua kiểm tra chất lượng
**As a** P4 Chủ site, **I want** mọi thay đổi qua `verify.ps1` và `ci.yml` với sàn 80% line coverage, **so that** tôi không vô tình phá site. **Ưu tiên:** Should. **Yêu cầu:** NFR5, NFR12.
- **AC4.9.1** **Given** một thay đổi, **When** tôi chạy `pwsh -File scripts/verify.ps1`, **Then** build `-warnaserror`, test, lint và typecheck đều xanh trước khi đề nghị duyệt.
- **AC4.9.2** **Given** một PR, **When** `ci.yml` chạy, **Then** PR chỉ merge được khi `ci.yml` xanh.
- **AC4.9.3** **Given** backend và UI, **When** đo coverage, **Then** line coverage ≥ 80% cho toàn bộ backend và toàn bộ UI.
- **AC4.9.4** **Given** API đổi, **When** sinh lại client TypeScript từ OpenAPI, **Then** `git diff` hoặc `tsc` phát hiện lệch hợp đồng.

### US4.10 Bảo mật nền
**As a** P4 Chủ site, **I want** không có lỗ hổng Critical, không có secret trong repo và header bảo mật cơ bản trên public, **so that** site an toàn. **Ưu tiên:** Should. **Yêu cầu:** NFR6.
- **AC4.10.1** **Given** quét Trivy trên image sẽ deploy, **When** `test.yml` hoàn tất, **Then** không có lỗ hổng Critical.
- **AC4.10.2** **Given** repo, **When** quét secret, **Then** không có secret.
- **AC4.10.3** **Given** một trang public, **When** kiểm tra phản hồi, **Then** có các header bảo mật theo danh sách chốt ở NFR Design (R-02).
- **AC4.10.4** **Given** upload, **When** thử SVG, **Then** bị từ chối (US3.15).

---

## Ràng buộc không thành story

- **NFR11** (chi phí hạ tầng gần 0, không dùng AWS): ràng buộc toàn dự án, không phải hành vi người dùng; ghi `N/A` trong `traceability.json`.

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

- **OQ-US1** Danh sách breakpoint, ngưỡng rate limit và danh sách header bảo mật chưa chốt (R-02); chốt ở Refined Mockups và NFR Design.
- **OQ-US2** Bảy trường hợp biên của R-03 (khôi phục 2FA, khóa đăng nhập, sửa đồng thời, một ngôn ngữ/slug trùng, backup và tin nhắn, kênh báo lỗi backup, chặn xóa media): chốt ở Domain Design theo [Q7].
- **OQ-US3** Phạm vi chính sách riêng tư về analytics/UTM và banner cookie (R-07): chốt ở Domain Design.
- **OQ-US4** Cấu hình VPS thật và ngân sách tài nguyên (R-01): chốt ở Infrastructure Design.
- **OQ-US5** Kiểm tra điều kiện ra mắt bằng script hay thủ công (R-06): chốt ở Delivery Planning.
- **OQ-US6** Tải CV và trang chính sách riêng tư thuộc điều kiện ra mắt (FR13.1) nhưng ưu tiên Should theo [Q4]; Delivery Planning cần xử lý khi chốt ranh giới MVP.

## Sources

- `inception/requirements-analysis/requirements.md` (FR1–FR13, NFR1–NFR12)
- `inception/requirements-analysis/reviews/review-01.md` (R-01 đến R-07)
- `inception/user-stories/personas.md`
- `inception/user-stories/user-stories-questions.md` ([Q1]–[Q8])
- `inception/practices-discovery/team-practices.md`
