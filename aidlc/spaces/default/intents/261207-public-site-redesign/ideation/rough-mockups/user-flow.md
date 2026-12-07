# User Flow – Giao diện public site kiểu Magic UI

Luồng người dùng chính cho recruiter và tech lead (đã chốt ở Intent Capture Q2), dựa trên các màn hình trong `wireframes.md`.

## Luồng chính (happy path)

```mermaid
flowchart TD
  A[Mở link kèm CV] --> B[Trang chủ]
  B --> C{Muốn gì?}
  C -->|Xem nhanh| D[Cuộn: số liệu, dự án nổi bật, timeline, kỹ năng]
  C -->|Tải CV| E[Nút Tải CV ở Hero hoặc trang CV]
  C -->|Đọc case study| F[Danh sách dự án]
  F --> G[Chi tiết dự án]
  D --> F
  E --> H[Liên hệ chủ site]
  G --> H
```

Text fallback: Mở link → Trang chủ → (Cuộn xem nhanh | Tải CV | Danh sách dự án → Chi tiết dự án) → Liên hệ.

## Luồng theo nhóm người xem

| Người xem | Mục tiêu | Đường đi |
|---|---|---|
| Recruiter / HR | Xem nhanh CV và tải CV | Trang chủ → nút Tải CV ở Hero, hoặc dock → CV |
| Tech lead / CTO | Đọc case study | Trang chủ → dự án nổi bật hoặc dock → Dự án → Chi tiết dự án |

## Luồng phụ

- Đổi ngôn ngữ EN/VI và sáng/tối bằng nút trong dock, ở bất kỳ trang nào.
- Chính sách riêng tư mở từ footer.

## Assumptions & Open Questions

- Điểm liên hệ cuối luồng là nút Liên hệ ở Hero và biểu mẫu liên hệ hiện có, không thêm trang mới. [assumption]
