# Observability Requirements – u2-content-api

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` và [Q1]–[Q2] trong `nfr-requirements-questions.md`. Log, health và lỗi chuẩn của U1 (NFR10.1–NFR10.6) vẫn áp dụng.

## Yêu cầu

| ID | Yêu cầu | Cách kiểm chứng |
|---|---|---|
| NFR10.9 | Mọi yêu cầu đọc của U2, kể cả 304, 404 và 429, có log request của khung U1 với đường dẫn, status, thời lượng, `traceId`, để tính được độ trễ và tỷ lệ lỗi theo đường dẫn | Test log của request mẫu |
| NFR10.10 | Lỗi 500 của API đọc được ghi log kèm nguyên nhân phía máy chủ và cùng `traceId` với phản hồi; log không chứa thân nội dung, chuỗi kết nối hay IP thô (NFR7.1) | Test với database tắt |
| NFR10.11 | Lệnh nạp dữ liệu mẫu ghi số bản ghi tạo mới và bỏ qua theo loại, nêu lý do khi từ chối hoặc thất bại, và trả mã thoát khác 0 khi không nạp được | Test lệnh |

## SLI và SLO

| SLI | SLO | Đo ở đâu |
|---|---|---|
| Thời lượng yêu cầu đọc nội dung public | p95 ≤ 300 ms (NFR1.6) | Log trong Seq |
| Tỷ lệ kiểm tra uptime thành công | ≥ 99,5% trên 30 ngày (NFR3) | Giám sát ngoài VPS (Operation) |

Cảnh báo, dashboard và ngưỡng cảnh báo thuộc Observability Setup ở Operation. U2 không thêm cảnh báo hay dịch vụ giám sát.

## Assumptions & Open Questions

### Assumptions

- NFR10.11 là đề xuất của bước này. [assumption]

### Open questions

None.
