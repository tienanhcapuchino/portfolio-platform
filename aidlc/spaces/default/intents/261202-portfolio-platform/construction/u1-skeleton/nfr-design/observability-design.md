# Observability Design – u1-skeleton

Đầu vào: `observability-requirements.md`, `performance-requirements.md`, `scalability-requirements.md`, `security-requirements.md`, `reliability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md`.

## Log

- api và migrator dùng Serilog, ghi JSON có cấu trúc ra console và gửi Seq; mọi bản ghi có tên service.
- Mỗi request một bản ghi tổng kết: phương thức, đường dẫn (không kèm chuỗi truy vấn), status, thời lượng, traceId.
- traceId lấy từ ngữ cảnh trace chuẩn của request; cùng giá trị nằm trong ProblemDetails (C10). web chuyển tiếp ngữ cảnh trace khi gọi api.
- web và admin ghi log ra console; không gửi Seq trong U1.
- Mọi request, kể cả health, đều có bản ghi tổng kết ở mức information (BR3.1, NFR10.1); request thất bại ghi warning. Dung lượng được chặn bằng retention 7 ngày, healthcheck của Compose với chu kỳ không dưới 30 giây, và log của framework chỉ từ warning.
- Mỗi lần kiểm tra readiness thật (không trúng cache) ghi thời lượng của lần kiểm tra.

## Seq

Một bước khởi tạo chạy lại được trong stack đặt retention 7 ngày sau khi Seq sẵn sàng, rồi đọc lại để xác nhận; sai thì thoát khác 0. Ở production bước này dùng thông tin xác thực quản trị từ `.env`; ở máy dev và E2E Seq tắt xác thực.

Smoke test lấy traceId từ phản hồi 404 của một đường dẫn không tồn tại và tìm trong Seq tối đa 30 giây.

## SLI, cảnh báo và dashboard

| SLI | SLO | Nguồn |
|---|---|---|
| Kiểm tra uptime thành công | ≥ 99,5% / 30 ngày | Giám sát ngoài VPS (Operation) |
| p95 thời lượng request đọc | ≤ 300 ms | Log trong Seq |

U1 không dựng cảnh báo hay dashboard; Observability Setup làm ở Operation. Không có metrics server hay tracing phân tán.

## Assumptions & Open Questions

### Assumptions

- Chu kỳ healthcheck 30 giây là đề xuất của bước này. [assumption]

### Open questions

- Ngưỡng cảnh báo đĩa của Seq và kênh cảnh báo chốt ở Observability Setup.
