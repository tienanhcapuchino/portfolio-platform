# Requirements – U11 Site Branding

Đầu vào: `ideation/intent-capture/intent-statement.md` (intent-statement), `ideation/scope-definition/scope-document.md` (scope-document), `ideation/scope-definition/intent-backlog.md`, codekb `business-overview.md`, `architecture.md`, `code-structure.md`, và 8 câu trả lời trong `requirements-analysis-questions.md` (viết tắt `[Q1]`–`[Q8]`). Yêu cầu chung của chương trình ở `docs/inception/requirements-analysis/requirements.md` giữ nguyên ID: tài liệu này kế thừa FR1.1, FR1.3, FR6.6, FR7.1, FR7.4, FR8.1, FR10.1, NFR2, NFR8, NFR9, rồi bổ sung phần riêng của U11 dưới các khóa FR21–FR27 và NFR21–NFR25 (các khóa FR1–FR20 và NFR1–NFR20 đã dùng ở chương trình, U5 và U6).

## Intent analysis

- **Mục tiêu**: chủ site tự đặt logo, favicon, theme (giao diện) và dòng bản quyền của cả Public site lẫn trang Admin từ một màn hình Cài đặt trong Admin, không sửa code, không deploy lại; chưa cấu hình gì thì giao diện giữ nguyên như hiện tại (intent-statement; scope-document).
- **Người dùng**: chủ site, một quản trị viên, dùng màn hình này hiếm (vài lần mỗi năm) (intent-statement).
- **Độ phức tạp**: vừa (size M). Hiện giao diện nằm cứng trong code: bảng màu sáng/tối trong gói design token (`packages/design-tokens`), tên site và dòng bản quyền dựng ở footer của Public site, favicon là một file tĩnh, Admin chỉ gọi API sau khi đăng nhập. Chưa có nơi nào lưu cài đặt giao diện (codekb code-structure.md, architecture.md).
- **Thứ tự làm**: dependency-first, phần lưu và đọc cài đặt trước, màn hình Cài đặt sau (scope-document).

## Functional Requirements

### Kế thừa từ chương trình, giữ nguyên ID

- **FR1.1** Toàn bộ giao diện có bản tiếng Việt và tiếng Anh. Với U11: các chữ của màn hình Cài đặt có hai ngôn ngữ; dòng bản quyền là một chuỗi chung cho hai ngôn ngữ theo [Q6 của Scope Definition] (FR25).
- **FR1.3** Giao diện có chế độ sáng và tối. Với U11: mỗi theme có cả hai chế độ và nút chuyển của khách vẫn hoạt động (FR24.1). [Q3]
- **FR6.6** Giao diện Admin có hai ngôn ngữ do chủ site chọn, mặc định tiếng Anh; mọi chữ của màn hình Cài đặt theo ngôn ngữ đang chọn.
- **FR7.1** Chỉ nhận ảnh JPEG, PNG, WebP, GIF, từ chối SVG; áp cho logo và favicon (FR22.6). [Q5]
- **FR7.4** Xóa ảnh đang được dùng phải bị chặn hoặc cảnh báo; áp cho ảnh logo và ảnh favicon (FR22.5).
- **FR8.1** Sau khi lưu thành công, giá trị mới hiện trên Public site trong ≤ 10 giây (NFR2).
- **FR10.1** Mọi trang public có xác minh bot; U11 không thay đổi điều này.

### FR21 – Lưu và đọc cài đặt giao diện

- **FR21.1** Hệ thống lưu một bản cài đặt giao diện duy nhất gồm: logo dùng chung, logo riêng cho Public site, logo riêng cho Admin, bản logo cho giao diện tối (cho mỗi logo), favicon, theme của Public site, theme của Admin, kiểu hiển thị logo ở header Public site, và dòng bản quyền. (scope-document; [Q4]; [Q3 của Intent Capture])
- **FR21.2** Chỉ quản trị viên đã đăng nhập ghi được cài đặt; mọi người đọc được các giá trị hiển thị qua một API công khai không cần đăng nhập. (FR27; NFR23)
- **FR21.3** Khi chưa có cài đặt nào, hoặc một nhóm chưa được đặt, hệ thống dùng giá trị mặc định bằng giao diện hiện tại: theme hiện tại, không logo ảnh (hiện tên site bằng chữ), favicon hiện tại, bản quyền theo mẫu hiện tại. (intent-statement; scope-document)
- **FR21.4** Sau khi lưu thành công, Public site hiện giá trị mới trong ≤ 10 giây, không cần deploy lại. (NFR2; intent-statement)
- **FR21.5** Lưu một bản cũ đè lên bản mới hơn bị từ chối, cùng cơ chế số phiên bản với nội dung (ADR-006), để hai tab Admin không ghi đè nhau. Cách làm chi tiết chốt ở Functional Design (OQ-U11-1). [assumption]

### FR22 – Logo

- **FR22.1** Chủ site chọn logo từ thư viện ảnh (Media). Mặc định một logo dùng chung cho cả hai site; có thể đặt logo riêng cho Public site hoặc cho Admin, và logo riêng thắng logo chung ở site đó. (scope-document; Intent Capture Q10)
- **FR22.2** Mỗi logo có thể có thêm một bản cho giao diện tối; khi giao diện tối mà không có bản tối thì dùng bản thường. Đây là khả năng duy nhất có thể hoãn khi quá tải (scope-document).
- **FR22.3** Trên header Public site, chủ site chọn một trong hai kiểu: logo đặt cạnh tên site (chữ vẫn có), hoặc logo thay tên site; ở kiểu thay, tên site vẫn có mặt làm văn bản thay thế (alt) cho trình đọc màn hình. Mặc định là kiểu cạnh tên khi đã có logo. [Q4]
- **FR22.4** Logo hiện ở: header Public site, thanh bên (sidebar) của Admin sau khi đăng nhập, và trang đăng nhập Admin (FR27). Khi chưa có logo ảnh thì hiện tên site bằng chữ như hiện tại. (scope-document; [Q1])
- **FR22.5** Ảnh được chọn làm logo hoặc favicon được đăng ký là "đang dùng" với Media, nên không xóa được cho tới khi gỡ khỏi cài đặt; đổi hoặc gỡ logo thì hủy đăng ký ảnh cũ. (FR7.4; ADR-009)
- **FR22.6** Logo và favicon chỉ là ảnh raster do Media nhận; không hỗ trợ SVG ở bản đầu; tên và đường dẫn ảnh đi qua Media nên không nhập được địa chỉ ảnh tùy ý bên ngoài. [Q5]
- **FR22.7** Logo có kích thước hiển thị cố định trong giao diện (chiều cao tối đa theo header), giữ tỷ lệ ảnh, và có `width` và `height` để trang không bị xê dịch khi tải (NFR21).

### FR23 – Favicon

- **FR23.1** Chủ site chọn một ảnh vuông từ Media làm favicon; hệ thống tự sinh các kích thước biểu tượng cần dùng (tab trình duyệt, màn hình chính thiết bị) từ ảnh đó. [Q5]
- **FR23.2** Khi chưa đặt favicon thì dùng favicon hiện tại (`icon.svg`). (FR21.3)
- **FR23.3** Chọn ảnh không vuông hoặc nhỏ hơn kích thước tối thiểu thì không lưu được và thông báo nêu rõ lý do và kích thước tối thiểu. Kích thước tối thiểu chốt ở Functional Design (OQ-U11-2). [assumption]

### FR24 – Theme

- **FR24.1** Có 5 theme dựng sẵn, gồm theme hiện tại; mỗi theme có đủ bộ màu cho cả chế độ sáng và tối; chủ site chọn bằng một lần bấm; nút chuyển sáng/tối của khách trên Public site vẫn hoạt động trong mọi theme. (scope-document; [Q3])
- **FR24.2** Public site và Admin chọn theme độc lập; mỗi bên có một theme đang dùng. (Intent Capture Q5)
- **FR24.3** Bốn bảng màu mới do AI đề xuất cùng gu với giao diện hiện tại và được vẽ ở Refined Mockups để chủ site chọn và chỉnh trước khi làm. [Q2]
- **FR24.4** Mọi cặp màu chữ và nền của mỗi theme ở cả hai chế độ đạt độ tương phản tối thiểu theo NFR21; có kiểm tra tự động trên chính các bảng màu (đã có kiểm tra tương phản trong gói design token).
- **FR24.5** Public site áp theme ngay khi dựng trang (trong HTML trả về) nên khách không thấy một khoảnh khắc sai theme rồi mới đổi; chế độ sáng/tối khách đã chọn được giữ khi chủ site đổi theme. (NFR21; FR1.3)
- **FR24.6** Theme chỉ đổi các giá trị màu của design token; không cho nhập CSS hoặc phông chữ tùy ý. (Intent Capture Q8)

### FR25 – Dòng bản quyền

- **FR25.1** Dòng bản quyền là một chuỗi chung cho cả hai ngôn ngữ, có chỗ chèn năm hiện tại (tự cập nhật) và tên site; chủ site sửa phần chữ còn lại. (Scope Definition Q2; [Q6 của Intent Capture])
- **FR25.2** Dòng bản quyền hiện ở: footer Public site, chân thanh bên Admin sau khi đăng nhập, và chân trang đăng nhập Admin. [Q6]
- **FR25.3** Mặc định (chưa đặt hoặc để trống) là mẫu hiện tại của footer. (FR21.3)
- **FR25.4** Chuỗi bản quyền là văn bản thuần: ký tự đặc biệt và mã đánh dấu (ví dụ thẻ HTML) được hiển thị nguyên chữ, không bao giờ được thực thi. Giới hạn độ dài chốt ở Functional Design (OQ-U11-3). (NFR23)
- **FR25.5** Chỗ chèn năm dùng năm của thời điểm khách xem trang, không phải năm lúc chủ site lưu. [assumption]

### FR26 – Màn hình Cài đặt trong Admin (A7)

- **FR26.1** Admin có mục "Cài đặt giao diện" trong thanh bên, dẫn tới màn hình A7 trong khung AdminApp; chỉ vào được khi đã đăng nhập. (unit-of-work U11)
- **FR26.2** Màn hình chia bốn nhóm: Logo (kèm kiểu hiển thị ở header), Favicon, Theme (Public site và Admin), Bản quyền. Mỗi nhóm đặt được và khôi phục được độc lập. [Q8]
- **FR26.3** Màn hình có khung xem trước của Public site và của Admin theo giá trị đang chọn; chỉ khi bấm Lưu mới áp dụng thật lên site. [Q7]
- **FR26.4** Mỗi nhóm có nút khôi phục mặc định; bấm thì hiện xác nhận nêu rõ nhóm nào sẽ về mặc định, và chỉ áp dụng thật khi bấm Lưu. [Q8]
- **FR26.5** Màn hình có đủ ba trạng thái riêng: đang tải, lỗi (kèm nút thử lại) và có dữ liệu; khi Lưu thất bại giữ nguyên mọi giá trị chủ site đã chọn và nói rõ lý do; rời màn hình khi có thay đổi chưa lưu thì hỏi xác nhận. (corner-checklist: màn hình và nhập liệu)
- **FR26.6** Nút Lưu chống bấm đúp (không tạo hai lần lưu). (corner-checklist)

### FR27 – Trang đăng nhập Admin

- **FR27.1** Trang đăng nhập Admin (chưa đăng nhập) hiện logo, theme và bản quyền đã cấu hình, lấy qua API công khai. [Q1]
- **FR27.2** Khi API công khai không trả lời được, trang đăng nhập dùng giao diện mặc định và việc đăng nhập không bị chặn hay chậm hơn. (NFR22)

## Non-Functional Requirements

- **NFR2 – Độ trễ xuất bản (kế thừa)**: ≤ 10 giây từ lúc API trả về lưu thành công tới lần tải trang public kế tiếp (bỏ qua cache trình duyệt) hiện giá trị mới (áp cho FR21.4).
- **NFR8 – Trợ năng (kế thừa)**: không có lỗi a11y nghiêm trọng theo axe; Lighthouse Accessibility ≥ 95; áp cho Public site với mọi theme (NFR21) và màn hình A7 (NFR24).
- **NFR9 – Tài nguyên (kế thừa)**: không làm tăng đáng kể tài nguyên VPS dùng chung với Odoo; không ảnh hưởng Odoo `odoo-school`.
- **NFR21 – Chất lượng giao diện Public site với mọi theme**: với mỗi trong 5 theme, ở cả chế độ sáng và tối, các trang Public site đạt Lighthouse ≥ 95 (gồm Accessibility ≥ 95), không có lỗi a11y nghiêm trọng theo axe, mọi cặp chữ và nền đạt tương phản tối thiểu 4,5 đến 1 cho chữ thường và 3 đến 1 cho chữ lớn và thành phần giao diện, và logo không làm trang xê dịch bố cục (CLS không tăng so với trước U11). Kiểm tra chỉ áp cho Public site, không áp cho Admin. [Q6 của Scope Definition]; (team-practices Testing Posture)
- **NFR22 – Suy giảm êm khi cài đặt không đọc được**: khi API cài đặt lỗi, chậm hoặc không trả lời, Public site và trang đăng nhập Admin vẫn hiện bình thường bằng giá trị mặc định, không trả lỗi 5xx và không chặn dựng trang; mỗi lời gọi có thời hạn chờ.
- **NFR23 – Bảo mật**: chỉ chính sách `RequireAdmin` ghi được cài đặt; API công khai chỉ trả các giá trị hiển thị (đường dẫn ảnh, mã theme, chuỗi bản quyền) và không trả dữ liệu nội bộ; chuỗi do chủ site nhập được thoát ký tự khi hiển thị; không nới lỏng chính sách bảo mật nội dung (CSP) hiện có; không có bí mật nào lưu trong cài đặt.
- **NFR24 – Trợ năng và đa thiết bị của màn hình A7**: màn hình dùng được bằng bàn phím, có nhãn cho mọi điều khiển, không dùng màu làm dấu hiệu duy nhất (kể cả lựa chọn theme), và dùng được từ chiều rộng 360 px; không có lỗi a11y nghiêm trọng theo axe.
- **NFR25 – Triển khai và kiểm thử**: thay đổi cơ sở dữ liệu tương thích ngược để quay lại bản trước vẫn chạy (team-practices Deployment); coverage backend và UI ≥ 80%; hợp đồng API được sinh lại và khớp; `pwsh -File scripts/verify.ps1` xanh trước khi đề nghị duyệt.

## Constraints

- Không phụ thuộc dịch vụ AWS; chạy trong Docker Compose, không publish port (project.md Forbidden).
- Giá trị theme chỉ là biến màu của design token; không thêm CSS hay phông tùy ý (Intent Capture Q8).
- Logo và favicon qua Media (U5): ảnh raster, tối đa 5 MB, chuyển sang WebP (FR7.1 đến FR7.3).
- Public site là Next.js làm mới theo thẻ cache; việc đổi cài đặt phải gắn với cơ chế làm mới này để đạt NFR2.
- Admin là ứng dụng tĩnh gọi API; thông tin cho trang đăng nhập phải lấy qua API công khai (FR27).
- Chỉ có một quản trị viên (stakeholder-map).

## Assumptions

- Cơ chế số phiên bản để chống ghi đè cài đặt giống nội dung (FR21.5); lý do: nhất quán với ADR-006 và tránh hai tab ghi đè nhau. [assumption]
- Favicon phải là ảnh vuông đủ lớn (FR23.3); lý do: tự sinh biểu tượng từ ảnh không vuông sẽ méo hoặc phải cắt. [assumption]
- Năm trong bản quyền tính theo thời điểm xem trang (FR25.5); lý do: giống cách footer hiện đang làm. [assumption]
- Admin chỉ có logo và bản quyền hiển thị trong giao diện Admin; thư viện và bảng màu của theme Admin dùng cùng 5 bảng màu với Public site. [assumption]

## Out of scope

- Theme tự đổi theo lịch hoặc theo ngày. (Intent Capture Q8)
- Nhập CSS tùy ý hoặc tải phông chữ riêng. (Intent Capture Q8)
- Branding khác nhau theo từng trang hoặc từng ngôn ngữ. (Intent Capture Q8)
- Logo và favicon dạng SVG hoặc ICO. [Q5]
- Kiểm tra Lighthouse và a11y tự động cho Admin với các theme. (Scope Definition Q6)
- Nhiều quản trị viên hoặc phân quyền. (stakeholder-map)

## Open questions

- **OQ-U11-1** Cách làm khóa phiên bản và hợp đồng lưu cài đặt (một bản ghi, `If-Match`, lưu từng nhóm hay cả bản): chốt ở Functional Design.
- **OQ-U11-2** Kích thước tối thiểu của ảnh favicon và các kích thước biểu tượng được sinh: chốt ở Functional Design.
- **OQ-U11-3** Giới hạn độ dài chuỗi bản quyền: chốt ở Functional Design.
- **OQ-U11-4** Bốn bảng màu cụ thể của theme mới và độ tương phản đo được: chốt ở Refined Mockups (FR24.3).
