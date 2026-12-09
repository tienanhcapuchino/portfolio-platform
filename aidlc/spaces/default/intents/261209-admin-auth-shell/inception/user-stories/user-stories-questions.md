# User Stories – câu hỏi (trang admin U4)

Bối cảnh: `requirements.md` của intent này có 11 nhóm FR (FR1–FR11) và 9 NFR, tất cả xoay quanh một người dùng là chủ site. Các phần đã chốt (khóa 60 phút, bộ đếm chung, lệnh seed và reset 2FA trên VPS, không đổi mật khẩu, ngôn ngữ theo trình duyệt) được dùng lại, không hỏi lại. Kế hoạch story: định dạng INVEST, tiêu chí chấp nhận dạng Given/When/Then, ưu tiên MoSCoW. Chỉ hỏi những chỗ cần bạn quyết.

## Q1. [Persona] Số persona

Intent chỉ có một người dùng thật là chủ site, nhưng có hai "vai" khác nhau: người dùng admin trên trình duyệt và người vận hành chạy lệnh trên VPS.

- A. Một persona "Chủ site", có hai ngữ cảnh (trên trình duyệt, và trên VPS)
- B. Hai persona: "Chủ site" (trình duyệt) và "Người vận hành VPS" (lệnh seed, reset 2FA)
- X. Other (please specify)

[Answer]: B. Hai persona: "Chủ site" (trình duyệt) và "Người vận hành VPS" (lệnh seed, reset 2FA)

## Q2. [Cách chia story] Mức hạt của story

- A. Theo luồng người dùng: khoảng 10–12 story (đăng nhập, bước 2 TOTP, mã khôi phục, thiết lập 2FA, khóa tài khoản, phiên và đăng xuất, trang chủ admin, ngôn ngữ, lệnh seed, lệnh reset 2FA, giới hạn tần suất)
- B. Theo nhóm FR: khoảng 6–7 story lớn hơn, mỗi story nhiều tiêu chí chấp nhận
- X. Other (please specify)

[Answer]: A. Theo luồng người dùng: khoảng 10–12 story

## Q3. [Ưu tiên] Cách xếp MoSCoW

- A. Must: đăng nhập, 2FA, thiết lập 2FA, mã khôi phục, khóa, phiên/đăng xuất, trang chủ admin, lệnh seed. Should: lệnh reset 2FA, giới hạn tần suất, ngôn ngữ VI/EN. Could: nhắc "còn N mã" đóng được, sáng/tối
- B. Tất cả Must trừ sáng/tối và nhắc "còn N mã" (Could), vì lệnh reset 2FA và giới hạn tần suất là điều kiện an toàn để dùng thật
- X. Other (please specify)

[Answer]: B. Tất cả Must trừ sáng/tối và nhắc "còn N mã" (Could), vì lệnh reset 2FA và giới hạn tần suất là điều kiện an toàn để dùng thật

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
