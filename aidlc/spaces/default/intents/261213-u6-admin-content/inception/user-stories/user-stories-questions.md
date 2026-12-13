# User Stories – Kế hoạch và câu hỏi (U6 `u6-admin-content`)

## Sources

- [desc] Initial description: "bắt đầu U6 u6-admin-content"
- [scope] Workflow-selected scope: `feature`.
- [memory:M1] `aidlc/spaces/default/memory/phases/inception.md#User Stories`: "User stories follow Given/When/Then (BDD) format for acceptance criteria"
- [memory:M2] `aidlc/spaces/default/memory/phases/inception.md#User Stories`: "Stories must be independently testable — avoid stories that only make sense in sequence"

Kế hoạch: stories dùng định dạng "As a / I want / so that", ID `US{nhóm}.{số}`, tiêu chí chấp nhận Given/When/Then với ID `AC{nhóm}.{số}.{số}`, kiểm tra theo INVEST, và độ ưu tiên MoSCoW (Must / Should / Could / Won't). Mọi yêu cầu FR/NFR của `requirements.md` phải được phủ bởi ít nhất một story. Các câu dưới đây chỉ hỏi những điểm bản yêu cầu chưa quyết.

## Q1. [Chủ sản phẩm] Persona
U6 có một người vận hành là chủ site. Khách truy cập chỉ nhìn thấy kết quả trên site công khai. Có đưa khách truy cập thành persona để viết story cho kết quả hiển thị (nội dung hiện hoặc biến mất, thông báo thiếu ngôn ngữ) không?

- A. Hai persona: chủ site và khách truy cập (story hiển thị công khai viết từ góc khách truy cập).
- B. Một persona: chủ site; kết quả hiển thị nằm trong tiêu chí chấp nhận của story của chủ site.
- C. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: A. Hai persona: chủ site và khách truy cập.

## Q2. [Chủ sản phẩm] Cách chia story
- A. Theo loại nội dung (Hồ sơ, Kinh nghiệm, Kỹ năng, Dự án, trang chính sách) cộng một nhóm xuyên suốt (lưu an toàn, ảnh, giữ bản nháp, làm mới site).
- B. Theo luồng công việc của chủ site (tạo, sửa, xuất bản, xóa, xử lý xung đột).
- C. Theo nhóm yêu cầu FR6A đến FR6H.
- D. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: A. Theo loại nội dung cộng nhóm xuyên suốt.

## Q3. [Chủ sản phẩm] Độ lớn của một story
- A. Nhỏ: mỗi story là một thao tác của một loại nội dung (ví dụ "tạo Dự án", "xóa Kỹ năng"); khoảng 25 đến 35 story.
- B. Vừa: mỗi loại nội dung gộp tạo, sửa, xóa vào vài story; khoảng 12 đến 18 story.
- C. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: A. Nhỏ, một thao tác của một loại nội dung.

## Q4. [Chủ sản phẩm] Độ ưu tiên MoSCoW
Phạm vi U6 đã chốt gồm cả năm loại nội dung. Story nào là Must?

- A. Tất cả story về năm loại nội dung, lưu an toàn (số phiên bản, xung đột), xuất bản và làm mới site là Must; kéo thả Kinh nghiệm và giữ bản nháp ở trình duyệt là Should.
- B. Mọi story đều là Must.
- C. Dự án, lưu an toàn và xuất bản là Must; Hồ sơ, Kinh nghiệm, Kỹ năng, trang chính sách là Should.
- D. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: B. Mọi story đều là Must.

## Q5. [Chủ sản phẩm] Yêu cầu phi chức năng trong story
Các yêu cầu giới hạn kích thước, bảo mật, trợ năng và bản nháp ở trình duyệt (NFR17 đến NFR20) viết ở đâu?

- A. Là tiêu chí chấp nhận trong các story liên quan (không có story riêng).
- B. Có thêm story kỹ thuật riêng cho từng nhóm yêu cầu phi chức năng.
- C. Not yet defined (chưa xác định).
- X. Other (please specify)

[Answer]: B. Story kỹ thuật riêng.

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
