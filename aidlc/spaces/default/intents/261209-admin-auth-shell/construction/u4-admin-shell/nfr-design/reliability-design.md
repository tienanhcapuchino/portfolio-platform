# Reliability Design – u4-admin-shell

Đầu vào: `reliability-requirements.md` (U4 NFR Requirements), `functional-spec.md` và `rules.md` (BR26–BR32), `security-design.md` (cùng Unit), `AuthProvider.tsx`.

## 1. Triển khai và rollback (NFR8.21, NFR8.22)

U4 không có migration. Phần máy chủ chỉ thêm `ITurnstileVerifier`, cấu hình `Turnstile__*` và mã `turnstile_failed`; hợp đồng `login` thêm trường tùy chọn ở phía API (API cũ bỏ qua trường lạ). Rollback về image U3: API cũ không còn đòi token và không đọc `Turnstile__*`; admin cũ không gửi token. Lệch phiên bản trong vài giây của một lần deploy: admin mới với API cũ vẫn đăng nhập được (token bị bỏ qua); admin cũ với API mới nhận `403 turnstile_failed` cho tới khi trình duyệt tải bản mới. Điều kiện tiên quyết và thứ tự (tạo widget Turnstile cho hostname admin, đặt khóa vào `shared/.env`, rồi deploy; không rollback về U3 làm mất Turnstile mà không báo) ghi vào `deploy/README.md`. `smoke.mjs` thêm một lời gọi `login` với token giả mong `403 turnstile_failed` khi đăng nhập admin bật (cấu hình đã có biết bật hay tắt), và bỏ qua khi tắt.

## 2. Cloudflare sự cố (NFR8.23)

`TurnstileVerifier` bắt mọi ngoại lệ của `HttpClient` (`HttpRequestException`, `TaskCanceledException` do hết hạn, `JsonException`) và trả `Unavailable`; không ném ra ngoài, không thử lại, tối đa 5 giây mỗi lời gọi và 20 lời gọi đồng thời (`SemaphoreSlim.Wait(0)`), nên Cloudflare chậm không giữ hết kết nối của API. Hủy request của khách (`RequestAborted`) hủy lời gọi `siteverify`. Hệ quả chấp nhận được: chủ site không đăng nhập được trong lúc Cloudflare sự cố; đường vào khi đó là `seed-admin` trên VPS (`deploy/README.md`).

## 3. Khung admin chịu lỗi (NFR8.24, NFR8.25, NFR8.26)

`AuthProvider` giữ ba đường tải `session`: tải đầu (`checking`), tải sau đăng nhập (`openShell`, giữ khung), và **kiểm nền** mới `recheck()` khi tab hiện lại.

- `recheck()` chỉ chạy khi `state.status === 'authenticated'`, có cờ `inFlight` (không gọi chồng) và mốc `lastStartedAt` (cách lần bắt đầu trước tối thiểu 30 giây, đồng hồ lấy từ `TimeProvider` của app hoặc `Date.now` bọc được trong test).
- Kết quả: `unauthenticated` (gồm `session_expired`) → chuyển về `anonymous` với `ended: 'expired'`, xóa cờ đã đóng nhắc (`sessionStorage`), và toast hết phiên; `ok` → thay `session` bằng dữ liệu mới (kể cả số mã khôi phục); mọi kết quả khác (lỗi mạng, 5xx, `not-enabled`) **không đổi state** nên không mất lời chào, khối bảo mật hay cảnh báo mã (khác `stateFor(result, true)` đặt `session: null`).
- `getSession` ở lần tải đầu và `openShell` đi qua cùng nhánh `unauthenticated` nên mọi nơi gọi `session` đều hiện toast hết phiên khi phải; `logout` luôn trả 204 (ẩn danh được phép) nên không có nhánh 401 (BR30.1).
- Chống tranh chấp: `recheck()` đọc trạng thái hiện tại qua một `ref` (không dùng `state.status` bị đóng băng trong closure), dùng chung cờ `inFlight` và một bộ đếm thế hệ với `loadSession`; `logout`, `openShell` hoặc `login` tăng thế hệ, nên kết quả `ok` về muộn của lần kiểm nền bị bỏ nếu thế hệ đã đổi và không đưa state về `authenticated` sau khi đã đăng xuất.
- Khi nào hiện toast "hết phiên": chỉ khi trước đó trạng thái là `authenticated` (hoặc lần tải đầu trả đúng `session_expired`); khách mới mở trang và nhận `unauthenticated` thì không có toast. `ToastProvider` bọc ngoài `AuthProvider` trong `App.tsx` để `AuthProvider` gọi được `useToast()`.
- Sự kiện `visibilitychange` đăng ký trong một `useEffect` của `AuthProvider` và gỡ khi unmount; không `setInterval`.
- Khi trạng thái thành `anonymous`, `Drawer` đang mở đóng cùng lúc vì `AdminShell` bị gỡ.

## 4. Widget Turnstile chịu lỗi (NFR8.27)

`TurnstileWidget` (features/auth) quản vòng đời: nạp `api.js` bằng một promise cấp module (thất bại đặt lại promise để thử nạp lại), `render` với `callback` (có token), `expired-callback`, `error-callback`, `timeout-callback`. Hết hạn, lỗi hoặc hết thời gian: xóa token, nút Đăng nhập khóa lại (BR32.4) và gọi `reset` để lấy token mới; nạp script thất bại: Alert dịch được kèm nút "Tải lại widget" gọi lại nạp. Sau mỗi phản hồi lỗi của `login` (401, 403, 423, 429, 5xx) và khi quay lại L1 từ bước 2, widget `reset` hoặc dựng lại. Khi đổi theme hoặc ngôn ngữ, widget dựng lại với giá trị mới (`remove` rồi `render`).

## Assumptions & Open Questions

### Assumptions

- Đồng hồ cho mốc 30 giây dùng `Date.now()` bọc trong một hàm có thể thay ở test (Vitest dùng đồng hồ giả). [assumption]
- `smoke.mjs` biết đăng nhập admin bật hay tắt từ cấu hình triển khai đã có; chốt cách đọc ở Code Generation. [assumption]

### Open questions

None.

## Sources

- `construction/u4-admin-shell/nfr-requirements/reliability-requirements.md`
- `construction/u4-admin-shell/functional-design/rules.md` (BR27, BR30, BR32)
- `apps/admin/src/features/auth/AuthProvider.tsx`
