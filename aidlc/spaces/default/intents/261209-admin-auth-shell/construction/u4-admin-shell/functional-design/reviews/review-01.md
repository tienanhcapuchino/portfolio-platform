## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-10T00:00:00Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261209-admin-auth-shell/construction/u4-admin-shell/functional-design/rules.md > BR29.1 (đoạn mã chạy trước gói chính trong `index.html`), BR29.2 | Chống nháy sai theme bằng một đoạn mã nội tuyến trong `index.html`. `deploy/admin/nginx.conf` (dòng 17) đặt CSP `default-src 'self'; ...` không có `script-src` và không có `'unsafe-inline'`, nên trình duyệt chặn script nội tuyến ở production. Khi đó lớp `light`/`dark` không được đặt trước gói chính và BR29.2 ("không có nháy sai theme khi tải lại") không đạt, còn các test jsdom không phát hiện được. | Đổi thành một file script cùng origin (ví dụ `/theme-init.js`, tải đồng bộ trước gói chính như `/config.js` hiện có), không dùng script nội tuyến. Ghi rõ không nới CSP. Thêm một kiểm tra E2E trên ảnh Docker thật rằng lớp theme đã có ngay khi tải và không có lỗi CSP trong console. Kiểm tra `deploy/admin/nginx.e2e.conf` cùng CSP. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261209-admin-auth-shell/construction/u4-admin-shell/functional-design/rules.md > BR30.2; functional-spec.md > W4 bước 2 và mục Trường hợp biên | BR30.2 tự mâu thuẫn. Một câu nói lần kiểm nền "giữ nguyên dữ liệu đang hiện khi lỗi mạng, không đặt lại về trạng thái chờ", câu sau nói lỗi mạng "giữ khung và để nút Thử lại (BR27.2)". Nút Thử lại chỉ có ở trạng thái `loadFailed`, mà `stateFor` hiện tại khi lỗi trả `session: null, loadFailed: true` (làm mất dữ liệu). Hai cách đọc cho hai kết quả test khác nhau. | Chọn một hành vi. Đề xuất: lỗi mạng của lần kiểm nền thì giữ nguyên dữ liệu và không hiện lỗi; chỉ `session_expired` hoặc `unauthenticated` mới đổi giao diện. Sửa BR30.2, W4 và Trường hợp biên cho khớp. Nêu rằng `stateFor` phải phân biệt lần kiểm nền với lần tải đầu. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261209-admin-auth-shell/construction/u4-admin-shell/functional-design/rules.md > BR30.1 (câu "401 từ `logout` cũng đi theo nhánh này"); functional-spec.md > W4 | Hai khẳng định sai so với mã hiện có. (1) `LogoutAsync` là `AllowAnonymous` và luôn trả 204 (kể cả cookie hỏng), nên `logout` không bao giờ trả 401. (2) Không có "lớp gọi API dùng chung" chặn 401: `lib/api.ts` chỉ tạo client, còn việc đọc lỗi nằm riêng từng hàm trong `authApi.ts` và chỉ `getSession` là lời gọi cần phiên. | Bỏ ý "401 từ `logout`". Chỉ rõ điểm chặn là `getSession`/`AuthProvider` ở U4, và nếu muốn một lớp chặn chung thì ghi đó là thành phần mới cần dựng. Giữ ghi chú rằng `logout` thất bại do mạng vẫn theo BR30.4. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261209-admin-auth-shell/construction/u4-admin-shell/functional-design/rules.md > BR26.1 | Mục mờ là `div` mang `aria-disabled` "kèm vai trò mục điều hướng", nhưng ARIA không có vai trò "mục điều hướng" nào. `aria-disabled` trên `div` không có role dễ bị axe báo lỗi, trong khi BR26.3 đòi không có lỗi axe nghiêm trọng. | Nêu vai trò cụ thể: ví dụ `<nav>` chứa `ul`, mỗi mục `role="link"` với `aria-disabled="true"` và không `tabindex`, hoặc `li` có `aria-disabled`. Ghi rõ test axe phải chạy với sidebar đầy đủ. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261209-admin-auth-shell/construction/u4-admin-shell/functional-design/functional-spec.md > Sơ đồ trạng thái thông báo mã khôi phục | Sơ đồ chỉ cho `An` đi tới `CanhBao` hoặc `Nhac`, không mô hình được trường hợp cả hai cùng hiện (vừa dùng mã và còn ≤ 2 mã) mà văn bản BR28.3 mô tả. `Da_dong` chỉ quay về `An` dù cảnh báo vẫn có thể đang hiện. | Vẽ hai trạng thái song song (cảnh báo và nhắc) hoặc thêm chú thích rằng hai trạng thái độc lập. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261209-admin-auth-shell/construction/u4-admin-shell/functional-design/traceability.json > coverage AC5.2.2 target và AC5.1.1 | Target của AC5.2.2 viết tiếng Việt không dấu ("do lech co chu y") lẫn với phần còn lại; target của AC5.1.1 ghi BR29.1 dù BR29.1 chỉ nguồn từ AC5.1.4. | Viết lại target AC5.2.2 có dấu, đồng bộ với rules.md. Bỏ BR29.1 khỏi AC5.1.1, hoặc nêu rõ lý do (nút sáng/tối ở header của AC5.1.1). | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Đối chiếu mã: `AdminSession.ExpiresAt` (Domain/Admin/AdminSession.cs dòng 29) | Cố định = lúc tạo + `AbsoluteLifetime`, không trượt | Dùng `expiresAt` làm giá trị cờ đóng nhắc (BR28.3) là đúng và ổn định giữa các lần gọi `session`. Sửa vòng 1 này đạt. |
| Đối chiếu mã: `SessionResponse` | Có `Email`, `TwoFactorEnabled`, `RecoveryCodesRemaining`, `UsedRecoveryCodeThisSession`, `ExpiresAt` | Khớp entities.md và BR27.1. |
| Đối chiếu mã: `packages/design-tokens/css/tokens.css` | Có `:root.dark` và `:root:not(.light)` trong media `prefers-color-scheme: dark` | Cơ chế lớp `light`/`dark` ở BR29.1 khớp các biến màu hiện có. |
| Đối chiếu mã: CSP trong `deploy/admin/nginx.conf` | Không có `script-src`, không `'unsafe-inline'` cho script | Xác nhận phát hiện Major về script nội tuyến. |
| Đối chiếu: `AdminAuthEndpoints.LogoutAsync` | `AllowAnonymous`, luôn 204 | Xác nhận phát hiện Minor về "401 từ logout". |

### Summary

Các sửa vòng 1 phần lớn đúng và đầy đủ: cờ đóng nhắc theo `expiresAt` hợp lý vì `expiresAt` cố định, toast, ngăn kéo, nút sáng/tối và nhóm i18n đã nhất quán giữa rules, spec, entities và traceability. Còn một Major: đoạn mã chống nháy theme nội tuyến sẽ bị CSP của nginx admin chặn, cần chuyển thành script cùng origin; cùng với năm Minor (mâu thuẫn trong BR30.2, hai khẳng định sai về `logout` và lớp API chung, vai trò ARIA của mục mờ, sơ đồ trạng thái, traceability).
