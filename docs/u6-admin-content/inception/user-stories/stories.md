# User Stories – U6 Admin Content

## Sources

- `inception/requirements-analysis/requirements.md` (FR6A–FR6H, NFR17–NFR20, Q1–Q15)
- `inception/user-stories/user-stories-questions.md` ([Q1] hai persona; [Q2] chia theo loại nội dung và nhóm xuyên suốt; [Q3] story nhỏ; [Q4] mọi story Must; [Q5] story kỹ thuật riêng cho yêu cầu phi chức năng)
- `inception/user-stories/personas.md`

## Quy ước

- Mỗi story có ID `US{nhóm}.{số}`; mỗi tiêu chí chấp nhận có ID `AC{nhóm}.{số}.{số}`, viết theo Given/When/Then.
- Độ ưu tiên: mọi story là **Must Have** ([Q4]). Won't Have: các mục Out of scope của requirements.md.
- "Chủ site" và "Khách truy cập" là hai persona trong `personas.md`. Câu "lưu thành công" luôn hiểu là API trả về thành công.
- INVEST: mỗi story là một thao tác của một loại nội dung ([Q3]); mọi story của chủ site chạy được độc lập trong admin, riêng story phụ thuộc được nêu ở dòng Dependencies.
- 37 story (ngoài khoảng 25 đến 35 của [Q3] vì giữ riêng thao tác xóa hẳn và các story kỹ thuật theo [Q5]).

## US1 – Dự án

### US1.1 Tạo Dự án
**As a** chủ site, **I want** tạo một Dự án mới với bản tiếng Việt và tiếng Anh, **so that** tôi đưa dự án của mình lên portfolio mà không cần sửa mã.
**Priority:** Must Have. **Dependencies:** US7.1.

- **AC1.1.1** Given chủ site đã đăng nhập admin, When tạo Dự án với tiêu đề tiếng Anh và lưu, Then Dự án được tạo ở trạng thái nháp, có số phiên bản khởi đầu và hiện trong danh sách (US11.1).
- **AC1.1.2** Given chủ site chỉ điền bản tiếng Việt, When lưu, Then lưu được ở trạng thái nháp và danh sách hiện rằng chỉ có ngôn ngữ vi.
- **AC1.1.3** Given một trường vượt giới hạn độ dài, When lưu, Then lưu bị từ chối với lỗi nêu rõ trường và ngôn ngữ, dữ liệu không đổi. [Giá trị giới hạn trường ngắn chờ OQ-U6-4; giới hạn trường nội dung dài ở AC12.1.3.]

### US1.2 Sửa Dự án song ngữ
**As a** chủ site, **I want** sửa cả hai ngôn ngữ của Dự án trong cùng một màn hình, **so that** hai bản luôn đồng bộ.
**Priority:** Must Have. **Dependencies:** US1.1, US2.1.

- **AC1.2.1** Given một Dự án đã có, When chủ site mở trình sửa, Then cả hai ngôn ngữ hiện trong cùng một màn hình với dữ liệu đã lưu.
- **AC1.2.2** Given chủ site đã sửa một ngôn ngữ, When lưu thành công, Then bản đã lưu chứa thay đổi và ngôn ngữ còn lại không đổi.

### US1.3 Slug tự sinh và khóa sau lần xuất bản đầu
**As a** chủ site, **I want** slug tự sinh từ tiêu đề và khóa sau lần xuất bản đầu, **so that** đường dẫn đã chia sẻ không bị hỏng.
**Priority:** Must Have. **Dependencies:** US1.1.

- **AC1.3.1** Given tiêu đề tiếng Anh "Order Service Rewrite", When tạo Dự án, Then slug tự sinh là `order-service-rewrite` (chữ thường, bỏ dấu, ký tự lạ thành gạch ngang).
- **AC1.3.2** Given tiêu đề tiếng Anh trống và tiêu đề tiếng Việt "Dịch vụ đơn hàng", When tạo, Then slug sinh từ tiêu đề tiếng Việt là `dich-vu-don-hang`.
- **AC1.3.3** Given cả hai tiêu đề trống hoặc chỉ có ký tự không phải chữ và số, When tạo, Then hệ thống không sinh slug, chủ site tự nhập, và không có slug hợp lệ thì không lưu được và báo lỗi nêu trường slug.
- **AC1.3.4** Given Dự án chưa từng xuất bản, When chủ site sửa slug và lưu, Then slug mới được lưu.
- **AC1.3.5** Given Dự án đã xuất bản ít nhất một lần, When chủ site cố sửa slug, Then trường slug bị khóa và không đổi được, kể cả sau khi gỡ xuất bản.

### US1.4 Báo lỗi trùng slug
**As a** chủ site, **I want** được báo rõ khi slug trùng, **so that** tôi sửa được mà không phải đoán nguyên nhân.
**Priority:** Must Have. **Dependencies:** US1.3.

- **AC1.4.1** Given một Dự án khác đang dùng slug `abc`, When chủ site lưu Dự án với slug `abc`, Then lưu bị từ chối và dữ liệu không được lưu.
- **AC1.4.2** Given lưu bị từ chối vì trùng slug, When thông báo hiện, Then nó theo ngôn ngữ admin đang chọn và nêu slug nào trùng, thuộc nội dung nào, và nội dung đó ở danh sách hay ở thùng rác.
- **AC1.4.3** Given Dự án đang ở thùng rác giữ slug `abc`, When tạo Dự án mới với slug `abc`, Then lưu bị từ chối như một slug đang dùng.

### US1.5 Xuất bản Dự án
**As a** chủ site, **I want** xuất bản một Dự án khi nội dung đã đủ, **so that** khách truy cập thấy nó trên site.
**Priority:** Must Have. **Dependencies:** US1.2.

- **AC1.5.1** Given bản của một ngôn ngữ (tiếng Việt hoặc tiếng Anh) của Dự án có đủ tiêu đề, tóm tắt và nội dung, When chủ site xuất bản ngôn ngữ đó, Then Dự án chuyển sang đã xuất bản ở ngôn ngữ đó.
- **AC1.5.2** Given bản tiếng Anh thiếu tóm tắt, When chủ site xuất bản ngôn ngữ đó, Then việc xuất bản bị từ chối và thông báo chỉ rõ trường tóm tắt đang thiếu.
- **AC1.5.3** Given một trường chỉ gồm khoảng trắng, When chủ site xuất bản, Then trường đó được coi là trống và việc xuất bản bị từ chối.

### US1.6 Xuất bản một ngôn ngữ
**As a** chủ site, **I want** xuất bản chỉ một ngôn ngữ, **so that** tôi không phải chờ dịch xong mới đăng được.
**Priority:** Must Have. **Dependencies:** US1.5.

- **AC1.6.1** Given chỉ bản tiếng Việt đủ ba trường, When chủ site xuất bản, Then xuất bản được và hệ thống cảnh báo rõ rằng ngôn ngữ tiếng Anh chưa có.
- **AC1.6.2** Given Dự án chỉ xuất bản tiếng Việt, When khách mở trang bản tiếng Anh, Then site hiện thông báo thay vì lỗi 404 (US10.3).

### US1.7 Gỡ xuất bản Dự án
**As a** chủ site, **I want** đưa một Dự án đã xuất bản về nháp, **so that** tôi rút nội dung khỏi site khi cần.
**Priority:** Must Have. **Dependencies:** US1.5.

- **AC1.7.1** Given Dự án đã xuất bản, When chủ site gỡ xuất bản, Then trạng thái trở về nháp.
- **AC1.7.2** Given Dự án vừa được gỡ xuất bản, When chờ tối đa 10 giây, Then trang công khai của Dự án không còn hiện nội dung (NFR2).
- **AC1.7.3** Given Dự án đã gỡ xuất bản, When chủ site xuất bản lại, Then xuất bản được và slug vẫn bị khóa.

### US1.8 Xóa mềm và khôi phục Dự án
**As a** chủ site, **I want** đưa Dự án vào thùng rác và khôi phục lại, **so that** xóa nhầm không làm mất dữ liệu.
**Priority:** Must Have. **Dependencies:** US1.1.

- **AC1.8.1** Given một Dự án, When chủ site xóa, Then Dự án vào thùng rác, không hiện trên site và ảnh bìa của nó vẫn được tính là đang dùng.
- **AC1.8.2** Given Dự án trong thùng rác, When chủ site khôi phục, Then Dự án trở lại danh sách với nội dung và slug cũ.
- **AC1.8.3** Given Dự án trong thùng rác, When tạo nội dung khác cùng loại có slug đó, Then bị từ chối như AC1.4.3.
- **AC1.8.4** Given màn hình danh sách Dự án, When chủ site chọn bộ lọc hoặc tab "Thùng rác", Then danh sách chỉ hiện các Dự án đã xóa mềm, mỗi dòng có tên, ngày xóa, thao tác Khôi phục và thao tác Xóa hẳn (US1.9).

### US1.9 Xóa hẳn Dự án khỏi thùng rác
**As a** chủ site, **I want** xóa hẳn một Dự án trong thùng rác sau khi xác nhận, **so that** giải phóng slug và dọn dữ liệu không cần.
**Priority:** Must Have. **Dependencies:** US1.8.

- **AC1.9.1** Given Dự án trong thùng rác, When chủ site chọn xóa hẳn, Then hộp thoại xác nhận nói rõ thao tác không hoàn tác được.
- **AC1.9.2** Given chủ site xác nhận, When xóa hẳn thành công, Then Dự án biến mất khỏi thùng rác, slug được giải phóng và ảnh bìa hết được tính là đang dùng.
- **AC1.9.3** Given Dự án đã được sửa ở nơi khác, When chủ site xóa hẳn bằng bản cũ, Then thao tác bị từ chối và hiện thông báo xung đột (US7.3).

## US2 – Soạn nội dung

### US2.1 Soạn Markdown có xem trước
**As a** chủ site, **I want** soạn nội dung dài bằng Markdown và xem trước, **so that** tôi thấy kết quả giống site công khai trước khi lưu.
**Priority:** Must Have. **Dependencies:** không.

- **AC2.1.1** Given trình sửa của Dự án hoặc trang chính sách, When chủ site nhập tiêu đề, danh sách, bảng, khối mã, ảnh và liên kết bằng Markdown, Then xem trước hiển thị đúng từng phần tử.
- **AC2.1.2** Given nội dung chứa mã nguy hiểm (ví dụ thẻ script), When hiển thị công khai, Then mã đó đã được làm sạch và không chạy.
- **AC2.1.3** Given cùng một đoạn Markdown, When dựng xem trước và dựng trang công khai, Then hai bên cho cùng cấu trúc HTML đầu ra (kiểm tra tự động so sánh hai kết quả; khác biệt về kiểu dáng CSS không tính).

### US2.2 Thành phần có sẵn trong nội dung
**As a** chủ site, **I want** dùng một danh sách nhỏ thành phần có sẵn (ví dụ hộp chú thích), **so that** nội dung có định dạng đặc biệt mà không cho nhúng thành phần tùy ý.
**Priority:** Must Have. **Dependencies:** US2.1.

- **AC2.2.1** Given một thành phần thuộc danh sách cho phép (danh sách cụ thể chờ OQ-U6-3), When chủ site chèn vào nội dung, Then xem trước hiển thị đúng thành phần.
- **AC2.2.2** Given một thành phần không thuộc danh sách, When chủ site nhập, Then xem trước đánh dấu lỗi ngay tại vị trí đó.
- **AC2.2.3** Given nội dung có thành phần không hợp lệ, When lưu, Then lưu bị từ chối với thông báo chỉ ra vị trí, dữ liệu không đổi.

### US2.3 Chèn ảnh từ thư viện ảnh
**As a** chủ site, **I want** chèn ảnh vào nội dung bằng cách chọn từ thư viện ảnh, **so that** ảnh được theo dõi là đang dùng.
**Priority:** Must Have. **Dependencies:** US2.1.

- **AC2.3.1** Given trình soạn, When chủ site mở hộp thoại chọn ảnh, Then chỉ ảnh có trong thư viện (Media) được liệt kê để chọn.
- **AC2.3.2** Given nội dung có đường dẫn ảnh ngoài thư viện, When chủ site cố dán URL ảnh ngoài, Then hệ thống không cho chèn.
- **AC2.3.3** Given chủ site chọn một ảnh, When chèn, Then ảnh xuất hiện trong nội dung và xem trước.

## US3 – Hồ sơ

### US3.1 Sửa Hồ sơ
**As a** chủ site, **I want** sửa Hồ sơ cá nhân song ngữ, **so that** phần giới thiệu trên site luôn đúng.
**Priority:** Must Have. **Dependencies:** US7.1.

- **AC3.1.1** Given Hồ sơ là bản ghi duy nhất, When chủ site mở màn hình Hồ sơ, Then chỉ có thao tác sửa (không tạo, không xóa).
- **AC3.1.2** Given chủ site đã sửa tên, tiêu đề ngắn, tóm tắt hoặc liên kết, When lưu thành công, Then thay đổi hiện trên site trong ≤ 10 giây và Hồ sơ vẫn luôn công khai, không có trạng thái nháp.
- **AC3.1.3** Given tên Hồ sơ trống ở cả hai ngôn ngữ, When lưu, Then lưu bị từ chối và nêu trường tên. [Nguồn: quy tắc sẵn có của Hồ sơ trong codekb `business-overview.md` (tên bắt buộc ít nhất một ngôn ngữ). Các điều kiện lưu khác của Hồ sơ chờ OQ-U6-1.]
- **AC3.1.4** Given chủ site muốn đổi ảnh đại diện, When chọn một ảnh từ thư viện ảnh và lưu, Then ảnh đại diện được lưu và đăng ký là đang dùng (US8.1). [Cách đăng ký loại sử dụng ảnh mới chờ OQ-U6-2.]

## US4 – Kinh nghiệm

### US4.1 Tạo và sửa Kinh nghiệm
**As a** chủ site, **I want** lưu một mục Kinh nghiệm hoặc học vấn song ngữ, **so that** lịch sử làm việc của tôi đầy đủ.
**Priority:** Must Have. **Dependencies:** US7.1.

- **AC4.1.1** Given chủ site đã nhập một mục loại Work hoặc Education, When lưu mục mới thành công, Then mục xuất hiện trong danh sách và hiện trên site, không có trạng thái nháp. Vị trí mục mới trong danh sách chốt ở Functional Design.
- **AC4.1.2** Given một mục đã có, When chủ site sửa và lưu, Then thay đổi hiện trên site trong ≤ 10 giây.

### US4.2 Xóa hẳn Kinh nghiệm
**As a** chủ site, **I want** xóa hẳn một mục Kinh nghiệm sau khi xác nhận, **so that** bỏ mục không còn đúng.
**Priority:** Must Have. **Dependencies:** US4.1.

- **AC4.2.1** Given một mục Kinh nghiệm, When chủ site chọn xóa, Then hộp thoại xác nhận nói rõ thao tác không hoàn tác được.
- **AC4.2.2** Given chủ site xác nhận, When xóa thành công, Then mục biến mất khỏi danh sách và khỏi site, và bản chưa lưu giữ ở trình duyệt của mục đó cũng bị xóa.

### US4.3 Sắp xếp Kinh nghiệm bằng kéo thả
**As a** chủ site, **I want** đổi thứ tự Kinh nghiệm bằng kéo thả hoặc bằng bàn phím, **so that** mục quan trọng nằm trước.
**Priority:** Must Have. **Dependencies:** US4.1.

- **AC4.3.1** Given danh sách Kinh nghiệm, When chủ site kéo một mục tới vị trí mới, Then thứ tự mới được lưu và hiện đúng trên site.
- **AC4.3.2** Given người dùng bàn phím, When chủ site dùng thao tác thay thế để chuyển mục lên hoặc xuống, Then kết quả giống kéo thả.
- **AC4.3.3** Given hai tab cùng đổi thứ tự, When tab thứ hai lưu bằng bản cũ, Then thao tác bị từ chối, danh sách tải lại thứ tự mới và hiện thông báo (US7.3).

## US5 – Kỹ năng

### US5.1 Tạo và sửa Kỹ năng
**As a** chủ site, **I want** lưu một Kỹ năng song ngữ, **so that** danh sách kỹ năng trên site đầy đủ.
**Priority:** Must Have. **Dependencies:** US7.1.

- **AC5.1.1** Given chủ site đã nhập một Kỹ năng mới, When lưu thành công, Then Kỹ năng xuất hiện trong danh sách và hiện trên site, không có trạng thái nháp.
- **AC5.1.2** Given một Kỹ năng đã có, When chủ site sửa và lưu, Then thay đổi hiện trên site trong ≤ 10 giây.

### US5.2 Xóa hẳn Kỹ năng
**As a** chủ site, **I want** xóa hẳn một Kỹ năng sau khi xác nhận, **so that** bỏ kỹ năng không còn dùng.
**Priority:** Must Have. **Dependencies:** US5.1.

- **AC5.2.1** Given một Kỹ năng, When chủ site chọn xóa, Then hộp thoại xác nhận nói rõ thao tác không hoàn tác được.
- **AC5.2.2** Given chủ site xác nhận, When xóa thành công, Then Kỹ năng biến mất khỏi danh sách và khỏi site, và bản chưa lưu giữ ở trình duyệt của mục đó cũng bị xóa.

## US6 – Trang chính sách

### US6.1 Sửa trang chính sách
**As a** chủ site, **I want** sửa nội dung các trang chính sách có sẵn, **so that** chính sách luôn đúng.
**Priority:** Must Have. **Dependencies:** US2.1, US7.1.

- **AC6.1.1** Given các trang chính sách có sẵn, When chủ site mở danh sách, Then chỉ có thao tác sửa, không có nút tạo mới hay xóa.
- **AC6.1.2** Given chủ site đã sửa tiêu đề hoặc nội dung của một trang, When lưu, Then thay đổi được lưu và slug của trang không đổi.

### US6.2 Xuất bản và gỡ xuất bản trang chính sách
**As a** chủ site, **I want** xuất bản hoặc gỡ một trang chính sách, **so that** kiểm soát khi nào nó hiện trên site.
**Priority:** Must Have. **Dependencies:** US6.1.

- **AC6.2.1** Given một ngôn ngữ của trang có đủ tiêu đề và nội dung, When chủ site xuất bản, Then trang hiện trên site ở ngôn ngữ đó (trang chính sách không cần tóm tắt).
- **AC6.2.3** Given trang chính sách đã xuất bản, When chủ site gỡ xuất bản, Then trạng thái về nháp và trong ≤ 10 giây trang công khai không còn hiện nội dung (NFR2).
- **AC6.2.2** Given trang chính sách ở nháp hoặc chưa có ngôn ngữ nào đủ điều kiện, When khách mở trang, Then trang không hiện và site hiện thông báo thay vì lỗi 404.

## US7 – Lưu an toàn

### US7.1 Từ chối lưu bản cũ
**As a** chủ site, **I want** hệ thống từ chối lưu bản cũ đè lên bản mới hơn, **so that** tôi không vô tình mất thay đổi.
**Priority:** Must Have. **Dependencies:** không.

- **AC7.1.1** Given nội dung có số phiên bản 5, When chủ site lưu kèm số phiên bản 5, Then lưu thành công và số phiên bản tăng lên đúng một.
- **AC7.1.2** Given nội dung đã ở số phiên bản 6, When ai đó lưu kèm số phiên bản 5, Then lưu bị từ chối và dữ liệu đã lưu không đổi.
- **AC7.1.3** Given mỗi loại trong năm loại nội dung (Hồ sơ, Kinh nghiệm, Kỹ năng, Dự án, trang chính sách), When chạy cùng bộ kiểm thử của AC7.1.1 và AC7.1.2 cho từng loại, Then cả năm loại đều đạt cùng kết quả mong đợi.

### US7.2 Giải quyết xung đột khi lưu bị từ chối
**As a** chủ site, **I want** thấy bản của mình bên cạnh bản mới và chọn cách xử lý, **so that** tôi không mất chữ đang soạn.
**Priority:** Must Have. **Dependencies:** US7.1.

- **AC7.2.1** Given lưu bị từ chối vì bản đã cũ, When thông báo hiện, Then trình sửa giữ nguyên chữ đang soạn và hiện "nội dung đã đổi ở nơi khác".
- **AC7.2.2** Given thông báo xung đột, When hiển thị, Then bản đang soạn và bản mới hiện song song để so sánh.
- **AC7.2.3** Given chủ site chọn Tải bản mới, When xác nhận mất chữ đang soạn, Then trình sửa tải bản mới; Given chọn Sao chép chữ đang soạn, Then chữ được sao chép để tự gộp.
- **AC7.2.4** Given thông báo xung đột, When dùng trình đọc màn hình, Then thông báo được đọc ra (NFR20).

### US7.3 Xóa, khôi phục và đổi thứ tự kiểm tra phiên bản
**As a** chủ site, **I want** thao tác xóa, khôi phục, xóa hẳn và đổi thứ tự cũng kiểm tra số phiên bản, **so that** tôi không xóa hay đổi nhầm mục đã được sửa ở nơi khác.
**Priority:** Must Have. **Dependencies:** US7.1.

- **AC7.3.1** Given mục đã đổi ở nơi khác, When chủ site xóa mềm, khôi phục hoặc xóa hẳn bằng bản cũ, Then thao tác bị từ chối, mục được tải lại và hiện thông báo như AC7.2.1.
- **AC7.3.2** Given mục đang ở số phiên bản N, When xóa mềm, khôi phục hoặc đổi thứ tự thành công, Then số phiên bản của mục tăng đúng một.

## US8 – Ảnh trong nội dung

### US8.1 Đăng ký ảnh đang dùng cùng lúc lưu
**As a** chủ site, **I want** ảnh trong nội dung được đăng ký là đang dùng khi tôi lưu, **so that** không ai xóa nhầm ảnh đó.
**Priority:** Must Have. **Dependencies:** US2.3.

- **AC8.1.1** Given nội dung dùng ảnh bìa Dự án, ảnh chèn trong nội dung Dự án hoặc trang chính sách, hoặc ảnh đại diện Hồ sơ (AC3.1.4), When lưu thành công, Then mọi ảnh đó được đăng ký là đang dùng. [Phần ảnh đại diện và ảnh chèn chờ OQ-U6-2.]
- **AC8.1.2** Given một ảnh không còn nằm trong nội dung, When lưu thành công, Then đăng ký của ảnh đó được hủy.
- **AC8.1.3** Given lưu nội dung có ảnh, When lưu nội dung thất bại, Then không để lại đăng ký ảnh nào.
- **AC8.1.4** Given lưu nội dung có ảnh, When đăng ký ảnh thất bại, Then nội dung không được lưu.

### US8.2 Ảnh bìa nhất quán qua hai đường ghi
**As a** chủ site, **I want** đặt ảnh bìa từ thư viện ảnh hay từ form Dự án đều cho cùng kết quả, **so that** ảnh bìa không lệch với đăng ký ảnh.
**Priority:** Must Have. **Dependencies:** US8.1.

- **AC8.2.1** Given đặt ảnh bìa bằng endpoint ảnh bìa của thư viện ảnh, When xem Dự án, Then form Dự án hiện đúng ảnh bìa đó.
- **AC8.2.2** Given đặt ảnh bìa bằng form Dự án, When xem thư viện ảnh, Then ảnh được hiện là đang dùng.
- **AC8.2.3** Given hai đường ghi cùng tác động lên một Dự án gần như cùng lúc, When cả hai hoàn tất, Then không bế tắc và ảnh bìa khớp với đăng ký ảnh đang dùng (NFR18).

### US8.3 Chặn xóa ảnh đang dùng
**As a** chủ site, **I want** bị chặn hoặc cảnh báo khi xóa ảnh đang được nội dung dùng, **so that** trang công khai không bị hỏng.
**Priority:** Must Have. **Dependencies:** US8.1.

- **AC8.3.1** Given ảnh đang được một nội dung dùng (kể cả Dự án trong thùng rác), When chủ site xóa ảnh khỏi thư viện, Then thao tác bị chặn, ảnh vẫn còn trong thư viện, và thông báo nêu danh sách nội dung đang dùng ảnh đó.

## US9 – Giữ bản nháp ở trình duyệt

### US9.1 Giữ chữ chưa lưu ở trình duyệt
**As a** chủ site, **I want** chữ chưa lưu được giữ lại khi phiên hết hạn hoặc tôi đóng tab, **so that** tôi lưu tiếp sau khi đăng nhập lại.
**Priority:** Must Have. **Dependencies:** US1.2.

- **AC9.1.1** Given chủ site đang soạn, When phiên hết hạn hoặc đóng tab, Then chữ chưa lưu được giữ trong trình duyệt của thiết bị đang dùng.
- **AC9.1.2** Given đăng nhập lại, When mở lại nội dung đó, Then chữ đã giữ được khôi phục để chủ site lưu tiếp.
- **AC9.1.3** Given bản đã giữ, When lưu thành công hoặc quá 7 ngày, Then bản đó tự bị xóa.
- **AC9.1.4** Given bản đã giữ, When kiểm tra nội dung được giữ, Then chỉ có chữ nội dung đang soạn, không có mật khẩu, mã xác thực hay mã phiên và không gửi ra ngoài trình duyệt khi chưa lưu (NFR19).

### US9.2 Khôi phục bản giữ không ghi đè bản mới
**As a** chủ site, **I want** khôi phục bản giữ không lặng lẽ ghi đè bản đã lưu mới hơn, **so that** tôi không mất thay đổi ở thiết bị khác.
**Priority:** Must Have. **Dependencies:** US9.1, US7.2.

- **AC9.2.1** Given nội dung đã đổi sau khi bản giữ được tạo, When chủ site khôi phục bản giữ, Then luồng xung đột US7.2 áp dụng thay vì ghi đè.
- **AC9.2.2** Given nội dung chưa đổi, When khôi phục, Then chữ được đưa vào trình sửa và chỉ lưu khi chủ site bấm lưu.

## US10 – Khách truy cập trên site công khai

### US10.1 Thấy nội dung mới trong 10 giây
**As a** khách truy cập, **I want** thấy nội dung vừa được lưu hoặc xuất bản, **so that** tôi luôn đọc bản mới nhất.
**Priority:** Must Have. **Dependencies:** US1.5, US3.1, US4.1, US5.1.

- **AC10.1.1** Given chủ site lưu, xuất bản, gỡ xuất bản, xóa hoặc đổi thứ tự thành công, When chờ tối đa 10 giây, Then lần tải trang công khai kế tiếp hiện đúng nội dung mới (NFR2).
- **AC10.1.2** Given chủ site đã lưu thành công, When việc làm mới site thất bại sau tối đa 3 lần thử, Then nội dung đã lưu không bị mất và lỗi được ghi vào nhật ký ở mức cảnh báo, giao diện admin không hiện riêng.

### US10.2 Không thấy nội dung nháp
**As a** khách truy cập, **I want** không bao giờ thấy nội dung nháp, **so that** tôi không đọc bản chưa hoàn chỉnh.
**Priority:** Must Have. **Dependencies:** US1.5.

- **AC10.2.1** Given một nội dung ở nháp, When khách mở trang, danh sách, RSS hoặc sitemap, Then nội dung đó không xuất hiện ở bất kỳ nơi nào trong số này.
- **AC10.2.2** Given Dự án trong thùng rác, When khách mở trang công khai, Then không hiện.

### US10.3 Thông báo khi thiếu ngôn ngữ
**As a** khách truy cập, **I want** thấy thông báo khi nội dung chưa có ngôn ngữ tôi chọn, **so that** tôi hiểu chuyện gì xảy ra thay vì gặp lỗi.
**Priority:** Must Have. **Dependencies:** US1.6.

- **AC10.3.1** Given nội dung chỉ có tiếng Việt, When khách mở bản tiếng Anh, Then site hiện thông báo rằng bản này chưa có, không phải lỗi 404.
- **AC10.3.2** Given nội dung dùng một slug chung cho hai ngôn ngữ, When khách đổi ngôn ngữ, Then đường dẫn giữ nguyên slug.

## US11 – Chủ site: dùng chung

### US11.1 Xem danh sách nội dung
**As a** chủ site, **I want** xem danh sách Dự án, Kinh nghiệm và Kỹ năng, **so that** tôi nắm tình trạng nội dung và vào sửa nhanh.
**Priority:** Must Have. **Dependencies:** US1.1, US4.1, US5.1.

- **AC11.1.1** Given đã có nội dung, When chủ site mở danh sách, Then mỗi dòng hiện tên; riêng Dự án hiện thêm trạng thái nháp hay đã xuất bản và ngôn ngữ đã có.
- **AC11.1.2** Given chưa có nội dung, đang tải hoặc tải lỗi, When mở danh sách, Then hiện lần lượt trạng thái trống, đang tải, và lỗi kèm nút thử lại.
- **AC11.1.3** Given nhiều mục, When mở danh sách Dự án hoặc Kỹ năng, Then danh sách phân trang theo số trang, mỗi trang 20 dòng, kèm điều khiển chuyển trang dùng được bằng bàn phím và hiện tổng số mục; danh sách Kinh nghiệm hiện toàn bộ trong một danh sách (tối đa 100 mục, cần để kéo thả). [Đổi ở NFR Requirements theo quyết định của chủ dự án 2026-12-13: quy mô thiết kế 1.000 Dự án và 1.000 Kỹ năng; thay cho "một danh sách cuộn, không phân trang" của bản duyệt trước.]

### US11.2 Thông báo theo ngôn ngữ giao diện admin
**As a** chủ site, **I want** mọi thông báo lỗi và cảnh báo theo ngôn ngữ giao diện admin tôi đang chọn, **so that** tôi đọc hiểu ngay.
**Priority:** Must Have. **Dependencies:** không.

- **AC11.2.1** Given ngôn ngữ admin là tiếng Việt, When có thông báo (trùng slug, thiếu trường, xung đột, nội dung quá lớn), Then thông báo hiện bằng tiếng Việt và chỉ một ngôn ngữ tại một thời điểm.
- **AC11.2.2** Given ngôn ngữ admin mặc định, When chưa chọn, Then thông báo hiện bằng tiếng Anh.

## US12 – Yêu cầu kỹ thuật (phi chức năng)

### US12.1 Giới hạn kích thước nội dung
**As a** chủ site, **I want** lưu được nội dung dài hai ngôn ngữ và nhận lỗi rõ khi vượt giới hạn, **so that** bài case study dài vẫn lưu được.
**Priority:** Must Have. **Dependencies:** không.

- **AC12.1.1** Given nội dung có mỗi trường dài tối đa 100.000 ký tự cho mỗi ngôn ngữ và thân yêu cầu không quá 1 MiB, When lưu, Then lưu thành công qua API, nginx admin và Cloudflare.
- **AC12.1.2** Given thân yêu cầu vượt 1 MiB, When lưu, Then nhận HTTP 413 với thông báo "nội dung quá lớn" theo ngôn ngữ admin, không phải lỗi chung của nginx hay Cloudflare.
- **AC12.1.3** Given một trường vượt 100.000 ký tự nhưng thân yêu cầu dưới 1 MiB, When lưu, Then nhận lỗi xác thực (HTTP 422) nêu rõ trường và ngôn ngữ, dữ liệu không được lưu.

### US12.2 Bảo mật ghi nội dung
**As a** chủ site, **I want** chỉ quản trị viên ghi được nội dung và không có dữ liệu nhạy cảm trong log, **so that** site an toàn.
**Priority:** Must Have. **Dependencies:** không.

- **AC12.2.1** Given một yêu cầu ghi nội dung không có quyền quản trị, When gửi tới endpoint ghi, Then bị từ chối (chính sách `RequireAdmin`).
- **AC12.2.2** Given bất kỳ thao tác nào của U6, When kiểm tra log, audit và Seq, Then không có mật khẩu, mã TOTP, mã khôi phục, mã phiên hay cookie.
- **AC12.2.3** Given nội dung Markdown công khai, When hiển thị, Then đã được làm sạch (AC2.1.2).

### US12.3 Trợ năng cho màn hình U6
**As a** chủ site dùng bàn phím hoặc trình đọc màn hình, **I want** các màn hình danh sách và trình sửa dùng được, **so that** tôi làm việc không cần chuột.
**Priority:** Must Have. **Dependencies:** không.

- **AC12.3.1** Given màn hình danh sách và trình sửa, When dùng bàn phím, Then mọi thao tác kể cả sắp xếp Kinh nghiệm làm được.
- **AC12.3.2** Given một hộp thoại, When mở, Then có `role="dialog"`, giữ focus bên trong, Esc để đóng và trả focus khi đóng.
- **AC12.3.4** Given một thông báo lỗi hoặc cảnh báo của U6 (trùng slug, thiếu trường khi xuất bản, nội dung quá lớn, xung đột), When thông báo xuất hiện, Then trình đọc màn hình đọc nó mà chủ site không phải di chuyển focus (NFR20).
- **AC12.3.3** Given kiểm tra tự động, When chạy axe và Lighthouse, Then không có lỗi axe nghiêm trọng và Accessibility ≥ 95 (NFR8).

### US12.4 Chất lượng và bảo trì
**As a** chủ site, **I want** thay đổi U6 qua được kiểm tra chất lượng và rollback được, **so that** triển khai an toàn.
**Priority:** Must Have. **Dependencies:** không.

- **AC12.4.1** Given thay đổi U6, When chạy `pwsh -File scripts/verify.ps1`, Then xanh với sàn 80% line coverage cho backend và UI (NFR5).
- **AC12.4.2** Given migration DB của U6, When rollback về phiên bản trước, Then image phiên bản trước vẫn chạy đúng trên schema mới (NFR12).
- **AC12.4.3** Given API thay đổi, When sinh lại client TypeScript từ OpenAPI, Then không có khác biệt ngoài ý muốn (NFR12).

## Dependency tóm tắt

Đồ thị phụ thuộc một chiều, không có vòng; thứ tự làm đề xuất:

- US7.1 (lưu an toàn) là nền cho mọi story lưu: US1.1, US3.1, US4.1, US5.1, US6.1.
- US2.1 (soạn Markdown) không phụ thuộc story nào; US2.2 và US2.3 phụ thuộc US2.1; US8.1 phụ thuộc US2.3.
- US1.2 phụ thuộc US1.1 và US2.1; US6.1 phụ thuộc US2.1 và US7.1.
- Story khách truy cập (US10.x) chạy sau một thao tác lưu hoặc xuất bản có sẵn.

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

Kế thừa từ `requirements.md`, chốt ở Functional Design; story bị ảnh hưởng nêu bên cạnh:

- **OQ-U6-1** Điều kiện hợp lệ để lưu Hồ sơ, Kinh nghiệm, Kỹ năng. Chặn: các điều kiện lưu của Hồ sơ ngoài AC3.1.3, US4.1, US5.1.
- **OQ-U6-2** Cách làm khóa phiên bản cho Hồ sơ, Kinh nghiệm, Kỹ năng và loại sử dụng ảnh mới (ảnh đại diện, ảnh chèn). Chặn: US7.1 (phần ba loại này), AC3.1.4, AC8.1.1.
- **OQ-U6-3** Danh sách thành phần có sẵn cho Markdown. Chặn: US2.2.
- **OQ-U6-4** Giới hạn độ dài các trường ngắn. Chặn: AC1.1.3.
