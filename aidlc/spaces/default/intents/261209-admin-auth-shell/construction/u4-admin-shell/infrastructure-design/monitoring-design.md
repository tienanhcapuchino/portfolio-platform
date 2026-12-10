# Monitoring Design – u4-admin-shell

Đầu vào: `infrastructure-specification.md` (U4), `observability-design.md` (U4 NFR Design), `monitoring-design.md` của U3.

U4 không thêm bảng điều khiển, cảnh báo hay dịch vụ giám sát (một người dùng).

| Tín hiệu | Nơi xem | Ghi chú |
|---|---|---|
| Log `TurnstileVerifier`: `kind` (`rejected` hoặc `unavailable`) và `result` (mã Cloudflare hoặc `timeout`, `network`, `capacity`) | Seq | Mức `Error` cho `missing-input-secret` và `invalid-input-secret` (khóa sai); `Information` cho `invalid-input-response` và `timeout-or-duplicate`; `Warning` cho lỗi mạng, hết hạn, `internal-error`, mã lạ và vượt 20 đồng thời. Không token, khóa hay IP |
| `403 turnstile_failed` | Dòng tóm tắt request hiện có (`RequestSummaryMiddleware`) | Không thêm trường |
| API không khởi động khi thiếu khóa ở production | `docker compose logs api` | `release.sh` preflight dừng trước `up` với thông báo rõ khi thiếu khóa; nếu vẫn lọt, `up --wait` hỏng trước cả smoke test |
| Cloudflare sự cố khiến chủ site không đăng nhập được | Log mức `Warning` và `403` lặp lại; đường vào: `seed-admin` trên VPS | Ghi trong `deploy/README.md` |
| Widget không tải ở trình duyệt | Console của trình duyệt (CSP, mạng) và Alert dịch được ở L1 | Không có theo dõi phía trình duyệt (NFR2.14) |

Cách tra ghi vào `deploy/README.md` ở Code Generation.

## Assumptions & Open Questions

### Assumptions

- Không đặt ngưỡng cảnh báo cho số lần Turnstile từ chối: một người dùng, chủ site tự kiểm khi cần. [assumption]

### Open questions

None.

## Sources

- `construction/u4-admin-shell/nfr-design/observability-design.md`
- `construction/u3-lockout-limits/infrastructure-design/monitoring-design.md`
