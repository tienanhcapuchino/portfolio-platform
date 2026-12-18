# Risk and Sequencing Rationale – U11 Site Branding

Đầu vào: `bolt-plan.md` (cùng thư mục), `inception/domain-design/components.md` và `decisions.md`, `inception/contract-design/contract-summary.md`, `inception/requirements-analysis/requirements.md` và [Q1]–[Q3] trong `delivery-planning-questions.md`.

## Thứ tự và cách chọn

Chỉ có một **Bolt** (một lượt xây một phần của công việc, kết thúc bằng thứ chạy được), nên không có thứ tự giữa các Bolt để chấm điểm. Thứ tự đáng bàn là thứ tự các lát cắt **bên trong** Bolt, chọn theo **rủi ro trước** (tên khác: risk-first, tức xây trước phần có nhiều điều chưa biết nhất) [Q2], với bộ kiểm tra tương phản theme và việc đặt theme ở `<html>` đưa lên sớm vì đó là điều chủ dự án lo nhất [Q3].

| Thứ tự | Lát cắt | Rủi ro được giải sớm | Nguồn |
|---|---|---|---|
| 1 | Lưu và đọc cài đặt, Media, thẻ cache, endpoint công khai | Hai tab ghi đè nhau; ảnh logo bị xóa khi đang dùng; thẻ `branding` chưa có ở web nên giá trị mới không hiện trong ≤ 10 giây; migration nới ràng buộc Media | ADR-U11-003, ADR-U11-004, ADR-U11-006; C8b, C9b; FR21.4, FR21.5, FR22.5 |
| 2 | Gói token, năm theme, kiểm tra tương phản tự động | Một theme làm tụt Lighthouse hoặc a11y; theme Claude không còn y hệt hiện tại | ADR-U11-005; C13; FR24.4, NFR21 |
| 3 | Public site: theme ở `<html>`, header, footer, favicon, mặc định khi lỗi | Nháy sai theme khi tải; logo làm xê dịch bố cục; lỗi cài đặt kéo theo lỗi trang | FR24.5, FR22.7, NFR22; ADR-U11-004 |
| 4 | Màn hình Cài đặt, hộp xung đột, xem trước, giao diện Admin | Nhiều trạng thái, trợ năng, xung đột phiên bản, trang đăng nhập nhận dữ liệu qua route Tunnel | mockups.md S1–S6; NFR24; FR27 |
| 5 | E2E, Lighthouse, axe ma trận 5 theme | Lỗi chỉ lộ khi chạy đủ 5 theme × 2 chế độ | NFR21, NFR24, NFR25 |

## Lệch khỏi thứ tự đồ thị

Không có: một Unit không có cạnh phụ thuộc trong intent. Kế hoạch chương trình đặt U11 ở Bolt 8; U3, U4, U5 và U6 đã xong nên không còn ràng buộc.

## Rủi ro chính và xử lý

| Rủi ro | Xử lý trong kế hoạch |
|---|---|
| Một trong năm theme làm tụt Lighthouse hoặc a11y của Public site | Lát cắt 2 dựng bộ kiểm tra tương phản tự động cho mọi cặp token và hai chế độ; lát cắt 5 chạy axe và Lighthouse ma trận 5 theme; điều chỉnh màu chỉ khi vẫn đạt C1 và báo chủ site |
| Nháy sai theme khi tải trang | Theme đặt ở `<html>` trong layout gốc dựng theo từng yêu cầu (ADR-U11-004); kiểm tra ở lát cắt 3 |
| Giá trị mới không hiện trong ≤ 10 giây (mất tín hiệu, thiếu thẻ `branding` ở web) | Web phát hành `branding` cùng API (C8b); cách bù khi mất tín hiệu dùng chung OQ-U6-7 ở NFR Design; kiểm thử làm mới ở lát cắt 1 |
| Route 4 của Cloudflare Tunnel thiếu `public/branding` nên trang đăng nhập Admin dùng giao diện mặc định mà không báo lỗi; e2e không bắt được | Việc của chủ site được ghi ở external-dependency-map và runbook; bước xác nhận route ở Operation; client coi phản hồi không phải JSON là lỗi |
| Ghi đè dữ liệu khi hai tab cùng lưu; xóa ảnh đang dùng | Khóa phiên bản `If-Match` (C12), hộp xung đột S5, đăng ký chỗ dùng cùng giao dịch (C9b); E2E hai tab ở lát cắt 5 |
| Cài đặt không đọc được làm lỗi cả site | Mặc định khi lỗi, không cache kết quả lỗi dưới thẻ (ADR-U11-004); E2E ngắt API ở lát cắt 5 |
| Khối lượng chạm nhiều nơi (Branding, Media, CacheRefresh, web, admin, token) dù cỡ M | Làm theo lát cắt có thể chạy và kiểm chứng; mỗi lát cắt kết thúc bằng test xanh |

## Assumptions & Open Questions

None.
