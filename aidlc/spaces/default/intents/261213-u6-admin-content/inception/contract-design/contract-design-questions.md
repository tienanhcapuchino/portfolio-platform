# Câu hỏi Contract Design – U6 Admin Content

Hợp đồng chung của chương trình đã duyệt ở `docs/inception/contract-design/contract-summary.md`: quy ước chung (cùng nguồn gốc, không đánh số phiên bản, lỗi chuẩn `application/problem+json`, cookie phiên), C5 (ghi nội dung, dạng chung `/api/admin/content/{kind}`), C8 (làm mới cache có ký, `/internal/revalidate`), C9 (`IMediaUsageRegistrar`), C10 (lỗi chuẩn: đã có `slug_taken`, `version_conflict`, `checklist_incomplete`, `request_too_large`, `media_in_use`) và C1 (API đọc nội dung công khai). U5 đã dựng thêm C6 (Media) và `PUT/DELETE /api/admin/projects/{id}/cover`. U6 dùng lại và chi tiết hóa. Quy ước, C8, C9 và C10 không hỏi lại. Các câu dưới chỉ chốt hình dạng mới của U6.

Ranh giới hợp đồng của U6 (một Unit, không có cạnh liên Unit): C5 ghi nội dung (Content, AdminApp), endpoint xem trước Markdown (Content, AdminApp, U6-ADR-001), C8 (CacheRefresh gọi đường làm mới của web; đã có, U6 chỉ thêm thẻ cache mới nếu cần), C9 (Content gọi Media trong tiến trình, thêm các loại chỗ dùng ảnh mới), C1 (API đọc công khai: trạng thái xuất bản theo từng ngôn ngữ, thay đổi tương thích ngược).

## Q1. [Kiến trúc] Đường dẫn endpoint ghi nội dung có dạng nào?

Lý do hỏi: hợp đồng chương trình ghi dạng chung `/api/admin/content/{kind}`, nhưng U5 đã dựng `/api/admin/projects/{id}/cover` theo kiểu từng loại riêng, và năm loại nội dung có vòng đời rất khác nhau (Hồ sơ chỉ sửa, Kinh nghiệm và Kỹ năng không có nháp, Dự án có thùng rác, trang chính sách không tạo hay xóa).

A. Từng loại một tài nguyên riêng: `/api/admin/profile`, `/api/admin/experiences`, `/api/admin/skills`, `/api/admin/projects`, `/api/admin/pages`; mỗi loại chỉ có các thao tác hợp lệ của nó (OpenAPI rõ ràng, client sinh ra có kiểu riêng, khớp `/api/admin/projects/{id}/cover` của U5)
B. Dạng chung `/api/admin/content/{kind}/...` như hợp đồng chương trình: một bộ endpoint cho mọi loại, nhưng phải loại thao tác không hợp lệ bằng lỗi lúc chạy
X. Other (please specify)

[Answer]: A

## Q2. [Kiến trúc] Số phiên bản của nội dung gửi lên theo cách nào?

Lý do hỏi: mọi lần ghi (lưu, xuất bản, gỡ xuất bản, xóa mềm, khôi phục, xóa hẳn, đổi thứ tự) phải mang số phiên bản (FR6B.1). Hợp đồng chương trình ghi `If-Match`; đổi thứ tự Kinh nghiệm tác động nhiều mục nên cần quyết định riêng.

A. Header `If-Match` mang số phiên bản của mục cho mọi thao tác trên một mục; riêng đổi thứ tự gửi danh sách `{ id, version }` trong thân yêu cầu (phiên bản của từng mục bị ảnh hưởng); thiếu `If-Match` trả `400 validation_failed`, phiên bản cũ trả `409 version_conflict`
B. Trường `version` trong thân JSON cho mọi thao tác: một chỗ duy nhất, nhưng thao tác xóa và khôi phục không có thân yêu cầu thì phải thêm thân chỉ để mang số
X. Other (please specify)

[Answer]: A

## Q3. [Kiến trúc] Khi lưu bị từ chối vì bản cũ (`409 version_conflict`), phản hồi mang gì?

Lý do hỏi: hộp xung đột hai cột (A9c, FR6B.3) cần bản mới hiện tại để hiển thị song song với bản đang soạn.

A. Phản hồi `409` kèm toàn bộ bản hiện tại của mục (cùng dạng với phản hồi đọc), nên giao diện hiện hai cột ngay, không cần gọi thêm
B. Phản hồi `409` chỉ có mã lỗi; giao diện gọi `GET` mục đó để lấy bản mới: thân lỗi nhỏ nhưng thêm một lượt gọi và có thể thấy bản đã đổi tiếp trong khoảng đó
X. Other (please specify)

[Answer]: A

## Q4. [Kiến trúc] Endpoint xem trước Markdown trả kết quả và lỗi thành phần ra sao?

Lý do hỏi: xem trước (US2.1, US2.2) do Content dựng HTML, cùng bộ dựng với bước kiểm tra lúc lưu (U6-ADR-001). Thành phần ngoài danh sách phải bị đánh dấu lỗi ngay trong xem trước (FR6E.3), trong khi người dùng đang gõ nên lỗi là chuyện thường.

A. `POST /api/admin/content/preview` nhận `{ markdown }` và luôn trả `200` với `{ html, errors[] }`, mỗi lỗi có vị trí (dòng, cột) và tên thành phần; giao diện đánh dấu lỗi mà vẫn hiện phần HTML dựng được; endpoint chịu cùng giới hạn thân 1 MiB và 100.000 ký tự như endpoint lưu (OQ-U6-8 chốt thêm độ trễ, giới hạn tần suất)
B. Lỗi thành phần trả `422 validation_failed` kèm `errors[]` như khi lưu: một cách xử lý lỗi chung, nhưng mỗi lần gõ sai là một lỗi HTTP và không có HTML để hiện
X. Other (please specify)

[Answer]: A

## Q5. [Kiến trúc] API đọc công khai báo "bản ngôn ngữ chưa có" bằng cách nào?

Lý do hỏi: xuất bản theo từng ngôn ngữ (FR6C.3) nên một Dự án hay trang chính sách có thể chỉ có một ngôn ngữ; site phải hiện thông báo thay vì 404 (FR1.2, US10.3). API công khai hiện trả `Localized { vi, en }` với giá trị `null` cho ngôn ngữ vắng.

A. Giữ dạng hiện có: nội dung có ít nhất một ngôn ngữ xuất bản thì trả `200` với ngôn ngữ chưa xuất bản là `null` (tiêu đề, tóm tắt, nội dung); không có ngôn ngữ nào xuất bản (nháp, thùng rác) thì `404 not_found`; web tự hiện thông báo cho ngôn ngữ `null`. Thay đổi hoàn toàn cộng thêm
B. Thêm trường `availableLanguages: ["vi","en"]` vào mỗi phản hồi để web không phải suy từ `null`: rõ ràng hơn nhưng thêm một trường phải giữ khớp với các giá trị `null`
X. Other (please specify)

[Answer]: B

## Consolidated Summary Confirmation

- Q1: Endpoint ghi nội dung là từng loại một tài nguyên riêng (`/api/admin/profile`, `experiences`, `skills`, `projects`, `pages`), mỗi loại chỉ có thao tác hợp lệ của nó, khớp `/api/admin/projects/{id}/cover` của U5.
- Q2: Số phiên bản gửi bằng header `If-Match` cho mọi thao tác trên một mục; đổi thứ tự gửi danh sách `{ id, version }` trong thân; thiếu `If-Match` trả `400 validation_failed`, phiên bản cũ trả `409 version_conflict`.
- Q3: `409 version_conflict` kèm toàn bộ bản hiện tại của mục để hộp xung đột hai cột hiện ngay.
- Q4: `POST /api/admin/content/preview` luôn trả `200` với `{ html, errors[] }` (vị trí dòng, cột và tên thành phần), chung giới hạn 1 MiB và 100.000 ký tự với endpoint lưu.
- Q5: Mỗi phản hồi công khai của Dự án và trang chính sách có thêm trường `availableLanguages`, bên cạnh các giá trị `null` của ngôn ngữ chưa xuất bản; không có ngôn ngữ nào xuất bản thì `404 not_found`.

- Looks correct
- Request changes

[Answer]: Looks correct
