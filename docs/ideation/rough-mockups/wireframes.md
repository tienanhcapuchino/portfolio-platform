# Wireframes (low-fidelity) – Portfolio cá nhân

Đầu vào: `ideation/intent-capture/intent-statement.md` (người dùng, tiêu chí thành công), `ideation/scope-definition/scope-document.md` (trang và module trong bản đầu), `ideation/scope-definition/intent-backlog.md` (U3, U4, U6–U9), `rough-mockups-questions.md` (Q1–Q9).

Wireframe dùng chữ không dấu trong khung ASCII để giữ thẳng hàng; nhãn thật trên site là song ngữ có dấu.

## Quy ước chung (mọi trang public)

- **Ngôn ngữ:** tiếng Anh mặc định ở `/`, tiếng Việt ở `/vi/...`; nút `[EN|VI]` trên header giữ nguyên trang đang xem khi chuyển (Q3).
- **Giao diện:** sáng + tối, mặc định theo hệ điều hành, nút chuyển trên header (Q7).
- **Thiết bị:** mobile trước; dưới 768px menu thu vào nút menu, lưới card thành một cột (Q5).
- **Chống bot:** mọi trang public đứng sau xác minh bot và rate limit chung theo IP của Cloudflare, người xem bình thường không thấy thử thách (Q1, Q8).
- **Trợ năng:** đạt các kiểm tra tự động của Lighthouse Accessibility ≥ 95 (alt ảnh, tương phản, nhãn form, thứ tự heading, `lang` đúng ngôn ngữ); cam kết WCAG đầy đủ để sau (Q6, Q9).
- **Chuyển động:** tôn trọng `prefers-reduced-motion` (Q1).

## Thông tin kiến trúc (IA)

```
Public (/, /vi)                       Admin (portfolio-admin.)
+-- Home                              +-- Dashboard
+-- Projects                          +-- Profile
|   +-- Project detail                +-- Kinh nghiem & hoc van
+-- Blog                              +-- Ky nang
|   +-- Post detail                   +-- Du an
+-- CV                                +-- Blog
+-- Contact                           +-- Media
+-- Privacy                           +-- Tin nhan
```

<!-- Text fallback: Public gồm Home, Projects (có trang chi tiết), Blog (có trang chi tiết), CV, Contact, Privacy, có bản tiếng Anh ở / và tiếng Việt ở /vi. Admin ở subdomain portfolio-admin gồm Dashboard, Profile, Kinh nghiệm & học vấn, Kỹ năng, Dự án, Blog, Media, Tin nhắn. -->

## P1. Trang chủ `/`

Thứ tự theo Q2: case study lên trước, kèm khối "Site này là hệ thống production".

```
+----------------------------------------------------------------+
| [Ten]  Projects  Blog  CV  Contact         [EN|VI] [sang/toi]  |
|----------------------------------------------------------------|
| HERO: Nguyen Huu Tien Anh - Senior Software Developer          |
| Headline 1 dong                                                |
| [Tai CV PDF]  [Lien he]  [GitHub] [LinkedIn]                   |
|----------------------------------------------------------------|
| DU AN NOI BAT (case study co so lieu)                          |
| +--------------+ +--------------+ +--------------+             |
| | Ten du an    | | Ten du an    | | Ten du an    |             |
| | 3 so lieu    | | 3 so lieu    | | 3 so lieu    |             |
| | tag tag      | | tag tag      | | tag tag      |             |
| +--------------+ +--------------+ +--------------+             |
|                                    [Xem tat ca du an ->]       |
|----------------------------------------------------------------|
| SITE NAY LA HE THONG PRODUCTION                                |
| So do kien truc rut gon | Uptime 30 ngay | [Doc case study]    |
|----------------------------------------------------------------|
| KINH NGHIEM (timeline: cong ty, vai tro, thoi gian)            |
|----------------------------------------------------------------|
| KY NANG (nhom: ngon ngu, database, messaging, devops)          |
|----------------------------------------------------------------|
| BAI VIET MOI (3 bai: tieu de, ngay, thoi gian doc)             |
|----------------------------------------------------------------|
| LIEN HE ngan: [Gui tin nhan]                                   |
| Footer: Chinh sach rieng tu | RSS | (c)                        |
+----------------------------------------------------------------+
```

<!-- Text fallback: Header có tên, menu Projects/Blog/CV/Contact, nút chuyển ngôn ngữ và sáng/tối. Hero có tên, chức danh, headline, nút tải CV, liên hệ, GitHub, LinkedIn. Tiếp theo là 3 card dự án nổi bật có số liệu, khối "site này là hệ thống production" với sơ đồ rút gọn và uptime 30 ngày, kinh nghiệm, kỹ năng, 3 bài viết mới, khối liên hệ ngắn và footer có link chính sách riêng tư, RSS. -->

- **Trạng thái:** chưa có dự án nổi bật → ẩn khối và đưa Kinh nghiệm lên; chưa có bài viết → ẩn khối Bài viết mới; không lấy được số uptime → hiện "Đang cập nhật" thay cho số.
- **Trợ năng:** h1 = tên trong Hero, mỗi khối h2; landmark header/nav/main/footer; điểm vào bàn phím đầu tiên là link "Bỏ qua tới nội dung".

## P2. Danh sách dự án `/projects`

- Lưới card (3 cột desktop, 1 cột mobile): tên, tóm tắt, 3 số liệu nổi bật, tag; bộ lọc tag ở trên.
- **Trạng thái:** lọc ra rỗng → "Không có dự án với tag này" + nút bỏ lọc; chưa có dự án → "Case study đang được viết".
- **Trợ năng:** h1 "Projects"; bộ lọc là nhóm nút có trạng thái chọn bằng chữ, không chỉ bằng màu; landmark main.

## P3. Chi tiết dự án `/projects/[slug]`

- Thứ tự: Bối cảnh → Quy mô (số liệu) → Sơ đồ kiến trúc → Quyết định & trade-off → Kết quả đo được; link repo/demo nếu có; mục lục bên phải trên desktop.
- **Trạng thái:** slug không tồn tại → trang 404 song ngữ có link về danh sách; dự án chưa có bản ngôn ngữ đang xem → không xảy ra vì song ngữ đầy đủ là bắt buộc khi xuất bản.
- **Trợ năng:** h1 = tên dự án, h2 cho từng mục; sơ đồ có mô tả chữ.

## P4. Danh sách blog `/blog`

- Danh sách bài: tiêu đề, ngày, thời gian đọc, tag; lọc theo tag; phân trang. Tìm kiếm toàn văn để sau ra mắt (scope-document).
- **Trạng thái:** chưa có bài → "Bài viết đầu tiên sắp ra mắt"; lọc rỗng → nút bỏ lọc.
- **Trợ năng:** h1 "Blog", mỗi bài h2 dạng link.

## P5. Chi tiết bài `/blog/[slug]`

- Tiêu đề, ngày, thời gian đọc, ảnh bìa; mục lục; nội dung có code block và sơ đồ; link bài trước/sau.
- **Trạng thái:** bài lên lịch chưa tới giờ → 404 như bài không tồn tại.
- **Trợ năng:** h1 = tiêu đề; code block có nhãn ngôn ngữ.

## P6. CV `/cv`

- Nút tải PDF ở đầu trang: tải bản theo ngôn ngữ đang xem, kèm link nhỏ "Download English version" / "Tải bản tiếng Việt" (Q4).
- Nội dung: tóm tắt, kinh nghiệm có số liệu thành tựu, học vấn, kỹ năng.
- **Trạng thái:** tải quá giới hạn theo IP → thông báo "Bạn đã tải nhiều lần, thử lại sau ít phút" thay cho file (Q8); tạo PDF lỗi → thông báo lỗi và gợi ý tải lại.
- **Trợ năng:** h1 "CV"; nút tải có nhãn ghi rõ ngôn ngữ và định dạng.

## P7. Liên hệ `/contact`

- Form: Tên, Email, Nội dung (nhãn phía trên ô), xác minh Turnstile, nút Gửi; dòng ghi chú dẫn tới Chính sách riêng tư.
- **Trạng thái:** thiếu/sai trường → lỗi ngay dưới ô, giữ nguyên nội dung đã gõ; Turnstile không qua → thông báo và cho thử lại; vượt rate limit → "Bạn đã gửi nhiều tin nhắn, thử lại sau"; gửi thành công → thông báo cảm ơn tại chỗ, không chuyển trang; bấm Gửi hai lần → chỉ tạo một tin nhắn.
- **Trợ năng:** h1 "Contact"; mỗi ô có label; lỗi bằng chữ, không chỉ viền đỏ.

## P8. Chính sách riêng tư `/privacy`

- Dữ liệu thu (tên, email, tin nhắn, hash IP, số liệu truy cập không cookie), thời gian lưu, cách yêu cầu xóa qua email liên hệ (constraint-register C-R1).
- **Trợ năng:** h1 + h2 theo từng mục.

## A0. Vào admin

- Mở `portfolio-admin.tienanh2709.id.vn` → Cloudflare Access (chỉ email chủ site) → màn đăng nhập (email, mật khẩu) → nhập mã 2FA → Dashboard (Q1).
- **Trạng thái:** sai mật khẩu → thông báo chung không lộ trường nào sai; khóa tạm sau nhiều lần sai; mã 2FA sai → cho nhập lại.

## A1. Khung admin + danh sách (dùng chung cho Dự án, Blog, Kinh nghiệm, Kỹ năng)

```
+----------------------------------------------------------------+
| [Logo] Portfolio Admin                  [VI|EN] [tai khoan]    |
|----------------------------------------------------------------|
| Sidebar        | Noi dung chinh                                |
| Dashboard      | Tieu de trang                 [+ Tao moi]     |
| Profile        | [Tim kiem] [Loc trang thai] [Loc tag]         |
| Kinh nghiem    | +----------+------------+----------+          |
| Ky nang        | | Ten      | Trang thai | Cap nhat |          |
| Du an          | +----------+------------+----------+          |
| Blog           | | ...      | Nhap / XB  | ngay     |          |
| Media          | +----------+------------+----------+          |
| Tin nhan (3)   | Hien thi 1-20 / 57      [<] [1] [2] [>]       |
| Dang xuat      |                                               |
+----------------------------------------------------------------+
```

<!-- Text fallback: Admin có header với logo, chuyển ngôn ngữ giao diện và menu tài khoản; sidebar trái gồm Dashboard, Profile, Kinh nghiệm, Kỹ năng, Dự án, Blog, Media, Tin nhắn (có số chưa đọc), Đăng xuất; vùng chính có tiêu đề, nút tạo mới, tìm kiếm, bộ lọc, bảng dữ liệu và phân trang. -->

- Kinh nghiệm & học vấn, Kỹ năng: danh sách kéo thả để sắp xếp, có nút lên/xuống thay thế, công tắc ẩn/hiện từng mục.
- **Trạng thái:** danh sách rỗng → "Chưa có mục nào" + nút Tạo mới; tải lỗi → thông báo + nút Thử lại; xóa → hộp xác nhận nêu tên mục.
- **Trợ năng:** h1 = tên module; sidebar là landmark nav.

## A2. Trình sửa Dự án / Bài viết (song ngữ)

```
+----------------------------------------------------------------+
| Du an > Sua: <ten du an>         [Huy] [Luu nhap] [Xuat ban]   |
|----------------------------------------------------------------|
| Tab: [English] [Tieng Viet]   (dau ! = chua dien du)           |
| Tieu de ......................   Slug ..................       |
| Tom tat .......................                                |
| Noi dung MDX                  | Preview                        |
| (editor)                      | (render)                       |
|----------------------------------------------------------------|
| Tag [..]   Anh bia [Chon tu Media]   Repo / Demo URL [..]      |
| [x] Noi bat      Ngay xuat ban [....]                          |
| Trang thai: Da luu / Dang luu... / Chua luu                    |
+----------------------------------------------------------------+
```

<!-- Text fallback: Trình sửa có breadcrumb, nút Hủy, Lưu nháp, Xuất bản; hai tab English và Tiếng Việt, tab thiếu nội dung có dấu chấm than; các ô tiêu đề, slug, tóm tắt; editor MDX bên trái và preview bên phải; dưới là tag, ảnh bìa chọn từ Media, link repo/demo, công tắc Nổi bật, ngày xuất bản và trạng thái lưu. -->

- **Quy tắc:** chỉ Xuất bản được khi cả hai tab đã điền đủ (song ngữ bắt buộc khi xuất bản); Blog có thêm "Ngày xuất bản" để lên lịch.
- **Trạng thái:** rời trang khi chưa lưu → hỏi xác nhận; lưu lỗi → giữ nội dung, hiện lỗi và nút Thử lại; lưu thành công → "Đã lưu, trang public cập nhật trong vài giây".

## A3. Media

- Lưới ảnh, nút Tải lên, mỗi ảnh có alt text (song ngữ) và nút Copy URL.
- **Trạng thái:** file sai loại/quá lớn → báo lỗi tên file và giới hạn; đang tải lên → thanh tiến độ.

## A4. Tin nhắn

- Danh sách: người gửi, email, trích nội dung, ngày, đã đọc/chưa; xem chi tiết đánh dấu đã đọc; xóa spam có xác nhận.
- **Trạng thái:** không có tin nhắn → "Hộp thư trống".

## A5. Dashboard (cơ bản)

- Thẻ số: lượt xem 7/30 ngày, lượt tải CV (theo ngôn ngữ); bảng trang/bài xem nhiều; bảng UTM theo công ty (công ty, lần mở đầu, số lần xem, đã tải CV chưa) (scope-document, Q2 scope).
- **Trạng thái:** chưa có dữ liệu → "Chưa có lượt truy cập"; nguồn số liệu lỗi → giữ số cũ kèm "Cập nhật lúc …" và cảnh báo.

## Assumptions & Open Questions

- Số liệu uptime 30 ngày trên khối "Site này là hệ thống production" lấy từ dịch vụ uptime bên ngoài VPS; cách lấy sẽ chốt ở Inception. [assumption]
- Giao diện admin cũng song ngữ (nút `[VI|EN]`), theo quyết định "mọi màn hình admin song ngữ ngay khi xây" ở Scope Definition (Q3). [assumption]
