# Intent Backlog – Làm lại giao diện public site kiểu Magic UI

Sắp xếp theo giá trị (Q3). Phân loại MoSCoW dựa trên Q1 (must-have) và Q2/Q7 (hiệu ứng). Đây là các proto-Unit để Units Generation chốt sau.

| # | Proto-Unit | Nội dung | MoSCoW | Phụ thuộc | Nguồn |
|---|---|---|---|---|---|
| B1 | Trang chủ | Hero, số liệu, production, dự án nổi bật, timeline kinh nghiệm, kỹ năng | Must | Dùng token và phần dùng chung từ B3 | Q1, Q3 |
| B2 | Dự án | Danh sách và trang chi tiết dự án | Must | B3 | Q1, Q3 |
| B3 | Phần dùng chung | Header, footer, nút sáng/tối, chuyển ngôn ngữ, design token | Must | Không | Q1, Q3 |
| B4 | CV và chính sách riêng tư | Hai trang còn lại | Must | B3 | Q1 |
| B5 | Hiệu ứng | Blur-fade khi cuộn, dock điều hướng nổi, nền trang trí | Should | B1–B4 để áp dụng; CSS nhẹ, `prefers-reduced-motion` | Q2, Q7 |

## Thứ tự đề xuất

1. B1 trang chủ là giá trị lớn nhất (MVP). Vì B1 cần token và header/footer chung, phần tối thiểu của B3 được làm cùng B1; phần còn lại của B3 hoàn thiện sau B2.
2. B2 dự án.
3. B3 hoàn thiện phần dùng chung.
4. B4 CV và chính sách riêng tư.
5. B5 hiệu ứng, làm sau cùng để không làm chậm các trang must-have.

## Quan sát về rủi ro

- Hiệu ứng (B5) là phần có nguy cơ ảnh hưởng Lighthouse và CSP nhiều nhất; phải đo trên trang chủ EN/VI sau khi thêm. (Q6)
- Chưa biết số Unit cuối cùng: Units Generation (mức Minimal) sẽ quyết định cách gộp B1–B5.

## Assumptions & Open Questions

- B3 phần tối thiểu được làm cùng B1 mà không phá thứ tự "theo giá trị" đã chọn ở Q3. [assumption]
