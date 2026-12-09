# Mockups – đăng nhập admin và khung admin (U4)

Đầu vào: `wireframes.md` (L1–L4, E1, H1), `user-flow.md`, `stories.md` (US1.1–US8.1), `requirements.md`, `team-practices.md`, và quyết định [Q1]–[Q3] trong `refined-mockups-questions.md`. Mức: mockup trung–cao bằng sơ đồ chữ; màu và cỡ chữ lấy từ token (`design-system-mapping.md`). Ví dụ chữ viết bằng tiếng Việt; mỗi chuỗi có bản tiếng Anh trong từ điển giao diện (US6.1).

## Quy ước chung

- **Thiết bị:** màn đăng nhập và thiết lập 2FA responsive từ 360 px; khung admin cam kết từ 1024 px, dưới đó sidebar thu thành ngăn kéo nhưng không cam kết kiểm thử [Q2]; AC5.1.6.
- **Header:** có logo "Portfolio Admin", nút `[VI|EN]`, nút sáng/tối (Could, AC5.1.4) ở cả màn đăng nhập và khung admin, và menu tài khoản chỉ ở khung admin. (wireframes; AC6.1.2)
- **Thông báo [Q3]:** lỗi đăng nhập, lỗi mã, khóa tài khoản và cảnh báo còn ≤ 2 mã là khối `Alert` (chữ + biểu tượng, không chỉ màu); phiên hết hạn và đăng xuất thành công là toast. Wireframes L4 vẽ phiên hết hạn trong thẻ; mockup này đổi sang toast theo [Q3].
- **Nhãn ô nhập** hiển thị phía trên ô; lỗi là chữ ngay dưới ô hoặc đầu thẻ. (wireframes)
- **Thẻ đăng nhập** rộng tối đa 400 px, canh giữa; dưới 480 px chiếm hết chiều rộng trừ lề 16 px.

## L1. Đăng nhập, bước 1 (US1.1)

```
+--------------------------------------------------------------+
| Portfolio Admin                          [VI|EN]  [Sang/Toi] |
|--------------------------------------------------------------|
|              +--------------------------------+              |
|              | Dang nhap                      |  <- h1       |
|              | [Alert loi chung - an khi OK]  |              |
|              | Email                          |              |
|              | [.............................]|  <- autofocus|
|              | Mat khau                       |              |
|              | [.............................]|              |
|              | [         Tiep tuc          ]  |              |
|              +--------------------------------+              |
+--------------------------------------------------------------+
```

<!-- Text fallback: Header gọn có tên, nút ngôn ngữ, nút sáng/tối. Giữa trang là thẻ "Đăng nhập" với vùng Alert lỗi chung, ô Email (tự focus), ô Mật khẩu và nút Tiếp tục chiếm hết chiều rộng thẻ. -->

| Trạng thái | Hiển thị |
|---|---|
| Mặc định | Hai ô trống, nút Tiếp tục bật |
| Đang gửi | Nút khóa kèm chỉ báo xoay và chữ "Đang xử lý", không bấm hai lần (AC1.1.4) |
| Trường trống | Lỗi chữ dưới ô, focus về ô đầu tiên lỗi, không gửi request (AC1.1.3) |
| Sai thông tin | Alert lỗi "Thông tin đăng nhập không đúng"; giữ email, xóa mật khẩu (AC1.1.2) |
| Lỗi mạng | Alert `role="alert"` "Không kết nối được" kèm nút Thử lại; gửi lại dùng lại email nhưng mật khẩu đã xóa nên phải nhập lại |
| Giới hạn tần suất (429) | Alert cảnh báo "Quá nhiều lần thử, đợi rồi thử lại" kèm thời gian từ `Retry-After` (AC8.1.1) |
| Sau hết phiên / đăng xuất | Toast thông tin ở góc trên phải, tự ẩn sau 6 giây, đọc được bằng `role="status"` (AC4.1.2, AC4.1.3) |

## L2. Đăng nhập, bước 2 (US1.2, US1.3)

```
 Che do TOTP                         Che do ma khoi phuc
+-----------------------------+   +-----------------------------+
| Xac minh 2 buoc        (h1) |   | Dung ma khoi phuc      (h1) |
| [Alert loi - an khi OK]     |   | [Alert loi - an khi OK]     |
| Nhap ma 6 so tu ung dung    |   | Nhap mot ma khoi phuc       |
| [ _ _ _ _ _ _ ]  autofocus  |   | [.....................]     |
| [      Dang nhap      ]     |   | [      Dang nhap      ]     |
| Dung ma khoi phuc | Quay lai|   | Dung ma ung dung | Quay lai |
+-----------------------------+   +-----------------------------+
```

<!-- Text fallback: Cùng thẻ đăng nhập đổi nội dung. Chế độ TOTP có sáu ô số liền nhau, nút Đăng nhập, liên kết "Dùng mã khôi phục" và "Quay lại". Chế độ mã khôi phục có một ô văn bản, nút Đăng nhập, liên kết "Dùng mã ứng dụng xác thực" và "Quay lại". -->

| Trạng thái | Hiển thị |
|---|---|
| Mã sai | Alert "Mã không đúng, thử lại"; xóa ô nhập; ở lại bước 2 (AC1.2.2) |
| Mã khôi phục sai hoặc đã dùng | Cùng một Alert "Mã không hợp lệ", không phân biệt (AC1.3.2) |
| Hết hạn chờ 5 phút | Về L1 kèm Alert thông tin "Hết thời gian xác minh, nhập lại mật khẩu" (AC1.1.5) |
| Đổi chế độ | Focus chuyển vào ô mới; vùng `aria-live` đọc tiêu đề mới (AC1.2.5) |
| Ô trống | Lỗi chữ dưới ô, không gửi request |
| Đang gửi | Nút khóa kèm chỉ báo "Đang xử lý", không bấm hai lần |
| Lỗi mạng | Alert lỗi `role="alert"` "Không kết nối được" kèm nút Thử lại; giữ nguyên mã đã gõ |
| Bị khóa (`account_locked`) | Hủy trạng thái chờ và về L1 dạng L3: Alert khóa kèm giờ HH:mm; phải nhập lại mật khẩu sau khi hết khóa (AC3.1.2) |
| Giới hạn tần suất (429) | Giữ ở L2, Alert cảnh báo `role="alert"` kèm thời gian chờ (AC8.1.1) |

Ô TOTP là một ô nhập `inputmode="numeric"`, `autocomplete="one-time-code"`, hiển thị 6 ô nhưng là một trường để dán và trình đọc màn hình đọc đúng.

## L3. Bị khóa (US3.1)

```
+--------------------------------+
| Dang nhap                (h1)  |
| [! Tai khoan bi khoa tam thoi. |
|    Thu lai sau 14:35]  Alert   |
| Email    [................]    |
| Mat khau [................]    |
| [   Tiep tuc   ]               |
+--------------------------------+
```

<!-- Text fallback: Thẻ đăng nhập có Alert cảnh báo ở đầu "Tài khoản bị khóa tạm thời. Thử lại sau 14:35" ngay sau tiêu đề, phía trên các ô; form vẫn hiển thị và gửi được. -->

- Giờ HH:mm theo múi giờ trình duyệt, tính từ `Retry-After` (AC3.1.3). Alert là `role="alert"`, nhận focus khi hiện. Gửi lại khi đang khóa vẫn trả `account_locked` và Alert giữ nguyên giờ mở khóa (AC3.1.2).

## E1. Thiết lập 2FA lần đầu (US2.1)

```
+--------------------------------------------------------------+
| Thiet lap xac minh 2 buoc                (h1)                |
| Buoc 1 trong 3  [###---]   (chi bao bang chu va thanh)       |
|--------------------------------------------------------------|
| BUOC 1 (h2)  Quet ma QR                                      |
| +--------+  Khong quet duoc? Nhap khoa:                      |
| | [ QR ] |  [ ABCD EFGH IJKL MNOP ] [Sao chep]               |
| +--------+                                                   |
| [ Tiep ]                                                     |
+--------------------------------------------------------------+
  Buoc 2: [ _ _ _ _ _ _ ] [Xac nhan]   (hien khi qua buoc 1)
  Buoc 3: 10 ma khoi phuc  [1a2b-3c4d] ... [Sao chep] [Tai .txt]
          [ ] Toi da luu cac ma nay   [ Vao khung admin ] (khoa)
```

<!-- Text fallback: Màn thiết lập có chỉ báo "Bước N trong 3" bằng chữ và thanh. Chỉ hiện bước hiện tại. Bước 1 có mã QR kèm khóa nhập tay và nút Sao chép. Bước 2 có ô mã 6 số và nút Xác nhận. Bước 3 hiện 10 mã khôi phục, nút Sao chép và Tải file .txt, ô chọn "Tôi đã lưu các mã này" và nút "Vào khung admin" chỉ bật khi đã chọn. -->

| Trạng thái | Hiển thị |
|---|---|
| Bước 2 mã sai | Alert lỗi, nhập lại, giữ nguyên QR (AC2.1.3) |
| Bước 3 | 10 mã dạng `xxxx-xxxx` trong khối mono; nút hoàn tất khóa tới khi tick (AC2.1.4) |
| Rời hoặc tải lại ở bước 3 | Hộp cảnh báo của trình duyệt (`beforeunload`) "Các mã chỉ hiện một lần" (AC2.1.5) |
| Sao chép / tải thành công | Chữ xác nhận ngắn tại chỗ (`role="status"`) |
| Lỗi tạo mã | Alert lỗi kèm nút Thử lại |
| Hết hạn chờ 5 phút | Phát hiện ở request kế tiếp (Xác nhận hoặc Vào khung admin); về L1 kèm Alert thông tin riêng "Hết thời gian thiết lập. Các mã khôi phục vừa hiện không còn hiệu lực; thiết lập lại từ đầu" (AC1.1.5, AC2.1.5). E1 hiện dòng "Còn N phút để hoàn tất" từ bước 1 để người dùng không bị bất ngờ; bước 3 nhắc lưu mã trước khi hết thời gian |
| Bị khóa (`account_locked`) khi xác nhận bước 2 | Hủy thiết lập, về L1 dạng L3 với Alert khóa kèm giờ HH:mm (AC3.1.5) |
| Giới hạn tần suất (429) | Giữ ở bước hiện tại, Alert cảnh báo `role="alert"` kèm thời gian chờ |
| Màn 360 px | Thẻ chiếm hết chiều rộng trừ lề 16 px; QR và khóa nhập tay xếp dọc; 10 mã xếp hai cột; nút xếp dọc, mỗi nút đủ 44 px; thẻ thiết lập rộng tối đa 640 px từ 480 px trở lên |

## H1. Khung admin và trang chủ (US5.1, US5.2)

```
+--------------------------------------------------------------+
| [Logo] Portfolio Admin     [VI|EN] [Sang/Toi] [Tai khoan v]  |
| [! Con 2 ma khoi phuc. ...]   <- Alert canh bao, moi trang   |
|--------------------------------------------------------------|
| Sidebar          | Chao, <ten tai khoan>              (h1)   |
| Dashboard (mo)   | [i Con 2 ma khoi phuc  x]  <- dong duoc   |
| Profile (mo)     | Trang thai bao mat                         |
| Kinh nghiem (mo) |  - Xac minh 2 buoc: da bat                 |
| Ky nang (mo)     |  - Ma khoi phuc con lai: 2                 |
| Du an (mo)       |                                            |
| Blog (mo)        | Cac muc ben trai se mo khi tung phan       |
| Media (mo)       | duoc xay xong.                             |
| Tin nhan (mo)    |                                            |
| Dang xuat        |                                            |
+--------------------------------------------------------------+
```

<!-- Text fallback: Header có logo, nút ngôn ngữ, nút sáng/tối, menu tài khoản; dưới header là Alert cảnh báo mã khôi phục khi còn từ 2 mã trở xuống, ở mọi trang admin. Sidebar liệt kê 8 mục mờ và mục Đăng xuất bấm được. Vùng chính có lời chào, thông báo "Còn N mã" đóng được sau khi dùng mã khôi phục, và khối trạng thái bảo mật. -->

- **Hai thông báo mã khôi phục:** cảnh báo ≤ 2 mã (Alert cảnh báo dưới header, mọi trang, không đóng được, AC5.1.3) và nhắc "Còn N mã" (Alert thông tin trong vùng chính, đóng được, chỉ sau khi dùng mã khôi phục, AC5.2.1). Khi cùng điều kiện (vừa dùng mã khôi phục và còn ≤ 2 mã), cả hai cùng hiện như sơ đồ H1, theo AC5.1.3 và AC5.2.1; nhắc đóng được còn cảnh báo thì không. Với số mã 0 và 1 chữ là "Hết mã khôi phục" và "Còn 1 mã khôi phục". Nhắc "Còn N mã" (AC5.2.1) và cờ đã đóng là Could, cùng với US5.2.
- **Dưới 1024 px:** sidebar thành ngăn kéo mở bằng nút menu ở header (không cam kết kiểm thử) [Q2].
- **Mục mờ:** `aria-disabled="true"`, chữ "Sắp có" cho trình đọc màn hình, không nằm trong thứ tự Tab.
- **Tải thông tin lỗi:** Alert lỗi trong vùng chính kèm nút Thử lại, sidebar vẫn dùng được (AC5.1.5).
- **Đăng xuất:** từ sidebar hoặc menu tài khoản; thành công thì về L1 kèm toast (AC4.1.3).

## Traceability từ story sang màn

| Story | Màn |
|---|---|
| US1.1 | L1 |
| US1.2, US1.3 | L2 |
| US2.1 | E1 |
| US3.1 | L3 (trên L1/L2) |
| US4.1 | L1 (toast), H1 (đăng xuất) |
| US5.1, US5.2 | H1 |
| US6.1 | Nút `[VI|EN]` ở L1 và H1 |
| US7.1, US7.2 | Không có màn (lệnh VPS); phản hồi dòng lệnh không thuộc mockup |
| US8.1 | L1 (Alert 429) |

## Assumptions & Open Questions

### Assumptions

- Thẻ đăng nhập rộng tối đa 400 px, toast tự ẩn sau 6 giây, nhắc "Còn N mã" gộp vào cảnh báo dưới header khi cùng điều kiện. [assumption]

### Open questions

- Nhãn và chữ tiếng Anh cuối cùng của từ điển giao diện chốt ở Code Generation. 

## Sources

- `ideation/rough-mockups/wireframes.md`
- `ideation/rough-mockups/user-flow.md`
- `inception/user-stories/stories.md`
- `inception/requirements-analysis/requirements.md`
- `inception/practices-discovery/team-practices.md`
- `inception/refined-mockups/refined-mockups-questions.md` ([Q1]–[Q3])
