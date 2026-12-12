# Unit Story Map – Portfolio cá nhân

Đầu vào: `unit-of-work.md` và `unit-of-work-dependency.md` (cùng thư mục), `stories.md` (US1.1–US4.10), `mockups.md`, `interaction-spec.md`, `components.md`. Mỗi hàng ứng với một story. Cột Units ghi mọi Unit cài đặt một phần của story; Unit đầu tiên là Unit chính. Story mà không Unit nào xây vì được xử lý ngoài Construction ghi `none` và có hàng `Deferred` trong `traceability.json`.

## Bản đồ story → Unit

| Story | Units | Directory |
|---|---|---|
| US1.1 | U3 | u3-public-site |
| US1.2 | U3 | u3-public-site |
| US1.3 | U3 | u3-public-site |
| US1.4 | U3; U1 | u3-public-site; u1-skeleton |
| US1.5 | U3 | u3-public-site |
| US1.6 | U3; U2 | u3-public-site; u2-content-api |
| US1.7 | U3 | u3-public-site |
| US1.8 | U7 | u7-blog |
| US1.9 | U3 | u3-public-site |
| US1.10 | U3; U1 | u3-public-site; u1-skeleton |
| US1.11 | U8 | u8-contact |
| US1.12 | U8 | u8-contact |
| US1.13 | U3; U6 | u3-public-site; u6-admin-content |
| US1.14 | U3; U7 | u3-public-site; u7-blog |
| US1.15 | U3 | u3-public-site |
| US1.16 | none | none |
| US1.17 | U3 | u3-public-site |
| US2.1 | U9 | u9-analytics |
| US2.2 | U9; U3 | u9-analytics; u3-public-site |
| US3.1 | U4 | u4-auth-admin-shell |
| US3.2 | U4 | u4-auth-admin-shell |
| US3.3 | U4 | u4-auth-admin-shell |
| US3.4 | U4 | u4-auth-admin-shell |
| US3.5 | U6; U7 | u6-admin-content; u7-blog |
| US3.6 | U4 | u4-auth-admin-shell |
| US3.7 | U6 | u6-admin-content |
| US3.8 | U6 | u6-admin-content |
| US3.9 | U7 | u7-blog |
| US3.10 | U6; U7 | u6-admin-content; u7-blog |
| US3.11 | U6; U7 | u6-admin-content; u7-blog |
| US3.12 | U6; U3; U7 | u6-admin-content; u3-public-site; u7-blog |
| US3.13 | U2; U7 | u2-content-api; u7-blog |
| US3.14 | U7 | u7-blog |
| US3.15 | U5 | u5-media |
| US3.16 | U5 | u5-media |
| US3.17 | U8 | u8-contact |
| US3.18 | U8 | u8-contact |
| US3.19 | U9 | u9-analytics |
| US3.20 | U10 | u10-launch-readiness |
| US4.1 | none | none |
| US4.2 | none | none |
| US4.3 | none | none |
| US4.4 | none | none |
| US4.5 | U1 | u1-skeleton |
| US4.6 | U10 | u10-launch-readiness |
| US4.7 | none | none |
| US4.8 | U1 | u1-skeleton |
| US4.9 | U1 | u1-skeleton |
| US4.10 | U1; U3 | u1-skeleton; u3-public-site |

## Story không Unit nào xây

Những story này xử lý ngoài Construction; mỗi cái ghi nơi xử lý. Chúng là hàng `Deferred` trong `traceability.json`.

| Story | Lý do và nơi xử lý |
|---|---|
| US1.16 | Quy tắc Cloudflare ở biên là cấu hình hạ tầng; xử lý ở Infrastructure Design và Operation |
| US4.1 | Backup hằng ngày là tác vụ hạ tầng (ADR-010, ADR-011); xử lý ở Infrastructure Design và Operation |
| US4.2 | `backup-check.yml` là workflow CI; xử lý ở CI Pipeline và Operation |
| US4.3 | Tài liệu khôi phục là deliverable vận hành; xử lý ở Infrastructure Design và Operation |
| US4.4 | `deploy.yml` và `rollback.yml` là workflow CI/CD; xử lý ở Deployment Pipeline và Operation |
| US4.7 | Giám sát uptime bên ngoài VPS; xử lý ở Observability Setup và Operation |

## Màn hình, điều khiển và lệnh của mockup theo Unit

| Màn hình, điều khiển hoặc lệnh | Unit |
|---|---|
| P1 Trang chủ, P2 Danh sách dự án, P3 Chi tiết dự án, P6 CV, P8 Chính sách riêng tư, P9 Chưa có bản ngôn ngữ và 404 | U3 |
| P4 Danh sách blog, P5 Chi tiết bài | U7 |
| P7 Liên hệ và `ContactForm` | U8 |
| `HeaderControls` (`[EN|VI]`, sáng/tối), `CvDownloadButton`, menu ngăn trên màn hình nhỏ | U3 |
| A0 Vào admin và đăng nhập, khung AdminApp, `ConfirmDeleteDialog`, thông báo | U4 |
| A1 Danh sách Dự án, Kinh nghiệm, Kỹ năng; A2 Trình sửa Dự án và trang chính sách; `BilingualEditor`, `SortableList` | U6 |
| A1 Danh sách Blog; A2 Trình sửa bài viết | U7 |
| A3 Media, `MediaUploader` | U5 |
| A4 Tin nhắn | U8 |
| A5 Dashboard | U9 |
| A6 Kiểm tra ra mắt | U10 |
| Lệnh seed tài khoản admin, lệnh đặt lại 2FA trên VPS | U4 |
| Lệnh chạy migrator (migration bundle) | U1 |

## Hàng bao nhiều Unit (cắt ngang)

- US1.4, US1.10, US4.10: U1 cung cấp nền chung (design token, khung giới hạn tần suất, header cấu hình), U3 áp lên trang public.
- US3.12: nội dung đổi hiện trong ≤ 10 giây cần phần ghi ở U6 (và U7 cho blog) cộng làm mới ở U3.
- US2.2: U3 phát sự kiện tải CV, U9 ghi CvDownload.
- US1.13: U3 dựng trang, U6 cho sửa trong admin ([Q2]).

## Thứ tự cài đặt trong từng Unit

Gợi ý về thứ tự các bước bên trong mỗi Unit, không phải thứ tự giữa các Unit; theo team-practices, mỗi tầng được cài đặt rồi test ngay trước khi sang tầng kế tiếp.

- Backend: Domain, Application, rồi API, mỗi tầng kèm test.
- UI: logic, rồi component, rồi trang, mỗi bước kèm test.
- Cuối Unit: kiểm thử E2E, a11y và Lighthouse khi Unit có màn hình public.

## Xác minh phủ

- Mọi story trong `stories.md` (49) có đúng một hàng ở bảng đầu; 43 story có Unit, 6 story là `none` (xem bảng "Story không Unit nào xây").
- Mọi Unit từ U1 đến U10 có ít nhất một hàng: U1 (US4.5, US4.8, US4.9, US4.10, và hàng chung), U2 (US1.6, US3.13), U3, U4, U5, U6, U7, U8, U9, U10.

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

- Xem OQ-UG1 đến OQ-UG3 trong `unit-of-work.md`.

## Sources

- `inception/user-stories/stories.md`
- `inception/units-generation/unit-of-work.md`
- `inception/units-generation/unit-of-work-dependency.md`
- `inception/refined-mockups/mockups.md`
- `inception/refined-mockups/interaction-spec.md`
- `inception/domain-design/components.md`
