# Performance Requirements – u11-site-branding

Đầu vào: `functional-design/functional-spec.md` và `rules.md`, `requirements.md` (NFR2, NFR5, NFR8, NFR21, NFR22, NFR24), `contract-summary.md` (C8b, C11, C12) và `nfr-requirements-questions.md` ([Q1], [Q2], [Q3]). Mọi thời gian là p95 ở API trừ khi nêu khác; đo trên cấu hình VPS hiện có.

| ID | Yêu cầu | Mục tiêu | Cách đo | Nguồn |
|---|---|---|---|---|
| NFR2.7 | Từ lúc API trả lưu cài đặt thành công tới lần tải trang công khai kế tiếp hiện giá trị mới (logo, theme, favicon, tên site, bản quyền) | ≤ 10 giây | Test tích hợp: lưu rồi tải trang đến khi thấy giá trị mới, bấm giờ | NFR2, BR21.6 |
| NFR2.8 | Public site tự hết hạn bộ nhớ đệm cài đặt theo thời gian làm lưới an toàn khi tín hiệu làm mới bị mất | Tối đa 5 phút (như NFR2.2 của U6) | Test cấu hình thời gian sống của lời gọi C11 | [Q3], NFR2.2 |
| NFR22.1 | Thời hạn chờ của Public site cho lời gọi C11 | 1 giây; quá hạn thì dùng mặc định, trang vẫn dựng, kết quả mặc định đó không lưu cache dưới thẻ `branding` | Test với API giả chậm 1,5 giây: trang trả 200 với giao diện mặc định; lần đọc thành công kế tiếp thay được, và trang HTML kế tiếp trả đúng theme cấu hình (kiểm ở mức trang, không chỉ ở cache dữ liệu) | [Q1], BR27.2, BR27.3 |
| NFR22.2 | Trang đăng nhập Admin đọc C11 | Hiện ngay bằng giao diện mặc định, không chờ; thời hạn chờ của lời gọi 1,5 giây; áp giá trị cấu hình khi về; lỗi, quá hạn hoặc phản hồi không phải JSON thì giữ mặc định; không làm đăng nhập chậm hơn | Test giao diện với API giả chậm và với phản hồi HTML | [Q2], BR27.2 |
| NFR22.3 | Endpoint đọc công khai `GET /api/public/branding` | p95 ≤ 50 ms với một bản ghi và hai truy vấn nhỏ (bản ghi và kích thước ảnh); không quét bảng | Test tích hợp trên cơ sở dữ liệu thật | NFR22 |
| NFR23.1 | Phản hồi C11 có `Cache-Control: public, max-age=60` | Trình duyệt giữ tối đa 60 giây (Cloudflare chỉ cache nếu có Cache Rule, hiện không có và không được thêm cho C11 vì làm mất bảo đảm 10 giây khi không có purge); giá trị mới tới Public site không qua bộ đệm này vì Public site gọi API trực tiếp | Test kiểm tra tiêu đề; Public site và API cùng mạng nội bộ | [Q3] |
| NFR2.12 | Độ tươi của trang đăng nhập Admin sau khi lưu cài đặt | Thấy giá trị mới sau tối đa 60 giây (hết `max-age`); chấp nhận được vì trang này không phải trang công khai; khung Admin sau lưu ở A7 đọc lại ngay (BR27.2) | Test giao diện với tiêu đề cache | [Q3], FR27.1 |
| NFR22.4 | Lưu cài đặt (kiểm tra, giao dịch, đăng ký ảnh, gửi tín hiệu làm mới) | p95 ≤ 500 ms | Test tích hợp với ảnh thật trong Media | NFR22, BR21.3 |
| NFR21.1 | Public site đạt chất lượng với mọi theme | Mỗi trong 5 theme × 2 chế độ: Lighthouse Performance và Accessibility ≥ 95; không lỗi axe nghiêm trọng | Lighthouse CI và `@axe-core/playwright` ma trận 5 × 2 | NFR21, NFR8 |
| NFR21.2 | Logo không làm xê dịch bố cục | CLS không tăng so với trước U11; logo có `width` và `height` | Lighthouse CI so với số đo trước U11 | NFR21, BR22.7 |
| NFR21.3 | Tương phản mọi cặp chữ và nền của mọi theme, hai chế độ | ≥ 4,5:1 chữ thường; ≥ 3:1 chữ lớn và thành phần giao diện | Kiểm tra tự động trên bảng màu trong gói token, chạy trong `verify.ps1` | NFR21, BR24.3 |
| NFR21.4 | Dung lượng bundle của web không tăng đáng kể do năm theme | Trong giới hạn bundle của `verify.ps1`; theme chỉ là giá trị CSS biến | Kiểm tra dung lượng bundle | NFR5 |

## Chất lượng giao diện và mã

| ID | Yêu cầu | Mục tiêu | Cách đo | Nguồn |
|---|---|---|---|---|
| NFR5.3 | Sàn coverage của mã U11 | ≥ 80% line coverage cho backend và UI (web và admin) | `scripts/checks/coverage.ps1` trong `verify.ps1` | NFR5, team.md |
| NFR5.4 | Kiểm tra trước khi đề nghị duyệt và trước merge | `pwsh -File scripts/verify.ps1` xanh; `ci.yml` xanh; `test.yml` (E2E, Lighthouse) xanh trước merge | Chạy các lệnh trên | NFR5, NFR25, team.md |
| NFR24.1 | Trợ năng của màn hình A7 | Dùng bằng bàn phím; nhãn cho mọi điều khiển; không dùng màu làm dấu hiệu duy nhất (kể cả thẻ theme); dùng được từ 360 px; không lỗi axe nghiêm trọng; Lighthouse Accessibility ≥ 95 | Playwright bàn phím, axe, Lighthouse CI | NFR24, NFR8 |

## Sources

- `inception/requirements-analysis/requirements.md` (NFR2, NFR5, NFR8, NFR21 đến NFR25)
- `functional-design/rules.md` (BR21.3, BR21.6, BR22.7, BR24.3, BR27.2, BR27.3)
- `nfr-requirements-questions.md` ([Q1], [Q2], [Q3])

## Assumptions & Open Questions

- Mục tiêu p95 ≤ 50 ms của NFR22.3 và ≤ 500 ms của NFR22.4 là ước lượng theo quy mô một bản ghi, chưa đo; được kiểm ở test tích hợp, không phải điều kiện chặn. [assumption]
