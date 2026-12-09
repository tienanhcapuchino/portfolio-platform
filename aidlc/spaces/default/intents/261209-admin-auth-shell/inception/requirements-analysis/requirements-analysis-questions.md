# Requirements Analysis – câu hỏi (trang admin U4)

Bối cảnh: tài liệu của lần làm đầu đã chốt nhiều thứ cho phần đăng nhập admin (FR5.1 đến FR5.5 trong `docs/inception/requirements-analysis/requirements.md`; ADR-004 khóa đăng nhập tăng dần, ADR-005 khôi phục 2FA bằng lệnh trên VPS; hợp đồng C4 trong `docs/inception/contract-design/contract-summary.md`). Các mục đó được dùng lại làm đầu vào và không hỏi lại: phiên hết hạn sau 8 giờ không hoạt động hoặc tối đa 7 ngày (FR5.4), 10 mã khôi phục dùng một lần (FR5.3), tài khoản admin duy nhất seed bằng biến môi trường (FR5.2), thông báo lỗi chung khi sai mật khẩu. Chỉ hỏi những chỗ tài liệu cũ mâu thuẫn với intent mới hoặc chưa quyết.

## Q1. [Bảo mật] Quy tắc khóa khi đăng nhập sai

Mâu thuẫn đã được ghi ở intent: intent mới viết "sai 5 lần thì khóa 60 phút", còn ADR-004 (đã duyệt ở lần làm đầu) viết "sai 5 lần khóa 15 phút, mỗi lần khóa liên tiếp tiếp theo gấp đôi, tối đa 24 giờ, đăng nhập đúng thì đặt lại bộ đếm". Cần một quy tắc duy nhất.

- A. Khóa cố định 60 phút sau 5 lần sai liên tiếp (theo intent mới); đăng nhập đúng đặt lại bộ đếm; sửa ADR-004 cho khớp
- B. Giữ ADR-004: 15 phút, gấp đôi mỗi lần khóa liên tiếp, tối đa 24 giờ
- C. Lần khóa đầu 60 phút, mỗi lần khóa liên tiếp tiếp theo gấp đôi, tối đa 24 giờ
- X. Other (please specify)

[Answer]: A. Khóa cố định 60 phút sau 5 lần sai liên tiếp (theo intent mới); đăng nhập đúng đặt lại bộ đếm; sửa ADR-004 cho khớp

## Q2. [Bảo mật] Cách đếm lần sai

Có hai chỗ nhập sai: mật khẩu (bước 1) và mã 6 số hoặc mã khôi phục (bước 2). Người xem lại wireframes hỏi đếm chung hay riêng.

- A. Đếm chung một bộ đếm: sai mật khẩu hay sai mã ở bước 2 đều cộng vào cùng 5 lần
- B. Đếm riêng từng bước: 5 lần sai mật khẩu, và 5 lần sai mã ở bước 2, mỗi loại khóa riêng
- X. Other (please specify)

[Answer]: A. Đếm chung một bộ đếm: sai mật khẩu hay sai mã ở bước 2 đều cộng vào cùng 5 lần

## Q3. [Vận hành] Lệnh trên VPS cho seed tài khoản và khôi phục 2FA

Tài khoản admin được tạo bằng lệnh seed chạy một lần (FR5.2). ADR-005 quy định khi mất cả thiết bị 2FA lẫn 10 mã khôi phục thì khôi phục bằng một lệnh trên VPS (không có đường qua web). Phạm vi U4 hiện chỉ ghi "đăng nhập, TOTP, mã khôi phục, khóa, phiên, khung admin" và không nêu lệnh này; nếu thiếu, mất hết mã là bị khóa vĩnh viễn.

- A. Làm cả hai trong U4: lệnh seed (tạo tài khoản, đặt hoặc đặt lại mật khẩu từ biến môi trường) và lệnh đặt lại 2FA (buộc thiết lập lại, cấp 10 mã mới)
- B. Chỉ làm lệnh seed trong U4; lệnh đặt lại 2FA để Unit sau (chấp nhận rủi ro khóa vĩnh viễn trong thời gian đó, tự sửa bằng SQL khi cần)
- X. Other (please specify)

[Answer]: A. Làm cả hai trong U4: lệnh seed và lệnh đặt lại 2FA (buộc thiết lập lại, cấp 10 mã mới)

## Q4. [Sản phẩm] Đổi mật khẩu trong bản đầu

Phạm vi bản đầu không có màn "Bảo mật tài khoản". Chủ site vẫn có thể muốn đổi mật khẩu sau này.

- A. Không có màn đổi mật khẩu; muốn đổi thì chạy lại lệnh seed trên VPS với mật khẩu mới
- B. Thêm màn đổi mật khẩu trong khung admin (mở rộng phạm vi U4 so với scope-document)
- X. Other (please specify)

[Answer]: A. Không có màn đổi mật khẩu; muốn đổi thì chạy lại lệnh seed trên VPS với mật khẩu mới

## Q5. [Sản phẩm] Ngôn ngữ mặc định của admin lần đầu mở

Admin song ngữ Việt/Anh với nút chuyển. Cần chốt ngôn ngữ khi chưa chọn lần nào (OQ5 của lần làm đầu chưa trả lời).

- A. Theo ngôn ngữ trình duyệt (Việt hoặc Anh); nếu khác thì tiếng Anh; ghi nhớ lựa chọn của chủ site trong trình duyệt
- B. Luôn mặc định tiếng Việt; ghi nhớ lựa chọn
- C. Luôn mặc định tiếng Anh; ghi nhớ lựa chọn
- X. Other (please specify)

[Answer]: A. Theo ngôn ngữ trình duyệt (Việt hoặc Anh); nếu khác thì tiếng Anh; ghi nhớ lựa chọn của chủ site trong trình duyệt

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
