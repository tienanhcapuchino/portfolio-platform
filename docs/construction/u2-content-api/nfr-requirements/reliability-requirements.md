# Reliability Requirements – u2-content-api

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` và [Q1]–[Q2] trong `nfr-requirements-questions.md`. Mục tiêu sẵn sàng, thời gian chờ và health của U1 (NFR3.1–NFR3.6, NFR12.1–NFR12.2) vẫn áp dụng.

## Mục tiêu

| ID | Yêu cầu | Cách kiểm chứng |
|---|---|---|
| NFR3.7 | Database không dùng được thì API đọc trả 500 `internal_error`, không trả danh sách rỗng hay 404 giả, và tự phục vụ lại khi database trở lại, không cần khởi động lại | Test tích hợp tắt rồi bật database |
| NFR3.8 | Lời gọi database của API đọc chịu thời gian chờ của U1 (NFR3.6); hết giờ trả lỗi theo C10 | Test với database treo |
| NFR3.9 | API đọc không phụ thuộc dịch vụ ngoài nào khác ngoài database; Seq mất không làm hỏng yêu cầu đọc | Test với Seq tắt |
| NFR4.1 | Toàn bộ dữ liệu Content của U2 nằm trong database portfolio, không lưu ở hệ thống file của container, để backup database bao được hết (RPO ≤ 24 giờ, RTO ≤ 8 giờ làm ở Operation) | Rà soát mô hình và cấu hình Compose |
| NFR12.9 | Migration của U2 chỉ thêm bảng, cột mới trên bảng mới và chỉ mục; image của SHA trước vẫn ready trên schema mới | Test readiness với migration lạ (khung U1) và rà soát migration |
| NFR12.10 | Lệnh nạp dữ liệu mẫu chạy lại an toàn và là một giao dịch (BR6.2) | Test tích hợp chạy hai lần và làm lỗi giữa chừng |

## Backup và khôi phục

U2 tạo bảng dữ liệu nghiệp vụ đầu tiên nhưng trước khi ra mắt production chưa có nội dung thật. Backup, restore và `backup-check.yml` làm ở Operation và phải có trước khi nhập nội dung thật.

## Assumptions & Open Questions

### Assumptions

- NFR3.7 đến NFR3.9 là đề xuất của bước này, cụ thể hóa NFR3 cho API đọc. [assumption]
- Điều kiện "backup phải có trước khi nhập nội dung thật" là đề xuất của bước này. [assumption]

### Open questions

None.
