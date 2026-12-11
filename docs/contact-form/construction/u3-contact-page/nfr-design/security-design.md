# Security Design – u3-contact-page

Căn cứ: `security-requirements.md`, `functional-spec.md`, `contract-summary.md` (C1, C6).

## Bật tính năng và khóa (NFR1.3)

- Một hàm cấu hình duy nhất trả "bật" khi `FEATURE_CONTACT` bật và `TURNSTILE_SITE_KEY` khớp `^[0-9A-Za-z_-]+$`; mọi nơi (dock, trang, nút, sitemap, CSP) dùng hàm này. Thiếu khóa khi cờ bật: ghi một lỗi lúc khởi động, không in giá trị.
- Site key đọc ở máy chủ lúc chạy và truyền xuống form. Container web không nhận secret key.

## CSP (NFR3.1)

Hàm dựng CSP nhận thêm một cờ; khi bật: thêm `https://challenges.cloudflare.com` vào `script-src` và thêm chỉ thị `frame-src 'self' https://challenges.cloudflare.com`. Khi tắt: chuỗi CSP giống hệt hiện nay (test so cả chuỗi).

## Không để dữ liệu lọt ra (NFR1.1, NFR1.2, NFR9.1)

- Form có `method="post"`; nút Gửi bị vô hiệu trong HTML dựng ở máy chủ và chỉ bật sau khi trang tương tác được; có `noscript`.
- Không `console.*` trong code form; lỗi mạng không được ghi kèm yêu cầu.
- Không dùng cookie hay localStorage; E2E so khóa localStorage trước và sau khi gửi (chỉ được có khóa giao diện sẵn có) và liệt kê cookie.

## Vòng đời Turnstile (NFR3.2)

| Trạng thái | Sự kiện | Sang |
|---|---|---|
| chưa tải | đổi giá trị ô, hoặc bấm Gửi | đang tải |
| đang tải | có token | có token |
| đang tải | script lỗi, widget báo lỗi, hoặc quá 10 giây | hỏng |
| hỏng | token đến muộn | có token |
| hỏng | bấm Gửi | đang tải: script chưa chạy được thì gỡ thẻ và chèn lại; đã chạy thì dựng lại widget |
| có token | hết hạn, sau lần gửi bất kỳ đã gọi API, đổi sáng/tối | đang tải |

Rời trang thì gỡ widget và hủy hẹn giờ.

## Chống lạm dụng phía trang (NFR3.3)

Honeypot `website`: ngoài màn hình, khung `aria-hidden`, `tabindex="-1"`, `autocomplete="off"`. Ba ô chỉ đọc khi đang gửi, để chữ gõ thêm không bị xóa lúc nhận 202.

## Liên kết quyền riêng tư

Máy chủ web hỏi trang `privacy` qua đúng hàm mà trang `/privacy` dùng; có trang thì hiện liên kết; không có hoặc API lỗi thì chỉ hiện câu ghi chú, form vẫn dùng được.

## Môi trường test (C6)

`docker-compose.e2e.yml`: api nhận `Contact__Enabled: 'true'`, `Contact__PermitLimit: '1000'`, `Contact__ExpectedHostname: ''`; web nhận `FEATURE_CONTACT: 'true'`, `TURNSTILE_SITE_KEY` bằng khóa thử công khai. Secret thử đã có sẵn. Không cần giả lập IP: yêu cầu đi qua web, api coi địa chỉ của web là người gửi.

Production: `docker-compose.yml` chỉ thêm `TURNSTILE_SITE_KEY` cho web; API từ chối khóa thử và hạn mức khác 3/giờ như `u1-contact-api` đã làm.
