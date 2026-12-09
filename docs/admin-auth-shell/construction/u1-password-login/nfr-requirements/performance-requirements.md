# Performance Requirements – u1-password-login

Đầu vào: `functional-spec.md` và `rules.md` (U1), `requirements.md`, và [Q1] trong `nfr-requirements-questions.md`. Mỗi yêu cầu mang mã NFR của giai đoạn Inception kèm số phụ.

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR9.2 | `POST /api/admin/auth/login`, `POST /api/admin/auth/logout` và `GET /api/admin/auth/session` có p95 ≤ 500 ms đo ở phía API (không tính mạng) trong môi trường test, với cấu hình số vòng băm của production [Q1]. | Test tích hợp đo thời gian xử lý cho từng endpoint trên Testcontainers; một lần băm PBKDF2 ở số vòng đã chọn không được vượt khoảng 300 ms trên VPS (kiểm khi chọn số vòng ở Code Generation) |
| NFR9.2a | Chi phí băm của `login` đúng bằng một lần băm; khi email không tồn tại vẫn tốn đúng một lần băm giả (BR2.2), nên độ trễ không phân biệt hai nhánh. | Test đo chênh lệch giữa hai nhánh, dung sai nhỏ |
| NFR9.2b | `GET session` không ghi CSDL ở mỗi request: chỉ ghi `lastSeenAt` khi quá 1 phút kể từ lần ghi trước (BR3.2). | Test đếm số lần ghi cho nhiều request liên tiếp |
| NFR9.10 | Kiểm bundle hiện chỉ có cho `apps/web` (Next.js, 150 KB); chưa có cho `apps/admin` (Vite). U1 thêm kiểm dung lượng bundle admin vào `verify.ps1` với ngân sách đặt sau lần build đầu có react-router và Tailwind (đề xuất 250 KB gzip cho tổng JS và CSS tải ở L1; chốt ở Code Generation), để các Unit sau không làm phình dần. | Bước kiểm bundle mới trong `verify.ps1` cho `apps/admin` |

## Assumptions & Open Questions

### Assumptions

- Con số 100–300 ms cho một lần băm PBKDF2 ở 210.000 vòng là ước lượng cho VPS hiện tại, kiểm đo thật ở Code Generation. [assumption]

### Open questions

None.

## Sources

- `construction/u1-password-login/functional-design/functional-spec.md`
- `construction/u1-password-login/functional-design/rules.md`
- `inception/requirements-analysis/requirements.md`
- `construction/u1-password-login/nfr-requirements/nfr-requirements-questions.md` ([Q1])
