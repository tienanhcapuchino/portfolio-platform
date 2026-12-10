# Reliability Requirements – u4-admin-shell

Đầu vào: `functional-spec.md` và `rules.md` (U4), `requirements.md` (NFR8), `construction/u3-lockout-limits/nfr-requirements/reliability-requirements.md`.

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR8.21 | U4 không có migration, bảng hay cột mới; phần máy chủ của U4 chỉ thêm cổng `ITurnstileVerifier`, cấu hình `Turnstile__*` và mã lỗi `turnstile_failed`. Quay về image U3 chỉ cần bỏ `Turnstile__*` hoặc để yên (U3 bỏ qua cấu hình lạ), nhưng khi đó `login` không còn đòi token và L1 cũ không gửi token. | Test script triển khai; ghi chú rollback trong `deploy/README.md` |
| NFR8.22 | Lệch phiên bản giữa API và admin khi deploy: admin mới gửi `turnstileToken` tới API cũ (trường thừa bị bỏ qua) và admin cũ gọi API mới (thiếu token nên `403 turnstile_failed`); `deploy.yml` đưa API và admin lên cùng lần nên cửa sổ lệch ngắn; điều kiện tiên quyết (tạo widget Turnstile cho hostname admin, đặt khóa vào `shared/.env`) và thứ tự ghi vào `deploy/README.md` ở Code Generation (BR32.5 chỉ nêu điều kiện tiên quyết). | Ghi chú thiết kế; `smoke.mjs` (hiện chỉ gọi health và đo độ trễ) thêm một lời gọi `login` với token giả mong `403` khi đăng nhập admin bật, và bỏ qua lời gọi đó khi đăng nhập admin tắt |
| NFR8.23 | Cloudflare sự cố không làm sập API: lỗi và hết hạn của `siteverify` thành `403 turnstile_failed` có kiểm soát (NFR1.31), không ném lỗi ra ngoài, không giữ kết nối quá 5 giây. Hệ quả chấp nhận được là chủ site không đăng nhập được lúc đó; đường vào khi đó là `seed-admin` trên VPS. | Test tích hợp với bộ xác minh ném lỗi và chậm |
| NFR8.24 | Khung admin chịu lỗi: `session` lỗi mạng hoặc 5xx ở lần tải đầu cho Alert kèm Thử lại mà sidebar vẫn dùng được; lần kiểm nền khi tab hiện lại lỗi mạng hoặc 5xx không đổi gì trên màn hình (BR27.2, BR30.2). | Test Vitest + MSW cho từng trường hợp |
| NFR8.25 | Khi phiên hết hạn, trạng thái đã đăng nhập và cờ đã đóng nhắc bị xóa và admin về L1 với toast hết phiên; không quay lại trang cũ sau khi đăng nhập lại (BR30.1). | Test Vitest; E2E hết phiên (Q3) |
| NFR8.26 | Lần kiểm nền khi tab hiện lại không gọi chồng và cách nhau tối thiểu 30 giây tính từ lúc lần trước bắt đầu (BR30.2). | Test Vitest với đồng hồ giả và sự kiện `visibilitychange` lặp |
| NFR8.27 | Widget Turnstile chịu lỗi: script bị chặn hoặc mất mạng hiện Alert dịch được kèm nút tải lại widget; token hết hạn hoặc lỗi thì nút Đăng nhập khóa lại và widget tự lấy token mới (BR32.4). | Test Vitest với widget giả; E2E token hết hạn bằng cách đặt lại widget |

## Assumptions & Open Questions

### Assumptions

- Chỉ chạy một bản API và một bản admin ở production nên lệch phiên bản chỉ xảy ra trong vài giây của một lần deploy. [assumption]
- Smoke test sau deploy gọi `login` với token giả để xác nhận API đã áp dụng Turnstile; cách làm cụ thể chốt ở Code Generation. [assumption]

### Open questions

None.

## Sources

- `construction/u4-admin-shell/functional-design/rules.md`, `functional-spec.md`
- `construction/u3-lockout-limits/nfr-requirements/reliability-requirements.md`
- `inception/requirements-analysis/requirements.md`
