# Wireframes – trang admin (đăng nhập và khung quản trị)

Phạm vi: các màn của bản đầu theo `scope-document.md` (đăng nhập bằng mật khẩu, TOTP 2FA và 10 mã khôi phục, khóa đăng nhập sai, phiên và đăng xuất, khung admin có điều hướng trống) và 4 mục của `intent-backlog.md`. Mức độ: wireframe thô, chưa có màu hay chữ viết cuối cùng. Ký hiệu `[...]` là nút hoặc ô nhập, `( )` là công tắc, `x` là ô đã chọn.

## Quy ước chung (áp dụng cho mọi màn)

- Thiết bị: ưu tiên desktop, dùng được trên tablet; không thiết kế riêng cho điện thoại. [Q1]
- Giao diện sáng và tối, mặc định theo hệ điều hành, có nút chuyển. [Q1]
- Ngôn ngữ: song ngữ Việt/Anh, có nút `[VI|EN]` ở màn đăng nhập và ở header khung admin; ví dụ chữ dưới đây ghi bằng tiếng Việt. [Q2]
- Trợ năng: đạt Lighthouse Accessibility ≥ 95 (alt, tương phản, nhãn form, thứ tự heading); cam kết WCAG đầy đủ để sau. [Q1]
- Mọi ô nhập có nhãn hiển thị phía trên ô (không chỉ placeholder); lỗi là chữ ngay dưới ô hoặc ở đầu thẻ, không chỉ viền đỏ. [Q1]
- Người dùng vào trang này đã qua Cloudflare Access (không vẽ màn đó). [Q1]

## L1. Đăng nhập, bước 1: email và mật khẩu

```
+----------------------------------------------------------------+
| Portfolio Admin                              [VI|EN] [Sang/Toi] |
|----------------------------------------------------------------|
|                                                                |
|            +--------------------------------------+            |
|            |  Dang nhap                          |            |
|            |                                      |            |
|            |  [! thong bao loi chung (neu co)]    |            |
|            |                                      |            |
|            |  Email                               |            |
|            |  [................................]  |            |
|            |  Mat khau                            |            |
|            |  [................................]  |            |
|            |                                      |            |
|            |  [        Tiep tuc        ]          |            |
|            +--------------------------------------+            |
|                                                                |
+----------------------------------------------------------------+
```

<!-- Text fallback: Màn đăng nhập có header gọn với tên "Portfolio Admin", nút chuyển ngôn ngữ và nút chuyển sáng/tối; ở giữa trang là một thẻ có tiêu đề "Đăng nhập", vùng thông báo lỗi chung, ô Email, ô Mật khẩu và nút Tiếp tục. -->

- **Hành vi:** bấm Tiếp tục chỉ gửi email và mật khẩu; đúng thì sang L2 (hoặc E1 nếu chưa có TOTP). [Q5]
- **Trạng thái:** sai email hoặc mật khẩu → thông báo chung "Thông tin đăng nhập không đúng", không nói trường nào sai, giữ nguyên email đã gõ, xóa mật khẩu; đang gửi → nút Tiếp tục khóa và có chỉ báo đang xử lý, chống bấm hai lần; lỗi mạng → "Không kết nối được, thử lại" kèm nút thử lại; trường trống → lỗi ngay dưới ô. [Q1]
- **Trợ năng:** h1 "Đăng nhập"; landmark `header` và `main`; bàn phím vào ở ô Email (tự focus khi mở trang); Enter gửi form.

## L2. Đăng nhập, bước 2: mã TOTP, và chế độ mã khôi phục

```
+--------------------------------------+   +--------------------------------------+
|  Xac minh 2 buoc                     |   |  Dung ma khoi phuc                   |
|                                      |   |                                      |
|  Nhap ma 6 so tu ung dung xac thuc   |   |  Nhap mot ma khoi phuc chua dung     |
|  [ _ _ _ _ _ _ ]                     |   |  [................................]  |
|                                      |   |                                      |
|  [        Dang nhap        ]         |   |  [        Dang nhap        ]         |
|  Dung ma khoi phuc  | Quay lai       |   |  Dung ma ung dung xac thuc | Quay lai|
+--------------------------------------+   +--------------------------------------+
```

<!-- Text fallback: Bước 2 là cùng thẻ đăng nhập đổi nội dung. Chế độ TOTP có ô mã 6 số, nút Đăng nhập, liên kết "Dùng mã khôi phục" và "Quay lại". Chế độ mã khôi phục có một ô nhập mã, nút Đăng nhập, liên kết "Dùng mã ứng dụng xác thực" và "Quay lại". -->

- **Hành vi:** cùng địa chỉ với L1, chỉ đổi nội dung thẻ; "Quay lại" về L1 và xóa tiến độ bước 1. Đăng nhập thành công → vào trang đầu H1 (sau khi dùng mã khôi phục thì có thông báo còn bao nhiêu mã, xem H1). [Q5, Q4]
- **Trạng thái:** mã sai → "Mã không đúng, thử lại", giữ ở bước 2, xóa ô nhập; mã khôi phục đã dùng → báo mã không hợp lệ, không nói đã dùng hay chưa từng có; vượt 5 lần sai → chuyển trạng thái khóa (L3). [Q1, Q8]
- **Trợ năng:** h1 "Xác minh 2 bước" (hoặc "Dùng mã khôi phục" ở chế độ kia); ô mã có nhãn; bàn phím vào ở ô nhập, tự focus; khi đổi chế độ, focus chuyển vào ô nhập mới và có vùng thông báo `aria-live` đọc tiêu đề mới.

## L3. Trạng thái bị khóa

```
+--------------------------------------+
|  Dang nhap                           |
|                                      |
|  [! Tai khoan bi khoa tam thoi.      |
|      Thu lai sau 14:35]              |
|                                      |
|  Email      [..................]     |
|  Mat khau   [..................]     |
|  [   Tiep tuc   ]  (van gui duoc)    |
+--------------------------------------+
```

<!-- Text fallback: Thẻ đăng nhập hiện thông báo lỗi đầu thẻ "Tài khoản bị khóa tạm thời. Thử lại sau 14:35" phía trên các ô Email và Mật khẩu; form vẫn hiển thị. -->

- **Hành vi:** sai 5 lần thì khóa 60 phút; thông báo nêu rõ giờ mở khóa (HH:mm theo giờ trình duyệt), hiện cả khi người dùng nhập đúng mật khẩu trong lúc đang khóa; không có nút mở khóa trong bản đầu. [Q8, scope-document]
- **Trợ năng:** thông báo là `role="alert"`, nằm ngay sau h1 và trước các ô nhập; bàn phím vào ở thông báo (focus được).

## L4. Phiên hết hạn

```
+--------------------------------------+
|  Dang nhap                           |
|  [i Phien da het han, dang nhap lai] |
|  Email / Mat khau ... (nhu L1)       |
+--------------------------------------+
```

<!-- Text fallback: Khi phiên hết hạn, người dùng được đưa về thẻ đăng nhập L1 với một dòng thông tin "Phiên đã hết hạn, đăng nhập lại" ở đầu thẻ. -->

- **Hành vi:** khi API trả hết phiên lúc đang dùng admin, chuyển về L1 kèm thông báo; đăng nhập xong luôn vào trang đầu H1, không quay lại trang đang mở. [Q7]
- **Rủi ro đã chấp nhận:** nội dung đang soạn ở các Unit sau không giữ được qua lần hết phiên; Unit đó cần tự lưu nháp. Ghi ở phần câu hỏi mở. [Q7]
- **Trợ năng:** thông báo là `role="status"`; bàn phím vào ở ô Email.

## E1. Thiết lập TOTP lần đầu (3 bước)

```
+----------------------------------------------------------------+
|  Thiet lap xac minh 2 buoc          Buoc 1 / 3  2 / 3  3 / 3   |
|  ------------------------------------------------------------  |
|  BUOC 1: Quet ma QR                                            |
|  +-----------+    Khong quet duoc? Nhap khoa:                  |
|  |  [ QR ]   |    [ ABCD EFGH IJKL MNOP ]  [Sao chep]          |
|  +-----------+                                                 |
|  [ Tiep ]                                                      |
|  ------------------------------------------------------------  |
|  BUOC 2: Nhap ma 6 so de xac nhan   [ _ _ _ _ _ _ ] [ Xac nhan ]|
|  ------------------------------------------------------------  |
|  BUOC 3: 10 ma khoi phuc (chi hien mot lan)                    |
|  [ 1a2b-3c4d ] [ ...x10 ]   [Sao chep] [Tai file .txt]         |
|  [ ] Toi da luu cac ma nay        [ Vao khung admin ] (khoa)   |
+----------------------------------------------------------------+
```

<!-- Text fallback: Màn thiết lập có chỉ báo bước 1/3, 2/3, 3/3. Bước 1 hiện mã QR và khóa nhập tay kèm nút Sao chép. Bước 2 có ô mã 6 số và nút Xác nhận. Bước 3 hiện 10 mã khôi phục với nút Sao chép và Tải file .txt, một ô chọn "Tôi đã lưu các mã này" và nút "Vào khung admin" chỉ bật khi đã chọn ô đó. -->

- **Hành vi:** chạy khi đăng nhập đúng mật khẩu mà tài khoản chưa có TOTP; hiện từng bước một (không hiện cả ba cùng lúc). Bước 3 chỉ hiện đúng một lần: rời màn thì không xem lại được 10 mã. Nút "Vào khung admin" chỉ bật khi đã chọn "Tôi đã lưu các mã này". [Q6]
- **Trạng thái:** mã xác nhận sai → báo lỗi và cho nhập lại, giữ nguyên QR; tải trang lại giữa chừng ở bước 3 → cảnh báo trước khi rời ("Các mã chỉ hiện một lần"); sao chép hoặc tải file thành công → thông báo ngắn tại chỗ; lỗi tạo mã → báo lỗi và nút Thử lại.
- **Trợ năng:** h1 "Thiết lập xác minh 2 bước", h2 cho từng bước; QR có văn bản thay thế "Mã QR để thêm tài khoản vào ứng dụng xác thực" và khóa nhập tay là phương án không cần quét; chỉ báo bước đọc được bằng chữ ("Bước 2 trong 3"); bàn phím vào ở nút của bước hiện tại; ô chọn có nhãn hiển thị.

## H1. Khung admin và trang đầu

```
+----------------------------------------------------------------+
| [Logo] Portfolio Admin       [VI|EN] [Sang/Toi] [Tai khoan v]   |
| [!] Con 2 ma khoi phuc. (canh bao khi con <= 2)                  |
|----------------------------------------------------------------|
| Sidebar        | Chao, <ten tai khoan>                         |
| Dashboard (mo) |                                               |
| Profile (mo)   | Trang thai bao mat:                           |
| Kinh nghiem(mo)|  - Xac minh 2 buoc: da bat                    |
| Ky nang (mo)   |  - Ma khoi phuc con lai: 2                    |
| Du an (mo)     |                                               |
| Blog (mo)      | Cac muc o ben trai se mo khi tung phan        |
| Media (mo)     | duoc xay xong.                                |
| Tin nhan (mo)  |                                               |
| Dang xuat      |                                               |
+----------------------------------------------------------------+
```

<!-- Text fallback: Khung admin có header với logo, nút chuyển ngôn ngữ, nút sáng/tối và menu tài khoản; dưới header có dòng cảnh báo mã khôi phục khi còn từ 2 mã trở xuống. Sidebar trái liệt kê 8 mục (Dashboard, Profile, Kinh nghiệm, Kỹ năng, Dự án, Blog, Media, Tin nhắn) ở dạng mờ không bấm được, cộng mục Đăng xuất. Vùng chính là trang chào có tên tài khoản và trạng thái bảo mật. -->

- **Hành vi:** là trang đầu sau khi đăng nhập thành công, và sau khi hết phiên. Sidebar hiện đủ 8 mục nhưng mờ và không bấm được cho đến khi Unit tương ứng xong; mục Đăng xuất bấm được, nằm cuối sidebar và cũng có trong menu tài khoản. [Q3, Q7]
- **Mã khôi phục:** ngay sau khi đăng nhập bằng một mã khôi phục, hiện thông báo "Còn N mã khôi phục" (đóng được); khi còn ≤ 2 mã, giữ dòng cảnh báo dưới header ở mọi trang admin cho đến khi có bộ mã mới (tạo bộ mã mới làm ở Unit sau, bản đầu không có nút làm việc đó). [Q4]
- **Trạng thái:** tải thông tin tài khoản đang chạy → khung chạy sẵn, vùng trang chào hiện khung chờ; tải lỗi → thông báo và nút Thử lại, sidebar vẫn dùng được; đăng xuất thành công → về L1 kèm thông báo ngắn.
- **Trợ năng:** h1 "Chào, <tên tài khoản>"; landmark `header`, `nav` (sidebar), `main`; mục mờ dùng `aria-disabled="true"` và có chữ "Sắp có" cho trình đọc màn hình; bàn phím vào ở liên kết "Bỏ qua tới nội dung" rồi tới sidebar; cảnh báo mã khôi phục là `role="status"`.

## Assumptions & Open Questions

- Đăng nhập dùng email và mật khẩu của một tài khoản duy nhất seed bằng biến môi trường; không có màn đăng ký hay quên mật khẩu trong bản đầu. [assumption]
- Giờ mở khóa trong L3 hiển thị theo múi giờ của trình duyệt. [assumption]
- Nội dung đang soạn ở các Unit sau sẽ mất khi phiên hết hạn vì đăng nhập xong luôn vào trang đầu (Q7); cần Unit soạn nội dung quyết định cách tự lưu nháp. [Q7]
- Thông báo khóa nêu rõ giờ mở khóa và hiện cả khi nhập đúng mật khẩu lúc đang khóa (Q8); quy tắc "sai 5 lần, khóa 60 phút" so với khóa tăng dần của ADR-004 vẫn cần chốt ở giai đoạn thiết kế. [assumption]
- Trang đầu và màn chào chưa có nội dung cuối cùng; các mục điều hướng mờ giả định tên mục của wireframes cũ (`docs/ideation/rough-mockups/wireframes.md` A1). [assumption]

## Sources

- `ideation/intent-capture/intent-statement.md`: bài toán, chỉ số thành công, ranh giới sản phẩm bản đầu.
- `ideation/scope-definition/scope-document.md`: các mục trong và ngoài phạm vi, thứ tự phụ thuộc.
- `ideation/scope-definition/intent-backlog.md`: 4 mục (tài khoản và mật khẩu, TOTP và mã khôi phục, khóa đăng nhập và phiên, khung admin).
- `rough-mockups-questions.md` của stage này: Q1 đến Q8.
- `docs/ideation/rough-mockups/wireframes.md` (A0, A1): luồng vào admin và khung admin đã có.
