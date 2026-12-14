# Personas – U6 Admin Content

## Sources

- [Q1] Hai persona: chủ site và khách truy cập.
- `inception/requirements-analysis/requirements.md` (Intent analysis: chủ site là quản trị viên duy nhất)
- `ideation/intent-capture/stakeholder-map.md`

## Xếp hạng ưu tiên

| Hạng | Persona | Vai trò trong U6 |
|---|---|---|
| 1 | Chủ site | Người vận hành duy nhất: tạo, sửa, xuất bản, xóa nội dung trong admin |
| 2 | Khách truy cập | Người nhìn thấy kết quả trên site công khai (vi/en) |

Hai persona không phụ thuộc nhau: mọi story của chủ site tự kiểm thử được trong admin; story của khách truy cập kiểm thử trên site công khai sau một thao tác lưu có sẵn.

## Chủ site

- **Vai trò**: người sở hữu portfolio, đồng thời là lập trình viên backend cấp cao; duy nhất có quyền quản trị (không có biên tập viên khác).
- **Mục tiêu**:
  - Tự tạo và sửa nội dung song ngữ (vi/en) cho Hồ sơ, Kinh nghiệm, Kỹ năng, Dự án và trang chính sách mà không cần sửa mã hay chạy lệnh.
  - Chắc chắn không mất chữ đã soạn và không bị bản cũ ghi đè bản mới.
  - Nội dung đã xuất bản hiện trên site trong tối đa 10 giây.
- **Nỗi đau**:
  - Hiện chưa có đường ghi nội dung nào trong admin, nội dung chỉ tạo được bằng dữ liệu mồi.
  - Hai tab hoặc hai thiết bị cùng sửa dễ ghi đè nhau; phiên hết hạn giữa chừng làm mất chữ đang soạn.
  - Xóa nhầm ảnh đang dùng làm hỏng trang công khai.
- **Bối cảnh**: làm một mình, dùng máy tính cá nhân qua Cloudflare Access, ngôn ngữ giao diện admin tự chọn (mặc định tiếng Anh), thường sửa theo từng đợt ngắn.

## Khách truy cập

- **Vai trò**: nhà tuyển dụng, đồng nghiệp hoặc khách đọc site công khai bằng tiếng Việt hoặc tiếng Anh; không đăng nhập.
- **Mục tiêu**:
  - Đọc nội dung mới nhất, đầy đủ và đúng ngôn ngữ đang chọn.
  - Không bao giờ thấy nội dung nháp hoặc lỗi 404 khi bản ngôn ngữ kia chưa có.
- **Nỗi đau**: gặp trang trống, nội dung cũ hoặc lỗi khi nội dung chưa có bản ngôn ngữ mình chọn.
- **Bối cảnh**: truy cập bằng nhiều thiết bị, không có tài khoản, không cần biết cách chủ site soạn nội dung.

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

None.
