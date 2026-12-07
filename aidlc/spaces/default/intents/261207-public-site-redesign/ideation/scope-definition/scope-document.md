# Scope Document – Làm lại giao diện public site kiểu Magic UI

Đầu vào: `intent-statement.md` (đã duyệt) và `scope-definition-questions.md` (Q1–Q7, đã xác nhận). Feasibility Assessment và Constraint Register không có vì hai stage đó đã được bỏ khỏi plan.

## Mục tiêu

Làm lại giao diện của các trang public hiện có trong `apps/web` theo phong cách Magic UI, để trông chuyên nghiệp khi gửi link kèm CV cho recruiter và tech lead (Intent Statement: Problem Statement, Target Customer, Initiative Trigger).

## Trong phạm vi (In)

| Hạng mục | Nội dung | Nguồn |
|---|---|---|
| Trang chủ | Hero, thanh số liệu, khối "site này là hệ thống production", dự án nổi bật, timeline kinh nghiệm, nhóm kỹ năng | Q1 |
| Dự án | Danh sách dự án và trang chi tiết dự án | Q1 |
| Phần dùng chung | Header, footer, nút sáng/tối, chuyển ngôn ngữ, design token | Q1 |
| CV và chính sách riêng tư | Hai trang còn lại | Q1 |
| Hiệu ứng | Blur-fade khi cuộn, dock điều hướng nổi, nền trang trí; bằng CSS nhẹ, tôn trọng `prefers-reduced-motion` | Q2, Q7 |

## Ngoài phạm vi (Out)

- Đổi API, dữ liệu, admin site hoặc hạ tầng (Intent Statement: Initial Scope Signal).
- Thêm trang hoặc tính năng mới ngoài các trang public hiện có (Intent Statement: Initial Scope Signal). Timeline kinh nghiệm đã có trên trang chủ nên là restyle (trả lời góp ý R-02 của stage trước).
- Thêm thư viện animation nặng làm hỏng Lighthouse hoặc chính sách CSP (Intent Statement: Initial Scope Signal).
- Trang blog: hiện chưa có route blog trong `apps/web`, nên không nằm trong bản này.

## Ràng buộc và điều kiện chấp nhận

| Ràng buộc | Giá trị | Nguồn |
|---|---|---|
| Lighthouse | ≥ 95 ở cả bốn mục; áp dụng cho trang chủ EN `/` và VI `/vi`, mobile và desktop, chế độ sáng | Q6 (làm rõ R-01) |
| Bố cục | Không lỗi bố cục ở 360–1920 px | Intent Statement: Success Metrics |
| Giữ nguyên | Dữ liệu từ API, song ngữ EN `/` và VI `/vi`, sáng/tối, test hiện có vẫn xanh | Intent Statement: Success Metrics |
| Cách đánh giá "chuyên nghiệp" | Chủ site tự duyệt ảnh hoặc trang chạy thử ở bước mockup và bước hoàn tất | Q5 (làm rõ R-01) |
| Mốc thời gian | Không có ngày cứng; xong khi đạt chuẩn thì gửi link kèm CV | Q4 (làm rõ R-05) |
| Thứ tự | Theo giá trị: trang chủ → dự án → phần dùng chung | Q3 |

## Phạm vi tối thiểu có giá trị (MVP)

Trang chủ EN và VI được làm lại xong và đạt Lighthouse ≥ 95, vì đó là trang recruiter và tech lead thấy đầu tiên.

## Value stream

```mermaid
flowchart LR
  A[Recruiter / Tech lead mở link kèm CV] --> B[Trang chủ: Hero, số liệu, dự án nổi bật, timeline]
  B --> C[Danh sách và chi tiết dự án]
  B --> D[Trang CV: tải CV]
  C --> E[Liên hệ chủ site]
  D --> E
```

Text fallback: Người xem mở link → Trang chủ → (Dự án | CV) → Liên hệ.

## Assumptions & Open Questions

- Dock điều hướng nổi được coi là một phần restyle của điều hướng hiện có, không phải tính năng mới; cần xác nhận ở bước mockup. [assumption]
