# Refined Mockups – Portfolio cá nhân

Đầu vào: `stories.md` (US1.1–US4.10), `requirements.md` (FR1–FR13, NFR1–NFR12), `team-practices.md`, `wireframes.md` và `user-flow.md` (Ideation, nay ở `docs/ideation/rough-mockups/`), và 8 câu trả lời trong `refined-mockups-questions.md` (viết tắt `[Q1]`–`[Q8]`). Wireframe dùng chữ không dấu trong khung ASCII để giữ thẳng hàng; nhãn thật trên site có dấu.

## Quyết định thiết kế chung

| Chủ đề | Quyết định | Nguồn |
|---|---|---|
| Breakpoint | 480 / 768 / 1024 / 1280 px; thiết kế gốc cho 360 px. Gọi tên: `xs` < 480, `sm` 480–767, `md` 768–1023, `lg` 1024–1279, `xl` ≥ 1280 | [Q1]; chốt OQ-US1 |
| Vùng chạm | Tối thiểu 44×44 px cho mọi điều khiển tương tác trên màn hình cảm ứng (menu, `[EN|VI]`, nút sáng/tối, form liên hệ, nút trong admin) | [Q2]; chốt AC1.4.2 |
| Sáng/tối | Mặc định theo hệ điều hành; có nút chuyển thủ công trên header public, lựa chọn thủ công được nhớ ở trình duyệt; đổi chế độ hệ điều hành khi đang mở thì giao diện đổi theo nếu chưa chọn thủ công | [Q5]; US1.3 cần bổ sung (xem "Điều chỉnh với User Stories") |
| Ngôn ngữ admin | Chỉ tiếng Việt; không có nút `[VI|EN]` trên header admin. Nội dung soạn vẫn có hai tab English / Tiếng Việt | [Q6]; US3.6, US3.8 |
| Admin trên màn hình nhỏ | Responsive từ 360 px như public; ưu tiên desktop. Editor hai cột ở `lg` trở lên, dưới `lg` thành hai tab Soạn / Xem trước | [Q7]; FR1.4, FR6.3 |
| Xóa | Hộp xác nhận cho mọi lần xóa (xóa mềm bài/dự án, xóa hẳn tin nhắn, media), nêu tên mục | [Q8]; US3.11, US3.16, US3.17 |
| Trình duyệt kiểm thử | Hai bản mới nhất của Chrome, Edge, Firefox (desktop); Safari iOS và Chrome Android (điện thoại) | [Q3]; chốt R-02 |
| Design system | shadcn/ui + Tailwind CSS ở web và admin, dùng chung gói design token (xem `design-system-mapping.md`) | [Q4] |

## Điều chỉnh với User Stories

- **US1.3** hiện viết "theo chế độ sáng/tối của hệ điều hành". Theo [Q5] cần thêm: có nút chuyển thủ công trên header và nhớ lựa chọn. Việc sửa `stories.md` thuộc bước User Stories (đã duyệt); đề nghị ghi vào `docs/` hoặc mở lại stage khi cần. Mockup dưới đây đã theo [Q5].
- **US3.6** đã khớp [Q6]; wireframe A1 trước đây vẽ nút `[VI|EN]` ở header admin, mockup này bỏ nút đó.
- **US1.4 / AC1.4.1 / AC1.4.2** được đóng: breakpoint và ngưỡng vùng chạm nằm ở bảng trên.

## Bố cục dùng chung (public)

```
xl/lg (>=1024)                                  md/sm/xs (<1024)
+------------------------------------------+    +------------------------+
| Ten   Projects Blog CV Contact [EN|VI][o]|    | Ten      [EN|VI][o][=] |
+------------------------------------------+    +------------------------+
| main (rong toi da 1120px, can giua)      |    | main (1 cot, le 16px)  |
+------------------------------------------+    +------------------------+
| Footer: Privacy | RSS | (c)              |    | Footer xep doc         |
+------------------------------------------+    +------------------------+
```

<!-- Text fallback: Trên màn hình từ 1024px trở lên, header có tên, menu ngang (Projects, Blog, CV, Contact), nút chuyển ngôn ngữ và nút sáng/tối; nội dung rộng tối đa 1120px căn giữa; footer có Privacy, RSS. Dưới 1024px, menu thu vào nút menu cạnh nút ngôn ngữ và sáng/tối; nội dung một cột, lề 16px; footer xếp dọc. -->

- Phía trên cùng là liên kết "Bỏ qua tới nội dung" (điểm vào bàn phím đầu tiên).
- Nút `[o]` là chuyển sáng/tối; nút `[=]` mở menu ở dưới 1024 px. Cả ba nút đều ≥ 44×44 px.
- Mọi trang public có `lang="en"` hoặc `lang="vi"` đúng ngôn ngữ; heading theo thứ tự một `h1`, các mục `h2`.

## Màn hình public

### P1. Trang chủ `/` và `/vi`  (US1.1, US1.5, US1.6, US1.8; FR2.1, FR2.2)

```
+--------------------------------------------------------------+
| HERO (h1: ten)  Senior Software Developer                    |
| Headline: "Day la mot he thong dang chay, khong phai mot     |
|            trang gioi thieu"                                  |
| [Tai CV PDF EN]  [Lien he]  GitHub  LinkedIn                 |
|--------------------------------------------------------------|
| SO LIEU THAT (it nhat 1 so do duoc tu du an backend, AC1.5.2)|
| [ 3 so lieu ]  -> link toi case study chua so lieu do        |
|--------------------------------------------------------------|
| SITE NAY LA HE THONG PRODUCTION (h2)                         |
| So do kien truc rut gon | Uptime 30 ngay | [Doc case study]  |
|--------------------------------------------------------------|
| DU AN NOI BAT  (card x3: ten, 3 so lieu, tag)                |
| KINH NGHIEM (timeline) | KY NANG (nhom)                      |
| BAI VIET MOI (3 bai: tieu de, ngay, thoi gian doc)           |
| LIEN HE ngan [Gui tin nhan]                                  |
+--------------------------------------------------------------+
```

<!-- Text fallback: Hero có tên (h1), chức danh, headline nêu portfolio là hệ thống đang chạy, nút tải CV, liên hệ, GitHub, LinkedIn. Tiếp theo là khối số liệu thật từ dự án backend kèm link tới case study, khối "site này là hệ thống production" có sơ đồ rút gọn, uptime 30 ngày và nút đọc case study, ba card dự án nổi bật, kinh nghiệm, kỹ năng, ba bài viết mới và khối liên hệ ngắn. -->

| Breakpoint | Hành vi |
|---|---|
| `xs`–`sm` | Một cột; card dự án xếp dọc; timeline kinh nghiệm một cột; nút Hero xếp dọc, mỗi nút rộng hết chiều ngang |
| `md` | Card dự án 2 cột; kinh nghiệm và kỹ năng xếp dọc |
| `lg`–`xl` | Card dự án 3 cột; kinh nghiệm và kỹ năng đặt cạnh nhau hai cột |

**Trạng thái:** chưa có dự án nổi bật → ẩn khối và đưa Kinh nghiệm lên (giữ khối Số liệu thật nếu đã nhập); chưa có bài viết → ẩn "Bài viết mới"; không lấy được uptime → hiện "Đang cập nhật" thay cho số; ảnh lỗi → khung giữ chỗ cùng tỷ lệ, không làm nhảy bố cục.
**Tương ứng story:** AC1.5.1–AC1.5.3.

### P2. Danh sách dự án `/projects`  (US1.6, AC1.6.1)

- Lưới card: `xs`–`sm` 1 cột, `md` 2 cột, `lg`–`xl` 3 cột. Bộ lọc tag là nhóm nút ở trên, trạng thái chọn thể hiện bằng chữ và dấu tích, không chỉ bằng màu.
- **Trạng thái:** lọc ra rỗng → "Không có dự án với tag này" + nút bỏ lọc; chưa có dự án → "Case study đang được viết"; chỉ hiện dự án đã xuất bản.

### P3. Chi tiết dự án `/projects/[slug]`  (US1.6, US1.7, US1.2)

```
h1 ten du an        [tag] [tag]            Muc luc (>=1024, ben phai)
Boi canh
Quy mo (so lieu)             <- 4 muc: Quy mo | Kien truc | Trade-off | Ket qua do duoc
So do kien truc (+ mo ta chu)   muc trong khong hien tieu de rong (AC1.7.2)
Quyet dinh & trade-off
Ket qua do duoc
[Repo] [Demo]  (neu co)
```

<!-- Text fallback: Trang có tên dự án (h1) và tag, các mục Bối cảnh, Quy mô, Sơ đồ kiến trúc có mô tả chữ, Quyết định & trade-off, Kết quả đo được, link repo/demo nếu có; mục lục bên phải từ 1024px trở lên. -->

- **Trạng thái:** slug không tồn tại hoặc dự án nháp → trang 404 song ngữ có link về danh sách (AC1.6.3, AC3.13.1); bản ngôn ngữ kia chưa có khi bấm `[EN|VI]` → xem màn hình P9.
- Dưới `lg`, mục lục thu thành nút "Mục lục" mở danh sách đầu bài.

### P4. Danh sách blog `/blog`  (US1.8)

- Danh sách bài mới nhất trước: tiêu đề (h2 dạng link), ngày, thời gian đọc, tag; lọc theo tag; phân trang. Tìm kiếm toàn văn nằm ngoài phạm vi.
- **Trạng thái:** chưa có bài → "Bài viết đầu tiên sắp ra mắt"; lọc rỗng → nút bỏ lọc; bài chưa tới giờ đặt lịch không xuất hiện (AC1.8.3).

### P5. Chi tiết bài `/blog/[slug]`  (US1.8, AC1.8.2)

- Tiêu đề (h1), ngày, thời gian đọc, ảnh bìa; mục lục; nội dung Markdown/MDX có khối mã có nhãn ngôn ngữ và sơ đồ; liên kết bài trước/sau. Khối mã cuộn ngang trong khung, không làm trang cuộn ngang (AC1.4.1).
- **Trạng thái:** bài nháp hoặc chưa tới lịch → 404 như bài không tồn tại.

### P6. CV `/cv`  (US1.9, US1.10, FR3.1–FR3.3)

- Nút tải PDF nổi bật ở đầu trang, nhãn ghi rõ ngôn ngữ và định dạng ("Tải CV (PDF, tiếng Việt)"); kèm link nhỏ tải bản ngôn ngữ kia. Bên dưới: tóm tắt, kinh nghiệm có số liệu thành tựu, học vấn, kỹ năng.
- **Trạng thái:** thiếu file PDF của ngôn ngữ đang xem → nút ẩn, thay bằng dòng "Bản PDF tiếng Việt chưa có" và link bản còn lại (AC1.9.3); vượt giới hạn tải → thông báo song ngữ ngay trong trang ở vị trí nút, không chuyển trang (AC1.10.1), hết thời gian chờ tải lại được (AC1.10.2); tạo/tải PDF lỗi → thông báo lỗi và nút Thử lại.

### P7. Liên hệ `/contact`  (US1.11, US1.12, FR4)

```
h1 Contact
Ten    [......................]
Email  [......................]  (loi ngay duoi o, bang chu)
Noi dung [....................]
[ Turnstile ]
[ Gui ]   Ghi chu: Chinh sach rieng tu (link)
```

<!-- Text fallback: Form có ô Tên, Email, Nội dung với nhãn phía trên ô, lỗi hiện ngay dưới ô bằng chữ, xác minh Turnstile, nút Gửi và ghi chú dẫn tới Chính sách riêng tư. -->

- **Trạng thái:** thiếu/sai trường → lỗi cụ thể dưới ô (kể cả khi API từ chối), giữ nguyên nội dung đã gõ; Turnstile không qua → thông báo và cho thử lại, nội dung còn nguyên (AC1.12.2); vượt giới hạn tần suất → thông báo song ngữ trong trang, nội dung còn nguyên (AC1.12.1); đang gửi → nút vô hiệu và hiện "Đang gửi…" (bấm đúp chỉ tạo một tin nhắn); gửi thành công → thông báo cảm ơn tại chỗ, form trống, không chuyển trang.
- Thông báo trạng thái dùng vùng `aria-live="polite"`; lỗi nhận focus ở ô đầu tiên bị lỗi.

### P8. Chính sách riêng tư `/privacy`  (US1.13, FR2.3, NFR7)

- h1 + h2 theo mục: dữ liệu thu (tên, email, nội dung, hash IP), thời gian lưu 6 tháng, cách yêu cầu xóa. Phần analytics/UTM và cookie **chờ Domain Design** (R-07); mockup chưa đặt nội dung cho phần này.

### P9. Thông báo "chưa có bản ngôn ngữ này" và 404  (US1.2, AC1.2.2)

```
+----------------------------------------------+
| (i) Bai nay chua co ban tieng Viet.          |
| [Quay lai ban tieng Anh]   [Ve danh sach]    |
+----------------------------------------------+
```

<!-- Text fallback: Khung thông báo "bài này chưa có bản tiếng Việt" kèm nút quay lại bản đang có và nút về danh sách. -->

- Hiện thay cho 404 khi mục tồn tại nhưng thiếu bản ngôn ngữ; 404 thật (slug không tồn tại, nháp, chưa tới lịch) có link về danh sách tương ứng. Cả hai song ngữ theo ngôn ngữ đang xem.

## Màn hình admin (chỉ tiếng Việt, ưu tiên desktop, responsive từ 360 px)

### Khung admin dùng chung

```
lg/xl (>=1024)                          dưới 1024
+-------------------------------+       +--------------------------+
| Logo Portfolio Admin [tai khoan]|       | [=] Portfolio Admin [tk] |
|---------+---------------------|       +--------------------------+
| Sidebar | Noi dung chinh      |       | Noi dung chinh (1 cot)   |
| ...     |                     |       | Sidebar = ngan keo [=]   |
+-------------------------------+       +--------------------------+
```

<!-- Text fallback: Từ 1024px trở lên, admin có header (logo, menu tài khoản), sidebar trái và vùng nội dung. Dưới 1024px, sidebar thu thành ngăn kéo mở bằng nút menu, nội dung một cột. -->

- Sidebar: Dashboard, Profile, Kinh nghiệm & học vấn, Kỹ năng, Dự án, Blog, Media, Tin nhắn (số chưa đọc), Kiểm tra ra mắt, Đăng xuất. Header **không** có nút chuyển ngôn ngữ giao diện [Q6].
- Bảng dữ liệu dưới `lg` chuyển thành danh sách thẻ (mỗi dòng một thẻ), không cuộn ngang toàn trang.

### A0. Vào admin và đăng nhập  (US3.1–US3.4, F4 bước 1)

1. Cloudflare Access (ngoài ứng dụng) → màn đăng nhập ứng dụng: email, mật khẩu, nút Đăng nhập.
2. Lần đầu: bắt buộc màn thiết lập 2FA (mã QR + ô nhập mã) → màn hiển thị đúng 10 mã khôi phục dùng một lần, có nút Sao chép/Tải về và hộp tích "Tôi đã lưu các mã này" mới cho vào admin (AC3.3.1, AC3.3.2).
3. Các lần sau: nhập mã 2FA hoặc một mã khôi phục → Dashboard.

- **Trạng thái:** sai mật khẩu → lỗi chung "Email hoặc mật khẩu không đúng", không lộ tài khoản có tồn tại (AC3.1.3); mã 2FA sai → cho nhập lại; mã khôi phục đã dùng → bị từ chối (AC3.3.3). Chính sách khóa sau nhiều lần sai, quy trình khi mất cả thiết bị 2FA và hết mã (R-03) **chưa chốt**: màn hình chỉ dành chỗ cho thông báo, không đặt số lần hay thời gian.
- Phiên hết hạn (8 giờ không hoạt động, tối đa 7 ngày): đưa về màn đăng nhập; xem A2 về giữ bản nháp (US3.4, US3.5).

### A1. Danh sách (Dự án, Blog, Kinh nghiệm, Kỹ năng)  (US3.7–US3.9, US3.11)

- Tiêu đề (h1) + nút "Tạo mới"; tìm kiếm, lọc trạng thái (Nháp / Đã đặt lịch / Đã xuất bản / Đã xóa), lọc tag; bảng: tên, trạng thái, ngày cập nhật; phân trang 20 dòng/trang.
- Kinh nghiệm & học vấn, Kỹ năng: kéo thả để sắp xếp, có nút Lên/Xuống thay thế cho bàn phím, công tắc ẩn/hiện từng mục (AC3.7.2).
- Mục "Thùng rác" (bài/dự án đã xóa mềm) với nút Khôi phục, trạng thái khôi phục lại như trước khi xóa (AC3.11.2).
- **Trạng thái:** rỗng → "Chưa có mục nào" + nút Tạo mới; tải lỗi → thông báo + nút Thử lại; xóa → hộp xác nhận nêu tên mục, áp dụng cả xóa mềm [Q8].

### A2. Trình sửa Dự án / Blog (song ngữ)  (US3.8–US3.10, US3.5, US3.14)

```
lg/xl                                         dưới lg
+-----------------------------------------+   +-----------------------+
| Du an > Sua: <ten>  [Huy][Luu nhap][XB] |   | <ten>  [Luu nhap][XB] |
| Tab: [English][Tieng Viet !]            |   | Tab: [EN][VI !]       |
| Tieu de ....   Slug ....                |   | Tieu de, Slug ...     |
| Soan (MDX)         | Xem truoc          |   | [Soan][Xem truoc]     |
| Tag | Anh bia | Repo/Demo | Noi bat     |   | (mot khung / luc)     |
| Ngay xuat ban (blog) | Trang thai luu   |   | Tag, Anh bia, ...     |
+-----------------------------------------+   +-----------------------+
```

<!-- Text fallback: Từ 1024px trở lên, trình sửa có breadcrumb, nút Hủy, Lưu nháp, Xuất bản; hai tab English và Tiếng Việt (tab thiếu nội dung có dấu chấm than); ô tiêu đề và slug; editor MDX bên trái, xem trước bên phải; phía dưới là tag, ảnh bìa, link repo/demo, công tắc Nổi bật, ngày xuất bản và trạng thái lưu. Dưới 1024px, soạn và xem trước thành hai tab chuyển qua lại, mỗi lúc một khung. -->

- Xuất bản bị chặn khi một tab chưa đủ nội dung; tab thiếu có dấu "!" kèm chữ "chưa điền đủ" (không chỉ bằng màu). Hành vi khi chỉ có một ngôn ngữ và quy tắc slug trùng theo chính sách **chờ Domain Design** (R-03, AC3.8.3).
- Xem trước hiển thị giống trang public (AC3.10.1); MDX không hợp lệ → lỗi cụ thể ở khung xem trước, nội dung đang gõ không mất (AC3.10.2).
- Trạng thái lưu: "Chưa lưu" / "Đang lưu…" / "Đã lưu, trang public cập nhật trong vài giây". Lưu lỗi → giữ nội dung, hiện lỗi và nút Thử lại. Rời trang khi chưa lưu → hỏi xác nhận.
- Phiên hết hạn khi sửa → bản nháp chưa lưu giữ ở trình duyệt, khôi phục sau khi đăng nhập lại (AC3.5.1, AC3.5.2). Hai tab cùng sửa một bài: **chờ Domain Design** (AC3.5.3).
- Blog: chọn "Ngày xuất bản" để đặt lịch; danh sách hiện trạng thái "Đã đặt lịch" và giờ (AC3.14.2).

### A3. Media  (US3.15, US3.16)

- Lưới ảnh, nút Tải lên (hoặc kéo thả), mỗi ảnh có alt text song ngữ và nút Sao chép URL. Chỉ nhận JPEG, PNG, WebP, GIF ≤ 5 MB; SVG và loại khác bị từ chối trước khi lưu với thông báo nêu tên file và giới hạn (AC3.15.2, AC3.15.3).
- Đang tải → thanh tiến độ. Xóa media đang được nội dung dùng → hộp xác nhận cảnh báo và liệt kê nội dung đang dùng; có cho phép tiếp tục hay chặn hẳn **chờ Domain Design** (AC3.16.2).

### A4. Tin nhắn  (US3.17, US3.18)

- Danh sách: người gửi, email, trích nội dung, ngày, đã đọc/chưa; xem chi tiết tự đánh dấu đã đọc và có nút "Đánh dấu chưa đọc"; xóa có hộp xác nhận nêu tên người gửi. Không có tin → "Hộp thư trống".
- Dòng ghi chú cố định: tin nhắn tự xóa sau 6 tháng kể từ ngày nhận (AC3.18.1).

### A5. Dashboard  (US3.19, FR9)

- Thẻ số: lượt xem 7/30 ngày, lượt tải CV theo ngôn ngữ; bảng trang/bài xem nhiều; bảng theo `utm_campaign` (công ty, lần mở đầu, số lượt xem, đã tải CV chưa).
- **Trạng thái:** chưa có dữ liệu → "Chưa có lượt truy cập"; nguồn số liệu lỗi → giữ số cũ kèm "Cập nhật lúc …" và cảnh báo. Không có phân tích nâng cao (AC3.19.3). Quy ước đặt tên `utm_campaign` hiển thị dưới bảng với ví dụ `fpt-software` (AC2.1.3).

### A6. Kiểm tra ra mắt  (US3.20, FR13)

- Danh sách kiểm tra: đủ 3 case study và 2 bài blog đã xuất bản với cả hai ngôn ngữ, CV PDF hai ngôn ngữ, trang chính sách riêng tư. Mỗi mục có trạng thái Đạt / Thiếu kèm số hiện có (ví dụ "2/3 case study") và link tới nơi bổ sung.
- Kết quả tổng: "Chưa đủ điều kiện chuyển apex" hoặc "Đạt: chờ người duyệt xác nhận". Kiểm tra bằng script hay thủ công **chờ Delivery Planning** (R-06); màn hình chỉ hiển thị kết quả.

## Bảng tương ứng story → màn hình

| Story | Màn hình |
|---|---|
| US1.1, US1.2 | Header public (`[EN|VI]`), P9 |
| US1.3 | Header public (nút sáng/tối), token màu sáng/tối |
| US1.4 | Mọi màn hình public, bảng breakpoint |
| US1.5–US1.8 | P1, P2, P3, P4, P5 |
| US1.9, US1.10 | P6 |
| US1.11, US1.12 | P7 |
| US1.13 | P8 |
| US1.14, US1.15, US1.16 | Không có giao diện riêng (RSS, sitemap, chặn analytics, biên Cloudflare); xem `interaction-spec.md` |
| US1.17 | `accessibility-checklist.md` |
| US2.1, US2.2 | Quy ước UTM ở A5; ghi nhận lượt tải ở P6 (không có giao diện riêng) |
| US3.1–US3.5 | A0, A2 (giữ bản nháp) |
| US3.6–US3.14 | Khung admin, A1, A2 |
| US3.15, US3.16 | A3, A2 |
| US3.17, US3.18 | A4 |
| US3.19 | A5 |
| US3.20, US4.6 | A6 |
| US4.1–US4.10 | Không có giao diện người dùng (vận hành); không thuộc mockup |

## Assumptions & Open Questions

### Assumptions

- Bố cục nội dung public rộng tối đa 1120 px, lề 16 px ở màn hình nhỏ, phân trang 20 dòng/trang trong admin, và việc admin có mục "Kiểm tra ra mắt" trong sidebar là đề xuất của bước này, chưa được xác nhận riêng. [assumption]
- Khối "Số liệu thật" ở trang chủ đặt ngay dưới Hero dựa trên US1.5; số liệu cụ thể do chủ site cung cấp khi có nội dung. [assumption]
- Số liệu uptime 30 ngày lấy từ dịch vụ giám sát bên ngoài VPS; cách lấy chốt ở Infrastructure Design. [assumption]

### Open questions

- **OQ-RM1** US1.3 cần bổ sung nút chuyển thủ công sáng/tối theo [Q5] (xem "Điều chỉnh với User Stories").
- **OQ-RM2** Bảy trường hợp biên của R-03 (khóa đăng nhập, khôi phục 2FA, sửa đồng thời, một ngôn ngữ/slug trùng, backup và tin nhắn, kênh báo lỗi backup, chặn xóa media) và R-07 (analytics/UTM, banner cookie) vẫn chờ Domain Design; mockup chỉ dành chỗ, không đặt chính sách.
- **OQ-RM3** Ngưỡng giới hạn tần suất và danh sách header bảo mật chờ NFR Design.

## Sources

- `inception/user-stories/stories.md`
- `inception/requirements-analysis/requirements.md`
- `inception/practices-discovery/team-practices.md`
- `docs/ideation/rough-mockups/wireframes.md`
- `docs/ideation/rough-mockups/user-flow.md`
- `inception/refined-mockups/refined-mockups-questions.md` ([Q1]–[Q8])
