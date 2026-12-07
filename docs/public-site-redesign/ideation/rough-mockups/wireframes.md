# Wireframes – Giao diện public site kiểu Magic UI

Wireframe độ trung thực thấp, dựa trên `intent-statement.md`, `scope-document.md`, `intent-backlog.md` và câu trả lời trong `rough-mockups-questions.md` (Q1–Q6). Chỉ vẽ các trang public hiện có; không thêm trang mới.

## Nguyên tắc chung (từ câu trả lời)

- Hero: ảnh chân dung tròn, tên lớn, tagline, nút Liên hệ và Tải CV, căn giữa (Q1). Ảnh lấy từ dữ liệu hồ sơ (Q2).
- Màu: nền trung tính trắng/đen và một màu nhấn duy nhất, nằm trong design token (Q3).
- Điều hướng: dock nổi ở cạnh dưới màn hình ở mọi kích cỡ, thay menu ngang (Q4).
- Thẻ dự án: ảnh bìa, tên, mô tả ngắn, tag, 3 số liệu (Q5).
- Hiệu ứng: blur-fade khi cuộn, dock nổi, nền trang trí; CSS nhẹ, tôn trọng `prefers-reduced-motion` (Scope Definition Q2/Q7).
- Truy cập: Lighthouse Accessibility ≥ 95, dùng được bằng bàn phím (Q6).

## Màn hình 1 – Trang chủ (EN `/`, VI `/vi`)

```text
+--------------------------------------------------+
|  [trang trí nền: lưới chấm / gradient nhẹ]       |
|                                                  |
|                    ( ảnh tròn )                  |
|                 NGUYỄN HỮU TIẾN ANH              |
|            Senior Software Developer             |
|        [ Liên hệ ]   [ Tải CV ]                  |
+--------------------------------------------------+
|  [ số liệu ]   [ số liệu ]   [ số liệu ]         |
+--------------------------------------------------+
|  Site này là hệ thống production                 |
|  [sơ đồ rút gọn]  [uptime]  [ Đọc case study ]   |
+--------------------------------------------------+
|  Dự án nổi bật                                   |
|  +------------+ +------------+ +------------+    |
|  | ảnh bìa    | | ảnh bìa    | | ảnh bìa    |    |
|  | tên, mô tả | | tên, mô tả | | tên, mô tả |    |
|  | tag tag    | | tag tag    | | tag tag    |    |
|  | s1 s2 s3   | | s1 s2 s3   | | s1 s2 s3   |    |
|  +------------+ +------------+ +------------+    |
|                       [ Xem tất cả dự án ]       |
+--------------------------------------------------+
|  Kinh nghiệm   o-- Công ty / vai trò / thời gian |
|                o-- Công ty / vai trò / thời gian |
+--------------------------------------------------+
|  Kỹ năng       [nhóm] [nhóm] [nhóm]              |
+--------------------------------------------------+
|  footer                                          |
|        +--------------------------------+        |
|        |  Home  Dự án  CV  ☼/☾  EN/VI   |  dock  |
|        +--------------------------------+        |
+--------------------------------------------------+
```

Ghi chú truy cập: h1 là tên, các khối là h2; landmark `main`, `nav` (dock), `footer`; điểm vào bàn phím là liên kết "bỏ qua tới nội dung" rồi tới nút Liên hệ.

Mobile (360 px): các khối xếp một cột, thẻ dự án một cột, dock thu gọn thành biểu tượng có nhãn.

## Màn hình 2 – Danh sách dự án

```text
+--------------------------------------------------+
|  Dự án                                           |
|  [ tag ] [ tag ] [ tag ]   (lọc theo tag)        |
|  +------------+ +------------+ +------------+    |
|  | ảnh bìa    | | ảnh bìa    | | ảnh bìa    |    |
|  | tên, mô tả | | tên, mô tả | | tên, mô tả |    |
|  | s1 s2 s3   | | s1 s2 s3   | | s1 s2 s3   |    |
|  +------------+ +------------+ +------------+    |
|        dock nổi ở cạnh dưới                      |
+--------------------------------------------------+
```

Ghi chú truy cập: h1 "Dự án"; landmark `main`, `nav`; điểm vào bàn phím là bộ lọc tag, trạng thái chọn thể hiện bằng chữ hoặc dấu tích.

## Màn hình 3 – Chi tiết dự án

```text
+--------------------------------------------------+
|  < Dự án                                         |
|  Tên dự án                                       |
|  [ số liệu 1 ] [ số liệu 2 ] [ số liệu 3 ]       |
|  tag tag tag                                     |
|  ---- nội dung case study (Markdown) ----        |
|  ...                                             |
|        dock nổi ở cạnh dưới                      |
+--------------------------------------------------+
```

Ghi chú truy cập: h1 tên dự án, h2/h3 trong nội dung; landmark `main`, `article`; điểm vào bàn phím là liên kết quay lại "Dự án".

## Màn hình 4 – CV

```text
+--------------------------------------------------+
|  CV                          [ Tải CV PDF ]      |
|  Kinh nghiệm / Học vấn / Kỹ năng                 |
|        dock nổi ở cạnh dưới                      |
+--------------------------------------------------+
```

Ghi chú truy cập: h1 "CV"; landmark `main`; điểm vào bàn phím là nút Tải CV PDF.

## Màn hình 5 – Chính sách riêng tư

```text
+--------------------------------------------------+
|  Chính sách riêng tư                             |
|  văn bản                                         |
|        dock nổi ở cạnh dưới                      |
+--------------------------------------------------+
```

Ghi chú truy cập: h1 "Chính sách riêng tư"; landmark `main`; điểm vào bàn phím là liên kết bỏ qua tới nội dung.

## Information architecture

- Trang chủ → Dự án (danh sách → chi tiết), CV, Chính sách riêng tư.
- Dock chứa: Trang chủ, Dự án, CV, nút sáng/tối, chuyển ngôn ngữ EN/VI.
- Chính sách riêng tư truy cập từ footer.

## Assumptions & Open Questions

- Dock chứa năm mục như trên; nhãn và biểu tượng cụ thể chốt ở Refined Mockups. [assumption]
- Chính sách riêng tư truy cập từ footer chứ không nằm trong dock. [assumption]
