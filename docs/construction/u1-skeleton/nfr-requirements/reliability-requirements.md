# Reliability Requirements – u1-skeleton

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` và [Q1]–[Q5] trong `nfr-requirements-questions.md`.

## Mục tiêu

| ID | Yêu cầu | Cách kiểm chứng |
|---|---|---|
| NFR3.1 | U1 cung cấp `/health`, `/health/ready` và health của từng service để đo uptime ≥ 99,5% trên 30 ngày (BR1.1–BR1.3) | Smoke test; giám sát ngoài VPS ở Operation |
| NFR3.2 | Service chạy lâu dài tự khởi động lại khi lỗi hoặc khi VPS khởi động lại | Kiểm tra cấu hình Compose |
| NFR3.3 | API lỗi hoặc database mất thì trang chủ vẫn trả 200 với "unavailable" (BR8.1) | Test giao diện và test tích hợp |
| NFR3.4 | Seq mất thì request vẫn xử lý bình thường; ghi log không chặn request (BR3.3) | Test tích hợp với Seq tắt |
| NFR3.5 | Mất database thì `/health` vẫn 200, `/health/ready` 503, và tự trở lại 200 khi database trở lại, không cần khởi động lại API (BR1.2) | Test tích hợp |
| NFR3.6 | Mọi lời gọi ra ngoài tiến trình có thời gian chờ: web gọi API 2 giây; mở kết nối database 3 giây, lệnh database 10 giây; gửi log tới Seq bất đồng bộ với thời gian chờ 5 giây | Kiểm tra cấu hình; test với database treo |
| NFR12.1 | Migration tương thích ngược; image của SHA trước ready trên schema mới (BR5.3, BR1.2) | Test readiness với migration lạ |
| NFR12.2 | migrator chạy lại an toàn; lỗi thì api mới không khởi động (BR5.2) | Test tích hợp |

## Backup và khôi phục

U1 không có dữ liệu nghiệp vụ, nên RPO và RTO (NFR4) không áp dụng cho Unit này; backup, restore và `backup-check.yml` làm ở Operation.

## Assumptions & Open Questions

### Assumptions

- Chính sách tự khởi động lại (NFR3.2) và các thời gian chờ database, Seq (NFR3.6) là đề xuất của bước này. [assumption]

### Open questions

- NFR Design có thể chỉnh các thời gian chờ khi thiết kế cơ chế cụ thể.
