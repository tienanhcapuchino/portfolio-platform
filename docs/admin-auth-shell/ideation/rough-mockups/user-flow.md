# Luồng người dùng – trang admin (đăng nhập và khung quản trị)

Nguồn: `intent-statement.md`, `scope-document.md`, `intent-backlog.md` và câu trả lời trong `rough-mockups-questions.md` (Q1 đến Q8). Màn hình nêu bằng mã của `wireframes.md` (L1 đến L4, E1, H1).

## Luồng chính: đăng nhập hằng ngày (đã có TOTP)

```
Cloudflare Access (da qua)
        |
        v
  L1 Email + mat khau --sai--> thong bao chung, nhap lai (toi da 5 lan) --> L3 Khoa 60 phut
        | dung
        v
  L2 Ma TOTP 6 so --sai--> nhap lai (tinh vao 5 lan sai) --> L3 Khoa 60 phut
        | dung
        v
  H1 Trang dau (khung admin)
        |
        v
  Dang xuat --> L1 (kem thong bao ngan)
```

<!-- Text fallback: Sau Cloudflare Access, người dùng vào L1 nhập email và mật khẩu; sai thì nhập lại và sai 5 lần sẽ bị khóa 60 phút (L3); đúng thì sang L2 nhập mã TOTP; sai thì nhập lại và vẫn tính vào 5 lần sai, đúng thì vào trang đầu H1 của khung admin. Đăng xuất đưa về L1 kèm thông báo ngắn. -->

- Persona: chủ site, tài khoản admin duy nhất. [Q1]
- Trigger: mở địa chỉ admin sau khi qua Cloudflare Access.
- Kết quả: vào được khung admin, thấy trang chào và trạng thái bảo mật; đăng xuất được.
- Lỗi và hồi phục: sai mật khẩu → thông báo chung, nhập lại; sai mã → "Mã không đúng", nhập lại; bị khóa → thấy giờ mở khóa, chờ rồi thử lại (L3, Q8).

## Luồng lần đầu: thiết lập TOTP

```
L1 Email + mat khau (dung, tai khoan chua co TOTP)
        |
        v
  E1 buoc 1: quet QR hoac nhap khoa tay
        |
        v
  E1 buoc 2: nhap ma 6 so xac nhan --sai--> nhap lai
        | dung
        v
  E1 buoc 3: xem 10 ma khoi phuc (Sao chep / Tai .txt)
        |  tick "Toi da luu cac ma nay"
        v
  H1 Trang dau
```

<!-- Text fallback: Khi tài khoản chưa có TOTP, sau khi đúng mật khẩu ở L1 người dùng đi qua E1: bước 1 quét QR hoặc nhập khóa tay, bước 2 nhập mã 6 số xác nhận (sai thì nhập lại), bước 3 xem 10 mã khôi phục, tick "Tôi đã lưu các mã này" rồi mới vào H1. -->

- Lối vào khung admin bị chặn tới khi tick xác nhận đã lưu mã (Q6).
- Rời màn giữa bước 3: cảnh báo vì mã chỉ hiện một lần.

## Luồng phụ: mất thiết bị TOTP, dùng mã khôi phục

```
L2 (ma TOTP) --"Dung ma khoi phuc"--> L2 che do ma khoi phuc
        | nhap ma chua dung
        v
  H1 + thong bao "Con N ma khoi phuc"
        | con <= 2 ma
        v
  Dong canh bao giu duoi header o moi trang admin
```

<!-- Text fallback: Ở L2 người dùng đổi sang chế độ mã khôi phục, nhập một mã chưa dùng rồi vào H1 kèm thông báo "Còn N mã khôi phục"; nếu còn từ 2 mã trở xuống, dòng cảnh báo được giữ dưới header ở mọi trang admin. -->

- Mỗi mã dùng một lần; mã đã dùng hoặc sai đều chỉ báo "mã không hợp lệ". (Q4, Q5)
- Tạo bộ mã mới là việc của Unit sau; bản đầu chỉ cảnh báo.

## Luồng phụ: phiên hết hạn

```
Dang dung admin --phien het han--> L1 kem "Phien da het han, dang nhap lai"
        | dang nhap lai (L1 -> L2)
        v
  H1 Trang dau (khong quay lai trang truoc)
```

<!-- Text fallback: Khi phiên hết hạn lúc đang dùng admin, người dùng được đưa về L1 kèm thông báo; sau khi đăng nhập lại (L1 rồi L2) họ vào trang đầu H1, không quay lại trang đang mở. -->

- Hệ quả: nội dung chưa lưu ở các Unit sau sẽ mất; ghi ở câu hỏi mở của `wireframes.md`. (Q7)

## Sơ đồ điều hướng (information architecture)

- Trước đăng nhập: một địa chỉ đăng nhập (L1, L2, L3, L4, E1 là các trạng thái của cùng thẻ).
- Sau đăng nhập: khung admin (H1) với 8 mục sidebar ở trạng thái mờ (Dashboard, Profile, Kinh nghiệm, Kỹ năng, Dự án, Blog, Media, Tin nhắn) và mục Đăng xuất; tối đa 2 cấp, mọi mục nằm ở cấp một. (Q3)

## Assumptions & Open Questions

- Tài khoản admin duy nhất được seed bằng biến môi trường nên luồng "quên mật khẩu" không có trong bản đầu; mất mật khẩu thì xử lý ngoài ứng dụng. [assumption]
- Số lần sai tính chung giữa bước mật khẩu và bước mã (5 lần) hay tính riêng từng bước chưa chốt; để Requirements Analysis quyết. [assumption]
- Thời gian sống của phiên và có hết hạn khi không hoạt động hay không chưa chốt; để Requirements Analysis. [assumption]

## Sources

- `ideation/intent-capture/intent-statement.md`: luồng chủ site đăng nhập và đăng xuất.
- `ideation/scope-definition/scope-document.md`: thứ tự phụ thuộc, khóa 5 lần sai 60 phút.
- `ideation/scope-definition/intent-backlog.md`: value stream và 4 mục.
- `rough-mockups-questions.md`: Q1 đến Q8.
