# Functional Spec – u6-admin-content

Đầu vào: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md` (US1.1 đến US12.4), `requirements.md`, `components.md`, `contract-summary.md`, `entities.md` và `rules.md` (cùng thư mục). Tài liệu này là nguồn sự thật về luồng và trạng thái; hình ER và bảng quy tắc ở cuối là bản dẫn xuất từ `entities.md` và `rules.md`.

## Luồng 1 – Tạo và sửa Dự án (US1.1, US1.2, US1.3, US1.4, US7.1; BR1.x, BR9.x, BR14.1–BR14.3)

1. Kiểm tra quản trị (BR14.3) và kích thước thân yêu cầu ≤ 1 MiB (BR14.1); không đạt thì dừng.
2. Tạo mới: nhận slug do chủ site gõ hoặc slug tự sinh từ tiêu đề (BR1.5); sửa: nhận `If-Match` là version đã đọc (BR9.1).
3. Kiểm tra giới hạn từng trường và từng ngôn ngữ (BR1.2, BR14.2).
4. Kiểm tra Markdown của nội dung từng ngôn ngữ: thành phần lạ, khối không đóng, ảnh ngoài thư viện (BR4.5 đến BR4.7); có lỗi thì từ chối kèm vị trí.
5. Kiểm tra slug: sửa chỉ khi chưa từng xuất bản (BR1.4); duy nhất kể cả thùng rác (BR1.6).
6. Trong một giao dịch: ghi Dự án, tăng version đúng một khi sửa, giữ nguyên các trường U6 không sửa, tính tập ảnh dùng và đăng ký lại (BR10.1, BR10.2).
7. Sau giao dịch gửi tín hiệu làm mới (BR12.1); lỗi làm mới không ảnh hưởng kết quả lưu (BR12.2).

Các lỗi trả về: 413 `request_too_large`, 422 `validation_failed` (với `errors[]` mang `code` như `too_long`, `missing_field`, `external_image`, `media_not_found`), 409 `slug_taken`, 409 `version_conflict`, 409 `project_deleted`. Lưu một ngôn ngữ đang Published phải còn thỏa điều kiện xuất bản (BR2.7). Mọi thao tác trạng thái (xuất bản, gỡ, xóa mềm, khôi phục, đổi thứ tự) không kiểm tra lại độ dài (BR1.2).

## Luồng 2 – Xuất bản và gỡ xuất bản theo ngôn ngữ (US1.5, US1.6, US1.7, US6.2; BR2.x)

1. Chủ site mở hộp Xuất bản, chọn vi, en hoặc cả hai; hộp hiện kết quả kiểm tra từng ngôn ngữ (đủ, hoặc thiếu trường nào) trước khi gửi (BR2.1).
2. Máy chủ kiểm tra lại điều kiện từng ngôn ngữ đã chọn với trường bỏ khoảng trắng; thiếu thì từ chối cả thao tác và liệt kê trường thiếu.
3. Đủ thì đặt ngôn ngữ đó Published; lần đầu của ngôn ngữ ghi thời điểm xuất bản lần đầu (BR2.2); tăng version.
4. Nếu chỉ một ngôn ngữ có mặt sau thao tác, trả kèm cảnh báo ngôn ngữ còn lại chưa có.
5. Gỡ xuất bản đưa ngôn ngữ về Draft, giữ slug đã khóa và thời điểm xuất bản lần đầu (BR2.3, BR1.4).
6. Cùng giao dịch ghi kép trạng thái chung cũ (BR2.8); thao tác lặp (xuất bản ngôn ngữ đã Published, gỡ ngôn ngữ đang Draft) không đổi gì và không tăng version (BR9.5).
7. Cả hai thao tác gửi tín hiệu làm mới; trang công khai cập nhật trong tối đa 10 giây (BR12.1).

Trang chính sách dùng cùng luồng, không có tóm tắt (BR8.2).

## Luồng 3 – Thùng rác (US1.8, US1.9, US7.3; BR3.x, BR9.5)

1. Xóa mềm: kiểm tra `If-Match`; Dự án ở thùng rác thì từ chối `project_deleted`; thành công thì đặt thời điểm xóa, giữ slug và chỗ dùng ảnh, tăng version.
2. Danh sách Thùng rác lọc `state=trash` (BR3.3).
3. Khôi phục: kiểm tra `If-Match`; Dự án không ở thùng rác thì `project_not_deleted`; thành công thì xóa thời điểm xóa, giữ trạng thái xuất bản như cũ, tăng version.
4. Xóa hẳn: chỉ cho Dự án ở thùng rác; hộp thoại xác nhận nói rõ không hoàn tác (BR3.4); kiểm tra `If-Match` trước trạng thái; trong một giao dịch xóa Dự án và hủy mọi chỗ dùng ảnh của nó.

## Luồng 4 – Soạn Markdown, xem trước và chèn ảnh (US2.1, US2.2, US2.3; BR4.x)

1. Trình soạn gửi nội dung của một ngôn ngữ tới endpoint xem trước; luôn nhận 200 kèm `html` đã làm sạch và `errors[]` (BR4.5).
2. Máy chủ phân tích bằng cùng danh sách cho phép với PublicSite (BR4.1), loại phần tử và giao thức không thuộc danh sách (BR4.3), đánh dấu thành phần lạ ở dòng và cột (BR4.4, BR4.5).
3. Ảnh chèn từ hộp chọn chỉ liệt kê ảnh của thư viện; đường dẫn ngoài thư viện không chèn được và bị đánh dấu lỗi (BR4.7, BR4.8).
4. Khi lưu, cùng bộ kiểm tra chạy lại ở máy chủ và từ chối lưu nếu còn lỗi (BR4.6).
5. PublicSite dựng cùng nội dung bằng bộ dựng của Next.js đọc cùng tệp danh sách; thư mục mẫu chung chứng minh hai bên khớp (BR4.1).

## Luồng 5 – Hồ sơ, Kinh nghiệm, Kỹ năng (US3.1, US4.x, US5.x; BR5.x, BR6.x, BR7.x)

1. Hồ sơ: chỉ mở và sửa; lưu cần họ tên cả hai ngôn ngữ (BR5.2), liên kết hợp lệ (BR5.5), ảnh đại diện đăng ký role avatar (BR5.4); lưu xong hiện ngay trên site (BR5.3).
2. Kinh nghiệm và Kỹ năng: hộp thoại tạo và sửa; điều kiện lưu BR6.1 và BR7.1; mục tạo mới đặt cuối danh sách; lưu xong hiện ngay, không có nháp.
3. Xóa hẳn Kinh nghiệm hoặc Kỹ năng: hộp xác nhận, kiểm tra `If-Match`, xóa, bản giữ ở trình duyệt của mục đó bị xóa (BR6.3, BR7.2).
4. Đổi thứ tự Kinh nghiệm: giao diện gửi danh sách đủ mọi mục kèm version từng mục (BR6.4); version cũ thì từ chối, danh sách tải lại và hiện thông báo; kéo thả và thao tác bàn phím cho cùng kết quả. Kỹ năng không có thao tác đổi thứ tự trong U6.

## Luồng 6 – Trang chính sách (US6.1, US6.2; BR8.x)

1. Danh sách chỉ có các trang có sẵn, mỗi dòng chỉ có Sửa (BR8.1).
2. Sửa tiêu đề và nội dung, giữ slug (BR8.2); ảnh chèn đăng ký loại sitepage, role body theo `SitePage.id` (BR10.1).
3. Xuất bản và gỡ xuất bản theo từng ngôn ngữ như Luồng 2.

## Luồng 7 – Khóa phiên bản và xung đột (US7.1, US7.2, US7.3, US9.2; BR9.x, BR11.4)

1. Mọi ghi trên bản đã có gửi `If-Match` với version đã đọc; bản tạo mới không có.
2. Version khớp thì ghi và tăng một; không khớp thì 409 `version_conflict` kèm bản hiện tại, dữ liệu không đổi (BR9.1).
3. Trình sửa giữ chữ đang soạn, hiện bản đang soạn cạnh bản mới, thông báo cho trình đọc màn hình; chủ site chọn Tải bản mới (xác nhận mất chữ) hoặc Sao chép chữ đang soạn (BR9.3, BR9.4).
4. Khôi phục bản giữ ở trình duyệt mà version đã đổi cũng đi vào luồng này (BR11.4).

## Luồng 8 – Chỗ dùng ảnh và ảnh bìa hai đường (US8.1, US8.2, US8.3; BR10.x)

1. Khi lưu, tập ảnh dùng được tính từ: ảnh bìa (role cover), ảnh chèn trong nội dung mọi ngôn ngữ (role body), ảnh đại diện (role avatar).
2. So với các dòng đang có của nội dung đó, thêm dòng mới và xóa dòng không còn, cùng giao dịch với việc lưu nội dung (BR10.1, BR10.2).
3. Đường ghi ảnh bìa của thư viện ảnh (U5) và đường ghi form Dự án cùng khóa Dự án trước rồi mới đăng ký ảnh, nên không bế tắc; cả hai để `coverMediaId` khớp dòng role cover (BR10.3).
4. Xóa ảnh khỏi thư viện bị chặn khi còn bất kỳ dòng nào, kể cả của Dự án trong thùng rác (BR10.4).

## Luồng 9 – Bản giữ ở trình duyệt (US9.1, US9.2; BR11.x)

1. Khi phiên hết hạn (lưu trả 401) hoặc đóng tab với chữ chưa lưu, chữ nội dung và version đã đọc được ghi vào bộ nhớ trình duyệt theo từng nội dung (BR11.1, BR11.3).
2. Mở lại nội dung sau khi đăng nhập thì hiện banner khôi phục; khôi phục đưa chữ vào trình sửa và chỉ lưu khi bấm lưu (BR11.1).
3. Bản giữ bị xóa khi lưu thành công, quá 7 ngày, hoặc nội dung bị xóa hẳn (BR11.2).

## Luồng 10 – Khách truy cập (US10.x; BR2.4, BR2.6, BR12.x)

1. Sau mỗi ghi thành công, tín hiệu làm mới gắn thẻ theo bảng của hợp đồng làm hết hạn bộ nhớ đệm của trang tương ứng (BR12.1).
2. Tải lại thất bại sau 3 lần thì ghi cảnh báo, không báo ở admin (BR12.2).
3. Trang, danh sách, RSS và sitemap chỉ có nội dung đã xuất bản ở đúng ngôn ngữ; nội dung nháp và thùng rác không bao giờ xuất hiện (BR2.6).
4. Ngôn ngữ chưa có thì site hiện thông báo kèm liên kết sang ngôn ngữ đang có, giữ nguyên slug (BR2.4, BR2.5).

## Trạng thái xuất bản của một ngôn ngữ

```yaml
state-machine:
  name: PublicationLanguage
  applies-to: Project, SitePage (mỗi ngôn ngữ vi và en có một máy trạng thái riêng)
  states: [Draft, Published]
  initial: Draft
  transitions:
    - { from: Draft, to: Published, event: publish, guard: "BR2.1: tiêu đề, tóm tắt (chỉ Dự án) và nội dung của ngôn ngữ đó không trống", effect: "ghi thời điểm xuất bản lần đầu nếu chưa có (BR2.2); khóa slug (BR1.4); tăng version" }
    - { from: Published, to: Draft, event: unpublish, guard: "-", effect: "giữ slug đã khóa và thời điểm xuất bản lần đầu (BR2.3); tăng version" }
  notes:
    - Trạng thái chung cũ (Draft, Scheduled, Published) chỉ phục vụ lịch xuất bản của U7; U6 không ghi nó.
    - Xóa mềm không đổi giá trị này; ẩn khỏi site do thời điểm xóa (BR3.1, BR2.6).
```

## Trạng thái của một Dự án

```yaml
state-machine:
  name: ProjectLifecycle
  states: [Active, Trashed]
  initial: Active
  transitions:
    - { from: Active, to: Trashed, event: soft-delete, guard: "If-Match khớp", effect: "đặt deletedAt; giữ slug và chỗ dùng ảnh; tăng version" }
    - { from: Trashed, to: Active, event: restore, guard: "If-Match khớp", effect: "xóa deletedAt; giữ trạng thái xuất bản từng ngôn ngữ; tăng version" }
    - { from: Trashed, to: Removed, event: permanent-delete, guard: "If-Match khớp", effect: "xóa Dự án, giải phóng slug, hủy mọi chỗ dùng ảnh trong cùng giao dịch" }
  terminal: [Removed]
  errors:
    - { event: any-write-on-Trashed, error: project_deleted, exception: "gỡ ảnh bìa của U5 vẫn được phép (BR3.1)" }
    - { event: restore-or-permanent-delete-on-Active, error: project_not_deleted }
```

## Hình ER (dẫn xuất từ entities.md)

```mermaid
erDiagram
  Profile ||--o{ ProfileLink : has
  Profile }o--o| MediaAsset : avatar
  Project }o--o| MediaAsset : cover
  Project }o--o{ MediaAsset : body_images
  SitePage }o--o{ MediaAsset : body_images
  MediaUsage }o--|| MediaAsset : uses
  Experience
  Skill
```

Văn bản thay thế: Hồ sơ có nhiều liên kết và có thể có một ảnh đại diện; Dự án có tối đa một ảnh bìa và nhiều ảnh trong nội dung; trang chính sách có nhiều ảnh trong nội dung; mỗi chỗ dùng ảnh (`MediaUsage`) trỏ về một ảnh; Kinh nghiệm và Kỹ năng không dùng ảnh.

## Bảng quy tắc (dẫn xuất từ rules.md)

| Nhóm | Luồng | Quy tắc chính |
|---|---|---|
| BR1 | 1 | Tạo nháp, giới hạn trường, slug tự sinh, khóa slug, trùng slug |
| BR2 | 2, 10 | Xuất bản theo ngôn ngữ, cảnh báo thiếu ngôn ngữ, nháp không lộ |
| BR3 | 3 | Xóa mềm, khôi phục, xóa hẳn |
| BR4 | 4 | Danh sách chung, làm sạch, ba thành phần, ảnh từ thư viện |
| BR5, BR6, BR7, BR8 | 5, 6 | Hồ sơ, Kinh nghiệm, Kỹ năng, trang chính sách |
| BR9 | 7 | Khóa phiên bản, xung đột |
| BR10 | 8 | Chỗ dùng ảnh theo role, ảnh bìa hai đường |
| BR11 | 9 | Bản giữ ở trình duyệt |
| BR12 | 10 | Làm mới site trong 10 giây |
| BR13 | 1, 5 | Danh sách, thông báo theo ngôn ngữ admin |
| BR14 | tất cả | Giới hạn, quyền, log, trợ năng, migration cộng thêm |

## Sources

- `inception/user-stories/stories.md` (US1.1 đến US12.4)
- `inception/domain-design/components.md` (U6-ADR-001 đến U6-ADR-005)
- `inception/contract-design/contract-summary.md`
- `functional-design-questions.md` ([Q1] đến [Q6]) và `entities.md`, `rules.md` cùng thư mục

## Assumptions & Open Questions

None.
