# Observability Design – u1-password-login

Đầu vào: `observability-requirements.md`, `security-requirements.md`, `functional-spec.md`, `technology-stack.md`, và mã hiện có `src/Portfolio.Api/Http/RequestSummaryMiddleware.cs`, `ErrorHandlingMiddleware.cs`.

## Nhật ký request: dùng lại, không thêm bộ ghi mới

`RequestSummaryMiddleware` đã nằm ngoài cùng (sau `SecurityHeadersMiddleware`) nên thấy mọi phản hồi, kể cả 401 do handler xác thực và lỗi do `ErrorHandlingMiddleware` viết. Nó ghi đúng một bản ghi mỗi request với danh sách trường cho phép: phương thức, đường dẫn bỏ chuỗi truy vấn, mã trạng thái, thời gian xử lý, `traceId`; không ghi header, thân hay địa chỉ. Nên U1 **không thêm bộ lọc nhật ký**, chỉ làm hai chỉnh nhỏ:

1. **Mã sự kiện.** Handler của `/api/admin/auth/*` đặt `HttpContext.Items["event_code"]` (`login_success`, `login_invalid_credentials`, `logout`, `session_expired`, `unauthenticated`, `csrf_rejected`, `validation_failed`, `request_too_large`); `RequestSummaryMiddleware` đọc giá trị này (nếu có) và đẩy thành thuộc tính `EventCode` của bản ghi, qua cùng allow list. Các đường không qua handler cũng đặt mã: `ErrorHandlingMiddleware` đặt `request_too_large` khi bắt lỗi thân quá giới hạn (413) và `server_error` cho lỗi 5xx của đường dẫn `/api/admin/`; handler xác thực đặt `unauthenticated` hoặc `session_expired` ở bước challenge. Không ghi email, mật khẩu hay mã phiên vào bất kỳ thuộc tính nào (NFR2.2, NFR2.3).
2. **Mức nhật ký.** Giữ quy ước hiện có: 4xx ghi ở Warning, còn lại Information. Do đó `login_invalid_credentials`, `csrf_rejected`, `session_expired` (4xx) đều ở Warning; `login_success` và `logout` ở Information. Không đặt mức Debug riêng.

Lỗi hệ thống (hash hỏng, CSDL, dọn phiên thất bại) đi qua `ErrorHandlingMiddleware` và `DatabaseFailure` hiện có: ghi một lần loại lỗi và SQLSTATE, không chuỗi kết nối; cấu hình ghi đè mức log của EF Core (`Microsoft.EntityFrameworkCore.*` ở Fatal) giữ nguyên để không lộ tên máy chủ CSDL (NFR2.4). Hash hỏng ghi một cảnh báo không chứa hash. Không cần "tắt nhật ký lỗi mặc định" vì ứng dụng không dùng `UseSerilogRequestLogging` và allow list đã chặn thân và header.

## Lệnh seed

In một dòng ra chuẩn ra (`Admin account created`, `Admin password changed`) hoặc thông báo lỗi nêu tên biến hay điều sai, rồi thoát mã 0, 1, 2 hoặc 3; log của lệnh dùng cùng cấu hình Serilog như `seed-cv` và không chứa bí mật (NFR2.5).

## Chỉ số và cảnh báo

- Chỉ số sức khỏe: `/health/ready` đã có.
- Chỉ số lỗi: đếm theo `EventCode` trong Seq (truy vấn tạo thủ công khi cần); không thêm bộ đếm Prometheus hay OpenTelemetry (không có trong stack) (NFR2.6).
- Chưa có cảnh báo ở U1; ngưỡng cảnh báo khi nhiều `login_invalid_credentials` đi cùng khóa tài khoản và SecurityEvent ở U3.
- Không có tracing phân tán (một API, một CSDL); `traceId` của `RequestTrace` đã có trong log và ProblemDetails.

## Bảng theo dõi

| Yêu cầu | Giải pháp thiết kế |
|---|---|
| NFR2.1 | Allow list của `RequestSummaryMiddleware`, test log với giá trị đánh dấu |
| NFR2.2 | Cùng allow list cộng thuộc tính `EventCode` |
| NFR2.3 | `event_code` cho đăng nhập thất bại, thành công, đăng xuất, hết phiên |
| NFR2.4 | `ErrorHandlingMiddleware` và `DatabaseFailure` hiện có, hash hỏng ghi cảnh báo |
| NFR2.5 | Một dòng kết quả và mã thoát của lệnh seed |
| NFR2.6 | `/health/ready` và truy vấn Seq theo `EventCode` |
| NFR2.7 | Từ điển VI/EN tự viết nhỏ ở admin (không liên quan log; xem `tech-stack-decisions.md`) |

## Assumptions & Open Questions

### Assumptions

- Thuộc tính `EventCode` thêm vào allow list của `RequestSummaryMiddleware` là một giá trị chuỗi cố định từ danh sách trên, không do người dùng nhập. [assumption]
- Truy vấn Seq đã lưu được tạo thủ công khi cần. [assumption]

### Open questions

None.

## Sources

- `construction/u1-password-login/nfr-requirements/observability-requirements.md`
- `construction/u1-password-login/nfr-requirements/security-requirements.md`
- `construction/u1-password-login/functional-design/functional-spec.md`
- `aidlc/spaces/default/codekb/portfolio-platform/technology-stack.md`
- `src/Portfolio.Api/Http/RequestSummaryMiddleware.cs`
