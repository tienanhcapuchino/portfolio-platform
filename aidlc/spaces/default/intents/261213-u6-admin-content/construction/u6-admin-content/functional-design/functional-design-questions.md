# Câu hỏi Functional Design – U6 Admin Content

Đầu vào: `inception/units-generation/unit-of-work.md` và `unit-of-work-story-map.md`, `inception/user-stories/stories.md` (US1.1–US12.4), `inception/requirements-analysis/requirements.md`, `inception/domain-design/components.md` và `decisions.md`, `inception/contract-design/contract-summary.md`, cùng mã hiện có (`src/Portfolio.Domain/Content/*`, `src/Portfolio.Infrastructure/Media/*`, `apps/web/src/components/markdown/*`). Các câu dưới đây đóng các câu hỏi mở OQ-U6-1 đến OQ-U6-6 mà các stage trước chuyển sang đây.

## Đã có sẵn trong mã (không hỏi lại)

- Mọi nội dung (`ContentEntity`) đã có cột `Version` khởi tạo bằng 1, dành sẵn cho U6 tăng; Hồ sơ, Kinh nghiệm, Kỹ năng đã kế thừa nên khóa phiên bản dùng cột này (đóng phần khóa phiên bản của OQ-U6-2).
- `Project` và `SitePage` kế thừa `PublishableContent` với một trạng thái chung `Draft`/`Scheduled`/`Published` cho cả hai ngôn ngữ, và một ngôn ngữ "có" khi có cả tiêu đề và nội dung. `SitePage` có slug cố định. `Project` có xóa mềm (`DeletedAt`) và `CoverMediaId`.
- `MediaUsage` có khóa chính (media, loại, id chủ) nhưng chỉ cho loại `project` và có chỉ mục duy nhất một dòng cho mỗi dự án (ràng buộc `ck_media_usages_kind`, `ux_media_usages_project`).
- Trang công khai dựng Markdown bằng `react-markdown` và `remark-gfm` với danh sách phần tử HTML cho phép; backend .NET chưa có bộ dựng Markdown.

## Q1. [Nghiệp vụ] Thành phần có sẵn trong nội dung Markdown có cú pháp và danh sách nào? (OQ-U6-3)

Lý do hỏi: FR6E.2 cho Markdown chuẩn cộng "một danh sách nhỏ thành phần có sẵn", không nhúng thành phần tùy ý; FR6E.3 từ chối thành phần ngoài danh sách kèm vị trí. Cú pháp quyết định bộ phân tích ở cả .NET và Next.js.

A. Khối có dấu rào kiểu `:::tên` ... `:::` (container directive) với ba thành phần: `note` (khung ghi chú), `warning` (khung cảnh báo), `figure` (ảnh từ thư viện kèm chú thích); .NET dùng Markdig (có hỗ trợ khối tùy biến), Next.js dùng `remark-directive`; thành phần lạ bị đánh dấu lỗi kèm dòng và cột
B. Thẻ kiểu JSX như `<Note>...</Note>`: quen mắt với MDX nhưng cần bộ phân tích HTML/JSX ở .NET và dễ lẫn với HTML bị làm sạch
C. Chưa có thành phần nào ở U6: chỉ Markdown chuẩn (GFM) và mọi khối `:::` bị từ chối; danh sách mở rộng sau (đơn giản nhất nhưng không đáp ứng "danh sách nhỏ thành phần có sẵn")
X. Other (please specify)

[Answer]: A

## Q2. [Nghiệp vụ] Content (.NET) và PublicSite (Next.js) dùng chung danh sách cho phép và đảm bảo cùng kết quả bằng cách nào? (OQ-U6-6)

Lý do hỏi: hai bộ dựng khác nhau phải cho cùng kết quả chấp nhận hoặc từ chối và cùng cấu trúc HTML cho cùng Markdown (AC2.1.3); đây là rủi ro lớn nhất bạn đã chọn ở Delivery Planning.

A. Một tệp dữ liệu trong monorepo (ví dụ `contracts/markdown/allowlist.json`: phần tử HTML, thành phần, giao thức URL được phép) cả hai phía cùng đọc, và một thư mục mẫu dùng chung (`contracts/markdown/corpus/*.md` kèm `*.expected.html` đã chuẩn hóa); test của .NET và test của web cùng chạy bộ mẫu này và phải khớp
B. Danh sách viết hai lần ở hai nơi (một ở .NET, một ở Next.js) và test so sánh đầu ra trên một bộ mẫu: không cần tệp chung nhưng dễ lệch danh sách
X. Other (please specify)

[Answer]: A

## Q3. [Nghiệp vụ] Trạng thái xuất bản theo ngôn ngữ lưu thế nào? (OQ-U6-5)

Lý do hỏi: mã hiện có chỉ có một trạng thái chung cho cả hai ngôn ngữ, nhưng FR6C cho xuất bản và gỡ xuất bản từng ngôn ngữ riêng, và danh sách hiện "vi: Đã xuất bản, en: Nháp".

A. Trạng thái riêng cho từng ngôn ngữ (`vi` và `en` mỗi bên Draft hoặc Published, kèm thời điểm xuất bản lần đầu của từng bên); trạng thái chung cũ giữ lại chỉ cho lịch xuất bản của U7; migration cộng thêm, dữ liệu cũ chuyển: mục đang `Published` thì ngôn ngữ nào có đủ tiêu đề và nội dung được đặt Published; slug khóa sau lần xuất bản đầu của bất kỳ ngôn ngữ nào
B. Giữ một trạng thái chung và coi ngôn ngữ là "đang hiện" khi mục `Published` và ngôn ngữ đó có tiêu đề và nội dung: không cần cột mới, nhưng không thể giữ bản nháp của một ngôn ngữ trong khi ngôn ngữ kia đang xuất bản (chữ nháp phải để trống)
X. Other (please specify)

[Answer]: A

## Q4. [Nghiệp vụ] Điều kiện để lưu Hồ sơ, Kinh nghiệm, Kỹ năng? (OQ-U6-1)

Lý do hỏi: các thực thể này không có nháp, lưu thành công là hiện ngay (FR6C.1); mã hiện có đã đặt điều kiện tối thiểu ở miền (tên, tổ chức, vai trò cần ít nhất một ngôn ngữ).

A. Giữ đúng các điều kiện miền hiện có: Hồ sơ cần họ tên ở ít nhất một ngôn ngữ; Kinh nghiệm cần loại, tổ chức và vai trò ở ít nhất một ngôn ngữ, tháng bắt đầu, tháng kết thúc không trước tháng bắt đầu; Kỹ năng cần tên và nhóm ở ít nhất một ngôn ngữ; ngôn ngữ còn thiếu hiện thông báo thiếu bản trên site
B. Bắt buộc cả hai ngôn ngữ cho các trường bắt buộc: nội dung hiển thị đầy đủ ở cả hai trang, nhưng chủ site không lưu được khi mới có một ngôn ngữ
X. Other (please specify)

[Answer]: B

## Q5. [Dữ liệu] Chỗ dùng ảnh của nội dung lưu thế nào? (OQ-U6-2)

Lý do hỏi: U5 chỉ cho loại `project` và một dòng cho mỗi dự án; U6 cần nhiều ảnh cho mỗi dự án (ảnh bìa và ảnh trong nội dung), loại `sitepage` và loại `profile` (ảnh đại diện). Thay đổi phải tương thích ngược để rollback được (NFR12).

A. Nới ràng buộc bằng migration cộng thêm: bỏ chỉ mục duy nhất một dòng mỗi dự án, mở rộng danh sách loại thành `project`, `sitepage`, `profile`; mỗi dòng là (ảnh, loại, id chủ) như khóa chính hiện có; ảnh bìa và ảnh trong nội dung của cùng dự án chỉ tính một dòng nếu trùng ảnh; không thêm cột vai trò
B. Thêm cột vai trò (`cover`, `body`, `avatar`) vào khóa chính để biết ảnh dùng ở đâu: danh sách "nơi dùng" chi tiết hơn nhưng khóa chính đổi và migration phức tạp hơn
X. Other (please specify)

[Answer]: B

## Q6. [Nghiệp vụ] Giới hạn độ dài các trường ngắn? (OQ-U6-4)

Lý do hỏi: NFR17 đã chốt thân 1 MiB và nội dung dài 100.000 ký tự mỗi ngôn ngữ; còn tiêu đề, slug, tóm tắt, tên chưa chốt cho U6, trong khi mã miền đã có giới hạn.

A. Giữ đúng giới hạn miền hiện có: tiêu đề 200, tóm tắt Dự án 500, nội dung 100.000 mỗi ngôn ngữ, slug 100 (chữ thường, số, gạch ngang đơn), URL 500, họ tên Hồ sơ 120, tiêu đề phụ 200, mô tả Hồ sơ 5.000, tổ chức và vai trò 160, mô tả Kinh nghiệm 5.000, thành tích 500, tên Kỹ năng và nhóm 80; trường vượt giới hạn trả `422 validation_failed` nêu trường và ngôn ngữ
B. Chặt hơn cho một số trường (ví dụ tiêu đề 120, tóm tắt 300): hiển thị gọn hơn nhưng phải đổi mã miền và dữ liệu hiện có có thể vượt giới hạn
X. Other (please specify)

[Answer]: B, cụ thể tiêu đề 120 và tóm tắt Dự án 300 (câu hỏi tiếp theo); các trường khác giữ nguyên

## Consolidated Summary Confirmation

- Q1: Thành phần có sẵn dùng khối `:::tên` với ba thành phần `note`, `warning`, `figure`; .NET dùng Markdig, Next.js dùng `remark-directive`; thành phần lạ bị đánh dấu lỗi kèm dòng và cột.
- Q2: Một tệp dữ liệu chung trong monorepo (`contracts/markdown/allowlist.json`) và một thư mục mẫu chung (`.md` kèm `.expected.html`); test .NET và test web cùng chạy bộ mẫu và phải khớp.
- Q3: Trạng thái xuất bản riêng cho từng ngôn ngữ (`vi`, `en`) kèm thời điểm xuất bản lần đầu; trạng thái chung cũ chỉ giữ cho lịch xuất bản của U7; migration cộng thêm, dữ liệu cũ chuyển theo nội dung đủ tiêu đề và thân; slug khóa sau lần xuất bản đầu của bất kỳ ngôn ngữ nào.
- Q4: Các trường bắt buộc của Hồ sơ, Kinh nghiệm, Kỹ năng phải có ở cả hai ngôn ngữ mới lưu được (chặt hơn điều kiện miền hiện có là ít nhất một ngôn ngữ); dữ liệu đã lưu có một ngôn ngữ thì phải bổ sung ngôn ngữ còn thiếu ở lần sửa kế tiếp.
- Q5: Chỗ dùng ảnh có thêm cột vai trò (`cover`, `body`, `avatar`) trong khóa chính; thêm loại `sitepage` và `profile`; migration cộng thêm tương thích ngược.
- Q6: Siết hai giới hạn: tiêu đề 120 ký tự (từ 200) và tóm tắt Dự án 300 ký tự (từ 500); các giới hạn khác giữ nguyên; nội dung đã lưu dài hơn phải rút gọn ở lần sửa kế tiếp, còn trang công khai vẫn hiển thị bình thường.

- Looks correct
- Request changes

[Answer]: Looks correct
