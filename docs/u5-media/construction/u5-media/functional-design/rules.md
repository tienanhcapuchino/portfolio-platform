# Rules – u5-media

Đầu vào: `stories.md` (các AC7.x), `requirements.md` (FR7, FR7C, FR7A, NFR6, NFR13, NFR14), `components.md`, `contract-summary.md` và [Q1]–[Q2] trong `functional-design-questions.md`. Ngưỡng số cụ thể (giới hạn điểm ảnh khi giải mã) thuộc NFR Design.

```yaml
rules:
  - { id: BR1.1, category: validation, statement: "Loại ảnh xác định bằng nội dung file; chỉ chấp nhận JPEG, PNG, WebP, GIF. SVG, file không phải ảnh dù đổi đuôi bị từ chối, thông báo nêu tên file và lý do.", violation: "415 unsupported_media_type cho loại không được phép (kể cả SVG); 400 validation_failed cho thiếu file hoặc nội dung không phải ảnh (khớp C6)", source: "FR7.1, FR7.6" }
  - { id: BR1.2, category: validation, statement: "File lớn hơn 5 MB bị từ chối trước khi lưu; thông báo nêu tên file và giới hạn. File đúng 5 MB được chấp nhận.", violation: "413 file_too_large (file sau khi đọc vượt 5 MB) hoặc 413 request_too_large (thân yêu cầu vượt giới hạn body), khớp C6", source: "FR7.2, NFR14" }
  - { id: BR1.3, category: constraint, statement: "Ảnh có kích thước hoặc số điểm ảnh vượt giới hạn xử lý bị từ chối với lỗi rõ ràng; API không bị sập.", violation: "422 image_too_large_to_process", source: "NFR13" }
  - { id: BR1.4, category: calculation, statement: "Mỗi ảnh hợp lệ được chuyển sang WebP chất lượng khoảng 80, thu nhỏ để cạnh dài tối đa 2000 điểm ảnh (không phóng to ảnh nhỏ), xóa mọi thông tin ẩn EXIF. GIF động chuyển thành WebP tĩnh từ khung đầu tiên.", violation: "Lỗi xử lý thì từ chối ảnh, không lưu gì", source: "FR7.3, FR7.5, Q1, Q2" }
  - { id: BR1.5, category: policy, statement: "Chỉ tệp WebP đã xử lý được lưu và phục vụ; tệp gốc bị loại bỏ sau xử lý. Mỗi lần tải là một ảnh mới, không khử trùng lặp.", violation: "-", source: "FR7.3, FR7.4, ADR-004" }
  - { id: BR1.6, category: policy, statement: "Mỗi file xử lý độc lập qua một yêu cầu riêng; file lỗi không ảnh hưởng file hợp lệ, và lỗi được báo riêng từng file kèm tên và lý do.", violation: "-", source: "FR7.8" }
  - { id: BR1.7, category: authorization, statement: "Mọi endpoint tải, xóa, đặt và gỡ ảnh bìa, sửa alt chỉ dành cho quản trị đã đăng nhập; người khác bị từ chối và không có thay đổi nào.", violation: "401 unauthenticated hoặc session_expired; 403 forbidden", source: "NFR6" }
  - { id: BR1.8, category: policy, statement: "Khi tải lỗi mạng hoặc máy chủ, lưới ảnh giữ nguyên và giao diện có nút Thử lại cho file đó.", violation: "-", source: "FR7.9" }
  - { id: BR2.1, category: constraint, statement: "publicPath dẫn xuất từ id ảnh và không đổi sau khi tải lên, kể cả khi đặt, gỡ ảnh bìa hay deploy.", violation: "-", source: "FR7.4, FR7.7" }
  - { id: BR2.2, category: policy, statement: "Danh sách ảnh sắp mới nhất trước, mỗi ảnh có usageCount (từ U6 còn có `usages`, mỗi nơi dùng một lần, để liên kết tới nơi sửa), nút Sao chép URL, Đặt làm ảnh bìa dự án và Xóa; chi tiết nơi dùng lấy khi cần.", violation: "-", source: "FR7.9" }
  - { id: BR2.3, category: policy, statement: "Khi chưa có ảnh, màn hình Media hiện thông báo trống kèm nút Tải lên.", violation: "-", source: "FR7.9" }
  - { id: BR2.4, category: policy, statement: "Màn hình Media và mọi hộp thoại dùng được bằng bàn phím và trình đọc màn hình: role dialog có tên, khóa focus, Esc đóng, trả focus về nút gọi, hộp xác nhận đưa focus vào nút an toàn (Hủy) trước, nhóm chọn dự án dùng fieldset và legend, tiến độ và lỗi được thông báo, lỗi axe nghiêm trọng bằng 0.", violation: "-", source: "NFR16" }
  - { id: BR3.1, category: policy, statement: "Ảnh không được dùng chỉ xóa sau khi người dùng xác nhận; xóa bỏ ảnh khỏi lưới và khỏi kho lưu.", violation: "-", source: "FR7.11" }
  - { id: BR3.2, category: constraint, statement: "Ảnh đang được dùng không xóa được; thông báo liệt kê tên nội dung đang dùng và không có nút xác nhận xóa.", violation: "409 media_in_use kèm usages", source: "FR7.11" }
  - { id: BR3.3, category: constraint, statement: "Ảnh bìa của dự án xóa mềm vẫn tính là đang dùng và chặn xóa cho đến khi dự án bị xóa hẳn hoặc được gỡ ảnh bìa.", violation: "409 media_in_use", source: "FR7.12, ADR-003" }
  - { id: BR3.4, category: constraint, statement: "Xóa ảnh kiểm tra chỗ dùng và xóa bản ghi trong một giao dịch có khóa dòng; nếu ảnh vừa được dùng ở nơi khác thì từ chối và giao diện làm mới danh sách. Tệp trong kho chỉ bị xóa sau khi giao dịch thành công.", violation: "409 media_in_use hoặc 404 not_found", source: "ADR-002, FR7.11" }
  - { id: BR4.1, category: policy, statement: "Chủ site đặt ảnh làm ảnh bìa bằng cách chọn dự án chưa xóa mềm và xác nhận; việc đặt cập nhật Project.coverMediaId và MediaUsage trong một giao dịch, khóa dòng ảnh trước rồi dự án sau. Đặt lại đúng ảnh đang là ảnh bìa là thao tác không đổi và thành công, usageCount giữ nguyên.", violation: "409 project_deleted nếu dự án đã xóa mềm", source: "FR7C.1, ADR-001" }
  - { id: BR4.2, category: policy, statement: "Dự án đã có ảnh bìa thì hộp thoại ghi chú đặt mới sẽ thay thế; ảnh cũ trở về không dùng nếu không còn nơi nào khác dùng.", violation: "-", source: "FR7C.2" }
  - { id: BR4.3, category: policy, statement: "Sau khi đặt hoặc gỡ ảnh bìa thành công, trang public hiện kết quả mới trong không quá 10 giây; lỗi gọi làm mới không làm hỏng việc lưu.", violation: "-", source: "NFR2" }
  - { id: BR4.4, category: policy, statement: "Khi chưa có dự án nào, hộp thoại đặt ảnh bìa hiện 'Chưa có dự án để gắn ảnh bìa'.", violation: "-", source: "FR7C.1" }
  - { id: BR4.5, category: constraint, statement: "Nếu ảnh đã bị xóa khi xác nhận đặt ảnh bìa thì từ chối với thông báo rõ nêu ảnh không còn, và giao diện làm mới danh sách ảnh; nếu dự án không còn thì làm mới danh sách dự án.", violation: "404 not_found, thân problem có target = media hoặc project", source: "ADR-002" }
  - { id: BR5.1, category: policy, statement: "Chủ site gỡ ảnh bìa qua menu của ảnh 'Gỡ khỏi ảnh bìa dự án', chọn dự án cần gỡ và xác nhận; việc gỡ xóa Project.coverMediaId và MediaUsage trong một giao dịch.", violation: "-", source: "FR7C.3" }
  - { id: BR5.3, category: constraint, statement: "Gỡ ảnh bìa áp dụng cả cho dự án đã xóa mềm (tìm dự án kể cả đã xóa mềm); kết quả vẫn là Project.coverMediaId rỗng và MediaUsage bị xóa, không trả 404. Đây là cách duy nhất mở khóa xóa ảnh của dự án xóa mềm trước khi dự án bị xóa hẳn. Gỡ ảnh bìa tuân thủ cùng yêu cầu làm mới public ≤ 10 giây của BR4.3.", violation: "404 not_found chỉ khi dự án không tồn tại", source: "FR7.12, FR7C.3, ADR-003" }
  - { id: BR3.5, category: policy, statement: "Tệp mồ côi trong kho (xóa tệp lỗi sau khi bản ghi đã xóa, hoặc tiến trình dừng giữa lúc lưu tệp và ghi bản ghi) không làm thay đổi kết quả người dùng thấy: xóa vẫn thành công, lỗi xóa tệp được ghi log không chứa bí mật. Tệp mồ côi không có bản ghi nên không bao giờ được phục vụ. Cơ chế dọn nền định kỳ được quyết ở NFR Design.", violation: "-", source: "NFR13, ADR-002" }
  - { id: BR5.2, category: calculation, statement: "Sau khi gỡ, usageCount giảm tương ứng; ảnh không còn nơi dùng thì xóa được.", violation: "-", source: "FR7C.3, FR7.10" }
  - { id: BR6.1, category: policy, statement: "Thẻ dự án và trang chi tiết hiển thị ảnh bìa WebP qua publicPath, tỷ lệ 16:9, cắt giữa.", violation: "-", source: "FR7C.4" }
  - { id: BR6.2, category: policy, statement: "Dự án chưa có ảnh bìa dùng bố cục không ảnh, không chừa khoảng trống.", violation: "-", source: "FR7C.4" }
  - { id: BR6.3, category: policy, statement: "Alt của ảnh bìa lấy theo ngôn ngữ của trang; khi cả hai ngôn ngữ rỗng thì dùng tên dự án. Alt luôn là đối tượng song ngữ, rỗng khi chưa có.", violation: "-", source: "FR7C.5, FR7A.1" }
  - { id: BR6.4, category: policy, statement: "Ảnh bìa không tải được hiện nền trung tính và giữ chiều cao để bố cục không giật.", violation: "-", source: "FR7C.6" }
  - { id: BR7.1, category: validation, statement: "Có thể nhập alt tiếng Việt và tiếng Anh cho từng ảnh (tối đa 300 ký tự mỗi ngôn ngữ), được giữ sau khi tải lại và trang public dùng alt đúng ngôn ngữ. Phần này là Could và có thể cắt.", violation: "400 validation_failed", source: "FR7A.1" }
```

| Nhóm | Nội dung |
|---|---|
| BR1 | Tải và xử lý ảnh |
| BR2 | Màn hình Media |
| BR3 | Xóa ảnh |
| BR4 | Đặt ảnh bìa |
| BR5 | Gỡ ảnh bìa |
| BR6 | Hiển thị ở site |
| BR7 | Alt (Could) |

## Sources

- `inception/user-stories/stories.md`
- `inception/requirements-analysis/requirements.md`
- `inception/domain-design/components.md`
- `inception/contract-design/contract-summary.md`
- `functional-design-questions.md` ([Q1], [Q2])

## Assumptions & Open Questions

None.
