# Risk and Sequencing Rationale – U6 Admin Content

Đầu vào: `bolt-plan.md` (cùng thư mục), `inception/domain-design/components.md` và `decisions.md`, `inception/contract-design/contract-summary.md`, `inception/requirements-analysis/requirements.md` và [Q1]–[Q3] trong `delivery-planning-questions.md`.

## Thứ tự và cách chọn

Chỉ có một Bolt, nên không có thứ tự giữa các Bolt để chấm điểm. Thứ tự đáng bàn là thứ tự các lát cắt **bên trong** Bolt, chọn theo **rủi ro trước** (tên khác: risk-first, tức xây trước phần chưa chắc chắn nhất để biết sớm nó có chạy được không; ý của Boehm trong Spiral Model), theo lựa chọn của chủ site [Q2] và nỗi lo lớn nhất của họ [Q3].

| Thứ tự | Lát cắt | Rủi ro được giải sớm | Nguồn |
|---|---|---|---|
| 1 | Lõi Content cho Dự án, bộ dựng Markdown và bộ mẫu chung | Hai bộ dựng Markdown (.NET và Next.js) lệch nhau; khóa phiên bản đúng ở mọi thao tác | U6-ADR-001; OQ-U6-6; AC2.1.3; FR6B |
| 2 | Đăng ký ảnh, làm mới cache, giới hạn body 1 MiB | Mất tín hiệu làm mới; đăng ký ảnh cùng giao dịch; giới hạn body không khớp ba tầng | U6-ADR-002, U6-ADR-005; OQ-U6-7; NFR2, NFR17, NFR18 |
| 3 | Hồ sơ, Kinh nghiệm, Kỹ năng, trang chính sách | Thấp: dùng lại khuôn của lát cắt 1; thêm loại chỗ dùng ảnh mới | U6-ADR-003; FR6A, FR6D |
| 4 | Màn hình admin, hộp xung đột, bản giữ ở trình duyệt | Giao diện nhiều trạng thái, trợ năng, mất chữ khi phiên hết hạn | mockups.md; NFR19, NFR20 |
| 5 | Phần trang công khai | Hiển thị đúng bản thiếu ngôn ngữ, không lộ nháp | FR1.2, FR8.2 |

## Lệch khỏi thứ tự đồ thị

Không có: một Unit không có cạnh phụ thuộc trong intent. Kế hoạch chương trình đặt U6 theo thứ tự của nó; U2, U4 và U5 đã xong nên không còn ràng buộc.

## Rủi ro chính và xử lý

| Rủi ro | Xử lý trong kế hoạch |
|---|---|
| Hai bộ dựng Markdown lệch nhau (AC2.1.3) | Lát cắt 1 dựng bộ mẫu chung và kiểm thử hai phía ngay; OQ-U6-6 chốt ở Functional Design trước khi viết mã |
| Nội dung mới không hiện ≤ 10 giây khi tín hiệu làm mới mất | Chấp nhận rủi ro ở U6-ADR-002; cách bù (ví dụ hết hạn cache theo thời gian) chốt ở NFR Design (OQ-U6-7); kiểm thử làm mới ở lát cắt 2 |
| Ghi đè dữ liệu khi hai tab cùng sửa, ảnh bìa hai đường ghi | Khóa phiên bản `If-Match` và ảnh bìa tăng `version` (contract C5); E2E hai tab ở lát cắt 4 |
| Giới hạn thân 1 MiB không khớp giữa API, nginx admin và Cloudflare | Kiểm thử đúng 1 MiB và vượt giới hạn ở lát cắt 2 (NFR17) |
| Bộ Bolt lớn (L) dễ trượt | Làm theo lát cắt có thể chạy và kiểm chứng; mỗi lát cắt kết thúc bằng test xanh |

## Assumptions & Open Questions

None.
