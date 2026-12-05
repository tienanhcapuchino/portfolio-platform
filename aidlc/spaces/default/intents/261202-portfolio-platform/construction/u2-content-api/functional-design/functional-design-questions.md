# Câu hỏi Functional Design – u2-content-api

Phạm vi: mô hình dữ liệu nội dung song ngữ, API đọc public (hợp đồng C1), migration và dữ liệu mẫu. Story: US1.6 (xem case study), US3.13 (nháp và chưa tới lịch không lộ ra). Chỉ hỏi những điểm tài liệu đã duyệt chưa chốt.

## Q1. [Chủ sản phẩm] Đổi slug sau khi đã xuất bản

Link dự án hoặc bài viết có thể đã được gửi kèm CV, mà việc đổi slug sau khi xuất bản chưa được quyết định (OQ-DD2). Chọn cách nào?

A. Khóa slug sau lần xuất bản đầu: link đã gửi không bao giờ hỏng, nhưng không sửa được lỗi gõ trong slug (đề xuất)
B. Cho đổi, giữ lịch sử slug cũ và API báo địa chỉ mới để web chuyển hướng
C. Cho đổi tự do, link cũ trả 404
X. Other (please specify)

[Answer]: A

## Q2. [Chủ sản phẩm] Khi nào một bản ngôn ngữ được coi là "có"

Được phép xuất bản chỉ một ngôn ngữ, và bản thiếu hiện thông báo thay vì 404. API cần một quy tắc để biết bản tiếng Việt hoặc tiếng Anh của dự án, bài viết, trang chính sách đã có hay chưa.

A. Có đủ tiêu đề và nội dung chính; tóm tắt được để trống (đề xuất)
B. Phải đủ tiêu đề, tóm tắt và nội dung chính
C. Chỉ cần có tiêu đề
X. Other (please specify)

[Answer]: A

## Q3. [Chủ sản phẩm] Cấu trúc nội dung case study

Mỗi case study phải có khối "hệ thống đang chạy" gồm quy mô, kiến trúc, trade-off, kết quả đo được (FR2.2), mục trống không hiện tiêu đề. Mockup còn có thẻ dự án kèm ba số liệu. Lưu thế nào?

A. Bốn trường Markdown song ngữ riêng cho khối này, một phần thân bài cho bối cảnh, và một danh sách số liệu (nhãn song ngữ, giá trị) cho thẻ dự án (đề xuất)
B. Tất cả viết chung trong một thân bài Markdown theo tiêu đề quy ước; chỉ danh sách số liệu tách riêng
X. Other (please specify)

[Answer]: A

## Q4. [Chủ sản phẩm] Dự án nổi bật và liên kết

Mockup có công tắc "Nổi bật" và liên kết repo/demo cho dự án, trang chủ hiện ba dự án nổi bật, nhưng mô hình thành phần đã duyệt chưa có các thuộc tính này.

A. Thêm cờ "Nổi bật" và hai liên kết tùy chọn (repo, demo); trang chủ lấy tối đa ba dự án nổi bật, mới xuất bản trước (đề xuất)
B. Chỉ thêm hai liên kết; trang chủ lấy ba dự án mới xuất bản nhất
C. Không thêm gì, theo đúng mô hình đã duyệt
X. Other (please specify)

[Answer]: A

## Q5. [Lập trình viên] Dữ liệu mẫu được nạp ở đâu

U2 phải seed dữ liệu mẫu hai ngôn ngữ, còn production chỉ ra mắt khi đã có nội dung thật (FR13.1).

A. Dữ liệu giả ghi rõ là mẫu, chỉ nạp ở máy dev và môi trường test; production không bao giờ nạp (đề xuất)
B. Dữ liệu giả, nạp được ở mọi môi trường bằng lệnh chạy tay
C. Bạn cung cấp nội dung thật để seed, dùng cho cả production
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

Câu trả lời của bạn:

- Slug bị khóa sau lần xuất bản đầu tiên, không đổi được nữa (Q1).
- Bản ngôn ngữ của dự án, bài viết, trang chính sách được coi là "có" khi đủ tiêu đề và nội dung chính (thân bài); tóm tắt được để trống (Q2).
- Case study có một thân bài cho bối cảnh, bốn trường Markdown song ngữ riêng cho khối "hệ thống đang chạy" (quy mô, kiến trúc, trade-off, kết quả đo được) và một danh sách số liệu (nhãn song ngữ, giá trị) cho thẻ dự án (Q3).
- Dự án thêm cờ "Nổi bật" và hai liên kết tùy chọn repo, demo; trang chủ lấy tối đa ba dự án nổi bật, mới xuất bản trước (Q4).
- Dữ liệu mẫu là dữ liệu giả ghi rõ là mẫu, chỉ nạp ở máy dev và môi trường test; production không bao giờ nạp (Q5).

Mặc định mình tự chọn cho những điểm nhỏ (sửa được nếu bạn muốn khác):

- API trả mọi dự án và bài đã xuất bản kể cả khi chỉ có một ngôn ngữ; bản thiếu để rỗng, web quyết định cách hiển thị (theo hợp đồng C1).
- Danh sách xếp mới xuất bản trước, trùng thời điểm thì theo slug; U2 trả cả danh sách, chưa phân trang.
- Mục đặt lịch được coi là đã xuất bản ngay khi tới giờ; mục nháp, chưa tới lịch hoặc trong thùng rác đều trả 404 và không có trong danh sách.
- Kinh nghiệm & học vấn có loại (đi làm hoặc học), thời gian tính theo tháng (không có tháng kết thúc nghĩa là đến nay), xếp theo thứ tự chủ site đặt; kỹ năng có tên nhóm song ngữ và thứ tự.
- Dự án, bài blog và trang tĩnh đều đặt lịch xuất bản được, đúng hợp đồng đã duyệt (Q6).
- Ngày xuất bản hiển thị là ngày công khai lần đầu: mục đã từng công khai rồi đặt lịch lại vẫn giữ ngày cũ.
- Phản hồi dùng một quy ước cho giá trị thiếu là null (danh sách trống là mảng rỗng); văn bản song ngữ là `{ vi, en }` theo từng trường, và câu `translations.vi/en` trong hợp đồng C1 được ghi là cần sửa.
- Dữ liệu mẫu nạp bằng lệnh chạy tay, chỉ khi môi trường được khai rõ là Development hoặc Testing; đã có profile thì không tạo profile mẫu.

- Looks correct
- Request changes

[Answer]: Looks correct

## Q6. [Chủ sản phẩm] Dự án và trang tĩnh có đặt lịch xuất bản không

Hợp đồng đã duyệt (C5, C15 trong `contract-summary.md`) cho đặt lịch cả dự án và trang tĩnh, còn mô hình thành phần và yêu cầu FR2.5 chỉ nói bài blog. Chọn bên nào?

A. Dự án và trang tĩnh cũng đặt lịch được như bài blog, đúng hợp đồng đã duyệt (đề xuất)
B. Chỉ bài blog đặt lịch; ghi điểm lệch và sửa `contract-summary.md` trước khi thiết kế U6, U7
X. Other (please specify)

[Answer]: A
