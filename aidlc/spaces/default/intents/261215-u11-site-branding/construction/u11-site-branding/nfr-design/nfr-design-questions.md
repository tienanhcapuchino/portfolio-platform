# NFR Design – Câu hỏi (U11 `u11-site-branding`)

Đầu vào: `nfr-requirements/*` (NFR21 đến NFR25 và các ID NFRx.y của U11), `functional-design/functional-spec.md` và `rules.md`, `contract-summary.md` (C8b, C11, C12) và mã hiện có (web đã có thời gian sống dữ liệu 60 giây `SAFE_REVALIDATE_SECONDS`, nên lưới an toàn 5 phút của NFR2.8 được đáp ứng chặt hơn). Phần lớn thiết kế đã được các NFR quyết (thời hạn chờ 1 giây và 1,5 giây, cache, mặc định khi lỗi, không cache kết quả lỗi, `credentials: 'omit'`, theme ở `<html>`), nên chỉ hỏi ba điểm còn cần bạn chọn.

## Q1. [Độ bền] Khi API cài đặt liên tục lỗi hoặc chậm, Public site xử lý thế nào?

Mỗi trang chưa cache đều gọi C11 với thời hạn chờ 1 giây; nếu API chết, mỗi trang chưa cache đều chờ đủ 1 giây rồi mới dùng mặc định.

- A. Chỉ thời hạn chờ và mặc định cho từng lời gọi (đơn giản, mỗi trang chậm tối đa 1 giây khi API chết; không thêm trạng thái chung)
- B. Thêm bộ ngắt mạch đơn giản trong tiến trình web: sau 3 lần lỗi liên tiếp thì bỏ qua lời gọi C11 và dùng mặc định ngay trong 30 giây, rồi thử lại một lần (trang không chậm khi API chết; thêm một trạng thái chung trong tiến trình và một nhánh phải kiểm thử)
- X. Other (please specify)

[Answer]: A

## Q2. [Hiệu năng] Trang đăng nhập Admin có nhớ giá trị đã đọc lần trước không?

Q2 của NFR Requirements đã chốt: hiện mặc định ngay rồi áp giá trị khi về, có thể nháy một lần.

- A. Không nhớ (mỗi lần tải đều nháy từ mặc định sang giá trị cấu hình khi có logo hay theme khác mặc định)
- B. Nhớ bản đọc thành công gần nhất trong bộ nhớ trình duyệt (chỉ giá trị công khai: đường dẫn ảnh, mã theme, tên site, bản quyền), dùng nó để hiện ngay ở lần sau rồi làm mới nền; không có bí mật nên an toàn, nhưng khi chủ site đổi logo thì lần tải kế tiếp vẫn hiện bản cũ một lúc
- X. Other (please specify)

[Answer]: A

## Q3. [Quan sát] Ghi cảnh báo mỗi lần Public site dùng mặc định như thế nào? (NFR22.14)

Khi API cài đặt lỗi, mỗi trang chưa cache đều rơi về mặc định; ghi mỗi lần có thể gây tràn nhật ký.

- A. Ghi một cảnh báo cho mỗi lần dùng mặc định nhưng giới hạn tối đa một dòng mỗi phút trong tiến trình web, kèm số lần đã bỏ qua kể từ dòng trước (nhật ký gọn, vẫn đếm được)
- B. Ghi cảnh báo mỗi lần (đầy đủ nhưng có thể tràn Seq khi API chết)
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Public site chỉ dùng thời hạn chờ 1 giây và mặc định cho từng lời gọi, không có bộ ngắt mạch.
- Q2: Trang đăng nhập Admin không nhớ giá trị đã đọc lần trước; mỗi lần tải hiện mặc định rồi áp giá trị khi về.
- Q3: Cảnh báo dùng mặc định ghi tối đa một dòng mỗi phút trong tiến trình web, kèm số lần đã bỏ qua.

- Looks correct
- Request changes

[Answer]: Looks correct
