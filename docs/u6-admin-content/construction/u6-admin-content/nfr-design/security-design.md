# Security Design – u6-admin-content

Đầu vào: `nfr-requirements/security-requirements.md`, `functional-design/rules.md`, `contract-summary.md`, `nfr-design-questions.md` ([Q1] CSP bắt buộc ngay cả hai bên); mã hiện có `AdminGroupFilters` (header `X-Portfolio-Admin` và kiểm tra Origin).

## Quyết định thiết kế

| ID | Giải pháp | Đáp ứng | Lý do |
|---|---|---|---|
| D-S1 | Mọi endpoint ghi, xem trước và danh sách admin của U6 nằm trong nhóm `/api/admin` đã có chính sách RequireAdmin và bộ lọc yêu cầu admin; thêm test tham số hóa duyệt toàn bộ route của U6 và khẳng định mỗi route đều thuộc nhóm đó | NFR6.1 | Không route nào được quên bảo vệ |
| D-S2 | Hai lớp làm sạch dùng cùng danh sách cho phép: ở máy chủ khi dựng (Markdig chỉ sinh phần tử và thuộc tính trong danh sách; HTML thô trong Markdown bị bỏ hoặc thoát), và ở web khi dựng (rehype-sanitize hoặc cấu hình phần tử cho phép của react-markdown); giao thức URL chỉ http, https, mailto và đường dẫn tương đối bắt đầu bằng một dấu gạch chéo (URL bắt đầu bằng `//` bị từ chối); ảnh chỉ nhận đường dẫn `/media/{id}` | NFR6.2 | Phòng thủ hai lớp; một danh sách chung |
| D-S3 | Xem trước hiển thị trong iframe `sandbox` không có `allow-same-origin` và `allow-scripts`, nạp bằng `srcdoc`; trang admin không chèn HTML của máy chủ vào DOM của mình; khung có chiều cao cố định và tự cuộn (cha không đo được khung có nguồn gốc mờ); kiểu dáng xem trước nạp bằng một thẻ link tới tệp CSS cùng nguồn đặt vào đầu tài liệu `srcdoc` (CSP của cha cho phép `style-src 'self'`, không cho style nội tuyến); E2E chạy dưới đúng CSP của admin để chắc khung hiển thị đủ kiểu | NFR6.11 | Mẫu lọt bộ làm sạch không chạm được phiên admin |
| D-S4 | CSP bắt buộc ở cả hai bên, dựa trên hiện trạng (đã có từ các Unit trước): admin giữ chính sách trong `deploy/admin/nginx.conf` (`default-src 'self'; script-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`), web giữ nonce theo từng yêu cầu của `apps/web/src/proxy.ts` và `lib/security-headers.ts` (layout đã `force-dynamic`). U6 không nới lỏng chính sách nào; việc của U6: (a) thêm test khẳng định các trang mới của admin và web chạy dưới đúng CSP này mà không vi phạm, (b) E2E khung xem trước sandbox dưới CSP admin (khung `srcdoc` không bị `frame-src` chặn; nếu bị chặn thì thêm `frame-src 'self'` cho admin và ghi vào quyết định), (c) thêm chỉ thị `report-uri` hoặc `report-to` về tuyến ghi log của web cho cả hai bên (admin gọi tuyến này bằng địa chỉ tuyệt đối của web; chi tiết định tuyến ở Infrastructure Design); (d) ghi nhận `style-src 'unsafe-inline'` của admin là rủi ro hiện có, không đổi ở U6 vì thư viện giao diện cần | NFR6.11, [Q1] | Theo quyết định của chủ dự án; rủi ro vỡ trang giảm bằng E2E mọi trang chính |
| D-S5 | Liên kết ra ngoài trong nội dung được thêm `rel="noopener noreferrer nofollow"` ở cả hai bộ dựng và `target` không bao giờ được cho phép | NFR6.11 | Ngăn lộ cửa sổ mở |
| D-S6 | Chuỗi nhật ký không bao giờ nhận nội dung văn bản hay giá trị bí mật: sự kiện ghi chỉ có trường của bảng trong `observability-design.md`; bộ lọc Serilog có danh sách tên thuộc tính bị chặn (password, totp, recovery, session, cookie, body, content, markdown) làm lưới an toàn | NFR6.3 | Phòng sai sót |
| D-S7 | Bộ dựng có đầu vào bị giới hạn: tối đa độ sâu lồng 20 mức, tối đa 100.000 ký tự mỗi trường, thời hạn xử lý 2 giây cho xem trước và 5 giây cho lưu, hủy bằng token hủy; hết hạn trả 422 hoặc 503 theo loại, không treo | NFR6.4 | Chống đầu vào xấu |
| D-S8 | Hạn mức xem trước bằng bộ giới hạn tần suất sẵn có, chính sách riêng phân vùng theo định danh phiên quản trị viên, cửa sổ trượt 1 phút, 60 yêu cầu (giao diện chỉ gửi tối đa 1 yêu cầu mỗi giây nên có đủ dư địa cho lần thử lại); vượt trả 429 kèm `Retry-After`; bộ giới hạn đồng thời tối đa 5 yêu cầu ghi hoặc xem trước, yêu cầu thứ 6 đợi tối đa 2 giây rồi trả 429 | NFR6.5, NFR18.2 | Dùng thư viện sẵn có |
| D-S9 | Bản giữ ở trình duyệt chỉ lưu `{contentId, version, text, savedAt}` trong localStorage theo khóa nội dung; bộ lọc ở lớp lưu loại mọi trường khác; test khẳng định khóa và giá trị không chứa tên bí mật | NFR6.6 | Giới hạn nội dung nhạy cảm |
| D-S10 | U6 không thêm bí mật: không biến môi trường mới cho khóa; chữ ký làm mới dùng bí mật hiện có của U3; `verify.ps1` quét bí mật giữ nguyên | NFR6.7 | Giảm bề mặt |
| D-S11 | Lỗi trả ra theo định dạng problem hiện có của hợp đồng; không đính kèm ngăn xếp hay tên bảng; mã lỗi nằm trong `ErrorCodes.All` | NFR6.8 | Nhất quán và an toàn |

## Bảng mối đe dọa đối chiếu

| Mối đe dọa | Biện pháp |
|---|---|
| XSS lưu trữ qua Markdown | D-S2, D-S3, D-S4, D-S5 |
| Ảnh ngoài thư viện theo dõi người đọc | D-S2 (ảnh chỉ /media/{id}), BR4.7 |
| Lạm dụng xem trước | D-S7, D-S8 |
| CSRF trên endpoint ghi | D-S1 (header và Origin) |
| Mất dữ liệu do ghi đè | BR9.1 khóa phiên bản |
| Lộ nội dung vào log | D-S6 |

## Sources

- `nfr-requirements/security-requirements.md`
- `functional-design/rules.md` (BR4.3, BR4.7, BR9.1, BR14.3, BR14.4)
- `nfr-design-questions.md` ([Q1])
- Mã hiện có: `src/Portfolio.Api/Admin/AdminGroupFilters.cs`, `src/Portfolio.Api/RateLimiting/RateLimitingRegistration.cs`

## Assumptions & Open Questions

None.
