# Sửa sau khi deploy site v2 (25/12/2026)

- Cỡ: M (lô 1–6, 8) và L nhẹ cho lô 7 (migration), kế hoạch riêng: [261225-showcase-admin.md](261225-showcase-admin.md).
- Nhánh: `fix/u15-content-polish`. Một commit sau khi đủ 8 lô và ba lệnh tầng 3 xanh. Không push.
- Trạng thái: Đã merge (PR #49) và deploy `096f206` ngày 26/12/2026.

## Các lô

| Lô  | Nội dung                                                             | Trạng thái         |
| --- | -------------------------------------------------------------------- | ------------------ |
| 1   | Khoảng trống quanh Turnstile trong form liên hệ                      | xong               |
| 2   | Trạng thái dự án "Hoàn thành" và khoảng thời gian                    | xong               |
| 3   | Chữ EN/VI, dòng nhận việc, ngày trang Privacy, CV PDF, README        | xong               |
| 4   | Ctrl K, điều hướng, danh sách dự án, bố cục, 404, favicon            | xong               |
| 5   | CV: chỉ lấy gạch đầu dòng, bỏ highlight trùng tóm tắt                | xong               |
| 6   | CSP cho Cloudflare Web Analytics                                     | xong               |
| 7   | Showcase trong admin                                                 | xong (duyệt 25/12) |
| 8   | Ảnh chia sẻ 1200×630, JSON-LD, lỗi nhỏ K18, cảnh báo không seed prod | xong               |

## Quyết định tự chọn (chủ dự án xem lại)

- Turnstile ẩn: bù khoảng cách form bằng margin âm.
- Cột thời gian của danh sách "Cũng đã làm" rộng 5rem.
- Toast xác minh hỏng cũng gọi đúng tên nút "Send the slip" / "Gửi phiếu".
- Trang dự án bỏ breadcrumb "Home", thay bằng nút về danh sách; trang Projects, CV, Contact bỏ breadcrumb.
- 404 ở gốc có header, footer, palette và skip link.
- `/media` giữ là đường dẫn trung lập.
- CV chỉ lấy highlight từ danh sách, không lấy đoạn văn.
- K16 (dấu chấm ở H1 bản VI) không tái hiện được trên prod; không đổi code.
- K13: ảnh chia sẻ vẽ lúc chạy bằng `next/og` (`/og/en`, `/og/vi`), không kèm chân dung (renderer không đọc WebP); font Geist copy từ API sang `apps/web/assets/og`. Trang dự án có ảnh bìa vẫn dùng ảnh bìa.
- K30: hình vẽ Smart Cabinet và NVR không còn khung hay lớp mờ, hình vẽ đã `aria-hidden`; không đổi code.
- K18: nút mở palette hiện trên điện thoại (ẩn chữ "Ctrl K"), khác prototype.
- K18: thứ tự dự án chung = ba case trang chủ, rồi mới nhất trước.
- K18: alt chân dung dùng "Portrait of …" khi alt nhập trong admin chỉ là tên.
- OpenAPI thật nằm ở `packages/api-client/openapi`, không phải `contracts/`.
- Xem trước trên máy dev đọc API public của prod (chỉ GET).

## Review

Lô 6 (CSP, `favicon.ico`, 404 gốc), agent `reviewer`, 25/12/2026: không có mục phải sửa. Mục nên sửa đã làm: skip link và `tabIndex` ở 404 gốc, test cho route favicon, ghi chú trong hai tài liệu hạ tầng, file này. CSP admin không đổi.

## Kiểm chứng

Chạy đêm 25/12/2026, theo yêu cầu chủ dự án (Claude tự chạy tầng 3).

| Lệnh             | Kết quả                                                                                                                                                                                   |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `verify.ps1`     | Lượt đầu 1 bước đỏ (`ui tests`: 1/482 test `shell` chập chờn, chạy riêng 5/5); chạy lại `ui tests`, `coverage floor`: xanh. Các bước khác xanh ở lượt đầu.                                |
| `e2e.ps1`        | Lượt đầu 2 đỏ (test nói theo danh sách cũ, K31); lượt hai 154 xanh, 1 đỏ (CLS 0,118 do alt chân dung dài hơn), 2 không chạy; sau khi sửa, `web-u11-branding.spec.ts -Isolated`: 6/6 xanh. |
| `lighthouse.ps1` | Chưa chạy: chủ dự án hoãn, đo và sửa sau.                                                                                                                                                 |

Sửa test e2e: `u3-public-site`, `u3-pages-and-states` đếm dòng danh sách = tổng trừ số thẻ nổi bật (K31); `web-u15-client-navigation` dùng `nav-home` (K32); `u8-contact` theo chữ toast mới (K19).

## Sửa thêm 26/12: kiểm phiên khi quay lại tab

`recheck.test.tsx` đỏ chập chờn (CI run 51902199861; máy dev 2/18 lượt): `stateRef` trong `AuthProvider.tsx` được cập nhật bằng `useEffect`, sau khi màn đã hiện. Đổi sang `useLayoutEffect`; không sửa test. Chạy lại file test 40 lượt: 40 xanh.

**Review (agent `reviewer`):** không có lỗi phải sửa hay nên sửa; hành vi xác thực không đổi. Hai khe đua rất hẹp có từ trước, chưa sửa: `stateRef` còn cũ giữa lúc `setState` và lúc commit; logout đang chờ server mà quay lại tab thì có thể hiện thêm toast "session expired".

## Sau deploy 26/12/2026

- Lỗi chủ dự án báo: ô thông báo của form liên hệ nằm dưới header cố định (`z-index` 50 dưới 80). Sửa trong PR #50 (`f26466c`), đã deploy 27/12.
- "Không thấy kiểm bot": widget Turnstile để `interaction-only` nên chỉ hiện khi Cloudflare cần; API vẫn luôn kiểm token. Không đổi.
- Thử trên prod: trình duyệt tự động thấy ô "Verify you are human" và bấm Send thì không có request nào; gọi thẳng API không token trả `422`, lần gọi tiếp theo trả `429 rate_limited`. Chưa kiểm được token giả (`403`) và chưa gửi thành công thư nào.

## Lô 11 (retest 26/12)

Chủ dự án giao; cả bốn lô con cỡ S. Nhánh `docs/u15-deploy-record`, bỏ qua bước fast-forward (chủ dự án đồng ý).

| Lô  | Nội dung                                                     |
| --- | ------------------------------------------------------------ |
| 11a | Tên dự án trong Ctrl+K xuống dòng thay vì bị cắt             |
| 11d | Thêm test mốc "Hôm nay" ở 01/2027 và 02/2027; không sửa code |
| 11b | Câu bản quyền mặc định có lại năm, theo giờ Asia/Ho_Chi_Minh |
| 11c | Mô tả chia sẻ cắt giữa câu không còn kết thúc bằng từ nối    |

Quyết định tự chọn:

- 11a: chỉ thay rule ở `globals.css` bằng `overflow-wrap: anywhere`, không bọc thêm `span`.
- 11a, test e2e: dữ liệu `seed-sample` không có dự án NHG và Factory, và danh sách được đọc ở server, nên spec ghi tên dài vào option đã vẽ để đo bố cục. Việc Enter mở đúng hai trang đó nằm ở vitest.
- 11b: tách `currentMonth` của lô 10a sang `lib/current-month.ts` để footer dùng chung.
- 11c: từ nối so theo cả từ, không phân biệt hoa thường; chuỗi chỉ còn một từ thì giữ lại.
