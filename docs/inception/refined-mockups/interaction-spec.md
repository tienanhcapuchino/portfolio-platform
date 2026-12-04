# Interaction Spec – Portfolio cá nhân

Đầu vào: `mockups.md` (cùng thư mục), `stories.md`, `requirements.md`, `team-practices.md`, `wireframes.md` và `user-flow.md` (nay ở `docs/ideation/rough-mockups/`), và `refined-mockups-questions.md` ([Q1]–[Q8]). Breakpoint: `xs` < 480, `sm` 480–767, `md` 768–1023, `lg` 1024–1279, `xl` ≥ 1280 [Q1]. Vùng chạm tối thiểu 44×44 px [Q2].

## Nguyên tắc tương tác chung

- **Phản hồi trạng thái:** mỗi thao tác bất đồng bộ có đủ trạng thái đang xử lý, thành công, lỗi; thông báo ngay trong trang, không chuyển sang trang lỗi (FR3.3, FR4.3).
- **Giữ nội dung người dùng:** form không bao giờ xóa nội dung đã nhập khi lỗi (AC1.12.1, AC1.12.2, AC3.5.1).
- **Không chỉ bằng màu:** mọi trạng thái (chọn, lỗi, bắt buộc, chưa lưu) có thêm chữ hoặc biểu tượng.
- **Chuyển động:** tôn trọng `prefers-reduced-motion`; không có hiệu ứng tự chạy dài hơn 5 giây mà không có cách dừng.
- **Xóa:** mọi lần xóa (xóa mềm bài/dự án/mục CV, xóa hẳn tin nhắn và media) qua hộp xác nhận nêu tên mục; nút xác nhận có nhãn động từ ("Xóa bài này"), nút mặc định được focus là Hủy [Q8].
- **Ngôn ngữ:** public theo `/` hoặc `/vi`; admin chỉ tiếng Việt [Q6]. Mọi thông báo của public là song ngữ, theo ngôn ngữ đang xem.

## Hành vi cấp trang

### Chuyển ngôn ngữ `[EN|VI]`  (US1.1, US1.2, FR1.2)

| Tình huống | Hành vi |
|---|---|
| Bấm VI ở `/projects/x` | Tới `/vi/projects/x`, giữ cuộn về đầu trang |
| Bản kia chưa có | Hiện khung thông báo (P9) với nút "Quay lại bản đang có" và "Về danh sách"; không phải 404 |
| Trang tĩnh (CV, Contact, Privacy) | Luôn có hai bản |

Nút là liên kết `<a hreflang>`, hoạt động khi tắt JavaScript.

### Sáng/tối  (US1.3, [Q5])

| Tình huống | Hành vi |
|---|---|
| Lần đầu, chưa chọn | Theo `prefers-color-scheme`; đổi ở hệ điều hành thì giao diện đổi theo, không tải lại |
| Bấm nút chuyển | Đổi ngay giữa sáng và tối, lưu lựa chọn thủ công vào trình duyệt; từ lúc đó không còn theo hệ điều hành |
| Không đọc được bộ nhớ trình duyệt | Quay về theo hệ điều hành, không báo lỗi |
| Tải trang | Áp chế độ trước khi vẽ để không nhấp nháy sai màu |

### Menu trên màn hình nhỏ  (US1.4, dưới 1024 px)

- Nút menu mở ngăn đè trên nội dung; focus chuyển vào ngăn, `Esc` hoặc bấm ra ngoài thì đóng và trả focus về nút menu; cuộn nền bị khóa khi ngăn mở.
- Từ 1024 px trở lên menu hiển thị ngang, không có ngăn.

## Đặc tả thành phần

### Nút tải CV (`CvDownloadButton`)

| Field | Value |
|---|---|
| Component | CvDownloadButton |
| Description | Tải PDF CV đúng ngôn ngữ đang xem |
| Category | navigation |

**States**

| State | Description | Trigger |
|---|---|---|
| default | Nút nổi bật, nhãn "Tải CV (PDF, <ngôn ngữ>)" | tải trang |
| hover / focus | Nền đổi, vòng focus rõ | rê chuột / Tab |
| loading | Nhãn "Đang chuẩn bị…", nút vô hiệu | bấm tải |
| rate-limited | Thay nút bằng thông báo song ngữ "Bạn đã tải nhiều lần, thử lại sau ít phút"; sau khi hết thời gian chờ, nút trở lại (AC1.10.2) | API trả giới hạn tần suất |
| error | Thông báo lỗi + nút Thử lại | tải PDF lỗi |
| unavailable | Ẩn nút, hiện "Bản PDF <ngôn ngữ> chưa có" + link bản còn lại (AC1.9.3) | thiếu file PDF |

**Props:** `language` (`en` \| `vi`, yes), `fileUrl` (string, no), `onDownloaded` (hàm, no – ghi nhận lượt tải theo FR3.2).

**Responsive:** `xs`–`sm` nút rộng hết chiều ngang; `md` trở lên độ rộng theo nội dung. Luôn ≥ 44 px cao.

**Accessibility:** vai trò liên kết/nút có nhãn ghi ngôn ngữ và định dạng; thông báo giới hạn dùng `role="status"`; sau khi hết chờ, focus không bị cướp.

### Form liên hệ (`ContactForm`)

| Field | Value |
|---|---|
| Component | ContactForm |
| Description | Gửi tên, email, nội dung kèm xác minh bot |
| Category | input |

**States**

| State | Description | Trigger |
|---|---|---|
| default | Ba ô trống, nút Gửi bật | tải trang |
| validating | Kiểm tra ở trình duyệt khi rời ô và khi gửi | blur / submit |
| field-error | Lỗi cụ thể bằng chữ dưới ô; nội dung giữ nguyên | thiếu/sai trường, hoặc API từ chối (AC1.11.2) |
| bot-failed | Thông báo "Xác minh chưa thành công, thử lại" + Turnstile tải lại; nội dung giữ nguyên (AC1.12.2) | Turnstile thất bại |
| rate-limited | Thông báo song ngữ trong trang; nội dung giữ nguyên (AC1.12.1) | API giới hạn tần suất |
| submitting | Nút vô hiệu, nhãn "Đang gửi…"; bấm đúp chỉ tạo một tin nhắn | đang gửi |
| success | Thông báo cảm ơn tại chỗ, form được làm trống | gửi xong (AC1.11.1) |
| server-error | Thông báo lỗi chung + nút Thử lại; nội dung giữ nguyên | API lỗi |

**Props:** `locale` (`en` \| `vi`, yes), `turnstileSiteKey` (string, yes).

**Accessibility:** mỗi ô có `<label>` hiển thị; lỗi gắn `aria-describedby` và `aria-invalid`; sau khi gửi lỗi, focus vào ô lỗi đầu tiên; kết quả gửi thông báo qua `aria-live="polite"`; widget Turnstile có thể dùng bằng bàn phím. **Quyền riêng tư:** ghi chú dẫn tới trang chính sách; hash IP do API tạo, giao diện không hiển thị.

### Nút chuyển ngôn ngữ và sáng/tối (`HeaderControls`)

| Field | Value |
|---|---|
| Component | HeaderControls |
| Description | Nút `[EN|VI]`, nút sáng/tối, nút mở menu |
| Category | navigation |

- States: default, hover, focus, pressed (nút sáng/tối có `aria-pressed` và nhãn nêu chế độ sẽ đổi tới).
- Responsive: `xs`–`md` nút menu hiện; `lg`+ ẩn nút menu. Mỗi nút ≥ 44×44 px, khoảng cách giữa hai nút ≥ 8 px để tránh bấm nhầm.

### Trình sửa song ngữ (`BilingualEditor`, admin)

| Field | Value |
|---|---|
| Component | BilingualEditor |
| Description | Soạn nội dung hai ngôn ngữ, xem trước, lưu nháp/xuất bản |
| Category | input |

**States**

| State | Description | Trigger |
|---|---|---|
| clean | "Đã lưu" | vừa mở / vừa lưu |
| dirty | "Chưa lưu"; rời trang thì hỏi xác nhận | có chỉnh sửa |
| saving | "Đang lưu…", nút vô hiệu | bấm Lưu nháp / Xuất bản |
| save-error | Giữ nội dung, hiện lỗi + Thử lại | API lỗi |
| incomplete-tab | Tab thiếu nội dung có dấu "!" và chữ "chưa điền đủ"; nút Xuất bản bị chặn | chưa đủ hai ngôn ngữ |
| preview-error | Lỗi cụ thể ở khung xem trước; nội dung soạn không mất (AC3.10.2) | MDX không hợp lệ |
| session-expired | Bản nháp giữ ở trình duyệt; chuyển đăng nhập; khôi phục sau đó (AC3.5.1, AC3.5.2) | phiên hết hạn |
| published | "Đã lưu, trang public cập nhật trong vài giây" (≤ 10 giây, AC3.12.1) | xuất bản thành công |

**Responsive [Q7]:** `lg`+ hai cột Soạn | Xem trước; dưới `lg` hai tab "Soạn" / "Xem trước", mỗi lúc một khung; tab ngôn ngữ English / Tiếng Việt luôn cuộn được ngang nếu hẹp.

**Accessibility:** tab dùng mẫu tabs (mũi tên chuyển, `Tab` vào nội dung); trạng thái lưu qua `aria-live="polite"`; phím tắt lưu không thay thế nút.

**Chờ chính sách (Domain Design):** xung đột khi hai tab cùng sửa (AC3.5.3); hành vi khi chỉ có một ngôn ngữ và slug trùng (AC3.8.3).

### Danh sách kéo thả (`SortableList`, admin)

- States: default, dragging (vị trí thả hiện rõ bằng đường kẻ), saving, save-error (trả về thứ tự cũ + Thử lại).
- Thay thế bàn phím: nút Lên/Xuống cho từng mục; mỗi lần di chuyển thông báo qua `aria-live` ("Đã chuyển lên vị trí 2/5") (AC3.7.2).
- Dưới `lg` chỉ dùng nút Lên/Xuống, không cần kéo thả cảm ứng.

### Hộp xác nhận xóa (`ConfirmDeleteDialog`)

| Field | Value |
|---|---|
| Component | ConfirmDeleteDialog |
| Description | Xác nhận mọi lần xóa, nêu tên mục [Q8] |
| Category | feedback |

- Nội dung: "Xóa <tên mục>?" và mô tả hậu quả (xóa mềm: "có thể khôi phục trong Thùng rác"; xóa hẳn: "không thể hoàn tác"). Xóa media đang dùng: liệt kê nội dung đang dùng; có chặn hay cho phép tiếp tục **chờ Domain Design** (AC3.16.2).
- Accessibility: `role="alertdialog"`, focus bẫy trong hộp, mặc định focus nút Hủy, `Esc` đóng, trả focus về nút đã mở hộp.

### Upload ảnh (`MediaUploader`, admin)

- States: idle, dragging-over, uploading (tiến độ %), processing (nén sang WebP), done, rejected (loại không hợp lệ hoặc > 5 MB, nêu tên file và giới hạn; AC3.15.2, AC3.15.3), error.
- Accessibility: vùng thả cũng là nút chọn file dùng được bằng bàn phím; mỗi ảnh yêu cầu alt text song ngữ trước khi đưa vào bài.

### Thông báo (toast / banner)

- Dùng cho kết quả lưu, hoàn tất tải lên, lỗi mạng. Toast thành công tự ẩn sau 5 giây và có nút đóng; lỗi không tự ẩn. Không dùng toast cho lỗi form (lỗi form nằm dưới ô).

## Hành vi không có giao diện riêng

| Story | Hành vi |
|---|---|
| US1.14 | RSS theo ngôn ngữ; sitemap có hreflang; không chứa nháp hoặc bài chưa tới lịch; không cần màn hình |
| US1.15 | Khi trình duyệt chặn analytics, không có lỗi hiển thị và không có lỗi chặn trong console; thiếu số liệu không ảnh hưởng bố cục |
| US1.16 | Người bị chặn ở biên Cloudflare thấy trang mặc định của Cloudflare; không thiết kế trang lỗi riêng (FR10.2) |
| US2.1 | Tham số `utm_*` không đổi giao diện; giá trị sai quy ước vẫn hiển thị bình thường |
| US2.2 | Lượt tải CV được ghi khi tải thành công, không ghi khi bị chặn tần suất |

## Assumptions & Open Questions

### Assumptions

- Toast thành công tự ẩn sau 5 giây, khoảng cách tối thiểu 8 px giữa các nút trên header, và hành vi "áp chế độ sáng/tối trước khi vẽ" là chi tiết thiết kế của bước này, chưa được chủ site xác nhận riêng. [assumption]
- Dưới `lg`, danh sách kéo thả chỉ dùng nút Lên/Xuống. [assumption]

### Open questions

- **OQ-IS1** Các hành vi ở mục "Chờ chính sách (Domain Design)" và chính sách khóa đăng nhập, khôi phục 2FA (R-03) chưa chốt; đặc tả này chỉ dành chỗ.
- **OQ-IS2** Ngưỡng giới hạn tần suất hiển thị ở trạng thái `rate-limited` chờ NFR Design (R-02).

## Sources

- `inception/user-stories/stories.md`
- `inception/requirements-analysis/requirements.md`
- `inception/practices-discovery/team-practices.md`
- `inception/refined-mockups/mockups.md`
- `docs/ideation/rough-mockups/wireframes.md`
- `docs/ideation/rough-mockups/user-flow.md`
- `inception/refined-mockups/refined-mockups-questions.md` ([Q1]–[Q8])
- `.claude/knowledge/aidlc-design-agent/component-spec-template.md`
