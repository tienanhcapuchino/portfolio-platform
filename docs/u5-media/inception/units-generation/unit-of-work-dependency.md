# Unit of Work Dependency – U5 Media

Đầu vào: `unit-of-work.md` (cùng thư mục), `inception/domain-design/components.md` và `decisions.md`, `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md` và [Q1] trong `units-generation-questions.md`.

## Đồ thị phụ thuộc

Intent này chỉ có một Unit nên đồ thị chỉ có một nút và không có cạnh.

```
u5-media (không phụ thuộc Unit nào trong intent này)
```

Các Unit của chương trình gốc mà U5 cần đã hoàn thành và nằm ngoài đồ thị của intent này:

| Unit đã xong | Điều U5 dùng |
|---|---|
| U2 (nội dung) | Entity `Project` và cột `cover_media_id`; endpoint nội dung công khai |
| U4 (đăng nhập, khung admin) | Chính sách `RequireAdmin`, khung admin, thành phần giao diện dùng chung |

## Điểm tích hợp

- API Media (mới): tải, liệt kê, xóa ảnh; yêu cầu phiên quản trị.
- API Content (mở rộng): đặt và gỡ ảnh bìa của dự án, đăng ký và hủy đăng ký chỗ dùng với Media trong cùng giao dịch (ADR-001, ADR-002).
- Hợp đồng công khai `cover` của dự án: trả đường dẫn ảnh thay cho `null` (thay đổi tương thích ngược).
- Việc tạo hostname media và route Cloudflare Tunnel là bước Operation do chủ site làm khi deploy, không thuộc Code Generation; Code Generation chỉ chuẩn bị cấu hình và CSP `img-src`.
- Đường dẫn công khai của ảnh qua hostname media và Cloudflare Tunnel, phục vụ từ RustFS.
- Giao diện admin gọi API Media và API Content; web đọc ảnh bìa từ API nội dung.

## Cơ hội làm song song

Không có: chỉ một Unit.

## Khung xương (walking skeleton)

Skeleton của chương trình đã xong ở U1; intent này không phải skeleton. Lát cắt chạy xuyên suốt đầu tiên bên trong U5 do Delivery Planning chốt (rủi ro trước: tải một ảnh lên RustFS và mở được qua đường dẫn công khai).

## Edge block

```yaml
units:
  - name: u5-media
    kind: service
    depends_on: []
```

## Assumptions & Open Questions

None.
