# Business Rules – u4-admin-shell

Đầu vào: `entities.md` (cùng Unit), `functional-spec.md`, `contract-summary.md`, `requirements.md`, `stories.md` (US4.1, US5.1, US5.2, US6.1), quy tắc của U1 (BR1.1–BR8.1, gồm BR6.2 và BR6.3 là khung tối thiểu), U2 (BR11.1–BR19.1) và U3 (BR20.1–BR25.3), và [Q1]–[Q4] trong `functional-design-questions.md`. Mã quy tắc của U4 bắt đầu từ nhóm 26 để không trùng mã của U1 đến U3.

U4 hoàn thiện khung đã có ở U1 (BR6.2: header, nút ngôn ngữ, menu tài khoản có Đăng xuất; BR6.3: khung vẫn chạy khi tải thông tin tài khoản đang chạy hoặc lỗi). Các quy tắc dưới đây bổ sung, không thay thế chúng.

```yaml
rules:
  # Nhóm 26 – Khung admin và sidebar
  - id: BR26.1
    statement: Sidebar có đúng tám mục chức năng ở dạng mờ, theo thứ tự cố định, và một mục Đăng xuất bấm được.
    category: policy
    applies_to: [AdminShell, SidebarItem]
    trigger: Khung admin hiện sau khi đăng nhập.
    logic: >
      Thứ tự: Dashboard, Profile, Kinh nghiệm, Kỹ năng, Dự án, Blog, Media, Tin nhắn. Mỗi mục mờ có
      `aria-disabled="true"`, kèm chữ "Sắp có" chỉ cho trình đọc màn hình, không nhận Tab, không có đường dẫn và
      không phản ứng khi bấm; mỗi mục là phần tử `div` (không phải liên kết hay nút) nằm trong `nav > ul > li`
      (mỗi `li` bao một `div`), mang `role="link"` và `aria-disabled="true"`, không có `href` và không có `tabindex`. Mục Đăng xuất ở cuối sidebar bấm được và làm đúng như mục cùng tên trong menu tài khoản
      (BR30.4). Không mục nào trong tám mục dẫn tới trang mới ở U4.
    violation: Không áp dụng.
    source: FR8.1, FR8.3, AC5.1.2

  - id: BR26.2
    statement: Dưới 1024 px sidebar thành ngăn kéo mở bằng nút menu ở header.
    category: policy
    applies_to: [AdminShell]
    trigger: Chiều rộng cửa sổ dưới 1024 px.
    logic: >
      Nút menu ở header mở và đóng ngăn kéo; ngăn kéo đóng khi bấm Escape, khi bấm ra ngoài hoặc khi chọn Đăng xuất.
      Khi mở, tiêu điểm vào ngăn kéo, bị giữ trong ngăn kéo và phần còn lại của trang không nhận tiêu điểm (`inert`), rồi
      quay về nút menu khi đóng; nút menu có `aria-expanded`. Nới cửa sổ tới 1024 px trở lên thì ngăn kéo tự đóng; phiên
      hết hạn lúc ngăn kéo đang mở thì ngăn kéo đóng cùng lúc về L1. Từ 1024 px trở lên
      sidebar luôn hiện và không có nút menu. Hành vi này không cam kết kiểm thử tự động ngoài axe và một kiểm tra
      thủ công ([Q2] của Refined Mockups).
    violation: Không áp dụng.
    source: FR8.1, AC5.1.6

  - id: BR26.3
    statement: Khung có đủ vùng cấu trúc cho trình đọc màn hình và không cuộn ngang.
    category: constraint
    applies_to: [AdminShell, HomePage]
    trigger: Mọi màn của khung admin.
    logic: >
      Có header, điều hướng (sidebar), vùng chính và một tiêu đề cấp một duy nhất mỗi màn (lời chào ở trang chủ; ở trạng
      thái chờ và lỗi vùng chính vẫn có tiêu đề cấp một chung "Trang chủ").
      Ở 1024 px trở lên khung không cuộn ngang; màn đăng nhập từ 360 px trở lên cũng vậy. Không có lỗi trợ năng
      nghiêm trọng theo axe, và Lighthouse Accessibility của trang đăng nhập đạt tối thiểu 95.
    violation: Test axe và Lighthouse không đạt thì Unit không qua kiểm.
    source: AC5.1.6

  # Nhóm 27 – Trạng thái bảo mật
  - id: BR27.1
    statement: Trang chủ hiện lời chào kèm email và khối trạng thái bảo mật lấy từ endpoint `session`.
    category: policy
    applies_to: [SecuritySummary, HomePage]
    trigger: Trang chủ hiện sau khi đăng nhập.
    logic: >
      Lời chào: "Chào, <email>" (`h1`; đổi từ "Xin chào" của U1 cho khớp mockup, các test U1 cập nhật theo). Khối trạng thái bảo mật có hai dòng: xác minh hai bước (đã bật) và số mã khôi phục
      còn lại. Giá trị lấy từ `twoFactorEnabled` và `recoveryCodesRemaining`; U4 không tính lại và không lưu chúng.
      Một đoạn ngắn nói các mục bên trái sẽ mở khi từng phần được xây xong.
    violation: Không áp dụng.
    source: FR5.2, AC5.1.1

  - id: BR27.2
    statement: Khung luôn chạy dù thông tin tài khoản đang tải hoặc tải lỗi.
    category: constraint
    applies_to: [AdminShell, HomePage]
    trigger: Lấy `session` đang chạy hoặc thất bại sau khi đã vào khung.
    logic: >
      Đang tải: header và sidebar hiện ngay, vùng chào và khối bảo mật hiện khung chờ (`aria-busy`). Lỗi (mạng hoặc
      5xx, không phải 401): Alert lỗi trong vùng chính kèm nút Thử lại gọi lại `session`; sidebar và menu tài khoản
      vẫn dùng được. Trong khi chưa có dữ liệu, cảnh báo mã khôi phục (BR28.1) không hiện vì chưa biết số mã.
    violation: Không áp dụng.
    source: AC5.1.5, BR6.3

  # Nhóm 28 – Thông báo mã khôi phục
  - id: BR28.1
    statement: Còn từ 2 mã khôi phục trở xuống thì có cảnh báo nổi bật ở mọi trang admin, không đóng được.
    category: policy
    applies_to: [SecuritySummary, AdminShell]
    trigger: `recoveryCodesRemaining` bằng 2, 1 hoặc 0.
    logic: >
      Alert cảnh báo (`role="status"`) nằm ngay dưới header trên mọi trang của khung, không có nút đóng, và hiện lại
      sau mỗi lần tải trang cho tới khi số mã tăng lên (chỉ xảy ra sau khi đặt lại 2FA ở U2). Nội dung theo số mã: 2 là
      "Còn 2 mã khôi phục", 1 là "Còn 1 mã khôi phục", 0 là "Hết mã khôi phục". Mỗi nội dung kèm một câu hướng dẫn
      ([Q4]): muốn có mã mới thì chạy `reset-admin-2fa` trên VPS rồi thiết lập lại xác thực hai bước; giao diện không
      đưa lệnh đầy đủ hay đường dẫn.
    violation: Không áp dụng.
    source: FR5.2, AC5.1.3

  - id: BR28.2
    statement: Vừa đăng nhập bằng mã khôi phục thì trang chủ có nhắc "Còn N mã" đóng được.
    category: policy
    applies_to: [SecuritySummary, RecoveryNoticeDismissal, HomePage]
    trigger: Trang chủ hiện khi `usedRecoveryCodeThisSession` là true và cờ đã đóng chưa đặt.
    logic: >
      Alert thông tin trong vùng chính, có nút đóng, nêu số mã còn lại ("Còn N mã khôi phục", N lấy từ
      `recoveryCodesRemaining`; với N = 1 là "Còn 1 mã khôi phục", với N = 0 là "Đã dùng hết mã khôi phục", và nhắc không
      lặp câu hướng dẫn của cảnh báo). Chỉ hiện ở trang chủ và chỉ khi phiên này được tạo bằng mã khôi phục. Khác với
      BR28.1 ở chỗ đóng được và chỉ hiện sau khi dùng mã.
    violation: Không áp dụng.
    source: FR5.2, AC5.2.1

  - id: BR28.3
    statement: Đóng nhắc "Còn N mã" thì không hiện lại trong cùng phiên, còn cảnh báo ≤ 2 mã vẫn hiện.
    category: policy
    applies_to: [RecoveryNoticeDismissal]
    trigger: Chủ site bấm đóng nhắc, rồi tải lại trang chủ hoặc chuyển trang.
    logic: >
      Bấm đóng ghi vào `sessionStorage` ([Q2]) giá trị `expiresAt` của phiên hiện tại (có sẵn trong phản hồi `session`); nhắc
      chỉ coi là đã đóng khi giá trị lưu khớp `expiresAt` của phiên đang dùng, nên cờ của một phiên cũ không bao giờ nuốt nhắc
      của phiên mới. Nếu `sessionStorage` không dùng được thì nhắc chỉ ẩn trong bộ nhớ của trang và hiện lại sau khi tải
      lại (suy giảm chấp nhận được). Mở tab mới trong cùng phiên thì nhắc hiện lại: đây là độ lệch có chủ ý khỏi
      AC5.2.2, vì [Q2] chọn lưu theo tab và không đổi API hay CSDL. Cờ không ảnh
      hưởng BR28.1: khi vừa dùng mã khôi phục và còn ≤ 2 mã, nhắc đóng được và cảnh báo không đóng được cùng hiện
      lúc đầu; sau khi đóng nhắc chỉ còn cảnh báo.
    violation: Không áp dụng.
    source: FR5.2, AC5.2.2

  - id: BR28.4
    statement: Cờ đã đóng bị xóa khi phiên kết thúc, nên phiên mới luôn bắt đầu với nhắc chưa đóng.
    category: constraint
    applies_to: [RecoveryNoticeDismissal]
    trigger: Đăng xuất thành công, phiên hết hạn (BR30.1), đăng nhập bước 2 thành công hoặc hoàn tất thiết lập 2FA.
    logic: >
      Bốn sự kiện trên đều xóa khóa `admin-recovery-notice-dismissed`; đóng tab cũng xóa nó. Vì giá trị lưu là
      `expiresAt` (BR28.3), một cờ còn sót ở tab khác không khớp phiên mới và bị bỏ qua. Cờ không chứa email, mã hay số mã.
    violation: Không áp dụng.
    source: AC5.2.2, NFR2

  # Nhóm 29 – Sáng/tối
  - id: BR29.1
    statement: Nút sáng/tối đổi giao diện, mặc định theo hệ điều hành và nhớ lựa chọn của chủ site.
    category: policy
    applies_to: [ThemePreference, AdminShell]
    trigger: Mở admin lần đầu, bấm nút sáng/tối, hoặc hệ điều hành đổi chế độ.
    logic: >
      Khi chưa có lựa chọn, theme theo `prefers-color-scheme` và đổi theo nếu hệ điều hành đổi trong lúc đang mở.
      Bấm nút chuyển giữa sáng và tối và lưu `choice` ở `localStorage` ([Q1]); từ đó lựa chọn thắng hệ điều hành.
      Theme áp dụng cho mọi màn của admin, gồm màn đăng nhập, bằng lớp `light` hoặc `dark` trên phần tử gốc (đúng với
      các biến màu hiện có). Nút nằm ở header của khung và cả ở L1 như mockup, có nhãn trợ năng nêu trạng thái hiện tại.
      Một tệp script cùng nguồn (ví dụ `/theme-init.js`, nạp như `/config.js`) chạy trước gói chính và đặt lớp theo lựa chọn đã lưu để không nháy sai theme; không dùng script nhúng vì CSP của `deploy/admin/nginx.conf` (`default-src 'self'`, không `'unsafe-inline'`) sẽ chặn nó và CSP không được nới. E2E trên ảnh Docker thật kiểm việc không nháy, và `nginx.e2e.conf` phải có cùng CSP.
      Giá trị lưu không hợp lệ bị bỏ qua (coi như chưa chọn). Nếu `localStorage` không dùng được thì lựa chọn chỉ giữ
      trong phiên của trang. Đổi theme ở tab khác cập nhật tab này qua sự kiện `storage`.
    violation: Không áp dụng.
    source: AC5.1.4

  - id: BR29.2
    statement: Cả hai theme đạt độ tương phản và không phá bố cục.
    category: constraint
    applies_to: [AdminShell, HomePage]
    trigger: Mọi màn ở cả hai theme.
    logic: >
      Văn bản và thành phần tương tác đạt tương phản AA ở cả sáng và tối; axe không báo lỗi nghiêm trọng ở cả hai
      theme; không có nháy sai theme khi tải lại trang nếu có lựa chọn đã lưu. Axe trong jsdom không đo được tương phản,
      nên tương phản được kiểm ở E2E Playwright bằng axe trên trình duyệt thật.
    violation: Test axe không đạt thì Unit không qua kiểm.
    source: AC5.1.6

  # Nhóm 30 – Hết phiên và đăng xuất
  - id: BR30.1
    statement: Khi một lời gọi API cho biết hết phiên, admin về màn đăng nhập kèm toast và sau khi đăng nhập lại vào trang chủ.
    category: policy
    applies_to: [AdminApp, AuthProvider]
    trigger: Bất kỳ lời gọi API của admin trả `session_expired` hoặc `unauthenticated` (trừ các lời gọi của chính màn đăng nhập).
    logic: >
      Ở U4 chỉ `session` cần phiên (`logout` cho phép gọi ẩn danh và luôn trả 204 nên không bao giờ trả 401). Điểm chặn
      là `getSession` trong `authApi.ts` cùng nhánh xử lý lỗi của `AuthProvider`; lớp `lib/api.ts` chỉ tạo client nên U4 không
      xây lớp chặn chung, và các Unit sau có lời gọi cần phiên phải chuyển lỗi 401 vào cùng nhánh đó.
      Xóa trạng thái đã đăng nhập và cờ đã đóng (BR28.4), chuyển về L1 và hiện toast "Phiên đã hết hạn, hãy đăng nhập
      lại" theo mockup (góc trên phải, `role="status"`, tự tắt sau 6 giây). Đây là biến thể trạng thái mới "hết phiên giữa
      chừng", khác `expired` của vé bước 2 ở U2. Thành phần toast là mới ở U4 và dùng chung cho BR30.4. Sau khi đăng nhập
      lại, chủ site vào trang chủ, không quay lại trang đã mở trước đó. Thông báo dịch theo mã lỗi, không lấy chữ từ API
      (BR31.2).
    violation: Không áp dụng.
    source: FR7.2, AC4.1.2

  - id: BR30.2
    statement: Khi tab được chú ý lại, admin kiểm phiên một lần; không có thăm dò nền.
    category: policy
    applies_to: [AdminApp, AuthProvider]
    trigger: Sự kiện `visibilitychange` sang hiện ([Q3]).
    logic: >
      Gọi lại `session` một lần khi tab chuyển từ ẩn sang hiện, và chỉ khi đã có phiên đăng nhập. Mốc 30 giây tính từ
      lúc lần gọi trước bắt đầu, và không gọi chồng khi một lần gọi đang chạy. Lần kiểm nền giữ nguyên dữ liệu đang hiện
      (lời chào, khối bảo mật, cảnh báo mã) khi lỗi mạng, không đặt lại về trạng thái chờ. Kết quả `session_expired` hoặc `unauthenticated` đi theo BR30.1;
      lỗi mạng hoặc 5xx của lần kiểm nền không đẩy về L1 và không đổi gì trên màn hình (không hiện lỗi, không đặt lại dữ liệu);
      nút Thử lại của BR27.2 chỉ dành cho lần tải đầu. Không có bộ hẹn giờ gọi định kỳ khi tab đứng
      yên; việc gọi `session` khi quay lại tính là hoạt động của phiên như mọi lời gọi khác, nên phiên của một tab
      bị bỏ quên vẫn hết hạn sau 8 giờ không hoạt động.
    violation: Không áp dụng.
    source: FR7.2, AC4.1.2

  - id: BR30.3
    statement: Người chưa có phiên hợp lệ mở bất kỳ trang admin nào trừ đăng nhập thì về màn đăng nhập.
    category: policy
    applies_to: [AdminApp]
    trigger: Mở trang admin khi chưa đăng nhập.
    logic: >
      Hành vi đã có từ U1 (AC4.1.4); U4 giữ nguyên và kiểm lại cho các màn mới của khung (trang chủ và tám mục mờ,
      vốn không có đường dẫn riêng).
    violation: Không áp dụng.
    source: FR7.3, AC4.1.4

  - id: BR30.4
    statement: Đăng xuất thành công hủy phiên phía máy chủ và về màn đăng nhập kèm thông báo ngắn.
    category: policy
    applies_to: [AdminShell, AuthProvider]
    trigger: Chủ site bấm Đăng xuất ở sidebar hoặc menu tài khoản.
    logic: >
      Gọi `logout`; thành công thì xóa trạng thái đã đăng nhập và cờ đã đóng (BR28.4), về L1 và hiện toast "Đã đăng xuất"
      (cùng thành phần và cách tắt như BR30.1; hiện tại L1 đã có dòng cố định `role="status"` cho việc này, U4 chuyển
      sang toast theo mockup). Thất bại (mạng hoặc 5xx) thì ở lại khung, hiện lỗi và cho thử lại
      như U1 (BR6.2); không giả vờ đã đăng xuất. Lỗi hiện trong khung ở vùng chính (không trong ngăn kéo đã đóng). Hai chỗ bấm (sidebar, menu tài khoản) dùng chung một thao tác và
      khóa nút trong lúc đang gửi.
    violation: Không áp dụng.
    source: FR7.4, AC4.1.3

  # Nhóm 31 – Ngôn ngữ
  - id: BR31.1
    statement: Mọi màn và thông báo của U4 có đủ tiếng Việt và tiếng Anh, và đổi ngôn ngữ được ở khung.
    category: policy
    applies_to: [AdminApp, LanguageSwitch]
    trigger: Mọi chuỗi hiển thị của khung, sidebar, trang chủ, thông báo và theme.
    logic: >
      Nút `[VI|EN]` có ở L1 (U1) và ở header của khung. Ngôn ngữ mặc định theo trình duyệt (Việt hoặc Anh, ngôn ngữ
      khác thì Anh), lựa chọn được nhớ như U1, phần tử gốc đổi thuộc tính `lang` theo ngôn ngữ. Mọi chuỗi mới của U4
      (tên tám mục, "Sắp có", cảnh báo và nhắc mã khôi phục, nhãn nút sáng/tối, trạng thái bảo mật, thông báo hết phiên
      và đăng xuất, chữ trợ năng) có cả hai bản.
    violation: Thiếu bản dịch của một chuỗi thì test i18n của Unit không đạt.
    source: FR9.1, FR9.2, AC6.1.1, AC6.1.2

  - id: BR31.2
    statement: Thông báo lỗi dịch theo mã lỗi ổn định, không lấy chữ từ API.
    category: constraint
    applies_to: [AdminApp]
    trigger: Một lời gọi API trả lỗi có mã.
    logic: >
      Admin ánh xạ mã (`session_expired`, `unauthenticated`, `account_locked`, `rate_limited`, `turnstile_failed`, `invalid_code`,
      `validation_failed`, `internal_error`…) sang chuỗi của ngôn ngữ hiện tại. Mã chưa biết dùng một thông báo chung
      đã dịch, không bao giờ hiện thân phản hồi hay chữ của API.
    violation: Không áp dụng.
    source: FR9.3, AC6.1.3

  # Nhóm 32 – Xác minh bot ở bước 1 (yêu cầu thêm của chủ dự án, [Q5]–[Q8])
  - id: BR32.1
    statement: Bước 1 của đăng nhập chỉ chạy khi có token Cloudflare Turnstile hợp lệ; bước 2 và thiết lập 2FA không đòi token.
    category: policy
    applies_to: [login, LoginPage]
    trigger: Mỗi request `POST /api/admin/auth/login`.
    logic: >
      Request mang thêm trường `turnstileToken` (chuỗi). Máy chủ gọi `siteverify` của Cloudflare với khóa bí mật và
      token; chỉ khi Cloudflare trả thành công mới đi tiếp tới kiểm mật khẩu. Bốn endpoint còn lại (`2fa/verify`,
      `2fa/setup/start`, `confirm`, `complete`) không đổi: chúng đã cần vé `pf_pending` hợp lệ có được sau bước 1
      ([Q6]). Token dùng một lần và hết hạn sau 300 giây theo Cloudflare, nên mỗi lần gửi cần một token mới.
      Khi Turnstile tắt (BR32.5, chỉ ở Development) trường này bị bỏ qua và L1 không có widget. Việc xác minh nằm sau một
      cổng `ITurnstileVerifier` (Application) do Infrastructure cài đặt, để form liên hệ sau này dùng lại và để test dùng
      bộ xác minh giả.
    violation: Không có token (hoặc dài quá 2048 ký tự) hoặc token không qua xác minh thì `403 turnstile_failed` (BR32.3).
    source: yêu cầu của chủ dự án 2026-12-10, [Q5], [Q6]

  - id: BR32.2
    statement: Xác minh bot nằm trong thứ tự kiểm của bước 1 sau khi kiểm đầu vào và trước cổng khóa.
    category: constraint
    applies_to: [login]
    trigger: Request tới `login` đã qua giới hạn tần suất (BR22.1) và bảo vệ chung (CSRF, thân, JSON, kiểm đầu vào).
    logic: >
      Đây là một sửa đổi có chủ ý của thứ tự BR21.1 chỉ cho `login`. Thứ tự mới: (1) giới hạn tần suất, (2) bảo vệ chung
      và kiểm đầu vào của email và mật khẩu (`403`, `400`, `422` như U1; `turnstileToken` không thuộc bước này), (3) xác
      minh Turnstile, gồm cả việc token thiếu hoặc dài quá 2048 ký tự: mọi trường hợp đó là `403 turnstile_failed`,
      (4) cổng khóa 423, (5) băm mật khẩu. Đặt
      Turnstile trước cổng khóa để bot không có token không biết tài khoản đang khóa hay không (giữ BR21.3, BR21.7), và
      để một request bị từ chối vì bot không bao giờ chạm bộ đếm hay trạng thái khóa. Thứ tự của bốn endpoint còn lại
      giữ nguyên (BR21.1).
    violation: Mã lỗi của bước đầu tiên không qua.
    source: yêu cầu của chủ dự án 2026-12-10, BR21.1

  - id: BR32.3
    statement: Xác minh thất bại là fail-closed, không cộng bộ đếm lỗi và không tạo SecurityEvent.
    category: policy
    applies_to: [login]
    trigger: Token thiếu, sai, đã dùng, hết hạn, hoặc Cloudflare không trả lời kịp (hết hạn gọi, lỗi mạng, 5xx).
    logic: >
      Lời gọi `siteverify` có giới hạn: hết hạn tổng 5 giây, không thử lại, tối đa 20 lời gọi đồng thời (vượt thì request
      sau bị từ chối ngay như một lần thất bại, để Cloudflare chậm không giữ hết kết nối của API khi nhiều IP cùng tới;
      giới hạn tần suất 10 mỗi phút mỗi IP không đủ chặn điều đó). Máy chủ gửi `remoteip` là địa chỉ khách đã được tin
      cậy (cùng nguồn với bộ giới hạn tần suất) và, khi cấu hình `Turnstile__ExpectedHostname`, kiểm `hostname` trong
      kết quả khớp (bỏ qua khi dùng khóa test). Log chỉ ghi loại lỗi và mã kết quả, tách theo mức: mã cấu hình sai
      (`missing-input-secret`, `invalid-input-secret`) ở mức lỗi để chủ dự án nhận ra khóa sai; `invalid-input-response`
      và `timeout-or-duplicate` ở mức thông tin; hết hạn gọi hoặc lỗi mạng ở mức cảnh báo. Người dùng thấy cùng một thông
      báo "thử lại" cho mọi loại.
      Trả `403 turnstile_failed` (mã thêm vào `ErrorCodes.cs` và OpenAPI; `contract-summary.md` chưa nêu nó và được cập nhật
      ở cuối Construction; `403` của CSRF dùng mã `forbidden`, nên client phân biệt hai loại 403 bằng `code`) kèm `Cache-Control: no-store`, không cộng `failedAttempts`
      (để kẻ không qua được widget không khóa oan chủ site), không ghi SecurityEvent, không xóa `pf_pending`. Không bao
      giờ bỏ qua xác minh khi Cloudflare không trả lời ([Q7]); hệ quả chấp nhận được là chủ site không đăng nhập được
      lúc Cloudflare sự cố, và đường vào khi đó vẫn là lệnh `seed-admin` trên VPS. Lỗi gọi Cloudflare chỉ ghi log loại
      lỗi và mã kết quả, không ghi token hay khóa bí mật (NFR2).
    violation: Không áp dụng.
    source: yêu cầu của chủ dự án 2026-12-10, [Q7]

  - id: BR32.4
    statement: Màn L1 hiện widget Turnstile, khóa nút Đăng nhập tới khi có token, và lấy token mới sau mỗi lần gửi không thành.
    category: policy
    applies_to: [LoginPage]
    trigger: Mở L1; gửi form; nhận lỗi.
    logic: >
      Widget hiện trong form ngay trên nút Đăng nhập, theme theo theme hiện tại của admin (BR29.1) và ngôn ngữ theo
      ngôn ngữ đã chọn (BR31.1); khi chủ site đổi theme hoặc ngôn ngữ, widget được dựng lại với giá trị mới. Admin nạp
      `api.js` của Cloudflare bằng thẻ script chèn lúc chạy (chế độ dựng rõ ràng). Nút Đăng nhập bị khóa cho tới khi
      widget trả token, kèm một dòng chữ lý do liên kết bằng `aria-describedby`. Khi token hết hạn (300 giây), widget
      báo lỗi hoặc hết thời gian, token bị bỏ và nút khóa lại trong lúc widget tự lấy token mới. Sau mỗi phản hồi lỗi
      (401, 403, 423, 429, 5xx) widget được đặt lại để lấy token mới vì token đã dùng; quay lại L1 từ bước 2 cũng dựng
      lại widget. Lỗi `turnstile_failed` hiện thành Alert dịch được "Không xác minh được bạn
      không phải máy, hãy thử lại" (BR31.2). Widget không tải được (script bị chặn, mất mạng) thì Alert dịch được kèm nút
      tải lại widget; nút Đăng nhập vẫn khóa. Chỉ có widget ở L1; L2 và E1 không có.
    violation: Không áp dụng.
    source: yêu cầu của chủ dự án 2026-12-10, [Q5]

  - id: BR32.5
    statement: Khóa site là cấu hình công khai, khóa bí mật chỉ qua biến môi trường, và production chỉ từ chối chạy khi đăng nhập admin bật mà thiếu khóa.
    category: constraint
    applies_to: [AdminAuthSettings, runtime-config]
    trigger: Khởi động API; sinh `config.js` của admin.
    logic: >
      Khóa bí mật chỉ đến từ biến môi trường `Turnstile__SecretKey` (như mọi bí mật khác), không bao giờ nằm trong
      repository, ảnh Docker, CSDL hay log. Khóa site (công khai) đi vào `config.js` của admin qua
      `40-runtime-config.sh` (script kiểm khóa site chỉ có ký tự chữ, số, gạch dưới và gạch nối, như đã kiểm `API_URL`).
      Cờ `Turnstile__Enabled` mặc định bật. Ở production, khi `AdminAuth__Enabled` là true, API từ chối khởi động nếu
      cờ tắt hoặc khóa bí mật hoặc khóa site rỗng (cùng tinh thần `TwoFactorRequired`); khi đăng nhập admin tắt thì API
      công khai vẫn chạy không cần khóa Turnstile. Chỉ Development được tắt cờ: khóa site rỗng trong `config.js` nghĩa là
      Turnstile tắt, L1 không dựng widget và nút Đăng nhập không bị khóa. Môi trường test và E2E không tắt cờ mà dùng
      khóa test của Cloudflare với `siteverify` thật (API container và trình duyệt cần ra internet); test API, test tích
      hợp và Vitest dùng bộ xác minh giả. Triển khai: `docker-compose.yml` truyền `Turnstile__*` từ `shared/.env` quyền
      600, `release.sh` kiểm trước như với `ADMIN_ENCRYPTION_KEY`, và điều kiện tiên quyết trước khi đưa ảnh mới lên VPS là
      tạo widget Turnstile trong Cloudflare cho hostname của admin và đặt khóa vào `shared/.env` (nếu không API không lên
      và smoke test lỗi); hướng dẫn ghi vào `deploy/README.md` ở Code Generation.
    violation: Production thiếu khóa thì API không khởi động.
    source: yêu cầu của chủ dự án 2026-12-10, NFR2

  - id: BR32.6
    statement: Chính sách CSP của admin chỉ được nới đúng phần Turnstile cần.
    category: constraint
    applies_to: [deploy/admin/nginx.conf, nginx.e2e.conf]
    trigger: Nạp L1 có widget.
    logic: >
      CSP đích là một chuỗi: `default-src 'self'; script-src 'self' https://challenges.cloudflare.com; frame-src
      https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none';
      base-uri 'self'; frame-ancestors 'none'` (Cloudflare nêu hai chỉ thị mới là `script-src` và `frame-src`); giữ `default-src 'self'`, không thêm `unsafe-inline` hay `unsafe-eval`, nên
      `/theme-init.js` (BR29.1) vẫn nạp được vì cùng nguồn. `connect-src` chỉ thêm nếu quan sát mạng thật cho thấy cần.
      Hai tệp `nginx.conf` và `nginx.e2e.conf` giữ cùng CSP để E2E bắt được lỗi CSP, và E2E khẳng định console của L1 không
      có lỗi CSP.
    violation: Widget không tải được vì CSP thì E2E đăng nhập không đạt.
    source: yêu cầu của chủ dự án 2026-12-10, BR29.1
```

## Assumptions & Open Questions

### Assumptions

- Thời gian tắt toast (6 giây, theo mockup) và khoảng tối thiểu giữa hai lần kiểm phiên khi tab bật tắt (30 giây) là giá trị đề xuất, chốt ở NFR. [assumption]
- Ngưỡng cảnh báo "còn 2 mã hoặc ít hơn" và cách nêu 0 và 1 mã theo `mockups.md` (H1) của Refined Mockups. [assumption]
- Nhóm 32 (Turnstile) là yêu cầu thêm của chủ dự án sau NFR Requirements; không có AC nguồn trong `stories.md`, nên truy vết ghi nó là quy tắc dẫn xuất từ [Q5]–[Q8], và `stories.md` chưa được cập nhật. [assumption]
- Việc dùng `expiresAt` làm giá trị cờ đóng nhắc, toast thay cho dòng cố định và các chi tiết ngăn kéo, theme là kết quả sửa sau review vòng 1. [assumption]

### Open questions

None.

## Sources

- `inception/user-stories/stories.md` (US4.1, US5.1, US5.2, US6.1)
- `inception/requirements-analysis/requirements.md` (FR5.2, FR7, FR8, FR9)
- `inception/refined-mockups/mockups.md` (H1)
- `construction/u1-password-login/functional-design/rules.md` (BR6.2, BR6.3)
- `construction/u3-lockout-limits/functional-design/rules.md` (BR21.1, BR21.3, BR21.7, BR22.1)
- `docs/admin-auth-shell/inception/contract-design/contract-summary.md` (`403 turnstile_failed`)
- `deploy/admin/nginx.conf` (CSP hiện tại)
- `construction/u4-admin-shell/functional-design/entities.md`, `functional-design-questions.md` ([Q1]–[Q8])
