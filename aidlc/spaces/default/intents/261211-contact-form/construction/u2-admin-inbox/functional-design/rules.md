# Business Rules – u2-admin-inbox

Đầu vào: `requirements.md` (FR4, NFR1, NFR4), `stories.md` (US3.1–US3.4), `contract-summary.md` C2, `mockups.md` A4, `interaction-spec.md`, `functional-design-questions.md` Q1–Q3.

```yaml
rules:
  - { id: BR1.1, category: authorization, applies_to: "mọi thao tác inbox", trigger: "có yêu cầu", statement: "IF không có phiên admin hợp lệ THEN trả 401 (unauthenticated hoặc session_expired) và màn hình chuyển tới đăng nhập", violation: "401, không trả dữ liệu", source: [FR4.1, FR4.7] }
  - { id: BR1.2, category: authorization, applies_to: "đánh dấu và xóa", trigger: "yêu cầu ghi", statement: "IF thiếu header chống CSRF của nhóm admin hoặc Origin không phải origin admin THEN từ chối như các endpoint admin hiện có", violation: "bị từ chối, không đổi dữ liệu", source: [FR4.7] }
  - { id: BR1.3, category: constraint, applies_to: "yêu cầu inbox có body", trigger: "body vượt giới hạn 4 KB của nhóm admin", statement: "IF body vượt giới hạn THEN từ chối với 413 request_too_large", violation: "413", source: [FR4.7] }
  - { id: BR2.1, category: policy, applies_to: "danh sách", trigger: "đọc một trang", statement: "Sắp theo received_at giảm dần, cùng thời điểm thì theo id giảm dần; mỗi trang 20 tin; total là tổng số tin", violation: "không áp dụng", source: [FR4.2] }
  - { id: BR2.2, category: validation, applies_to: "tham số page", trigger: "đọc danh sách", statement: "IF page không phải số nguyên từ 1 THEN API trả 422 validation_failed; IF page vượt trang cuối THEN trả danh sách rỗng. Màn hình coi giá trị sai trong URL là trang 1, và khi total > 0 mà trang rỗng thì chuyển về trang cuối", violation: "422", source: [FR4.2] }
  - { id: BR2.3, category: calculation, applies_to: "excerpt", trigger: "tạo dòng danh sách", statement: "Gộp mọi chuỗi khoảng trắng (kể cả xuống dòng) thành một dấu cách rồi lấy tối đa 120 ký tự đầu, không cắt đôi một ký tự", violation: "không áp dụng", source: [FR4.2] }
  - { id: BR2.4, category: policy, applies_to: "dòng danh sách và chân màn", trigger: "hiển thị danh sách", statement: "Mỗi dòng hiện người gửi, trích nội dung, ngày nhận và dấu chưa đọc (kèm chữ cho trình đọc màn hình); không hiện email; chân màn ghi chú tin tự xóa sau 6 tháng", violation: "không áp dụng", source: [FR4.2] }
  - { id: BR3.1, category: policy, applies_to: "mở tin", trigger: "người dùng chọn tin hoặc mở URL của tin", statement: "Đọc chi tiết không tự đổi trạng thái; IF tin chưa đọc THEN màn hình gọi đánh dấu đã đọc sau khi tải được chi tiết", violation: "không áp dụng", source: [FR4.3] }
  - { id: BR3.2, category: constraint, applies_to: "đánh dấu đã đọc, chưa đọc", trigger: "yêu cầu đánh dấu", statement: "Đánh dấu đã đọc đặt read_at khi đang rỗng và giữ nguyên nếu đã có; đánh dấu chưa đọc xóa read_at; lặp lại vẫn thành công (204)", violation: "404 not_found nếu tin không tồn tại", source: [FR4.3] }
  - { id: BR3.3, category: policy, applies_to: "tin đang mở", trigger: "bấm Đánh dấu chưa đọc", statement: "Chi tiết vẫn mở và tin không bị tự đánh dấu đã đọc lại cho đến khi được chọn lại hoặc trang được tải lại", violation: "không áp dụng", source: [FR4.3] }
  - { id: BR4.1, category: policy, applies_to: "xóa tin", trigger: "bấm Xóa", statement: "Phải xác nhận trong hộp thoại nêu tên người gửi, focus mặc định ở Hủy; Hủy hoặc Esc không đổi gì", violation: "không xóa", source: [FR4.4] }
  - { id: BR4.2, category: constraint, applies_to: "xóa tin", trigger: "đã xác nhận", statement: "Xóa vật lý, không khôi phục; thành công trả 204, khung chi tiết về lời nhắc chọn tin; IF trang hiện tại thành rỗng và không phải trang 1 THEN lùi một trang", violation: "404 not_found nếu tin không tồn tại", source: [FR4.4, FR4.6] }
  - { id: BR5.1, category: policy, applies_to: "tin đã không còn", trigger: "mở, đánh dấu hoặc xóa trả not_found", statement: "Hiện thông báo Tin này không còn nữa, đóng khung chi tiết, tải lại danh sách và số chưa đọc; id sai định dạng trong URL xử lý giống vậy", violation: "không áp dụng", source: [FR4.6] }
  - { id: BR5.2, category: policy, applies_to: "lỗi tải, đánh dấu, xóa", trigger: "lỗi lưu trữ, mạng hoặc lỗi không nhận diện", statement: "Lỗi tải hiện thông báo và nút Thử lại tại chỗ; lỗi đánh dấu hoặc xóa hiện toast lỗi không tự ẩn, tin giữ trạng thái trước đó và người dùng thử lại được", violation: "API trả 503 storage_unavailable khi lỗi lưu trữ", source: [FR4.6] }
  - { id: BR5.3, category: policy, applies_to: "trạng thái màn hình", trigger: "không có tin, chưa chọn tin, đang tải", statement: "Hiện lần lượt Hộp thư trống, lời nhắc chọn tin, khung giữ chỗ", violation: "không áp dụng", source: [FR4.6] }
  - { id: BR6.1, category: constraint, applies_to: "tên, email, nội dung", trigger: "hiển thị", statement: "Luôn hiển thị như chữ thuần, giữ xuống dòng; không diễn giải HTML, không tạo liên kết tự động", violation: "không áp dụng", source: [FR4.5] }
  - { id: BR6.2, category: constraint, applies_to: "log của API", trigger: "phục vụ endpoint inbox", statement: "Không ghi tên, email, nội dung, hash IP, salt hay địa chỉ IP vào log; phản hồi không chứa hash IP hay salt", violation: "không áp dụng", source: [NFR1] }
  - { id: BR7.1, category: policy, applies_to: "huy hiệu chưa đọc", trigger: "mở trang admin, mở màn Tin nhắn, đổi trạng thái đọc, xóa, tin không còn", statement: "Tải lại số chưa đọc; không tự làm mới theo giờ; ẩn khi bằng 0, hiện 99+ khi trên 99; dưới 1024 px hiện cả trên nút mở sidebar; IF tải lỗi THEN giữ giá trị cũ (chưa có thì ẩn), không hiện toast", violation: "không áp dụng", source: [FR4.1] }
  - { id: BR7.2, category: policy, applies_to: "địa chỉ màn Tin nhắn", trigger: "chọn tin hoặc đổi trang", statement: "URL giữ số trang và tin đang mở; tải lại vẫn đúng chỗ; Back từ chi tiết quay về danh sách cùng trang; đổi trang thì bỏ chọn tin", violation: "không áp dụng", source: [FR4.2, FR4.3] }
  - { id: BR7.3, category: policy, applies_to: "bố cục và bàn phím", trigger: "hiển thị màn Tin nhắn", statement: "Từ 1024 px hai khung; dưới 1024 px hai bước (từ 360 px); thao tác trọn vẹn bằng bàn phím; sau khi đóng hộp thoại hoặc quay lại, focus về dòng cũ hoặc dòng kế; không có lỗi axe nghiêm trọng", violation: "không áp dụng", source: [NFR4, FR4.6] }
```

## Tóm tắt

| Nhóm | Nội dung |
|---|---|
| BR1 | Bảo vệ endpoint |
| BR2 | Danh sách và phân trang |
| BR3 | Đã đọc, chưa đọc |
| BR4 | Xóa |
| BR5 | Lỗi và trạng thái |
| BR6 | Hiển thị an toàn, riêng tư |
| BR7 | Huy hiệu, URL, bố cục |

## Assumptions & Open Questions

### Assumptions

- Cách cắt trích nội dung (BR2.3) và cách xử lý khi tải số chưa đọc bị lỗi (BR7.1) là đề xuất của bước thiết kế, không phải câu trả lời Q1–Q3.

### Open questions

None.
