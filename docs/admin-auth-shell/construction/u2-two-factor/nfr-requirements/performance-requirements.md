# Performance Requirements – u2-two-factor

Đầu vào: `functional-spec.md` và `rules.md` (U2), `requirements.md`, `contract-summary.md`, và [Q1]–[Q2] trong `nfr-requirements-questions.md`. Mỗi yêu cầu mang mã NFR của Inception kèm số phụ.

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR9.11 | `2fa/verify`, `2fa/setup/start`, `2fa/setup/confirm`, `2fa/setup/complete` có p95 ≤ 300 ms đo ở phía API trong môi trường test với ít nhất 50 lần gọi (không có băm chậm; `login` giữ p95 ≤ 500 ms của U1). | Test tích hợp đo thời gian trên Testcontainers |
| NFR9.12 | Mỗi request `verify` làm không quá 6 câu SQL (đọc vé, đọc TotpCredential hoặc RecoveryCode, cập nhật có điều kiện, xóa vé có điều kiện, chèn phiên, ghi nhận)  trong một giao dịch ngắn, không giữ khóa qua lời gọi mạng. | Test đếm câu lệnh |
| NFR9.13 | Việc dọn vé hết hạn bị chặn trên 100 hàng mỗi lần `login` (BR11.4) và chạy ngoài giao dịch đăng nhập; không có tác vụ nền mới. | Test tích hợp |
| NFR9.14 | Dựng mã QR chạy ở trình duyệt, không thêm lần gọi API; E1 không làm bundle admin vượt ngân sách của `verify.ps1`. | Kiểm bundle của `verify.ps1` |

## Tài nguyên

Một người dùng, không có yêu cầu thông lượng; không thêm dịch vụ hay cổng (NFR9).

## Assumptions & Open Questions

### Assumptions

- Mục tiêu 300 ms là đề xuất theo U1 (không có băm chậm), không có yêu cầu nguồn riêng. [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/functional-design/functional-spec.md`
- `construction/u2-two-factor/functional-design/rules.md`
- `construction/u1-password-login/nfr-requirements/performance-requirements.md`
