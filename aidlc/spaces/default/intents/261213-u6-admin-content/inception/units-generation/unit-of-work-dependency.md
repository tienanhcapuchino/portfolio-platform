# Unit of Work Dependency – U6 Admin Content

Đầu vào: `unit-of-work.md` (cùng thư mục), `inception/domain-design/components.md` và `decisions.md`, `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md` và [Q1] trong `units-generation-questions.md`.

## Đồ thị phụ thuộc

Intent này chỉ có một Unit nên đồ thị chỉ có một nút và không có cạnh.

```
u6-admin-content (không phụ thuộc Unit nào trong intent này)
```

Các Unit của chương trình gốc mà U6 cần đã hoàn thành và nằm ngoài đồ thị của intent này:

| Unit đã xong | Điều U6 dùng |
|---|---|
| U2 (nội dung) | Thực thể `Project` và API nội dung công khai; hợp đồng cache và đường làm mới có ký (contract C8) |
| U4 (đăng nhập, khung admin) | Chính sách `RequireAdmin`, khung admin, thành phần giao diện dùng chung |
| U5 (media) | Thư viện ảnh, đăng ký và hủy đăng ký chỗ dùng, chặn xóa ảnh đang dùng (ADR-009 của chương trình, ADR-001 của U5) |

## Điểm tích hợp

- API Content (mở rộng): ghi, xuất bản, xóa mềm, khôi phục, xóa hẳn, đổi thứ tự cho năm loại nội dung, có số phiên bản trên mọi lần ghi; endpoint xem trước Markdown.
- API Media (mở rộng): các loại chỗ dùng ảnh mới do Content đăng ký trong cùng giao dịch (U6-ADR-005); Media không gọi ngược Content.
- CacheRefresh gọi đường làm mới có ký của site web theo tag (contract C8 của chương trình); đây là phụ thuộc ngoài, không có cạnh gọi ngược (U6-ADR-002).
- Danh sách thành phần Markdown được phép dùng chung giữa Content (.NET) và PublicSite (Next.js) là dữ liệu, kèm kiểm thử bằng bộ mẫu chung (OQ-U6-6).
- Hợp đồng công khai của Dự án, Hồ sơ, Kinh nghiệm, Kỹ năng và trang chính sách: thay đổi tương thích ngược (trạng thái xuất bản theo ngôn ngữ, thông báo thiếu ngôn ngữ).
- Giao diện admin gọi API Content và API Media; web đọc nội dung đã xuất bản từ API nội dung công khai.

## Cơ hội làm song song

Không có: chỉ một Unit.

## Khung xương (walking skeleton)

Skeleton của chương trình đã xong ở U1; intent này không phải skeleton. Lát cắt chạy xuyên suốt đầu tiên bên trong U6 do Delivery Planning chốt.

## Edge block

```yaml
units:
  - name: u6-admin-content
    kind: service
    depends_on: []
```

## Assumptions & Open Questions

None.
