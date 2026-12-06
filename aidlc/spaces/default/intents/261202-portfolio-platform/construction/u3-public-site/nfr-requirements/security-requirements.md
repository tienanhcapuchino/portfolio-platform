# Security Requirements – u3-public-site

Đầu vào: `functional-spec.md`, `frontend-components.md`, `requirements.md`, `contract-summary.md` và [Q2], [Q4], [Q6] trong `nfr-requirements-questions.md`. Các yêu cầu của U1 và U2 (NFR6.1–NFR6.24, NFR7.1–NFR7.3) vẫn áp dụng.

## Xác thực và phân quyền

Web public và các điểm đọc của API là ẩn danh. U3 không có đăng nhập. Hai bề mặt cần bảo vệ: endpoint nội bộ `/internal/revalidate` (chỉ API gọi, có chữ ký) và việc dựng nội dung từ Markdown của chủ site thành HTML.

## Yêu cầu

| ID | Yêu cầu | Cách kiểm chứng |
|---|---|---|
| NFR6.25 | Tải CV có chính sách giới hạn riêng `cv-download`: 10 yêu cầu mỗi phút cho mỗi địa chỉ IP, đếm tách khỏi `public-read` của U2 [Q2]. Vượt thì 429 `rate_limited` kèm `Retry-After`; cấu hình chính sách sai thì API không khởi động (NFR6.15). Địa chỉ khách theo quy tắc proxy tin cậy của U1 (NFR6.8) | Test tích hợp: yêu cầu thứ 11 trong một phút bị 429; hai IP khác nhau không ảnh hưởng nhau |
| NFR6.26 | Mọi phản hồi trang của web mang bộ header sau [Q4]: `Content-Security-Policy` với `default-src 'self'`; `script-src` gồm `'self'`, nonce theo từng yêu cầu (như U1; chủ dự án chọn ở NFR Design Q1, thay cho băm SHA-256) và địa chỉ script Umami đã cấu hình, không `unsafe-inline`; `style-src 'self' 'unsafe-inline'` (kiểu nội tuyến của Tailwind và Next.js); `img-src 'self' data:`; `font-src 'self'`; `connect-src 'self'` cộng nguồn nhận số liệu của Umami; `frame-ancestors 'none'`; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`; `Strict-Transport-Security` một năm, không `preload`; `Permissions-Policy` tắt camera, micro, định vị; `Referrer-Policy: strict-origin-when-cross-origin`; `X-Content-Type-Options: nosniff`. Phải kiểm khả thi trên bản build thật: các đoạn script nội tuyến do Next.js App Router sinh ra (dữ liệu nạp trang) phải được băm hoặc loại bỏ được mà trang vẫn tải dữ liệu và hoạt động. Nếu không khả thi, không tự nới `script-src`: quay lại hỏi chủ dự án với các phương án (băm lúc build, chạy Report-Only trước, hoặc cho phép `unsafe-inline` cho script có ghi rõ đánh đổi) | Test header trên từng loại trang; Playwright kiểm không có vi phạm CSP trong console ở mọi trang U3 (kể cả chuyển ngôn ngữ và menu); bước kiểm khả thi ghi kết quả ở NFR Design |
| NFR6.27 | Nội dung Markdown của chủ site không thể chèn mã chạy vào trang: HTML thô không được dựng, liên kết `javascript:` và `data:` bị bỏ, ảnh chỉ nhận đường dẫn công khai của Media (cùng nguồn gốc, khớp `img-src 'self'`; ảnh `https` ngoài bị bỏ), cú pháp MDX không được thực thi (PS11) | Test với bộ dữ liệu tấn công XSS thông dụng và với MDX có biểu thức |
| NFR6.28 | `/internal/revalidate` kiểm `X-Signature` là HMAC-SHA256 của chuỗi `<X-Timestamp>.<thân yêu cầu>` bằng khóa chung, so sánh thời gian không đổi, nên đổi dấu thời gian làm chữ ký sai; kiểm `X-Timestamp` lệch ≤ 60 giây, giới hạn thân tối đa 4 KB; sai thì 401 không lộ lý do (PS22). Khóa chung chỉ nằm trong `.env` quyền 600 hoặc GitHub Environments, không in ra log; web ở production dừng khởi động khi thiếu khóa (NFR6.2). Cách ký này sửa C8, vốn chỉ ký thân; hợp đồng cập nhật khi duyệt | Test với chữ ký sai, thiếu, quá hạn, thân quá lớn; test giữ nguyên thân và chữ ký cũ nhưng đổi `X-Timestamp` sang giá trị mới phải trả 401; test khởi động thiếu khóa |
| NFR6.29 | Yêu cầu tới `/internal/revalidate` đi qua host public (Tunnel) không bao giờ tới endpoint, kể cả khi chữ ký đúng (PS22) | Kiểm tra cấu hình ingress ở Infrastructure Design; test ở E2E qua host public giả lập |
| NFR6.30 | `cv.pdf` nhận `lang` và `utm_campaign` từ bên ngoài: `lang` chỉ `vi` hoặc `en`; `utm_campaign` được chuẩn hóa theo PS34 và không bao giờ ảnh hưởng nội dung hay tên tệp PDF; tên tệp gợi ý chỉ gồm ký tự ASCII; phản hồi có `Content-Type: application/pdf`, `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff` | Test hợp đồng với tham số bất thường |
| NFR6.31 | Site không đặt cookie nào (ADR-012). Script ngoài duy nhất được phép là Umami từ địa chỉ cấu hình; không có phông, ảnh hay script từ bên thứ ba khác | Test: không có `Set-Cookie`; CSP chặn nguồn khác |
| NFR6.32 | Sinh PDF không thể bị dùng để cạn tài nguyên: giới hạn tần suất (NFR6.25), cache và một lần sinh đồng thời mỗi ngôn ngữ (NFR1.14) | Test đồng thời (xem NFR1.14) |
| NFR7.4 | Log của web và log API về U3 không chứa IP thô, cookie, chữ ký làm mới, khóa chung, chuỗi truy vấn `utm_*` hay nội dung thân yêu cầu [Q6] | Test log với yêu cầu mẫu (như NFR7.1) |
| NFR7.5 | `utm_campaign` hợp lệ chỉ lưu ở bộ nhớ phiên của trình duyệt (PS28) và, đã chuẩn hóa, trong payload sự kiện `CvDownloaded` gửi cho U9; U3 không lưu nó ở nơi nào khác trên máy chủ | Rà soát mã và log |

## Mối đe dọa chính

| Mối đe dọa | Biện pháp |
|---|---|
| Chèn mã qua Markdown hoặc MDX trong nội dung | NFR6.27, NFR6.26 |
| Giả lệnh làm mới để ép dựng lại hoặc phát lại lệnh cũ | NFR6.28, NFR6.29 |
| Cào hoặc làm cạn CPU bằng tải CV | NFR6.25, NFR6.32 |
| Nhúng site trong khung của trang khác (clickjacking) | NFR6.26 (`frame-ancestors 'none'`) |
| Tham số lạ qua `cv.pdf` | NFR6.30 |
| Lộ dữ liệu cá nhân của khách trong log | NFR7.4, NFR7.5 |

## Assumptions & Open Questions

### Assumptions

- Giới hạn thân 4 KB và dùng so sánh thời gian không đổi (NFR6.28), tên tệp ASCII và `Content-Disposition: attachment` (NFR6.30), và bỏ cookie hoàn toàn (NFR6.31) là đề xuất của bước này cụ thể hóa NFR6 và ADR-012. [assumption]
- Chữ ký bao gồm dấu thời gian (NFR6.28) nên phát lại chỉ thành công trong cửa sổ 60 giây; trong cửa sổ đó phát lại không gây hại ngoài việc dựng lại trang vì lệnh làm mới lặp lại được. Đây là giới hạn đã chấp nhận. [assumption]
- Tính hợp lệ của giấy phép QuestPDF Community cho trường hợp này chưa kiểm được từ nguồn chính thức trong bước này (công cụ tra tài liệu thư viện không dùng được); kiểm lại ở NFR Design trước khi chốt. [assumption]

### Open questions

- Cách chặn `/internal/revalidate` ở biên và đường API tới được web trong mạng Compose chốt ở Infrastructure Design.
- Giá trị băm của đoạn sáng/tối và cách tính lại khi đoạn đổi chốt ở NFR Design.

## Sources

- `construction/u3-public-site/functional-design/functional-spec.md`
- `inception/requirements-analysis/requirements.md` (NFR6, NFR7)
- `inception/contract-design/contract-summary.md` (C3, C8)
- `inception/domain-design/decisions.md` (ADR-012, ADR-013)
- `construction/u3-public-site/nfr-requirements/nfr-requirements-questions.md` ([Q2], [Q4], [Q6])
