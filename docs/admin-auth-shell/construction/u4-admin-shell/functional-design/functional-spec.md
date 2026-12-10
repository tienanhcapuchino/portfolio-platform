# Functional Spec – u4-admin-shell

Đầu vào: `entities.md` và `rules.md` (cùng Unit), `unit-of-work.md` (U4), `unit-of-work-story-map.md`, `stories.md` (US4.1, US5.1, US5.2, US6.1), `requirements.md` (FR5.2, FR7, FR8, FR9), `mockups.md` (H1), `contract-summary.md` (C1: endpoint `session`, `logout`), `functional-spec.md` của U1, U2 và U3, và [Q1]–[Q4].

U4 hoàn thiện khung admin đã có ở U1: sidebar tám mục mờ, khối trạng thái bảo mật, hai thông báo mã khôi phục, nút sáng/tối, thông báo hết phiên và đăng xuất, ngăn kéo dưới 1024 px, song ngữ cho mọi màn và kiểm tra trợ năng. **Không có endpoint, bảng hay cột mới**; U4 dùng `session` và `logout` đã có. Điểm thêm sau khi mở lại thiết kế ([Q5]–[Q8]): `login` nhận thêm trường `turnstileToken` và có thêm phản hồi `403 turnstile_failed`, máy chủ gọi `siteverify` của Cloudflare, và L1 có widget Turnstile (W7, BR32).

## Luồng chính

### W1. Vào khung admin và thấy trạng thái (BR26, BR27)

1. Đăng nhập xong (bước 2 hoặc thiết lập 2FA của U2), admin vào khung: header (logo, `[VI|EN]`, nút sáng/tối, menu tài khoản), sidebar, vùng chính.
2. `session` chưa trả về: header và sidebar hiện ngay; vùng chính hiện khung chờ (`aria-busy`). Cảnh báo mã khôi phục chưa hiện vì chưa biết số mã (BR27.2).
3. `session` trả về: lời chào kèm email (`h1`) và khối trạng thái bảo mật (xác minh hai bước: đã bật; mã khôi phục còn lại: N) (BR27.1).
4. `session` lỗi mạng hoặc 5xx: Alert lỗi kèm nút Thử lại trong vùng chính; sidebar và menu tài khoản vẫn dùng được (BR27.2). Lỗi `session_expired` hoặc `unauthenticated` đi theo W4.
5. Sidebar có tám mục mờ (`aria-disabled`, chữ "Sắp có" cho trình đọc màn hình, không nhận Tab, bấm không làm gì) và mục Đăng xuất (BR26.1). Dưới 1024 px sidebar là ngăn kéo mở bằng nút menu (BR26.2).

### W2. Cảnh báo và nhắc mã khôi phục (BR28)

1. Còn ≤ 2 mã (`recoveryCodesRemaining` là 2, 1 hoặc 0): cảnh báo nổi bật dưới header ở mọi trang, `role="status"`, không đóng được, kèm một câu hướng dẫn chạy `reset-admin-2fa` trên VPS rồi thiết lập lại 2FA (BR28.1, [Q4]).
2. Phiên này tạo bằng mã khôi phục (`usedRecoveryCodeThisSession`): ở trang chủ có nhắc "Còn N mã khôi phục" đóng được (BR28.2).
3. Bấm đóng nhắc: ghi `expiresAt` của phiên vào `sessionStorage`; nhắc không hiện lại khi tải lại hoặc quay lại trang chủ trong tab này; cảnh báo ở bước 1 vẫn hiện (BR28.3, [Q2]).
4. Đăng xuất, hết phiên, đăng nhập mới hoặc hoàn tất thiết lập 2FA xóa cờ, và cờ không khớp `expiresAt` bị bỏ qua, nên phiên sau bắt đầu với nhắc chưa đóng (BR28.4).

### W3. Sáng/tối (BR29)

1. Lần đầu: theme theo hệ điều hành và đổi theo nếu hệ điều hành đổi.
2. Bấm nút sáng/tối ở header: chuyển theme, lưu lựa chọn ở `localStorage`; lần sau lựa chọn thắng hệ điều hành.
3. Theme áp dụng cho mọi màn, gồm L1, L2, E1 và khung; giá trị lưu không hợp lệ bị bỏ qua.

### W4. Hết phiên (BR30.1, BR30.2, BR30.3)

1. Một lời gọi API của admin trả `session_expired` hoặc `unauthenticated`: xóa trạng thái và cờ đã đóng, về L1 và hiện toast "Phiên đã hết hạn, hãy đăng nhập lại" (góc trên phải, `role="status"`, tự tắt sau 6 giây, theo mockup). Sau khi đăng nhập lại vào trang chủ, không quay lại trang cũ.
2. Tab chuyển từ ẩn sang hiện khi đã đăng nhập: gọi lại `session` một lần (không quá một lần mỗi 30 giây). Kết quả hết phiên đi theo bước 1; lỗi mạng của lần kiểm nền không đổi gì trên màn hình; nút Thử lại chỉ dành cho lần tải đầu ([Q3]).
3. Không có bộ hẹn giờ gọi định kỳ khi tab đứng yên; phiên bỏ quên vẫn hết sau 8 giờ không hoạt động.
4. Mở trang admin khi chưa có phiên: về L1 như U1 (BR30.3).

### W5. Đăng xuất (BR30.4)

1. Bấm Đăng xuất (sidebar hoặc menu tài khoản): khóa nút, gọi `logout`.
2. Thành công: xóa trạng thái và cờ đã đóng, về L1 kèm toast "Đã đăng xuất".
3. Thất bại (mạng, 5xx): ở lại khung, hiện lỗi và cho thử lại; không giả vờ đã đăng xuất.

### W6. Ngôn ngữ và lỗi (BR31)

1. Nút `[VI|EN]` ở L1 và header; mặc định theo trình duyệt, nhớ lựa chọn, `lang` của trang đổi theo.
2. Mọi chuỗi mới của U4 có đủ hai bản; lỗi từ API dịch theo mã ổn định, mã lạ dùng thông báo chung (BR31.2).

### W7. Xác minh bot ở bước 1 (BR32)

1. L1 tải widget Turnstile (theme và ngôn ngữ theo admin); nút Đăng nhập khóa tới khi có token (BR32.4).
2. Gửi form: `POST /api/admin/auth/login` mang `turnstileToken`. Thứ tự (sửa có chủ ý BR21.1 chỉ cho `login`): giới hạn tần suất, bảo vệ chung và kiểm đầu vào của email và mật khẩu (`403`, `400`, `422`), **xác minh Turnstile** (token thiếu hoặc quá 2048 ký tự cũng là `403 turnstile_failed`), cổng khóa 423, băm mật khẩu (BR32.2).
3. Cloudflare báo token không hợp lệ, hoặc không trả lời trong 5 giây (không thử lại, tối đa 20 lời gọi đồng thời): `403 turnstile_failed`, không cộng bộ đếm lỗi, không SecurityEvent, không xóa `pf_pending` (BR32.3). L1 hiện Alert dịch được và đặt lại widget.
4. Mọi phản hồi lỗi khác (401, 423, 429, 5xx) cũng đặt lại widget vì token đã dùng.
5. Bước 2 và thiết lập 2FA không đòi token (BR32.1). Production không khởi động khi đăng nhập admin bật mà thiếu khóa (BR32.5); CSP chỉ nới cho `challenges.cloudflare.com` (BR32.6).

**Bề mặt bị ảnh hưởng (làm ở Code Generation):** hợp đồng OpenAPI của `login` (trường `turnstileToken`, phản hồi `403 turnstile_failed`) và api-client sinh lại; `ErrorCodes.cs`, `ErrorMap` của admin (thêm `turnstile_failed`) và `authApi.ts`; cổng `ITurnstileVerifier` cùng bộ xác minh giả cho test; MSW và test Vitest của L1; `AdminApiHost` và các test tích hợp gọi `login` (kể cả test 429 của U3, vì mỗi lần gửi cần token); các spec E2E của U1 đến U3 (dùng khóa test); `docker-compose.yml`, `docker-compose.e2e.yml`, `release.sh`, `40-runtime-config.sh`, `nginx.conf`, `nginx.e2e.conf` và `deploy/README.md`.

## Trạng thái màn hình

| Màn hoặc thành phần | Trạng thái |
|---|---|
| Khung (header, sidebar) | Luôn hiện sau đăng nhập; ngăn kéo dưới 1024 px |
| Trang chủ | Đang tải (khung chờ), lỗi (Alert + Thử lại), đã có dữ liệu (lời chào + trạng thái bảo mật) |
| Cảnh báo ≤ 2 mã | Ẩn khi chưa biết số mã hoặc còn ≥ 3 mã; hiện ở mọi trang khi còn 2, 1, 0 mã |
| Nhắc "Còn N mã" | Hiện khi phiên tạo bằng mã khôi phục và chưa đóng; ẩn sau khi đóng (tới khi phiên kết thúc) |
| L1 | Toast "Đã đăng xuất" (thay dòng cố định hiện có) và toast hết phiên giữa chừng (biến thể mới, khác `expired` của vé bước 2); nút sáng/tối như mockup |

## Trường hợp biên

- Còn 0 mã: cảnh báo ghi "Hết mã khôi phục"; chủ site vẫn đăng nhập được bằng TOTP.
- Vừa dùng mã khôi phục và còn ≤ 2 mã: nhắc đóng được và cảnh báo không đóng được cùng hiện; đóng nhắc chỉ ẩn nhắc.
- Hai tab: cờ đã đóng chỉ có ở tab đã đóng nhắc, nên mở tab mới trong cùng phiên thì nhắc hiện lại (độ lệch có chủ ý khỏi AC5.2.2, [Q2]); hết phiên ở một tab được tab kia thấy ở lời gọi API kế tiếp hoặc khi tab đó được chú ý lại.
- Quay lại tab sau hơn 8 giờ không hoạt động: `session` trả hết phiên, về L1 kèm thông báo.
- Hệ điều hành đổi chế độ khi đã có lựa chọn sáng/tối: lựa chọn của chủ site giữ nguyên.
- Giá trị `admin-theme` bị sửa tay thành chuỗi lạ: bỏ qua, theo hệ điều hành.
- Đăng xuất lỗi mạng: khung còn đó, cờ đã đóng không bị xóa (chỉ xóa khi đăng xuất thành công).

## Sơ đồ trạng thái thông báo mã khôi phục

```mermaid
stateDiagram-v2
    [*] --> An: số mã chưa biết hoặc còn ≥ 3 và chưa dùng mã khôi phục
    An --> CanhBao: số mã ≤ 2
    An --> Nhac: phiên tạo bằng mã khôi phục
    Nhac --> Da_dong: bấm đóng (sessionStorage)
    CanhBao --> CanhBao: tải lại trang (luôn hiện)
    Da_dong --> An: phiên kết thúc (cờ bị xóa)
```

Ghi chú: cảnh báo (BR28.1) và nhắc đóng được (BR28.2) là hai thông báo độc lập; khi cả hai điều kiện đúng chúng cùng hiện, và đóng nhắc chỉ ẩn nhắc, cảnh báo vẫn còn.

<!-- Text fallback: Thông báo ẩn khi chưa biết số mã hoặc còn từ 3 mã và chưa dùng mã khôi phục; cảnh báo hiện khi còn từ 2 mã trở xuống và luôn hiện lại sau khi tải trang; nhắc hiện khi phiên tạo bằng mã khôi phục và chuyển sang đã đóng khi bấm đóng; cờ đã đóng bị xóa khi phiên kết thúc. -->

## Tóm tắt quy tắc (dẫn xuất từ rules.md)

| Quy tắc | Nội dung |
|---|---|
| BR26.1–BR26.3 | Sidebar tám mục mờ và Đăng xuất, ngăn kéo dưới 1024 px, cấu trúc trợ năng và không cuộn ngang |
| BR27.1–BR27.2 | Lời chào và khối trạng thái bảo mật từ `session`; khung chạy khi đang tải hoặc lỗi |
| BR28.1–BR28.4 | Cảnh báo ≤ 2 mã không đóng được; nhắc "Còn N mã" đóng được; cờ ở sessionStorage; xóa khi phiên kết thúc |
| BR29.1–BR29.2 | Sáng/tối theo hệ điều hành, nhớ lựa chọn, tương phản ở cả hai theme |
| BR30.1–BR30.4 | Hết phiên về L1 kèm thông báo; kiểm một lần khi tab được chú ý lại; chưa đăng nhập về L1; đăng xuất |
| BR31.1–BR31.2 | Đủ hai ngôn ngữ cho mọi chuỗi; lỗi dịch theo mã ổn định |
| BR32.1–BR32.6 | Turnstile ở bước 1: token bắt buộc, đặt sau kiểm đầu vào và trước cổng khóa, fail-closed không cộng bộ đếm, widget ở L1, khóa qua môi trường và production từ chối khi thiếu, CSP chỉ nới cho Cloudflare |

## Assumptions & Open Questions

### Assumptions

- Phạm vi hai mục Could (nút sáng/tối, nhắc "Còn N mã"), nơi nhớ cờ đóng, cách phát hiện hết phiên và nội dung cảnh báo theo [Q1]–[Q4]. [assumption]
- Phản hồi `session` của U2 đủ các trường cần dùng (kể cả `expiresAt`); phần khung của U4 không đổi hợp đồng API, chỉ `login` đổi vì BR32. [assumption]
- Xác minh bot (Cloudflare Turnstile, chỉ bước 1, fail-closed, trong U4) là yêu cầu thêm của chủ dự án sau NFR Requirements ([Q5]–[Q8]); nó sửa luồng đăng nhập của U1 (thêm trường vào `login`), thêm mã `403` vào hợp đồng và cập nhật `contract-summary.md` ở cuối Construction. [assumption]
- Mã `turnstile_failed` có trong `ErrorCodes.cs` và enum OpenAPI nhưng `contract-summary.md` chưa nêu nó; U4 dùng `403` và phân biệt với `403 forbidden` của CSRF bằng `code`. [assumption]
- Giữ `stories.md` nguyên: BR32 là yêu cầu bổ sung của chủ dự án, truy vết ghi là quy tắc dẫn xuất từ [Q5]–[Q8]; đề xuất thêm một FR vào `requirements.md` khi cập nhật tài liệu cuối Construction. [assumption]
- Lighthouse Accessibility ≥ 95 cho trang đăng nhập chạy với khóa test; nếu iframe của Cloudflare làm điểm xuống thì quyết định xử lý (loại widget khỏi phép đo hoặc hạ ngưỡng có ghi lý do) thuộc NFR Requirements. [assumption]
- Toast hết phiên và đăng xuất theo mockup (6 giây) thay cho dòng cố định hiện có ở L1 (sửa sau review vòng 1). [assumption]
- Không có màn hình tạo lại mã khôi phục trong admin; việc đó nằm ngoài phạm vi và được thay bằng câu hướng dẫn `reset-admin-2fa` ([Q4]). [assumption]

### Open questions

None.

## Sources

- `inception/user-stories/stories.md` (US4.1, US5.1, US5.2, US6.1)
- `inception/requirements-analysis/requirements.md` (FR5.2, FR7, FR8, FR9)
- `inception/refined-mockups/mockups.md` (H1)
- `inception/application-design/components.md`, `inception/units-generation/unit-of-work-story-map.md`
- `inception/contract-design/contract-summary.md` (C1)
- `construction/u1-password-login/functional-design/functional-spec.md`
- `construction/u2-two-factor/functional-design/functional-spec.md`
- `construction/u4-admin-shell/functional-design/entities.md`, `rules.md`, `functional-design-questions.md`
