# ADR-0044: Năm theme công khai theo prototype v7

- **Trạng thái:** Accepted
- **Ngày:** 24/12/2026
- **Người quyết định:** chủ dự án (đợt U15, "làm giống hệt prototype")
- **Thay một phần:** ADR-0040. **Sửa:** ADR-0023.

## Bối cảnh

Prototype v7 (`docs/public-site-redesign/v2/prototype.html`) có 5 bộ màu, mỗi bộ đủ sáng và tối, và là chuẩn đo của U15. Web trước đó ghi đè token `--pf-*` bằng một bộ xanh/trung tính riêng (`web-theme.css`, ADR-0023) và chỉ có 4 theme phụ (ADR-0040).

## Quyết định

1. Giữ nguyên tắc của ADR-0040: bộ màu cố định trong code, cơ sở dữ liệu chỉ lưu mã theme (`SiteSettings.PublicThemeId`).
2. `packages/design-tokens` định nghĩa 5 palette đủ 2 chế độ theo ánh xạ ở handoff 5.2; `workshop` là mặc định.
3. Web đọc thẳng token; không còn lớp ghi đè `web-theme.css`. Một tờ CSS riêng (`site-v7.css`) được sinh từ prototype bằng `scripts/build-proto-css.mjs`, `.night` đổi thành `html.dark`.
4. Khách không chọn được theme: **không có** ô "Theme colour" ở footer (chủ dự án duyệt). Footer ngắn hơn prototype 1 đến 60px là ngoại lệ đã duyệt và nằm trong spec parity. Theme đổi trong admin.

## Hệ quả

- Parity với prototype từng đo bằng `scripts/design-parity.ps1` (đã gỡ, xem [ADR-0046](0046-visual-snapshots.md)); đổi CSS prototype thì chạy lại generator rồi `prettier --write`.
- Admin dùng chung token nên màu admin theo theme đã chọn.
