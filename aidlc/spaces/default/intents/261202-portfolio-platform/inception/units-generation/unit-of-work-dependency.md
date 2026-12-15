# Unit Dependencies – Portfolio cá nhân

Đầu vào: `unit-of-work.md` (cùng thư mục), `components.md` và `decisions.md` (Domain Design), `requirements.md`, `stories.md`. Tài liệu này chỉ mô tả cấu trúc phụ thuộc; nó không chọn thứ tự xây và không xác định đường găng, việc đó thuộc Delivery Planning.

## Đồ thị phụ thuộc

Một Unit phụ thuộc vào mọi Unit mà mã hoặc test của nó cần để build và chạy.

- U1 không phụ thuộc Unit nào.
- U2 phụ thuộc U1.
- U3 và U4 phụ thuộc U2.
- U5 phụ thuộc U2 và U4 (cần chính sách `RequireAdmin`).
- U6 phụ thuộc U4 và U5.
- U7 phụ thuộc U3 và U6.
- U8 và U9 phụ thuộc U3 và U4.
- U10 phụ thuộc U6 và U7.
- U11 phụ thuộc U3, U5 và U6 (Public site đọc cài đặt, logo qua Media, màn hình trong khung admin).
- U12 phụ thuộc U6 và U11 (dữ liệu CV, màu và logo từ cài đặt).
- U13 phụ thuộc U4.
- U14 phụ thuộc U3 và U8 (trang chủ của Public site; Turnstile phía trình duyệt và máy chủ đã có ở U8).

```mermaid
flowchart TB
    U1["U1 u1-skeleton"] --> U2["U2 u2-content-api"]
    U2 --> U3["U3 u3-public-site"]
    U2 --> U4["U4 u4-auth-admin-shell"]
    U2 --> U5["U5 u5-media"]
    U4 --> U5
    U4 --> U6["U6 u6-admin-content"]
    U5 --> U6
    U3 --> U7["U7 u7-blog"]
    U6 --> U7
    U3 --> U8["U8 u8-contact"]
    U4 --> U8
    U3 --> U9["U9 u9-analytics"]
    U4 --> U9
    U6 --> U10["U10 u10-launch-readiness"]
    U7 --> U10
    U3 --> U11["U11 u11-site-branding"]
    U5 --> U11
    U6 --> U11
    U6 --> U12["U12 u12-cv-template"]
    U11 --> U12
    U4 --> U13["U13 u13-change-password"]
    U3 --> U14["U14 u14-home-bot-verify"]
    U8 --> U14
```

<!-- Text fallback: U1 dẫn tới U2; U2 dẫn tới U3, U4, U5; U4 dẫn tới U5, U6, U8, U9; U5 dẫn tới U6; U3 dẫn tới U7, U8, U9; U6 dẫn tới U7, U10; U7 dẫn tới U10; U3, U5, U6 dẫn tới U11; U6 và U11 dẫn tới U12; U4 dẫn tới U13; U3 và U8 dẫn tới U14. Đồ thị không có vòng. -->

## Khối cạnh máy đọc

```yaml
units:
  - name: u1-skeleton
    kind: service
    depends_on: []
  - name: u2-content-api
    kind: service
    depends_on: [u1-skeleton]
  - name: u3-public-site
    kind: ui
    depends_on: [u2-content-api]
  - name: u4-auth-admin-shell
    kind: service
    depends_on: [u2-content-api]
  - name: u5-media
    kind: service
    depends_on: [u2-content-api, u4-auth-admin-shell]
  - name: u6-admin-content
    kind: ui
    depends_on: [u4-auth-admin-shell, u5-media]
  - name: u7-blog
    kind: service
    depends_on: [u3-public-site, u6-admin-content]
  - name: u8-contact
    kind: service
    depends_on: [u3-public-site, u4-auth-admin-shell]
  - name: u9-analytics
    kind: service
    depends_on: [u3-public-site, u4-auth-admin-shell]
  - name: u10-launch-readiness
    kind: service
    depends_on: [u6-admin-content, u7-blog]
  - name: u11-site-branding
    kind: service
    depends_on: [u3-public-site, u5-media, u6-admin-content]
  - name: u12-cv-template
    kind: service
    depends_on: [u6-admin-content, u11-site-branding]
  - name: u13-change-password
    kind: service
    depends_on: [u4-auth-admin-shell]
  - name: u14-home-bot-verify
    kind: service
    depends_on: [u3-public-site, u8-contact]
```

## Điểm tích hợp giữa các Unit

| Từ | Tới | Cách tích hợp | Ghi chú |
|---|---|---|---|
| U3 | U2 | API đọc nội dung đã xuất bản (REST) | Hợp đồng do U2 sở hữu; client TypeScript sinh từ OpenAPI |
| U4 | U5, U6, U8, U9, U10 | Chính sách `RequireAdmin` trong API | Mọi endpoint quản trị dùng chung một cách kiểm tra phiên |
| U4 | U5, U6, U7, U8, U9, U10 | Khung AdminApp (điều hướng, hộp xác nhận xóa, thông báo) | Các Unit sau thêm màn hình vào khung |
| U5 | U6, U7 | Điểm đăng ký và hủy đăng ký ảnh đang dùng | Content gọi khi lưu |
| U3 | U9 | Sự kiện "đã tải CV" ra điểm mở rộng | U9 thêm bên nhận ghi CvDownload |
| U3 | U8 | Khung giới hạn tần suất và định dạng lỗi chuẩn của U1 | U8 áp lên form liên hệ |
| U6 | U7 | Trình sửa Markdown/MDX (`BilingualEditor`) | U7 dùng lại cho bài viết |
| U6, U7 | U10 | Đọc số lượng nội dung đã xuất bản và tình trạng CV, trang chính sách | U10 chỉ đọc qua Content |
| U1 | tất cả | Gói design token, khung kiểm thử, khung API, migrator | Nền tảng chung |

## Cơ hội phát triển song song

Những tập Unit không có phụ thuộc giữa chúng, nên có thể xây cùng lúc về mặt cấu trúc (team-practices: Construction chạy tuần tự từng Unit, nên đây chỉ là khả năng, không phải kế hoạch):

- U3 với U4, và U3 với U5 (sau U2); U4 và U5 không song song vì U5 phụ thuộc U4.
- U8 với U9 (sau U3 và U4).
- U7 với U8, U7 với U9, và U10 với U8, U9 (sau khi các phụ thuộc của từng Unit xong).

Có nhiều thứ tự topo hợp lệ; việc chọn thứ tự thuộc Delivery Planning.

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

- Thứ tự xây và ranh giới MVP thuộc Delivery Planning, không thuộc stage này.

## Sources

- `inception/units-generation/unit-of-work.md`
- `inception/domain-design/components.md`
- `inception/domain-design/decisions.md`
- `inception/requirements-analysis/requirements.md`
- `inception/user-stories/stories.md`
- `docs/ideation/scope-definition/intent-backlog.md`
