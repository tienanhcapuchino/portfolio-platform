# Functional Design – u3-pages-and-states – Câu hỏi

Bối cảnh từ code: U3 chỉ sửa `apps/web` (loại `ui`). Các trang đã có: danh sách dự án (`projects/page.tsx`, dùng `ProjectCard` của U2 và `TagFilter` là chuỗi liên kết `?tag=`, không cần script), chi tiết dự án (`projects/[slug]/page.tsx`: h1, lead, tag, ảnh bìa, số liệu, nút repo/demo, mục lục, các mục Markdown), CV (`cv/page.tsx` + `CvAction`, dùng `.timeline` của U2), Chính sách riêng tư (`privacy/page.tsx`), và ba ca lỗi (`[locale]/not-found.tsx`, `app/not-found.tsx`, `[locale]/error.tsx`, chung `ErrorPage`). Theme, `MediaPlaceholder`, `.reveal`, `.button`, lưới dự án 1/2/3 cột và `ProjectCard` đã có từ U1 và U2; `CvAction`/`CvDownloadButton` do U1 restyle, U3 chỉ đặt vào trang CV. U3 không đổi dữ liệu, logic lấy dữ liệu, testid hiện có. Các điểm đã chốt ở stage trước (chip lọc chọn không chỉ dựa vào màu, ba ca lỗi khác nhau về dock/footer, danh sách rỗng vẫn có h1 và bộ lọc, chi tiết dự án không có khung giữ chỗ khi thiếu ảnh bìa, ẩn dòng tag/số liệu khi rỗng) không hỏi lại. Hiện chưa có khóa i18n `project.back` và `error.retry`.

## Q1. [Thiết kế] Cột đọc hẹp áp dụng cho phần nào?

- A. Chỉ phần văn bản dài: các mục Markdown của chi tiết dự án và nội dung Chính sách riêng tư dùng cột tối đa 70 ký tự (khoảng 44rem); tiêu đề, tag, ảnh bìa, số liệu, nút và mục lục giữ chiều rộng chung của trang; khối mã và bảng cuộn ngang trong chính khối
- B. Cả trang chi tiết dự án và trang Chính sách riêng tư thu hẹp, kể cả ảnh bìa và số liệu
- X. Other (please specify)

[Answer]: A

## Q2. [Thiết kế] Liên kết quay lại "Dự án" ở trang chi tiết

- A. Thêm một liên kết ở đầu `<article>` (trước h1) tới danh sách dự án theo locale, với khóa i18n mới `project.back` ở cả EN và VI ("Projects" / "Dự án"); không đổi thứ tự các phần tử còn lại; thêm `data-testid="project-back"`
- B. Không thêm liên kết; người xem quay lại bằng dock (mục Dự án) hoặc nút Back của trình duyệt
- X. Other (please specify)

[Answer]: A

## Q3. [Thiết kế] Chip lọc tag: trạng thái chọn và chip "Tất cả"

- A. Chip đang chọn dùng nền màu nhấn nhạt, viền màu nhấn và dấu tích trang trí ở đầu (`aria-hidden`), giữ `aria-current` và chữ ẩn "selected"; không thêm chip "Tất cả": liên kết "Clear filter" hiện có chỉ hiện khi có tag đang chọn và được vẽ như một chip viền; không đổi DOM hay testid
- B. Như A, và thêm chip "Tất cả" luôn ở đầu hàng (đang chọn khi chưa lọc), thay vai trò của liên kết "Clear filter"; cần khóa i18n mới và sửa test `tag-clear`
- X. Other (please specify)

[Answer]: A

## Q4. [Thiết kế] Nút "Thử lại" ở trang lỗi vận hành và liên kết ở trang 503

- A. Chỉ restyle theo ngôn ngữ thị giác mới (mã 404/503 lớn bằng chữ monospace màu nhấn, tiêu đề, mô tả, hành động là nút `.button` chính và phụ), không thêm hành vi mới: ca lỗi vận hành vẫn không có nút "Thử lại"; ca 404 giữ hai liên kết hiện có (Về trang chủ, Xem dự án)
- B. Như A, và ca lỗi vận hành (`[locale]/error.tsx`) thêm nút "Thử lại" gọi `reset()` của Next kèm liên kết "Về trang chủ", dùng khóa i18n mới `error.retry` ở EN và VI
- X. Other (please specify)

[Answer]: A

## Q5. [Thiết kế] Bố cục đầu trang CV

- A. Thêm một phần tử bọc đầu trang chứa h1, tên đầy đủ và `CvAction`: từ 640 px h1 và tên nằm bên trái, nút Tải CV PDF nằm bên phải cùng hàng; dưới 640 px xếp dọc, nút đầy chiều ngang; các mục Summary, Experience, Education, Skills giữ thứ tự DOM hiện có, Experience và Education dùng `.timeline` của U2, Skills là chip
- B. Không thêm phần tử bọc, xếp dọc ở mọi kích cỡ (h1, tên, nút, rồi các mục)
- X. Other (please specify)

[Answer]: A

## Q6. [Thiết kế] Blur-fade (`.reveal`) ở các trang của U3

- A. Gắn `reveal` vào mỗi `<section>` cấp h2 của trang CV (kể cả Summary) và vào thẻ dự án ở danh sách (đã mặc định từ U2); các mục Markdown của chi tiết dự án, trang Chính sách riêng tư và trang lỗi không có hiệu ứng, vì đó là trang đọc dài và ca lỗi cần hiện ngay
- B. Chỉ thẻ dự án ở danh sách có hiệu ứng; CV, chi tiết dự án, Chính sách riêng tư và trang lỗi không có
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
