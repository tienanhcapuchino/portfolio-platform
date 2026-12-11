# Performance Requirements – u3-contact-page

Căn cứ: `functional-spec.md`, `requirements.md` (NFR5), `contract-summary.md` (C1), `scripts/check-bundle-size.ps1`. Unit kiểu `ui` không có `rules.md`: quy tắc kiểm tra hợp lệ nằm ở mục 3 của `functional-spec.md`.

## Mục tiêu

| ID | Yêu cầu | Đo bằng |
|---|---|---|
| NFR5.1 | Lighthouse Performance của `/vi/contact` và `/en/contact` ≥ 95 | Lighthouse trong `test.yml`, cấu hình hiện có |
| NFR5.2 | JavaScript của trang liên hệ ≤ 150 KB gzip, và không trang nào khác vượt ngưỡng sau thay đổi | `scripts/check-bundle-size.ps1` trong `verify.ps1` |
| NFR5.3 | Không có yêu cầu nào tới `challenges.cloudflare.com` trước khi người xem thay đổi giá trị một ô | Test component và E2E |
| NFR5.4 | Widget Turnstile xuất hiện trong chỗ giữ sẵn, không làm xê dịch bố cục | Lighthouse CLS trong ngưỡng của NFR5.1 |

## Ngân sách

Các trang hiện có khoảng 138–140 KB gzip (bản build ngày 11/12/2026), nên phần JavaScript riêng của trang liên hệ có khoảng 10 KB. Không thêm thư viện form, toast hay kiểm tra hợp lệ; không đưa runtime nặng của client API vào bundle (chỉ dùng kiểu dữ liệu).

Không đặt mục tiêu độ trễ API riêng (giả định đã chốt ở Requirements).
