# Unit of Work Dependency – U11 Site Branding

Đầu vào: `unit-of-work.md` (cùng thư mục), `inception/domain-design/components.md` và `decisions.md`, `inception/requirements-analysis/requirements.md`, `inception/refined-mockups/mockups.md` và [Q1]–[Q2] trong `units-generation-questions.md`.

## Đồ thị phụ thuộc

Intent này chỉ có một Unit nên đồ thị chỉ có một nút và không có cạnh.

```
u11-site-branding (không phụ thuộc Unit nào trong intent này)
```

Các Unit của chương trình gốc mà U11 cần đã hoàn thành và nằm ngoài đồ thị của intent này:

| Unit đã xong | Điều U11 dùng |
|---|---|
| U3 (Public site) | Layout, header, footer, gói token, cơ chế làm mới cache theo tag |
| U4 (đăng nhập, khung admin) | Chính sách `RequireAdmin`, khung admin, thanh bên, trang đăng nhập, thành phần giao diện dùng chung |
| U5 (media) | Thư viện ảnh, đăng ký và hủy đăng ký chỗ dùng, chặn xóa ảnh đang dùng (ADR-009 của chương trình) |
| U6 (nội dung) | CacheRefresh, hộp chọn ảnh, hộp xung đột phiên bản, cơ chế khóa phiên bản (ADR-006 của chương trình) |

## Điểm tích hợp

- API Branding (mới): đọc công khai không cần đăng nhập, ghi của admin kèm số phiên bản; Public site và trang đăng nhập Admin đọc, màn hình Cài đặt ghi.
- API Media (mở rộng): loại chỗ dùng `sitesettings` do Branding đăng ký trong cùng giao dịch với lần lưu; truy vấn kích thước ảnh theo mã; Media không gọi ngược Branding.
- CacheRefresh gọi đường làm mới có ký của site web theo tag (contract C8 của chương trình), thêm một tag của cài đặt; đây là phụ thuộc ngoài, không có cạnh gọi ngược.
- Gói token `packages/design-tokens`: năm theme dùng chung giữa Public site và Admin; mã theme là enum đồng bộ giữa hợp đồng OpenAPI và gói token.
- Giao diện admin gọi API Branding và API Media; web đọc giá trị giao diện từ API công khai của Branding.

## Cơ hội làm song song

Không có: chỉ một Unit.

## Khung xương (walking skeleton)

Skeleton của chương trình đã xong ở U1; intent này không phải skeleton. Lát cắt chạy xuyên suốt đầu tiên bên trong U11 do Delivery Planning chốt.

## Edge block

```yaml
units:
  - name: u11-site-branding
    kind: service
    depends_on: []
```

## Assumptions & Open Questions

None.
