# Frontend Components – u3-contact-page

Căn cứ: `functional-spec.md`, `mockups.md` (P7), `interaction-spec.md`. Chỉ ứng dụng web công khai.

## Cây thành phần

```text
ContactPage (dựng ở máy chủ; 404 khi tắt)
├── tiêu đề h1, mô tả ngắn
├── ContactForm (chạy ở trình duyệt)
│   ├── TextField: Tên
│   ├── TextField: Email
│   ├── TextArea: Nội dung + CharacterCounter
│   ├── HoneypotField (ẩn)
│   ├── TurnstileField
│   ├── nút Gửi
│   └── ContactToast (vùng aria-live luôn có mặt)
└── PrivacyNote (một dòng + liên kết /privacy)
```

## Thành phần

| Thành phần | Đầu vào | Trạng thái giữ | Ghi chú |
|---|---|---|---|
| ContactPage | ngôn ngữ | không | Đọc "bật" và site key ở máy chủ; metadata và sitemap theo mục 1 của spec |
| ContactForm | ngôn ngữ, site key, chuỗi đã dịch | giá trị ba ô, honeypot, lỗi từng ô, đang gửi, toast | Điều phối luồng mục 2 |
| TurnstileField | site key, ngôn ngữ, giao diện sáng/tối, "được phép tải" | trạng thái mục 4 | Báo token (hoặc mất token, hỏng) lên form; nhận lệnh làm mới; giữ sẵn chiều cao widget |
| HoneypotField | giá trị | không | Tên `website`; đặt ngoài màn hình, ẩn với trình đọc màn hình, không nhận focus, tắt tự điền |
| CharacterCounter | số ký tự sau khi cắt, giới hạn 5000 | không | Chỉ đọc lên khi còn từ 100 ký tự trở xuống hoặc đã vượt |
| ContactToast | loại (thành công, lỗi), nội dung | không | Nút đóng dùng được bằng bàn phím; thành công tự ẩn sau 8 giây, lỗi không tự ẩn; toast mới thay toast cũ |
| PrivacyNote | ngôn ngữ | không | Luôn hiện, kể cả khi `/privacy` chưa có nội dung ở ngôn ngữ đó (trang đó tự báo) |

## Trợ năng

- Mỗi ô có nhãn; khi lỗi có `aria-invalid` và `aria-describedby` trỏ tới dòng lỗi; lỗi bằng chữ, không chỉ bằng màu.
- Thứ tự Tab: Tên, Email, Nội dung, Turnstile, Gửi, liên kết Chính sách riêng tư. Honeypot nằm ngoài thứ tự này.
- Nút Gửi khi đang gửi vẫn đọc được nhãn "Đang gửi…".

## Chỗ sửa trong web hiện có

| Chỗ | Thay đổi |
|---|---|
| Cấu hình web | "Bật" của liên hệ cần cả cờ và site key hợp lệ; ghi lỗi khi khởi động nếu thiếu |
| Dock | Không đổi (đã đọc cờ chung) |
| Trang chủ | Đổi nhãn nút từ "Liên hệ" thành "Liên hệ với tôi" (và bản tiếng Anh "Contact me") |
| Trang CV | Thêm nút "Liên hệ với tôi" khi bật |
| Sitemap | Thêm `/contact` khi bật |
| CSP | Thêm nguồn Turnstile cho script và frame khi bật |
| Chuỗi vi/en | Nhãn, lỗi, toast, ghi chú quyền riêng tư, dòng báo cần JavaScript |
| Compose, `.env.example`, README | Truyền `TURNSTILE_SITE_KEY` cho web |

Các test hiện có bật `FEATURE_CONTACT` mà không có site key sẽ phải đặt thêm site key.

## Tích hợp API

Một lời gọi duy nhất: `POST /api/public/contact`, kiểu yêu cầu và mã lỗi lấy từ client sinh từ hợp đồng (C1). Không gọi API nào khác.

## Kiểm thử cần có (chi tiết ở kế hoạch code)

- Component: từng nhánh của bảng kết quả, giữ nội dung, bấm đúp, thời điểm tải Turnstile, honeypot.
- Trang và cấu hình: bốn tổ hợp cờ/site key, lối vào, sitemap, CSP.
- E2E: gửi thành công, lỗi trường, khóa thử Turnstile, thông báo lỗi; axe; chỉ có cookie của Turnstile sau khi tải trang và sau khi gõ.
- Lighthouse `/contact` ≥ 95.
