# Architecture Decision Records – U11 Site Branding

Nguồn: `components.md` (cùng thư mục), `inception/requirements-analysis/requirements.md`, `domain-design-questions.md` ([Q1]–[Q2]) và các ADR của chương trình (`docs/inception/domain-design/decisions.md`: ADR-006 khóa phiên bản, ADR-009 theo dõi chỗ dùng ảnh) cùng ADR của U5 và U6, được giữ nguyên hiệu lực. Để không trùng số, các ADR dưới đây dùng tiền tố `U11-`; mọi tham chiếu tới ADR khác ghi tiền tố nguồn ("của chương trình").

## ADR-U11-001: Thành phần mới Branding sở hữu SiteSettings

- **Context:** Cài đặt giao diện (logo, favicon, theme, tên site, bản quyền) là một bản ghi duy nhất, không có ngôn ngữ, nháp hay xuất bản, đổi vài lần mỗi năm, và phải đọc được công khai không cần đăng nhập (trang đăng nhập Admin, FR27). Chương trình đã có thành phần Content sở hữu nội dung song ngữ [Q1].
- **Decision:** Tạo thành phần `Branding` sở hữu thực thể `SiteSettings`, việc đọc công khai, việc ghi của Admin, danh sách năm theme và kiểm tra hợp lệ. Branding gọi Media (kiểm tra ảnh, đăng ký chỗ dùng), Identity (xác thực ghi) và CacheRefresh (làm mới cache); không ai gọi ngược Branding ngoài PublicSite và AdminApp.
- **Consequences:** (+) Content không lẫn việc ngoài nội dung; ranh giới theo nhịp đổi và theo cách đọc (công khai) rõ ràng; kiểm thử riêng. (−) Thêm một thành phần, một bảng và nhóm endpoint; lặp lại cơ chế khóa phiên bản đã có ở Content.
- **Alternatives Rejected:** (1) đặt SiteSettings trong Content: ít thành phần hơn nhưng Content vốn đã lớn và sẽ phải gánh endpoint đọc công khai riêng, không ngôn ngữ, khó tách lại sau. (2) Dùng một khối "Settings" chung cho mọi cài đặt tương lai: chưa có nhu cầu thứ hai, tên và phạm vi quá rộng so với một bản ghi giao diện.

## ADR-U11-002: Tên site là trường riêng của SiteSettings

- **Context:** `{name}` trong dòng bản quyền, tiêu đề ở thanh bên Admin và chữ thay thế của logo cần một "tên site". Hiện tên site của Public site lấy từ tên đầy đủ trong Hồ sơ theo ngôn ngữ; FR21.1 chưa có trường tên site (OQ-U11-5, nhận xét R-04 của bước đánh giá) [Q2].
- **Decision:** Thêm trường `siteName` vào SiteSettings, một chuỗi chung cho hai ngôn ngữ. Để trống thì dùng tên đầy đủ trong Hồ sơ như hiện nay, nên chưa cấu hình thì giao diện không đổi (FR21.3). Đây là yêu cầu mở rộng so với FR21.1 do chủ dự án chọn ở Domain Design; nguồn gốc ghi tại [Q2] và OQ-U11-7. `requirements.md` đã duyệt không bị sửa; các stage sau mang trường này.
- **Consequences:** (+) Admin và Public site có một nguồn tên thống nhất, tách khỏi tên người trong Hồ sơ (ví dụ tên thương hiệu khác tên người); trang đăng nhập Admin không cần đọc Hồ sơ. (−) Chủ site phải nhập thêm một giá trị nếu muốn tên khác Hồ sơ; một chuỗi chung hai ngôn ngữ nên tên không dịch được theo ngôn ngữ; màn hình Cài đặt cần thêm một ô (OQ-U11-7).
- **Alternatives Rejected:** (1) tiếp tục lấy từ Hồ sơ, không thêm trường: ít việc nhất và đã có sẵn, nhưng Admin phải đọc thêm dữ liệu Hồ sơ cho trang đăng nhập chưa đăng nhập và tên thương hiệu không tách được khỏi tên người. (2) Tên site theo từng ngôn ngữ: nhiều trường hơn, chưa có nhu cầu (bản quyền đã chốt là một chuỗi chung ở Scope Definition Q2).

## ADR-U11-003: Một bản ghi, lưu cả bản kèm số phiên bản, đọc công khai trả giá trị đã quyết

- **Context:** Màn hình Cài đặt có một nút Lưu cho cả bản, một nhóm sai thì không lưu gì (FR26; [Q4] của Refined Mockups). Public site và trang đăng nhập Admin chỉ cần giá trị đã chốt chứ không cần biết giá trị nào là mặc định hay logo riêng (FR22.1, FR21.3).
- **Decision:** SiteSettings là một bản ghi duy nhất có số phiên bản; ghi gửi cả bản kèm số phiên bản, kiểm tra hợp lệ toàn bộ rồi mới lưu, theo ADR-006 của chương trình. Endpoint đọc công khai trả giá trị đã quyết phía máy chủ: logo của từng site và theo giao diện sáng/tối (đã áp "riêng thắng chung" và bản thường khi thiếu bản tối), favicon, mã theme của từng site, kiểu hiển thị, tên site, chuỗi bản quyền, cùng mặc định cho nhóm chưa đặt. Mỗi ảnh logo và favicon kèm chiều rộng, chiều cao và chữ thay thế lấy từ MediaAsset (FR22.7, NFR21). Endpoint ghi của Admin trả thêm các giá trị thô (logo chung, logo riêng, bản tối) để màn hình dựng lại biểu mẫu. Chỉ có một bản ghi (id cố định kèm ràng buộc); chưa có bản ghi thì đọc trả mặc định với số phiên bản 0 và lần lưu đầu tạo số phiên bản 1. Endpoint đọc công khai có tiêu đề cache, giới hạn tần suất và thời hạn xử lý phía API (con số ở NFR Requirements, NFR22, NFR23).
- **Consequences:** (+) Phía web và trang đăng nhập đơn giản, không lặp quy tắc ưu tiên; không có trạng thái lưu một phần; khóa phiên bản đồng nhất với nội dung. (−) Hai hình dạng dữ liệu (đã quyết cho đọc công khai, thô cho Admin); đổi một ô thì gửi lại cả bản.
- **Alternatives Rejected:** (1) lưu từng nhóm bằng nhiều endpoint: lỗi một phần và nhiều số phiên bản, trái [Q4]. (2) Cho Public site và trang đăng nhập tự áp quy tắc ưu tiên từ dữ liệu thô: lặp quy tắc ở hai nơi (C# và TypeScript) và dễ lệch.

## ADR-U11-004: Public site đọc giao diện qua cache có tag riêng; thất bại thì dùng mặc định

- **Context:** Giá trị mới phải hiện trong ≤ 10 giây (NFR2) mà không deploy lại; Public site không được lỗi hay xê dịch khi cài đặt không đọc được (NFR22); theme phải có trong HTML đầu tiên (FR24.5).
- **Decision:** Layout của Public site đọc giá trị đã quyết từ Branding qua một lần gọi có cache gắn một tag riêng của cài đặt; Branding báo CacheRefresh sau khi lưu và CacheRefresh gửi tag đó (mở rộng tập tag của hợp đồng C8, chi tiết ở Contract Design). Lời gọi có thời hạn chờ; lỗi hoặc quá hạn thì Public site dùng giá trị mặc định (tên site bằng chữ, theme Claude, bản quyền mặc định) và không lỗi 5xx. Không giữ "giá trị hợp lệ gần nhất" để thay thế. Kết quả mặc định do lỗi tạo ra **không được lưu cache dưới tag của cài đặt** (nếu không, một lỗi thoáng qua sẽ ghim giao diện mặc định cho tới lần làm mới sau). Thuộc tính theme được đặt trên phần tử `<html>` ở layout gốc (`app/layout.tsx`, vốn dựng theo từng yêu cầu và đọc nonce), vì layout theo ngôn ngữ không đặt được thuộc tính cho `<html>`.
- **Consequences:** (+) Đạt NFR2 bằng cơ chế sẵn có của U6; trang không phụ thuộc cứng vào Branding. (−) Khi Branding lỗi lúc cache hết hạn, khách thấy giao diện mặc định thay cho giao diện đã cấu hình cho tới lần đọc thành công kế tiếp; mất tín hiệu làm mới (tiến trình dừng giữa chừng) có thể giữ giao diện cũ quá 10 giây, rủi ro đã chấp nhận ở U6 và dùng chung cách bù.
- **Alternatives Rejected:** (1) nhúng cài đặt vào bản dựng lúc build: đổi phải deploy lại, trái mục tiêu. (2) Đọc từ trình duyệt sau khi tải trang: nhấp nháy sai theme, trái FR24.5.

## ADR-U11-005: Năm theme cố định trong mã; cơ sở dữ liệu chỉ lưu mã theme

- **Context:** Theme chỉ đổi giá trị màu của token (FR24.6), có năm bộ dựng sẵn và theme hiện tại phải sinh đúng CSS cũ (FR21.3); Public site (Next.js) và Admin (Vite) cùng dùng gói token.
- **Decision:** Giá trị màu của năm theme nằm trong gói token dùng chung (TypeScript); Branding chỉ giữ mã theme (`claude`, `ocean`, `forest`, `violet`, `slate`) và kiểm tra mã thuộc danh sách khi lưu. Hai danh sách mã (C# và TypeScript) được đồng bộ bằng enum trong hợp đồng OpenAPI để lệch thì kiểm thử bắt được.
- **Consequences:** (+) Thêm hoặc sửa màu không cần di chuyển dữ liệu; không cho nhập màu hay CSS tùy ý. (−) Thêm theme mới cần phát hành mã; danh sách mã có ở hai nơi.
- **Alternatives Rejected:** (1) lưu giá trị màu trong cơ sở dữ liệu: cho phép tùy biến nhưng trái phạm vi (không CSS tùy ý) và khó bảo đảm tương phản (NFR21). (2) Mỗi theme là một tệp CSS tải theo yêu cầu: thêm một lần tải trước khi vẽ, dễ nhấp nháy.

## ADR-U11-006: Logo và favicon đăng ký là một loại chỗ dùng mới của Media

- **Context:** Ảnh đang dùng làm logo hoặc favicon phải bị chặn xóa (FR22.5, FR7.4); ADR-009 của chương trình giao Media sở hữu việc theo dõi chỗ dùng và Media không gọi ngược nơi dùng.
- **Decision:** Thêm một loại chỗ dùng cho cài đặt giao diện với giá trị loại `sitesettings` và hai vai trò `logo` và `favicon` (thêm vào `MediaUsageKinds` và `MediaUsageRoles`); một lần di chuyển cơ sở dữ liệu nới hai ràng buộc kiểm tra `ck_media_usages_kind` và `ck_media_usages_role` để nhận giá trị mới, tương thích ngược (NFR25). Hàng chỗ dùng dùng khóa ghép (mã ảnh, loại, mã nơi dùng, vai trò) như hiện có; Branding đăng ký và hủy trong cùng giao dịch với lần lưu, mỗi vai trò thay thế trọn bộ hàng của vai trò đó (như ADR của U6 cho vai trò ảnh trong nội dung). Mọi ảnh logo (chung, riêng, bản tối) cùng vai trò `logo`. Media không gọi ngược Branding; chỗ dùng chỉ giữ định danh.
- **Consequences:** (+) Tái dùng nguyên cơ chế chặn xóa của U5 và U6; thông báo ở trang Media nêu tên chỗ dùng. (−) Mở rộng tập loại và vai trò chỗ dùng ở Media (thay đổi nhỏ ở Domain của Media); cơ sở dữ liệu phải chấp nhận loại mới.
- **Alternatives Rejected:** (1) Branding tự theo dõi ảnh đang dùng: nhân đôi trách nhiệm đã giao cho Media và trang Media sẽ không biết ảnh nào đang dùng. (2) Không chặn xóa mà chỉ cảnh báo: trái FR22.5 (chặn) và gây logo vỡ.

## ADR-U11-007: Favicon là một ảnh vuông duy nhất, không sinh kích thước khác

- **Context:** FR23.1 nói hệ thống tự sinh các kích thước biểu tượng từ ảnh favicon. Media hiện chỉ lưu và phục vụ một file WebP (tối đa 2000 px) tại một đường dẫn công khai và không có bản phái sinh; nhận xét R-01 của bước đánh giá chỉ ra chưa thành phần nào nhận việc này.
- **Decision:** U11 không sinh bản phái sinh. Chủ site chọn một ảnh vuông đủ lớn (kiểm tra ở Branding, FR23.3); Public site khai báo favicon bằng thẻ liên kết tới ảnh đó và trình duyệt tự co. FR23.1 được hiểu hẹp hơn lời văn ("tự sinh các kích thước") và được ghi là OQ-U11-8 để chủ dự án xác nhận ở gate.
- **Consequences:** (+) Không thêm xử lý ảnh vào Media, không thêm bảng hay dịch vụ; đủ cho tab trình duyệt. (−) Biểu tượng màn hình chính của thiết bị và ảnh co từ ảnh lớn có thể kém nét ở kích thước nhỏ; ảnh nên đủ lớn và đơn giản.
- **Alternatives Rejected:** (1) Media sinh bản phái sinh (ví dụ 32, 180, 192 px) khi lưu ảnh: đúng nghĩa FR23.1 nhưng mở rộng xử lý ảnh, bảng và dọn dẹp của Media, vượt cỡ M của U11. (2) Public site dựng biểu tượng bằng cơ chế sinh ảnh động của Next: thêm xử lý ở web cho một giá trị cấu hình hiếm đổi.
