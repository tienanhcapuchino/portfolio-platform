# Requirements – U6 Admin Content

Đầu vào: `ideation/intent-capture/intent-statement.md`, `ideation/scope-definition/scope-document.md`, `ideation/scope-definition/intent-backlog.md`, codekb `business-overview.md`, `architecture.md`, `code-structure.md`, `api-documentation.md`, và 15 câu trả lời trong `requirements-analysis-questions.md` (viết tắt `[Q1]`–`[Q15]`). Yêu cầu chung của chương trình ở `docs/inception/requirements-analysis/requirements.md` được giữ nguyên ID: tài liệu này kế thừa FR1.2, FR5.5, FR6.1–FR6.4, FR6.6, FR7.4, FR8.1, FR8.2 và NFR2, NFR5, NFR6, NFR8, NFR12, rồi bổ sung phần riêng của U6 dưới các khóa FR6A–FR6H và NFR17–NFR20.

## Intent analysis

- **Mục tiêu**: chủ site tự tạo và sửa nội dung song ngữ (vi/en) cho Hồ sơ, Kinh nghiệm, Kỹ năng, Dự án và trang chính sách trong admin, lưu an toàn (không mất dữ liệu, không bị bản cũ ghi đè), và nội dung đã xuất bản hiện trên site trong tối đa 10 giây (intent-statement; scope-document).
- **Người dùng**: chủ site, một quản trị viên duy nhất (intent-statement). Không có biên tập viên khác.
- **Độ phức tạp**: lớn (size L). Hiện chưa có endpoint ghi nào cho nội dung: thực thể chỉ có thao tác tạo, số phiên bản chỉ là cột thường và chưa được tăng ở đâu, giới hạn body của admin mặc định chỉ 4 KB, và điểm đăng ký ảnh của U5 chưa được ai gọi (codekb api-documentation.md, code-structure.md).
- **Thứ tự làm**: dependency-first, phần lưu dữ liệu an toàn trước, màn hình sau (scope-document).

## Functional Requirements

### Kế thừa từ chương trình, giữ nguyên ID

- **FR1.2** Mỗi nội dung dùng một slug chung cho hai ngôn ngữ; nếu bản ngôn ngữ kia chưa có thì hiện thông báo thay vì lỗi 404.
- **FR5.5** Khi phiên hết hạn lúc đang sửa, nội dung chưa lưu được giữ lại ở trình duyệt và khôi phục sau khi đăng nhập lại (chi tiết ở FR6G).
- **FR6.1** Tạo, sửa, xóa cho Hồ sơ, Kinh nghiệm & học vấn (kéo thả để sắp xếp), Kỹ năng, Dự án. Blog thuộc U7, không thuộc U6 (scope-document).
- **FR6.2** Mỗi mục có bản tiếng Việt và tiếng Anh, sửa trong cùng màn hình; có trạng thái nháp và đã xuất bản. (Kế thừa, bổ sung cho U6: trạng thái nháp/đã xuất bản chỉ áp cho Dự án và trang chính sách; Hồ sơ, Kinh nghiệm, Kỹ năng không có trạng thái xuất bản, xem FR6C.1.)
- **FR6.3** Trình soạn Markdown có xem trước (preview). Phạm vi MDX của U6 xem FR6E.
- **FR6.4** Dự án xóa mềm và khôi phục được. (Phần Blog của FR6.4 thuộc U7.)
- **FR6.6** Giao diện admin có hai ngôn ngữ (vi/en) do chủ site chọn, mặc định tiếng Anh; mọi thông báo của U6 theo ngôn ngữ đang chọn. (requirements gốc)
- **FR7.4** Xóa ảnh đang được nội dung dùng phải bị chặn hoặc cảnh báo; U6 là nơi nội dung đăng ký và hủy đăng ký ảnh đang dùng (FR6F).
- **FR8.1** Sau khi lưu thành công, nội dung mới hiện trên trang public trong ≤ 10 giây (NFR2).
- **FR8.2** Nội dung ở trạng thái nháp không bao giờ xuất hiện trên trang public, RSS hay sitemap.

### FR6A – Tạo, sửa và slug

- **FR6A.1** Chủ site tạo và sửa được năm loại nội dung: Hồ sơ, Kinh nghiệm, Kỹ năng, Dự án, trang chính sách (SitePage). Hồ sơ chỉ có một bản ghi nên chỉ sửa; trang chính sách chỉ sửa, không tạo mới (FR6D.3). [Q5]; (scope-document)
- **FR6A.2** Màn hình danh sách (A1) cho Dự án, Kinh nghiệm, Kỹ năng hiển thị tên; riêng Dự án còn hiển thị trạng thái nháp hay đã xuất bản và ngôn ngữ đã có. Màn hình trình sửa (A2) cho Dự án và trang chính sách; Hồ sơ, Kinh nghiệm, Kỹ năng sửa bằng biểu mẫu của chính chúng. Danh sách có bốn trạng thái hiển thị riêng: trống, đang tải, lỗi (kèm nút thử lại) và nhiều mục (Dự án và Kỹ năng phân trang theo số trang, mỗi trang 20 dòng; Kinh nghiệm hiện toàn bộ trong một danh sách; đổi ở NFR Requirements ngày 2026-12-13, thay cho "không phân trang: [Q15]"). (scope-document; unit-of-work)
- **FR6A.3** Chỉ Dự án và trang chính sách có slug; Hồ sơ, Kinh nghiệm, Kỹ năng không có slug. Slug của Dự án tự sinh từ tiêu đề tiếng Anh (nếu tiêu đề tiếng Anh trống thì từ tiêu đề tiếng Việt) theo quy tắc: chữ thường, bỏ dấu, ký tự không phải chữ và số thành dấu gạch ngang, gộp gạch ngang liền nhau [Q12]; kết quả phải hợp lệ theo `ContentRules.IsValidSlug`. Chuỗi chỉ gồm khoảng trắng được coi là trống (áp cho cả FR6C.2). Khi cả hai tiêu đề đều trống, hoặc tiêu đề chỉ có ký tự không phải chữ và số nên slug rỗng, hệ thống không sinh slug mà để chủ site tự nhập; không có slug hợp lệ thì không lưu được và báo lỗi nêu rõ trường slug. Chủ site sửa được slug cho tới lần xuất bản đầu tiên; sau lần xuất bản đầu, slug bị khóa và không đổi được. Slug của trang chính sách luôn cố định. [Q1]
- **FR6A.4** Slug duy nhất giữa các nội dung cùng loại, kể cả nội dung đang ở thùng rác. Slug sinh ra bị trùng thì không tự thêm hậu tố mà báo lỗi để chủ site sửa. Thông báo lỗi trùng slug dùng ngôn ngữ giao diện admin đang chọn (FR6.6) và nêu slug nào trùng, thuộc nội dung nào, và nội dung đó đang ở danh sách hay ở thùng rác; dữ liệu không được lưu. (unit-of-work ADR-008; [Q1]; [Q13])
- **FR6A.5** Thứ tự Kinh nghiệm sắp xếp được bằng kéo thả, có cách thay thế bằng bàn phím; thứ tự được lưu và hiện đúng trên site. Đổi thứ tự là một lần lưu nên chịu FR6B.1: nếu một mục bị ảnh hưởng đã đổi ở nơi khác (ví dụ hai tab cùng kéo thả), thao tác bị từ chối, danh sách tải lại thứ tự mới và hiện thông báo. [Q15] (scope-document; unit-of-work)

### FR6B – Phiên bản và chống ghi đè

- **FR6B.1** Mỗi lần lưu mang theo số phiên bản đang soạn; lưu một bản cũ đè lên bản mới hơn luôn bị từ chối, và dữ liệu đã lưu không đổi. Áp dụng cho cả năm loại nội dung, kể cả Hồ sơ, Kinh nghiệm, Kỹ năng. (intent-statement; scope-definition Q3; unit-of-work ADR-006)
- **FR6B.2** Mỗi lần lưu thành công tăng số phiên bản của nội dung đó lên đúng một. (ADR-006)
- **FR6B.3** Khi lưu bị từ chối vì bản đã cũ, trình sửa giữ nguyên chữ đang soạn, hiện thông báo "nội dung đã đổi ở nơi khác" và hiển thị song song bản đang soạn với bản mới; chủ site chọn Tải bản mới (mất chữ đang soạn, có xác nhận) hoặc Sao chép chữ đang soạn rồi tự gộp. [Q3]

### FR6C – Nháp và xuất bản

- **FR6C.1** Dự án và trang chính sách ở trạng thái nháp hoặc đã xuất bản; chuyển qua lại được, kể cả gỡ xuất bản trang chính sách. Nháp không hiện trên site (FR8.2); trang chính sách ở nháp hoặc chưa có ngôn ngữ nào đủ điều kiện thì không hiện trên site và site hiện thông báo theo FR1.2. Hồ sơ, Kinh nghiệm, Kỹ năng không có trạng thái xuất bản: lưu thành công là hiện trên site (trong ≤ 10 giây, NFR2), Hồ sơ luôn công khai. [Q9] (intent-statement; FR6.2)
- **FR6C.2** Để xuất bản một ngôn ngữ, nội dung ở ngôn ngữ đó phải có đủ các trường bắt buộc dưới đây, không trường nào để trống; thiếu thì không cho xuất bản và chỉ rõ trường thiếu. [Q4]; [Q8]
  - Dự án: tiêu đề, tóm tắt, nội dung (case study).
  - Trang chính sách: tiêu đề, nội dung (trang không có trường tóm tắt).
  - Hồ sơ, Kinh nghiệm, Kỹ năng: không có thao tác xuất bản nên điều kiện này không áp dụng; điều kiện hợp lệ để lưu của chúng nằm ở Functional Design (OQ-U6-1).
- **FR6C.3** Chủ site xuất bản được chỉ một ngôn ngữ; hệ thống hiện cảnh báo rõ rằng ngôn ngữ còn lại chưa có, và trên site ngôn ngữ còn lại hiện thông báo theo FR1.2 thay vì lỗi 404. (scope-document; unit-of-work ADR-007; FR1.2)
- **FR6C.4** Gỡ xuất bản (đưa về nháp) làm nội dung biến khỏi site trong ≤ 10 giây như FR8.1. (NFR2)

### FR6D – Xóa

- **FR6D.1** Dự án xóa mềm (vào thùng rác) và khôi phục được; slug của Dự án trong thùng rác vẫn được giữ chỗ (FR6A.4). Dự án trong thùng rác xóa hẳn được sau khi chủ site xác nhận; thao tác này không hoàn tác được, hộp thoại xác nhận nói rõ điều đó, ảnh bìa hết được tính là đang dùng và slug được giải phóng. [Q11] Xóa mềm, khôi phục và xóa hẳn đều mang số phiên bản và chịu FR6B.1: nếu mục đã đổi ở nơi khác thì thao tác bị từ chối, mục được tải lại và hiện thông báo theo FR6B.3, không xóa hay khôi phục gì. Xóa hẳn Kinh nghiệm và Kỹ năng (FR6D.2) cũng vậy. (FR6.4; unit-of-work)
- **FR6D.2** Kinh nghiệm và Kỹ năng xóa hẳn sau khi chủ site xác nhận; thao tác này không hoàn tác được và hộp thoại xác nhận nói rõ điều đó. Nếu mục đó đang có bản chưa lưu giữ ở trình duyệt (FR6G), bản giữ lại đó bị xóa cùng lúc. [Q5]; [Q15]
- **FR6D.3** Trang chính sách chỉ sửa: không có thao tác tạo mới và không có thao tác xóa. [Q5]
- **FR6D.4** Dự án đã xóa mềm không hiện trên site, và ảnh bìa của nó vẫn tính là đang dùng (kế thừa FR7.12 của U5). (U5 requirements)

### FR6E – Soạn nội dung Markdown

- **FR6E.1** Trình soạn có xem trước cho nội dung dài của Dự án (case study) và trang chính sách; xem trước hiển thị giống cách site công khai hiển thị. (scope-document; FR6.3)
- **FR6E.2** Nội dung hỗ trợ Markdown chuẩn (tiêu đề, danh sách, bảng, khối mã, ảnh, liên kết) cộng một danh sách nhỏ thành phần có sẵn do hệ thống định nghĩa; không cho nhúng thành phần tùy ý. Nội dung được làm sạch trước khi hiển thị công khai. [Q6]
- **FR6E.3** Thành phần không thuộc danh sách cho phép bị đánh dấu lỗi ngay trong xem trước và bị từ chối khi lưu, kèm thông báo chỉ ra vị trí. [Q6]
- **FR6E.4** Ảnh chèn vào nội dung chỉ được chọn từ thư viện ảnh (Media) qua một hộp thoại chọn ảnh; không cho dán URL ảnh ngoài. [Q2]

### FR6F – Ảnh trong nội dung

- **FR6F.1** Khi lưu nội dung, hệ thống đăng ký với Media mọi ảnh nội dung đang dùng; khi ảnh không còn được dùng thì hủy đăng ký. Các nguồn ảnh cần đăng ký là: ảnh bìa Dự án, ảnh chèn trong nội dung Dự án, ảnh chèn trong nội dung trang chính sách, và ảnh đại diện Hồ sơ (phần ảnh đại diện phụ thuộc OQ-U6-2). (scope-document; unit-of-work; [Q2])
- **FR6F.2** Việc đăng ký ảnh nằm trong cùng một lần lưu với nội dung: lưu nội dung thất bại thì không để lại đăng ký ảnh, và đăng ký ảnh thất bại thì nội dung không được lưu. (codekb architecture.md)
- **FR6F.3** Ảnh bìa Dự án có hai đường ghi (endpoint đặt ảnh bìa của U5 và form Dự án của U6); cả hai cho cùng một kết quả nhất quán và không để ảnh bìa lệch với đăng ký ảnh đang dùng. (codekb architecture.md; U5 requirements)

### FR6G – Giữ bản nháp chưa lưu

- **FR6G.1** Chữ chưa lưu của trình sửa được giữ lại trong trình duyệt của thiết bị đang dùng khi phiên hết hạn hoặc khi đóng tab, và khôi phục sau khi đăng nhập lại để chủ site lưu tiếp. [Q7]; (FR5.5)
- **FR6G.2** Bản giữ lại tự xóa sau 7 ngày, hoặc ngay khi lưu thành công. [Q7]
- **FR6G.3** Khôi phục bản đã giữ không bao giờ lặng lẽ ghi đè bản đã lưu mới hơn: nếu nội dung đã đổi, luồng xung đột FR6B.3 áp dụng. (intent-statement; FR6B.1)

### FR6H – Làm mới site

- **FR6H.1** Sau mỗi lần lưu, xuất bản, gỡ xuất bản, xóa hoặc đổi thứ tự thành công, các trang public bị ảnh hưởng được làm mới để đạt NFR2. Lỗi làm mới không làm mất nội dung đã lưu; lỗi (sau tối đa 3 lần thử của cơ chế hiện có) được ghi ở mức cảnh báo vào nhật ký ứng dụng (Seq) kèm loại nội dung và slug, không kèm dữ liệu nhạy cảm (NFR6); giao diện admin không hiện cảnh báo riêng cho lỗi này. [Q14] (scope-document; codekb architecture.md)

## Non-Functional Requirements

- **NFR2 – Độ trễ xuất bản (kế thừa)**: ≤ 10 giây từ lúc API trả về lưu thành công tới lần tải trang public kế tiếp hiện nội dung mới. Áp dụng cho lưu, xuất bản, gỡ xuất bản, xóa và đổi thứ tự. (intent-statement; [FR6H.1])
- **NFR5 – Chất lượng mã (kế thừa)**: sàn 80% line coverage cho backend và UI; `pwsh -File scripts/verify.ps1` xanh trước khi đề nghị duyệt; `ci.yml` xanh trước khi merge. (team.md; project.md)
- **NFR6 – Bảo mật (kế thừa, bổ sung)**: mọi endpoint ghi nội dung chỉ cho quản trị (chính sách `RequireAdmin`); nội dung Markdown được làm sạch trước khi hiển thị công khai (FR6E.2); không ghi mật khẩu, mã TOTP, mã khôi phục, phiên hay cookie vào log, audit hay Seq. (requirements gốc; project.md)
- **NFR8 – Trợ năng (kế thừa, nguyên văn)**: không có lỗi axe nghiêm trọng; Lighthouse Accessibility ≥ 95. (requirements gốc)
- **NFR20 – Trợ năng cho màn hình U6 (bổ sung cho NFR8)**: màn hình danh sách và trình sửa dùng được bằng bàn phím (kể cả sắp xếp Kinh nghiệm); hộp thoại có `role="dialog"`, khóa focus, Esc để đóng, trả focus; thông báo lỗi và xung đột được báo cho trình đọc màn hình. (scope-document)
- **NFR12 – Bảo trì (kế thừa)**: migration DB tương thích ngược để rollback được; API có tài liệu OpenAPI và client TypeScript được sinh lại. (requirements gốc)
- **NFR17 – Giới hạn kích thước nội dung**: endpoint ghi nội dung nhận được thân yêu cầu tối đa 1 MiB (1.048.576 byte), thay vì giới hạn mặc định 4 KB của admin, đủ cho nội dung dài hai ngôn ngữ (mỗi trường nội dung dài tối đa 100.000 ký tự cho mỗi ngôn ngữ). [Q10] Giới hạn ở API, nginx admin và Cloudflare phải không nhỏ hơn 1 MiB và giới hạn có hiệu lực thấp nhất là của API, để mọi yêu cầu vượt giới hạn đều nhận cùng một phản hồi HTTP 413 với thông báo rõ "nội dung quá lớn" theo ngôn ngữ admin đang chọn, không phải lỗi chung chung của nginx hay Cloudflare. Trường nội dung dài vượt 100.000 ký tự nhưng thân yêu cầu vẫn dưới 1 MiB bị từ chối bằng lỗi xác thực (HTTP 422) nêu rõ trường và ngôn ngữ, theo ngôn ngữ admin đang chọn, và dữ liệu không được lưu. Giới hạn độ dài các trường ngắn (tiêu đề, slug, tóm tắt) chốt ở Functional Design (OQ-U6-4). (codekb api-documentation.md)
- **NFR18 – Nhất quán khi ghi đồng thời**: hai đường ghi cùng một dữ liệu (ví dụ ảnh bìa Dự án) dùng cùng một thứ tự khóa và cùng một giao dịch để không bế tắc hay lệch dữ liệu. (codekb architecture.md; unit-of-work)
- **NFR19 – Bản nháp lưu ở trình duyệt**: bản giữ lại chỉ chứa chữ nội dung đang soạn, không chứa mật khẩu, mã xác thực hay mã phiên, và không gửi ra ngoài trình duyệt khi chưa lưu. (project.md; FR6G.1)

## Constraints

- Một người làm, chủ dự án tự quyết, AI hỗ trợ; AI không tự commit hay push. (intent-capture; project.md)
- Stack đã chốt: .NET 10 Minimal API, EF Core, PostgreSQL 17, Vite + React (admin), Next.js (web); không dùng dịch vụ AWS, không publish port. (technical-environment; project.md)
- U6 triển khai qua hai image `admin` và `api`. (unit-of-work)
- Migration tương thích ngược; không ảnh hưởng Odoo `odoo-school`. (team.md; project.md)

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

- **OQ-U6-1** Điều kiện hợp lệ để lưu của Hồ sơ, Kinh nghiệm, Kỹ năng (trường nào bắt buộc, ví dụ tên ở ít nhất một ngôn ngữ) chốt ở Functional Design. Chặn: FR6C.2 (phần Hồ sơ, Kinh nghiệm, Kỹ năng).
- **OQ-U6-2** Cách làm khóa phiên bản cho Hồ sơ, Kinh nghiệm, Kỹ năng (yêu cầu FR6B.1 đã chốt) và việc thêm loại sử dụng ảnh mới cho ảnh đại diện Hồ sơ và ảnh chèn trong nội dung chốt ở Functional Design (OQ-UG2). Chặn: FR6B.1, FR6F.1.
- **OQ-U6-3** Danh sách thành phần có sẵn cho Markdown chốt ở Functional Design. Chặn: FR6E.2, FR6E.3.
- **OQ-U6-4** Giới hạn độ dài các trường ngắn (tiêu đề, slug, tóm tắt) chốt ở Functional Design. Chặn: NFR17, FR6A.3.

## Out of scope

- Blog: bài viết, lịch xuất bản, RSS (U7); job xuất bản theo lịch và làm mới cache theo lịch thuộc U7. (intent-statement; unit-of-work OQ-UG2)
- Làm lại thư viện ảnh; dán URL ảnh ngoài vào nội dung. (intent-statement; [Q2])
- Nhiều biên tập viên và phân quyền. (intent-statement)
- Tạo mới hoặc xóa trang chính sách. [Q5]
- Nhúng thành phần React tùy ý trong nội dung (MDX đầy đủ). [Q6]
- Xóa mềm và khôi phục cho Kinh nghiệm và Kỹ năng. [Q5]
- Trạng thái nháp và slug cho Hồ sơ, Kinh nghiệm, Kỹ năng. [Q9]
- Hiện cảnh báo lỗi làm mới site trong giao diện admin. [Q14]
- Giữ bản nháp trên máy chủ hoặc dùng chung giữa các thiết bị. [Q7]

## Sources

- `ideation/intent-capture/intent-statement.md`
- `ideation/scope-definition/scope-document.md`
- `ideation/scope-definition/intent-backlog.md`
- `aidlc/spaces/default/codekb/portfolio-platform/business-overview.md`, `architecture.md`, `code-structure.md`, `api-documentation.md`
- `docs/inception/requirements-analysis/requirements.md`
- `docs/inception/units-generation/unit-of-work.md`
- `docs/u5-media/inception/requirements-analysis/requirements.md`
- `inception/requirements-analysis/requirements-analysis-questions.md` ([Q1]–[Q15])
