# Scope Definition – câu hỏi

Ngữ cảnh: bản ý định (`intent-statement.md`) chốt bản đầu chỉ có đăng nhập, 2FA, mã khôi phục và khung admin. Unit U4 trong `docs/inception/units-generation/unit-of-work.md` đã mô tả: seed tài khoản admin bằng biến môi trường, thiết lập 2FA và 10 mã khôi phục, khóa đăng nhập, phiên, sự kiện bảo mật, lệnh đặt lại 2FA.

## Q1. [Sản phẩm] Phạm vi tối thiểu nào đã mang lại giá trị?
- A. Đăng nhập bằng mật khẩu, TOTP 2FA, 10 mã khôi phục, khóa đăng nhập sai, phiên và đăng xuất, khung giao diện admin có điều hướng trống cho các màn sau
- B. Như A nhưng bỏ mã khôi phục (chỉ có lệnh đặt lại 2FA)
- C. Phạm vi khác (nêu rõ)
- X. Other (please specify)

[Answer]: A. Đăng nhập bằng mật khẩu, TOTP 2FA, 10 mã khôi phục, khóa đăng nhập sai, phiên và đăng xuất, khung giao diện admin có điều hướng trống cho các màn sau

## Q2. [Sản phẩm] Việc nào bắt buộc, việc nào làm được thì tốt?
- A. Bắt buộc: đăng nhập, TOTP, khóa đăng nhập, phiên và đăng xuất, khung admin. Nên có: mã khôi phục, ghi sự kiện bảo mật, lệnh đặt lại 2FA
- B. Tất cả đều bắt buộc cho bản đầu
- C. Not yet defined
- X. Other (please specify)

[Answer]: B. Tất cả đều bắt buộc cho bản đầu

## Q3. [Kỹ thuật] Phụ thuộc giữa các việc và thứ tự làm?
- A. Theo thứ tự phụ thuộc: tài khoản và mật khẩu, rồi TOTP và mã khôi phục, rồi khóa đăng nhập và phiên, rồi khung giao diện admin; ưu tiên làm trước phần rủi ro bảo mật
- B. Làm khung giao diện trước, bảo mật sau
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Theo thứ tự phụ thuộc: tài khoản và mật khẩu, rồi TOTP và mã khôi phục, rồi khóa đăng nhập và phiên, rồi khung giao diện admin; ưu tiên làm trước phần rủi ro bảo mật

## Q4. [Dự án] Có hạn chót nào gắn với việc này không?
- A. Không có hạn chót cứng; làm trước U8 (form liên hệ)
- B. Có hạn chót (nêu rõ ngày)
- C. Not applicable
- X. Other (please specify)

[Answer]: A. Không có hạn chót cứng; làm trước U8 (form liên hệ)

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
