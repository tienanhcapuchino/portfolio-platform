# Requirements Analysis – Câu hỏi làm rõ (U6 `u6-admin-content`)

## Sources

- [desc] Initial description: "bắt đầu U6 u6-admin-content"
- [scope] Workflow-selected scope: `feature`.
- [memory:M1] `aidlc/spaces/default/memory/project.md#Forbidden`: "NEVER ghi mật khẩu, mã TOTP, mã khôi phục, mã phiên hoặc cookie vào log, audit hay Seq. (affirmed 2026-12-09)"
- [memory:M2] `aidlc/spaces/default/memory/project.md#Mandated`: "ALWAYS chạy `pwsh -File scripts/verify.ps1` và để nó xanh trước khi đề nghị duyệt bất kỳ thay đổi nào. (affirmed 2026-12-02)"

Ngữ cảnh: yêu cầu chung của chương trình ở `docs/inception/requirements-analysis/requirements.md` (FR1, FR6, FR7.4, FR8, NFR2…) được giữ nguyên ID và không hỏi lại. Phần quét mã (codekb) cho thấy hiện chưa có endpoint ghi nội dung nào, giới hạn body admin mặc định chỉ 4 KB, và điểm đăng ký ảnh của U5 chưa ai gọi. Các câu dưới đây chỉ hỏi những điểm U6 phải quyết thêm.

## Q1. [Chủ sản phẩm] Đường dẫn (slug) của một nội dung
Mỗi nội dung dùng một slug chung cho hai ngôn ngữ và slug phải duy nhất, kể cả khi nội dung đang nằm trong thùng rác. Slug được tạo và sửa thế nào? Lý do hỏi: đổi slug sau khi đã xuất bản làm hỏng đường dẫn mà người khác đã lưu hay chia sẻ.

- A. Tự sinh từ tiêu đề tiếng Anh, chủ site sửa được cho tới lần xuất bản đầu tiên; sau đó khóa, không đổi được.
- B. Tự sinh từ tiêu đề tiếng Anh, chủ site sửa được bất cứ lúc nào, kể cả sau khi đã xuất bản (có cảnh báo).
- C. Chủ site luôn tự nhập slug, không tự sinh.
- D. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: A. Tự sinh, khóa sau lần xuất bản đầu tiên.

## Q2. [Chủ sản phẩm] Chèn ảnh vào nội dung
Trình soạn Markdown/MDX cho phép chèn ảnh. Ảnh được chọn thế nào? Lý do hỏi: ảnh dùng trong nội dung phải được đăng ký với thư viện ảnh của U5 thì mới chặn được việc xóa nhầm ảnh đang dùng.

- A. Chọn từ thư viện ảnh (Media) trong một hộp thoại; không cho dán URL ngoài.
- B. Chọn từ thư viện ảnh hoặc dán URL ảnh ngoài; ảnh ngoài không được đăng ký.
- C. Tải ảnh lên ngay trong trình soạn rồi tự thêm vào thư viện ảnh.
- D. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: A. Chỉ chọn từ thư viện ảnh.

## Q3. [Chủ sản phẩm] Khi lưu bị từ chối vì bản đã cũ
Lưu một bản cũ đè lên bản mới hơn luôn bị từ chối (hai tab, hai thiết bị, hoặc sửa trong lúc phiên cũ còn mở). Chủ site thấy gì và làm gì tiếp?

- A. Thông báo "nội dung đã đổi ở nơi khác", giữ nguyên chữ đang soạn; chủ site chọn Tải bản mới (mất chữ đang soạn, có xác nhận) hoặc Sao chép chữ đang soạn rồi tự gộp.
- B. Như A, kèm hiển thị song song bản đang soạn và bản mới để chủ site so sánh.
- C. Tự động tải bản mới và bỏ chữ đang soạn, chỉ thông báo.
- D. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: B. Như A, kèm hiển thị song song.

## Q4. [Chủ sản phẩm] Điều kiện để xuất bản
Xuất bản chỉ một ngôn ngữ được phép nhưng kèm cảnh báo. Với mỗi ngôn ngữ được xuất bản, nội dung phải có tối thiểu những gì?

- A. Tiêu đề, tóm tắt và nội dung đều không để trống.
- B. Chỉ cần tiêu đề không trống; tóm tắt và nội dung để trống được, nhưng có cảnh báo.
- C. Điều kiện khác nhau theo loại nội dung (Dự án cần đủ; Kỹ năng và Kinh nghiệm chỉ cần tên).
- D. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: A. Đủ ba trường.

## Q5. [Chủ sản phẩm] Xóa Kinh nghiệm, Kỹ năng và hành vi của trang chính sách
Chương trình chỉ yêu cầu xóa mềm và khôi phục cho Dự án. Với Kinh nghiệm và Kỹ năng, và với trang chính sách (SitePage), U6 làm thế nào?

- A. Kinh nghiệm và Kỹ năng xóa hẳn sau khi xác nhận; trang chính sách chỉ sửa, không tạo mới và không xóa.
- B. Kinh nghiệm và Kỹ năng cũng xóa mềm và khôi phục được như Dự án; trang chính sách chỉ sửa.
- C. Kinh nghiệm và Kỹ năng xóa hẳn sau khi xác nhận; trang chính sách tạo mới và xóa được như nội dung thường.
- D. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: A. Kinh nghiệm và Kỹ năng xóa hẳn sau xác nhận; trang chính sách chỉ sửa.

## Q6. [Chủ sản phẩm] Độ phức tạp của MDX
Chương trình nêu soạn Markdown/MDX có xem trước. MDX cho phép nhúng thành phần React nên rộng hơn Markdown và cần kiểm soát chặt hơn (nội dung do admin viết, nhưng vẫn hiển thị công khai). U6 hỗ trợ đến đâu?

- A. Chỉ Markdown chuẩn (tiêu đề, danh sách, bảng, khối mã, ảnh, liên kết), được làm sạch trước khi hiển thị; không nhúng thành phần.
- B. Markdown cộng một danh sách nhỏ thành phần có sẵn do hệ thống định nghĩa (ví dụ hộp chú thích); không cho thành phần tự do.
- C. MDX đầy đủ, cho nhúng thành phần tùy ý.
- D. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: B. Markdown cộng danh sách nhỏ thành phần có sẵn.

## Q7. [Chủ sản phẩm] Giữ bản nháp chưa lưu
Khi phiên hết hạn hoặc đóng tab, chữ chưa lưu được giữ lại để khôi phục sau khi đăng nhập lại (FR5.5). Giữ ở đâu và bao lâu?

- A. Giữ trong trình duyệt của thiết bị đang dùng; tự xóa sau 7 ngày hoặc ngay khi lưu thành công.
- B. Giữ trong trình duyệt, không tự xóa theo thời gian; chỉ xóa khi lưu thành công hoặc chủ site bỏ.
- C. Giữ trên máy chủ cùng với tài khoản, dùng được từ thiết bị khác.
- D. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: A. Trình duyệt, tự xóa sau 7 ngày hoặc khi lưu thành công.

## Q8. [Chủ sản phẩm] Điều kiện xuất bản của trang chính sách
Trang chính sách (SitePage) không có trường tóm tắt. Điều kiện xuất bản của nó là gì?

- A. Tiêu đề và nội dung đều không để trống (Dự án vẫn cần đủ tiêu đề, tóm tắt, nội dung).
- B. Thêm trường tóm tắt cho trang chính sách để đủ ba trường như Dự án.
- X. Other (please specify)

[Answer]: A. Tiêu đề và nội dung.

## Q9. [Chủ sản phẩm] Hồ sơ, Kinh nghiệm, Kỹ năng có nháp và slug không?
- A. Giữ nguyên mô hình hiện có: không có nháp, không slug; lưu là hiện trên site.
- B. Thêm trạng thái nháp cho Kinh nghiệm và Kỹ năng.
- X. Other (please specify)

[Answer]: A. Giữ nguyên.

## Q10. [Chủ sản phẩm] Giới hạn kích thước nội dung
- A. Thân yêu cầu tối đa 1 MiB; mỗi trường nội dung dài tối đa 100.000 ký tự mỗi ngôn ngữ.
- B. Thân yêu cầu tối đa 256 KiB; tối đa 30.000 ký tự mỗi ngôn ngữ.
- X. Other (please specify)

[Answer]: A. 1 MiB, 100.000 ký tự mỗi ngôn ngữ.

## Q11. [Chủ sản phẩm] Dự án trong thùng rác
- A. Chỉ khôi phục; slug giữ chỗ tới khi khôi phục.
- B. Xóa hẳn được sau khi xác nhận; slug được giải phóng.
- X. Other (please specify)

[Answer]: B. Xóa hẳn sau xác nhận.

## Q12. [Chủ sản phẩm] Quy tắc sinh slug
- A. Chữ thường, bỏ dấu, ký tự lạ thành gạch ngang; tiêu đề tiếng Anh trống thì lấy tiêu đề tiếng Việt; trùng thì báo lỗi.
- B. Như A nhưng trùng thì tự thêm hậu tố số.
- X. Other (please specify)

[Answer]: A.

## Q13. [Chủ sản phẩm] Ngôn ngữ thông báo lỗi
- A. Theo ngôn ngữ giao diện admin đang chọn.
- B. Cả hai ngôn ngữ cùng lúc.
- X. Other (please specify)

[Answer]: A. Ngôn ngữ admin đang chọn.

## Q14. [Chủ sản phẩm] Báo lỗi làm mới site
- A. Chỉ ghi nhật ký (Seq) ở mức cảnh báo.
- B. Hiện cảnh báo trong giao diện admin.
- X. Other (please specify)

[Answer]: A. Chỉ ghi nhật ký.

## Q15. [Chủ sản phẩm] Ba giả định nhỏ
Danh sách không phân trang; đổi thứ tự Kinh nghiệm có kiểm tra số phiên bản; xóa Kinh nghiệm/Kỹ năng thì xóa luôn bản chưa lưu ở trình duyệt.

- A. Đồng ý cả ba.
- B. Không đồng ý.
- X. Other (please specify)

[Answer]: A. Đồng ý cả ba.

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
