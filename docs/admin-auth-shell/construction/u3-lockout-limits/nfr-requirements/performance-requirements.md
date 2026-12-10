# Performance Requirements – u3-lockout-limits

Đầu vào: `functional-spec.md` và `rules.md` (U3), `requirements.md` (NFR9), và [Q1].

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR9.18 | Lần sai chạy đúng một câu lệnh cập nhật có điều kiện cho bộ đếm, trong giao dịch riêng của lần sai (lần làm khóa thêm xóa vé và ghi SecurityEvent trong chính giao dịch đó); không đọc rồi ghi, không vòng lặp thử lại ngoài lần thử deadlock duy nhất (BR20.2, BR21.5, BR21.8). | Test đếm số câu lệnh |
| NFR9.19 | Đường tài khoản đang khóa và đường 429 không băm mật khẩu và không đọc vé: đường 429 không chạm CSDL, đường 423 chỉ một lần đọc `AdminAccount` (BR21.1, BR22.4). | Test đếm số câu lệnh |
| NFR9.20 | Kiểm giới hạn tần suất là O(1) trong bộ nhớ; xô theo (endpoint, IP) nhàn rỗi quá một cửa sổ được bộ giới hạn dọn (`IdleDuration` của `AnchoredFixedWindowLimiter` và việc dọn của `PartitionedRateLimiter`), nên bộ nhớ bị chặn bởi số IP khác nhau trong một cửa sổ. Rủi ro chấp nhận: kẻ xoay vùng IPv6 /64 làm tăng số xô trong một cửa sổ; ở quy mô một người dùng không xử lý thêm. | Test dọn xô sẵn có trong `AnchoredFixedWindowLimiterTests` |
| NFR9.21 | Số câu lệnh ghi tối đa theo endpoint (không kể kiểm giới hạn): `login` bước 1 đúng mật khẩu: 1 cập nhật cổng khóa tài khoản, 1 xóa vé cũ, 1 chèn vé; `2fa/verify` đúng: 1 cập nhật tài khoản (bộ đếm về 0), 1 xóa vé, 1 cập nhật `lastUsedStep` hoặc `usedAt`, 1 chèn phiên; lần sai: 1 cập nhật bộ đếm (thêm xóa vé và 1 chèn SecurityEvent khi làm khóa); `reset-admin-2fa`: thêm 1 cập nhật xếp hàng lên tài khoản (BR21.8) so với U2. | Test đếm số câu lệnh theo endpoint |

## Assumptions & Open Questions

### Assumptions

- Không đặt ngân sách thời gian mới theo mili-giây: tải là một người dùng, và các ngân sách thời gian của U1 và U2 (băm mật khẩu, p95 của bước 2) vẫn là ngân sách của các đường đó. [assumption]
- Bộ giới hạn hiện có (`AnchoredFixedWindowLimiter` qua `PartitionedRateLimiter`) đã dọn xô nhàn rỗi; NFR9.20 chỉ cần test xác nhận điều đó. [assumption]

### Open questions

None.

## Sources

- `construction/u3-lockout-limits/functional-design/rules.md`
- `inception/requirements-analysis/requirements.md`
- `src/Portfolio.Application/RateLimiting/AnchoredFixedWindowLimiter.cs`
