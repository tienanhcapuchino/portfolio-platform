# Observability Requirements – u1-skeleton

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` và [Q1]–[Q5] trong `nfr-requirements-questions.md`.

## Yêu cầu

| ID | Yêu cầu | Cách kiểm chứng |
|---|---|---|
| NFR10.1 | Mỗi request tới API có một log có cấu trúc: phương thức, đường dẫn, status, thời lượng, traceId (BR3.1) | Smoke tìm log theo traceId |
| NFR10.2 | Log ra console và Seq; tên service có trong mọi bản ghi | Test và smoke |
| NFR10.3 | Mọi lỗi API theo C10 với traceId khớp log (BR2.1, `contract-summary.md`) | Test hợp đồng lỗi |
| NFR10.4 | Mỗi service chạy lâu dài có health check; migrator báo bằng mã thoát (BR1.3) | Kiểm tra cấu hình Compose |
| NFR10.5 | Log giữ 7 ngày trong Seq [Q4] | Cấu hình retention |
| NFR10.6 | Smoke test chờ log tới Seq tối đa 30 giây (BR7.5) | Smoke |

## SLI và SLO

| SLI | SLO | Đo ở đâu |
|---|---|---|
| Tỷ lệ kiểm tra uptime thành công | ≥ 99,5% trên 30 ngày (NFR3) | Giám sát ngoài VPS (Operation) |
| Thời lượng request đọc của API | p95 ≤ 300 ms (NFR1.2) | Log trong Seq |

Cảnh báo, dashboard và ngưỡng cảnh báo thuộc Observability Setup ở Operation. Tracing phân tán (OpenTelemetry, Grafana) ngoài phạm vi theo `requirements.md`.

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

- Mức log mặc định theo môi trường chốt ở NFR Design.
