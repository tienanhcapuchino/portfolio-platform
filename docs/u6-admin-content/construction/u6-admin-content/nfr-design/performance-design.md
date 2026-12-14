# Performance Design – u6-admin-content

Đầu vào: `nfr-requirements/performance-requirements.md`, `scalability-requirements.md`, `tech-stack-decisions.md`, `functional-design/functional-spec.md`, `contract-summary.md`; mã hiện có (`HttpRevalidationNotifier`, `SAFE_REVALIDATE_SECONDS = 60`, `RateLimitingRegistration`). Thiết kế mức mẫu hình, không phải mã.

## Quyết định thiết kế

| ID | Giải pháp | Đáp ứng | Lý do |
|---|---|---|---|
| D-P1 | Làm mới theo thẻ: sau khi giao dịch ghi hoàn tất, API gửi yêu cầu có chữ ký tới tuyến làm mới của web kèm danh sách thẻ theo bảng của hợp đồng (BR12.1); gửi sau commit, không giữ giao dịch chờ mạng | NFR2.1 | Thẻ đúng trang nên chỉ trang bị ảnh hưởng dựng lại; không chờ mạng trong giao dịch |
| D-P2 | Lưới an toàn: mọi dữ liệu web lấy từ API đã có thời gian sống 60 giây (`SAFE_REVALIDATE_SECONDS`); U6 giữ nguyên giá trị này và thêm test cấu hình khẳng định nó không vượt 300 giây | NFR2.2 | Đáp ứng chặt hơn mục tiêu 5 phút mà không thêm cơ chế |
| D-P3 | Xem trước: một đường dẫn dựng gồm phân tích Markdig, kiểm tra thành phần, làm sạch theo danh sách cho phép, sinh HTML; chạy đồng bộ trên bộ nhớ, không chạm cơ sở dữ liệu; giao diện chờ 500 ms sau lần gõ cuối, không gửi quá 1 yêu cầu mỗi giây, hủy yêu cầu cũ khi có yêu cầu mới; hạn mức 60 yêu cầu mỗi phút mỗi phiên | NFR17.4 | Không I/O nên p95 chủ yếu là thời gian dựng; hủy yêu cầu cũ tránh chồng chất |
| D-P4 | Lưu: kiểm tra Markdown chỉ là lượt phân tích và kiểm tra thành phần, không sinh HTML; một giao dịch gồm ghi nội dung, đồng bộ chỗ dùng ảnh theo hiệu (so tập ảnh rút từ nội dung với dòng role body đang có, rồi xóa và chèn hàng loạt chỉ phần chênh, như D-C6) và tăng version; tín hiệu làm mới gửi sau commit | NFR17.5 | Bỏ bước sinh HTML để giữ 1 MiB trong 2 giây |
| D-P5 | Danh sách: truy vấn phân trang 20 dòng chỉ chọn cột của danh sách (không nội dung dài) kèm tổng số mục; chỉ mục tổng hợp theo (trạng thái xóa, ngày cập nhật giảm dần, id) cho Dự án và theo thứ tự hiển thị cho Kỹ năng; Kinh nghiệm đọc toàn bộ tối đa 100 dòng | NFR17.6 | Không đọc cột nội dung nên 1.000 dòng vẫn nhẹ |
| D-P6 | Web: dựng Markdown ở máy chủ (Server Component) và lưu kết quả theo thẻ, không dựng ở trình duyệt; ba thành phần note, warning, figure là thành phần máy chủ không có JavaScript phía khách | NFR17.7 | Giữ bundle và điểm Lighthouse |
| D-P7 | Bộ mẫu chung (Markdown kèm HTML kỳ vọng chuẩn hóa) chạy ở xUnit và Vitest từ cùng thư mục; HTML được chuẩn hóa (bỏ khoảng trắng thừa, thứ tự thuộc tính) trước khi so | NFR17.8 | Chống lệch hai bộ dựng |
| D-P8 | Tệp mốc kiểm tra: corpus 100.000 ký tự và corpus 1 MiB (hai ngôn ngữ, ảnh, bảng, khối mã) nằm trong thư mục test, dùng cho đo p95 | NFR17.4, NFR17.5 | Đo lặp lại được |
| D-P9 | Coverage và chất lượng: giữ `verify.ps1` làm cổng; thêm test hiệu năng vào bộ test tích hợp, không vào `verify.ps1` nặng; E2E và Lighthouse ở `test.yml` | NFR5.1, NFR5.2, NFR8.1 | Theo cách chia hiện có |
| D-P10 | Trợ năng: thành phần danh sách, hộp thoại, thanh chuyển trang dùng khung shadcn đã có vai trò chuẩn; E2E bàn phím qua Playwright và axe | NFR20.1, NFR8.1 | Dùng lại khối đã kiểm chứng |

## Ngân sách thời gian lưu (thân 1 MiB)

| Bước | Ngân sách |
|---|---|
| Đọc thân và kiểm tra kích thước | 100 ms |
| Phân tích Markdown và kiểm tra thành phần (hai ngôn ngữ) | 700 ms |
| Giao dịch ghi, đồng bộ chỗ dùng ảnh | 600 ms |
| Tín hiệu làm mới sau commit (không tính vào thời gian trả lời) | 0 |
| Dự phòng | 600 ms |

## Sources

- `nfr-requirements/performance-requirements.md`, `scalability-requirements.md`, `tech-stack-decisions.md`
- `functional-design/rules.md` (BR12.1, BR13.1, BR14.1), `contract-summary.md`
- Mã hiện có: `src/Portfolio.Infrastructure/Revalidation/HttpRevalidationNotifier.cs`, `apps/web/src/lib/api/api-fetch.ts`

## Assumptions & Open Questions

None.
