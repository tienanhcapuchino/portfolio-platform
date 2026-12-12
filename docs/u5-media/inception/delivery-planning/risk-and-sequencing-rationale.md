# Risk and Sequencing Rationale – U5 Media

Đầu vào: `bolt-plan.md` (cùng thư mục), `ideation/feasibility/feasibility-assessment.md`, `ideation/feasibility/constraint-register.md`, `ideation/scope-definition/scope-document.md` và [Q1]–[Q2] trong `delivery-planning-questions.md`.

## Thứ tự và cách chọn

Chỉ có một Bolt, nên không có thứ tự giữa các Bolt để chấm điểm. Thứ tự đáng bàn là thứ tự các lát cắt **bên trong** Bolt, chọn theo **rủi ro trước** (tên khác: risk-first, tức xây trước phần chưa chắc chắn nhất để biết sớm nó có chạy được không; ý của Boehm trong Spiral Model), đúng như chủ site đã chọn ở Scope Definition.

| Thứ tự | Lát cắt | Rủi ro được giải sớm | Nguồn |
|---|---|---|---|
| 1 | Kho ảnh qua RustFS, đường dẫn công khai | RustFS bản 1.0 còn mới; RAM trong ngân sách 448 MB; giải mã ảnh trong container API nhỏ | feasibility (Q3, Q4); NFR9, NFR13 |
| 2 | Theo dõi chỗ dùng và chặn xóa | Nhất quán khi xóa và đặt ảnh bìa đồng thời | ADR-002, ADR-003 |
| 3 | Màn hình Media trong admin | Giao diện tải nhiều file, hộp thoại, trợ năng | mockups.md |
| 4 | Đặt, gỡ ảnh bìa và hiển thị trên site | Cập nhật public ≤ 10 giây; CSP và hostname media | NFR2, NFR15 |
| 5 | Alt hai ngôn ngữ (Could) | Thấp; cắt được nếu cần | scope-definition Q1 |

## Lệch khỏi thứ tự đồ thị

Không có: một Unit không có cạnh phụ thuộc trong intent. Kế hoạch chương trình đặt U5 sau U8 (Bolt 6); U8 đã xong nên không còn ràng buộc.

## Rủi ro chính và xử lý

| Rủi ro | Xử lý trong kế hoạch |
|---|---|
| RustFS lỗi nặng hoặc quá tốn RAM | Lát cắt 1 làm trước và đo RAM cục bộ rồi trên VPS; lối thoát sang Garage hoặc R2 bằng cách đổi endpoint |
| Mất ảnh vì chưa có sao lưu ngoài VPS | Đã chấp nhận; chủ site giữ bản gốc ở máy riêng; sao lưu làm ở Operation |
| Giới hạn body 5 MB không khớp giữa API, nginx admin và Cloudflare | Kiểm tra bằng test tải đúng 5 MB ở lát cắt 1 (NFR14) |

## Assumptions & Open Questions

None.
