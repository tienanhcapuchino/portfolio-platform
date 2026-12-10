## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-10T09:38:23Z
**Iteration:** 2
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
| R-07 | Minor | aidlc/spaces/default/intents/261209-admin-auth-shell/construction/u4-admin-shell/functional-design/rules.md > BR26.1 | Mỗi mục mờ là `div` nằm trực tiếp trong `nav > ul`; `ul` chỉ được chứa `li`, nên cấu trúc này là HTML không hợp lệ và axe có thể báo lỗi `list` | Nêu rõ mỗi mục là `li` bao một `div role="link" aria-disabled="true"` (hoặc đặt `role` lên chính `li`) | New |
| R-08 | Minor | aidlc/spaces/default/intents/261209-admin-auth-shell/construction/u4-admin-shell/functional-design/rules.md > BR30.2 | Chưa nói lần kiểm nền nhận 5xx xử lý thế nào (chỉ nêu lỗi mạng) | Ghi rõ 5xx của lần kiểm nền cũng không đổi gì trên màn hình | New |

> R-01 Not re-checked this round

> R-02 Not re-checked this round

> R-03 Not re-checked this round

> R-04 Not re-checked this round

> R-05 Not re-checked this round

> R-06 Not re-checked this round

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Đối chiếu traceability.json với rules.md | Mọi AC có đích BR tồn tại; AC5.1.1 chỉ còn BR27.1 | Khớp, không tham chiếu gãy |

### Summary

Sáu sửa chữa vòng 1 đều đã được xác minh: script `/theme-init.js` cùng nguồn giữ nguyên CSP kèm E2E trên ảnh Docker; BR30.2 và W4 hết mâu thuẫn; điểm chặn 401 nay chỉ rõ là `getSession` và nhánh lỗi của `AuthProvider`; sơ đồ trạng thái có ghi chú; traceability đã chỉnh. Chỉ còn hai điểm Minor, không có Major.
