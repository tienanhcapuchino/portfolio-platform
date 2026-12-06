# Đặc tả hành vi – u3-public-site

Đầu vào: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md` (C1, C3, C8, C10, C11), `mockups.md`, `interaction-spec.md`, đặc tả của `u2-content-api` (hình dạng phản hồi C1), và [Q1]–[Q8] trong `functional-design-questions.md`. Unit là kind `ui`: tài liệu này tự đủ về hành vi và trạng thái; không có `entities.md` hay `rules.md`. Thành phần giao diện nằm ở `frontend-components.md`.

Story của Unit: **US1.1** Xem site hai ngôn ngữ, **US1.2** Chuyển ngôn ngữ giữ trang, **US1.3** Sáng/tối, **US1.4** Điện thoại và máy tính, **US1.5** Trang chủ, **US1.6** Xem case study (màn hình; dữ liệu ở U2), **US1.7** Khối "hệ thống đang chạy", **US1.9** CV, **US1.10** Báo khi tải CV quá nhanh, **US1.13** Chính sách riêng tư (trang dựng từ SitePage; nội dung do U6 nhập), **US1.14** (sitemap và `robots.txt` của các trang thuộc Unit; RSS thuộc U7), **US1.15** Chặn analytics, **US1.17** Nhanh và dễ tiếp cận, **US2.2** Ghi nhận lượt tải CV (phía phát sự kiện; bên ghi là U9), **US3.12** Xuất bản không cần deploy (phía web và phía gọi làm mới), **US4.10** Bảo mật nền (header của trang public).

## Phạm vi

U3 gồm: web public (Next.js) với P1, P2, P3, P6, P8, P9, trang 404 và trang 503; header, footer, menu ngăn trên màn hình nhỏ, chuyển ngôn ngữ, sáng/tối; nút tải CV; endpoint làm mới cache `/internal/revalidate` của web; phía API: sinh CV PDF (`/api/public/cv.pdf`), phát sự kiện "đã tải CV", và bản gọi thật của `IRevalidationNotifier`; `sitemap.xml`, `robots.txt`, script Umami; header bảo mật; kiểm thử Lighthouse và trợ năng.

Không thuộc U3: P4 Blog, P5 Chi tiết bài (U7), P7 Liên hệ (U8), RSS (U7), màn hình admin và endpoint ghi (U6), ghi bản ghi lượt tải CV (U9), tải ảnh (U5), nội dung chính sách riêng tư và nội dung thật của hồ sơ (chủ site nhập qua U6). Dữ liệu mẫu của U2 đủ cho các trường hợp hiển thị thông thường; các trạng thái còn lại (chưa có Profile, Profile thiếu một ngôn ngữ, danh sách dự án rỗng, API lỗi hoặc chậm, trang chính sách chưa xuất bản, CV không sinh được) kiểm thử bằng dữ liệu giả (MSW ở web, fixture riêng ở API) do Code Generation lập kế hoạch.

## Quyết định đã chốt

| Mã | Quyết định | Nguồn |
|---|---|---|
| D1 | Thân bài hiển thị bằng Markdown mở rộng (GFM); không chạy biểu thức hay import MDX; sơ đồ là ảnh của Media; thành phần MDX riêng do U7 bổ sung nếu cần | [Q1] |
| D2 | "Số liệu thật" lấy từ `metrics` của dự án nổi bật; khối "hệ thống production" là chữ cố định song ngữ trong web; uptime hiện "Đang cập nhật" cho tới khi có nguồn | [Q2] |
| D3 | Cache theo thẻ, làm mới theo yêu cầu; thời gian sống an toàn 60 giây | [Q3] |
| D4 | API không phản hồi: phục vụ bản cache cuối không giới hạn thời gian; trang chưa có cache hiện trang 503 song ngữ | [Q4] |
| D5 | Nút tải CV gọi API bằng JavaScript; tắt JavaScript thì là liên kết trực tiếp | [Q5] |
| D6 | CV của một ngôn ngữ sinh được theo quy tắc PS14 | [Q6] |
| D7 | Blog, Liên hệ, RSS bật/tắt theo tính năng, mặc định tắt | [Q7] |
| D8 | Ngôn ngữ chỉ theo đường dẫn, không tự chuyển | [Q8] |

## Đường dẫn và ngôn ngữ

| Màn hình | Tiếng Anh | Tiếng Việt | Nguồn dữ liệu (C1) |
|---|---|---|---|
| P1 Trang chủ | `/` | `/vi` | profile, projects |
| P2 Danh sách dự án | `/projects` | `/vi/projects` | projects |
| P3 Chi tiết dự án | `/projects/[slug]` | `/vi/projects/[slug]` | projects/{slug} |
| P6 CV | `/cv` | `/vi/cv` | profile |
| P8 Chính sách riêng tư | `/privacy` | `/vi/privacy` | pages/privacy |
| P9 Chưa có bản ngôn ngữ | cùng đường dẫn của mục | cùng đường dẫn của mục | như trang gốc |
| 404, 503 | mọi đường dẫn | mọi đường dẫn | – |
| Tệp | `/sitemap.xml`, `/robots.txt` | – | projects, pages |
| Tải CV | `/api/public/cv.pdf?lang=en` | `…?lang=vi` | API (C3) |
| Cờ CV sinh được | `/api/public/cv/availability` | (cùng đường dẫn) | API (PS36) |

Blog (`/blog`, `/blog/[slug]`), Liên hệ (`/contact`) và RSS: chỉ tồn tại khi tính năng bật (PS16); tắt thì đường dẫn trả 404 và không có trong menu, footer, sitemap.

## Quy tắc

| Mã | Quy tắc | Story |
|---|---|---|
| PS1 | Ngôn ngữ của một trang chỉ do đường dẫn quyết định: `/vi` và `/vi/…` là tiếng Việt, còn lại là tiếng Anh. Không đọc `Accept-Language`, không đọc lựa chọn đã lưu, không tự chuyển hướng. Thẻ `<html lang>` luôn đúng ngôn ngữ của trang | US1.1 |
| PS2 | Mọi nhãn giao diện, thông báo, tiêu đề trang và mô tả nằm trong hai bộ chuỗi (`en`, `vi`) có cùng tập khóa; thiếu khóa ở một bộ là lỗi biên dịch. Nội dung từ API lấy theo ngôn ngữ của trang; không bao giờ thay bằng ngôn ngữ kia trong cùng một khối | US1.1 |
| PS3 | Một mục (dự án, trang) "có" ngôn ngữ L khi `title[L]` khác null (API đã áp BR2.1 và BR2.2: thiếu thì mọi trường văn bản của L là null). Ở trang chi tiết, mục không có L thì hiện P9 (PS4), không phải 404 | US1.1, US1.2 |
| PS4 | P9: khung thông báo "Mục này chưa có bản <ngôn ngữ>" kèm nút "Quay lại bản <ngôn ngữ còn có>" (cùng slug) và nút "Về danh sách"; HTTP 200 kèm `noindex`; không có trong sitemap của ngôn ngữ thiếu. Slug không tồn tại, nháp, chưa tới lịch hoặc trong thùng rác đều là 404 như nhau (API đã trả 404 cho mọi lý do) | US1.2, US1.6 |
| PS5 | Danh sách ở ngôn ngữ L chỉ liệt kê mục có L (PS3); mục thiếu L không hiện trong danh sách của L nhưng vẫn mở được bằng đường dẫn (PS4). Thứ tự giữ nguyên thứ tự API (BR4.1) | US1.6 |
| PS6 | Nút `[EN|VI]` là liên kết `<a hreflang>` tới cùng đường dẫn ở ngôn ngữ kia (`/projects/x` ↔ `/vi/projects/x`), hoạt động khi tắt JavaScript. Chuyển sang bản kia chưa có thì tới P9 (PS4), không 404 | US1.2 |
| PS7 | Chế độ sáng/tối: chưa chọn thì theo `prefers-color-scheme` và đổi theo khi hệ điều hành đổi, không tải lại; bấm nút thì đổi ngay và lưu lựa chọn thủ công (`light` hoặc `dark`) vào bộ nhớ trình duyệt, từ đó không theo hệ điều hành nữa; không đọc được bộ nhớ thì theo hệ điều hành, không báo lỗi. Chế độ được áp trước khi vẽ trang để không nhấp nháy sai màu | US1.3 |
| PS8 | Ở hai chế độ, tương phản và trạng thái focus đạt axe: không có lỗi mức serious/critical. Trạng thái không chỉ truyền bằng màu | US1.3, US1.17 |
| PS9 | Breakpoint `xs` < 480, `sm` 480–767, `md` 768–1023, `lg` 1024–1279, `xl` ≥ 1280. Không có thanh cuộn ngang và không có nội dung bị cắt ở 360 px trở lên; khối mã và bảng cuộn ngang trong khung của chính chúng. Mọi điều khiển tương tác ≥ 44×44 px trên màn hình cảm ứng; hai nút cạnh nhau cách nhau ≥ 8 px | US1.4 |
| PS10 | Nội dung chính rộng tối đa 1120 px, lề 16 px ở màn hình nhỏ. Dưới 1024 px menu thu thành ngăn mở bằng nút menu: focus vào ngăn, `Esc` hoặc bấm ngoài thì đóng và trả focus về nút menu, nền không cuộn khi ngăn mở; từ 1024 px menu hiện ngang. Liên kết "Bỏ qua tới nội dung" là điểm vào bàn phím đầu tiên | US1.4, US1.17 |
| PS11 | Thân bài (dự án, trang chính sách) được dựng từ Markdown mở rộng: bảng, danh sách, khối mã có nhãn ngôn ngữ, ảnh, liên kết. Ảnh thiếu chữ thay thế (`alt`) được dựng với `alt=""` và coi là trang trí để không vi phạm axe. HTML thô không được dựng; cú pháp MDX (import, export, biểu thức, thẻ thành phần) hiển thị như chữ thường, không chạy. Tiêu đề trong thân bài bị hạ cấp để cả trang chỉ có một `h1` (`#` thành `h2`, tối đa `h6`). Ảnh chỉ nhận đường dẫn công khai của Media (cùng nguồn gốc; ảnh `https` ngoài bị bỏ, theo NFR6.27); liên kết ngoài có `rel="noopener noreferrer"` | US1.6 |
| PS12 | Trang chi tiết dự án gồm: `h1` tên, tag, danh sách số liệu (`metrics`) nếu có, rồi các mục theo thứ tự: Bối cảnh (`body`), Quy mô (`productionSystemBlock.scale`), Kiến trúc (`architecture`), Trade-off (`tradeOffs`), Kết quả đo được (`measuredResults`), rồi liên kết Repo/Demo nếu có. Mục có giá trị null hoặc chỉ khoảng trắng không hiện, kể cả tiêu đề (không có tiêu đề rỗng). Mục lục tạo từ các `h2`; từ `lg` đặt bên phải, dưới `lg` thu thành nút "Mục lục" | US1.6, US1.7 |
| PS13 | Trang chủ gồm, theo thứ tự: Hero (`h1` là `fullName`, `headline`, `CvDownloadButton` thật theo mockup (PS15, W4), nút Liên hệ nếu bật, liên kết GitHub/LinkedIn lấy từ `links` theo `kind`); Số liệu thật (PS18); "Site này là hệ thống production" (PS19); Dự án nổi bật (lọc các mục có cờ `featured` và có ngôn ngữ của trang, theo thứ tự API, rồi lấy tối đa 3 mục đầu; mỗi thẻ hiện tên, tối đa 3 số liệu và tag); Kinh nghiệm (loại `work`) và Kỹ năng; Bài viết mới và Liên hệ ngắn chỉ khi tính năng bật. Khối không có dữ liệu thì ẩn, không để tiêu đề rỗng; không có dự án nổi bật thì Kinh nghiệm lên thay chỗ | US1.5, US1.6 |
| PS14 | CV ngôn ngữ L sinh được khi: có Profile với `fullName[L]` và `summary[L]` không rỗng, và ít nhất một kinh nghiệm loại `work` có `role[L]` và `organization[L]` không rỗng. Khi sinh, mục thiếu `role[L]` hoặc `organization[L]` (kinh nghiệm, học vấn) và kỹ năng thiếu `name[L]` bị bỏ; chuỗi thành tựu thiếu L bị bỏ. Không đủ điều kiện thì API trả 404 `cv_unavailable` (C3). Quy tắc chỉ cài một lần, ở API; web không tự suy ra mà đọc cờ từ PS36 | US1.9 |
| PS15 | Trang CV (P6): nút tải CV đúng ngôn ngữ đang xem, link nhỏ tải ngôn ngữ kia khi ngôn ngữ kia sinh được, rồi tóm tắt, kinh nghiệm kèm thành tựu, học vấn, kỹ năng (cùng dữ liệu và cùng quy tắc bỏ mục của PS14). Cờ "sinh được" theo ngôn ngữ lấy từ PS36. Ngôn ngữ đang xem không sinh được thì ẩn nút và hiện "Bản PDF <ngôn ngữ> chưa có" kèm link bản còn lại nếu có; không phải 404 | US1.9 |
| PS16 | Tính năng blog, liên hệ, RSS có một cấu hình bật/tắt trong web, mặc định tắt. Tắt thì mục không hiện ở menu, footer và sitemap, và đường dẫn trả 404. U7 bật blog và RSS, U8 bật liên hệ khi hoàn thành | US1.4 |
| PS17 | Footer luôn có liên kết Chính sách riêng tư; trang chính sách chưa xuất bản (API trả 404) thì trang `/privacy` trả 404. RSS chỉ hiện khi tính năng bật | US1.13 |
| PS18 | Khối "Số liệu thật": gom `metrics` của đúng tập dự án nổi bật hiển thị ở PS13, theo thứ tự dự án rồi thứ tự số liệu, chỉ lấy số liệu có `label[L]`, tối đa 3; mỗi số liệu liên kết tới case study chứa nó. Không có số liệu nào thì ẩn khối | US1.5 |
| PS19 | Khối "Site này là hệ thống production": đoạn chữ song ngữ cố định nêu portfolio là hệ thống đang chạy (API, admin, CI/CD, hạ tầng), sơ đồ kiến trúc rút gọn có mô tả chữ, "Uptime 30 ngày: Đang cập nhật", và nút dẫn tới case study có slug cấu hình (mặc định `portfolio-platform`). Case study đó chưa xuất bản hoặc chưa có ngôn ngữ của trang thì ẩn nút, vẫn hiện đoạn chữ | US1.5 |
| PS20 | Thời gian chờ và lỗi khi gọi API từ máy chủ web: trang dựng theo thẻ cache (PS21). API trả 404 thì trang 404; API trả lỗi khác, hết thời gian chờ hoặc không kết nối được thì áp D4: có bản cache cuối thì phục vụ bản đó, không thì trang 503 song ngữ ("Trang tạm thời không tải được, thử lại sau"), không lưu cache và không phải 404 | US1.6 |
| PS21 | Thẻ cache của web là đúng tập C8: `projects`, `posts`, `profile`, `pages`, `rss`, `sitemap`, `project:<slug>`, `post:<slug>`. Mỗi lần lấy dữ liệu gắn thẻ — trang chủ: `profile`, `projects` (thêm `posts` khi blog bật); danh sách dự án: `projects`; chi tiết: `project:<slug>` và `projects`; CV: `profile`; chính sách: `pages`; sitemap: `sitemap`, `projects`, `pages` (thêm `posts` khi blog bật). Thẻ `posts`, `rss`, `post:<slug>` do U7 dùng nhưng U3 đã nhận và làm mới chúng. Mỗi lần lấy có thời gian sống an toàn 60 giây (D3). Làm mới theo thẻ hoặc đường dẫn làm trang dựng lại ở lần xem kế tiếp bằng dữ liệu mới | US1.5, US3.12 |
| PS22 | Endpoint `/internal/revalidate` (C8) chỉ chạy trong mạng Docker Compose. Chấp nhận khi `X-Signature` là HMAC-SHA256 của thân yêu cầu bằng khóa bí mật chung và `X-Timestamp` lệch ≤ 60 giây; sai chữ ký, thiếu header hoặc quá hạn thì 401, không làm mới gì và không lộ lý do. Thành công trả 204 và làm mới thẻ trong `tags` và đường dẫn trong `paths`. "Thẻ lạ" là thẻ sai định dạng (ngoài tám dạng của PS21): bị bỏ qua, các thẻ hợp lệ còn lại vẫn được làm mới. Hành vi quan sát được: yêu cầu tới `/internal/revalidate` qua host public (đường Tunnel) không bao giờ tới endpoint, kể cả khi có chữ ký đúng (trả 404); cách chặn ở biên chốt ở Infrastructure Design | US3.12 |
| PS23 | Phía API: `IRevalidationNotifier` thật gọi `/internal/revalidate` sau khi cơ sở dữ liệu đã lưu thành công. Gọi lỗi thì thử lại vài lần ngắn rồi ghi log; không bao giờ làm việc lưu thất bại. Lưu thất bại thì không gọi, nên trang public giữ nguyên nội dung cũ. Tập thẻ gửi theo bảng PS37 | US3.12 |
| PS24 | `sitemap.xml` liệt kê trang tĩnh bật (`/`, `/projects`, `/cv`, `/privacy` nếu đã xuất bản), mỗi dự án đã xuất bản, và blog khi bật; mỗi mục ghi ở từng ngôn ngữ mà nó có. Mục có đủ hai ngôn ngữ thì mỗi URL kèm liên kết hreflang (`en`, `vi`, `x-default` là bản tiếng Anh) tới nhau; mục chỉ có một ngôn ngữ chỉ liệt kê bản đó, không hreflang. Không có nháp hay chưa tới lịch vì API không trả. API lỗi hoặc không phản hồi thì sitemap theo PS20: phục vụ bản cache cuối, không có thì 503; không bao giờ trả sitemap một phần | US1.14 |
| PS25 | `robots.txt` cho phép trang public và trỏ tới sitemap; không liệt kê đường dẫn nội bộ. Trang 404, 503 và P9 có `noindex` | US1.14 |
| PS26 | Mọi trang có `<title>`, mô tả (≤ 160 ký tự), URL canonical đúng ngôn ngữ và, khi có đủ hai ngôn ngữ, liên kết `alternate` hreflang. Canonical luôn bỏ mọi tham số `utm_*` và `tag`. Nguồn mô tả: trang chủ lấy `headline`; danh sách dự án và CV dùng chuỗi cố định song ngữ (CV có thể dùng `summary`); chi tiết dự án lấy `summary`, thiếu thì đoạn đầu của `body`; chính sách lấy đoạn đầu của `body`. Hồ sơ thiếu `fullName[L]` hay `headline[L]` thì `<title>` và mô tả dùng chuỗi cố định theo cấu hình. URL tuyệt đối dựa trên cấu hình địa chỉ site | US1.14, US1.17 |
| PS27 | Script Umami chỉ gắn khi cấu hình đủ địa chỉ script và mã website; tải bất đồng bộ và không chặn dựng trang. Bị chặn hoặc lỗi thì trang vẫn đúng: không ngoại lệ, không `unhandledrejection`, không thông báo lỗi do mã của site phát ra, không đổi bố cục, không thành phần nào chờ nó. Lượt xem của người chặn không được đếm (giới hạn đã chấp nhận) | US1.15 |
| PS28 | Tham số `utm_*` trên URL không đổi giao diện hay bố cục; trang vẫn là bản cache chung. Ở lần vào đầu của một phiên, trình duyệt ghi `utm_campaign` hợp lệ theo PS34 (nếu có) vào bộ nhớ phiên (`sessionStorage`); một giá trị hợp lệ mới ở URL thay giá trị cũ. `CvDownloadButton` lấy `utm_campaign` từ URL của trang, không có thì từ bộ nhớ phiên, rồi gửi kèm khi tải. Nhờ đó vào `/` rồi sang `/cv` vẫn giữ được giá trị. Giới hạn đã chấp nhận: tắt JavaScript hoặc không đọc được bộ nhớ phiên thì chỉ giữ được khi vào thẳng `/cv?utm_campaign=…` | US1.9, US2.1, US2.2 |
| PS29 | Mọi phản hồi trang public mang các header bảo mật theo danh sách chốt ở NFR Design. Chính sách nội dung phải cho phép script Umami đã cấu hình và đoạn script sáng/tối nội tuyến (PS7) mà không cần nonce theo từng yêu cầu, vì trang là bản cache chung | US4.10 |
| PS30 | Chất lượng: bốn hạng mục Lighthouse (Performance, Accessibility, Best Practices, SEO) ≥ 95 ở trang chủ, danh sách dự án, một chi tiết dự án, CV, chính sách; axe không có lỗi serious/critical ở các trang đó, ở cả hai chế độ sáng/tối và cả hai ngôn ngữ; mọi thành phần tương tác dùng được bằng bàn phím và thấy rõ focus | US1.17 |

## Phía API: sinh CV và sự kiện (C3, C11)

Quy tắc của API (thuộc Content):

| Mã | Quy tắc | Story |
|---|---|---|
| PS31 | `GET /api/public/cv.pdf?lang=<vi|en>[&utm_campaign=…]`. `lang` thiếu hoặc khác `vi`, `en` thì 422 `validation_failed`. Ngôn ngữ không sinh được (PS14) thì 404 `cv_unavailable`. Còn lại trả `application/pdf` với tên tệp gợi ý `<ten-viet-thuong-khong-dau>-cv-<lang>.pdf`, tiêu đề tệp đúng ngôn ngữ và hiển thị đúng dấu tiếng Việt | US1.9 |
| PS32 | Nội dung PDF suy ra từ cùng dữ liệu Profile, Experience, Skill của trang CV (ADR-013): họ tên, headline, liên kết, tóm tắt, kinh nghiệm (loại `work`) theo thứ tự API với thành tựu, học vấn (loại `education`), kỹ năng gom nhóm theo thứ tự xuất hiện; bố cục một cột, in được trên A4 | US1.9 |
| PS33 | Sự kiện `CvDownloaded` (C11) là một điểm mở rộng trong tiến trình (giao diện `ICvDownloadedPublisher`, bên nhận đăng ký qua `ICvDownloadedHandler`; U9 thêm bên nhận), payload `language`, `utmCampaign`, `occurredAt` (thời điểm máy chủ gửi xong phản hồi, giờ UTC). Chỉ phát cho yêu cầu `GET` đầy đủ trả 200, sau khi đã gửi xong phản hồi PDF; `HEAD`, `Range` (206), 429, 404 và 422 không phát (để không đếm trùng, ADR-003). Lỗi bên nhận chỉ ghi log và không ảnh hưởng người tải. Không có bên nhận (trước U9) thì việc tải vẫn chạy | US2.2 |
| PS34 | `utmCampaign` của sự kiện: cắt khoảng trắng đầu cuối rồi viết thường; hợp lệ khi chỉ gồm chữ thường, số và dấu gạch nối (không bắt đầu hay kết thúc bằng gạch nối, không hai gạch liền nhau) và dài ≤ 64 ký tự; không hợp lệ hoặc không có thì để rỗng (nhóm "không rõ"). Trang vẫn hiển thị bình thường với giá trị sai quy ước | US2.2 |
| PS35 | Tải CV có chính sách giới hạn tần suất riêng theo IP (khung của U1); vượt thì 429 `rate_limited` kèm `Retry-After`; ngưỡng chốt ở NFR Design (câu hỏi mở C2/C3) | US1.10 |
| PS36 | `GET /api/public/cv/availability` trả `{ "en": boolean, "vi": boolean }`: nguồn sự thật duy nhất cho việc ngôn ngữ nào "sinh được" (PS14), tính bằng chính mã sinh PDF nên không thể lệch với 404 `cv_unavailable`. Có `ETag` như các điểm đọc khác (BR4.5); thêm vào hợp đồng C3 và OpenAPI; web gắn thẻ `profile` | US1.9 |
| PS37 | Ánh xạ lần lưu sang thẻ (API gửi qua `IRevalidationNotifier`, mọi lần chỉ sau khi đã lưu thành công): Profile, Experience, Skill (thêm, sửa, xóa, đổi thứ tự) → `profile`; Dự án (xuất bản, đổi nội dung, đổi `featured` hoặc `metrics`, gỡ xuống nháp, xóa mềm, khôi phục, đổi slug) → `projects` và `project:<slug>` (cả slug cũ và mới nếu đổi), `sitemap`; Trang tĩnh → `pages`, `sitemap`; Bài (U7, mọi thay đổi như dự án) → `posts`, `post:<slug>`, `rss`, `sitemap`; mục đặt lịch tới giờ (C15) → cùng tập thẻ của loại nội dung đó. Mục bị gỡ hoặc xóa mềm cũng gửi thẻ để trang chi tiết thành 404 trong ≤ 10 giây | US3.12 |

## Luồng W1 – Xem một trang (dựng và cache)

1. Trình duyệt yêu cầu một trang; máy chủ web xác định ngôn ngữ từ đường dẫn (PS1). Tính năng tắt thì trả 404 (PS16).
2. Nếu có bản cache còn tươi của trang thì trả ngay.
3. Ngược lại gọi API (C1) kèm thẻ cache (PS21).
4. API 200: dựng trang theo ngôn ngữ (PS2–PS5, PS11–PS13), lưu cache với thời gian sống 60 giây, trả trang.
5. API 404: trả trang 404 (ErrorPage), chỉ hiện chữ của ngôn ngữ đường dẫn (không có tiền tố `/vi` thì tiếng Anh, PS2), không phải P9.
6. API lỗi hoặc không phản hồi: theo PS20.

## Luồng W2 – Đổi ngôn ngữ

1. Người xem bấm `[EN|VI]` (liên kết tới cùng đường dẫn ở ngôn ngữ kia, PS6).
2. Trang đích dựng theo W1 ở ngôn ngữ mới, cuộn về đầu trang.
3. Mục tồn tại nhưng chưa có ngôn ngữ mới thì hiện P9 (PS4) với đường quay lại.

## Luồng W3 – Chuyển sáng/tối

1. Tải trang: một đoạn chạy rất sớm đọc lựa chọn đã lưu; không có hoặc không đọc được thì theo hệ điều hành; áp chế độ trước khi vẽ (PS7).
2. Chưa chọn thủ công: đổi chế độ ở hệ điều hành thì giao diện đổi theo, không tải lại.
3. Bấm nút: đổi ngay, lưu lựa chọn; nhãn nút và `aria-pressed` nêu chế độ hiện tại và chế độ sẽ đổi tới.

## Luồng W4 – Tải CV (có JavaScript)

1. Người xem ở `/cv` hoặc `/vi/cv` bấm nút. Nút chuyển sang "Đang chuẩn bị…" và vô hiệu.
2. Trình duyệt gọi `GET /api/public/cv.pdf?lang=<ngôn ngữ trang>`, thêm `utm_campaign` lấy từ URL của trang hoặc từ bộ nhớ phiên nếu có (PS28).
3. 200: lưu tệp PDF qua trình duyệt, nút trở lại trạng thái ban đầu.
4. 429: thay nút bằng thông báo song ngữ tại chỗ ("Bạn đã tải nhiều lần, thử lại sau ít phút"); khi hết thời gian chờ lấy từ `Retry-After`, nút trở lại, không cướp focus (US1.10).
5. 404 `cv_unavailable`: hiện trạng thái "chưa có" như PS15, kèm link bản còn lại nếu có.
6. Lỗi mạng hoặc 5xx: thông báo lỗi kèm nút "Thử lại".
7. Tắt JavaScript: nút là liên kết tải trực tiếp tới cùng đường dẫn API; khi bị giới hạn người xem thấy phản hồi lỗi của API (giới hạn đã chấp nhận của D5).

## Luồng W5 – Làm mới nội dung sau khi lưu

1. API (U6, U7) lưu thay đổi vào cơ sở dữ liệu và thành công.
2. API gọi `/internal/revalidate` kèm thẻ và chữ ký (PS23).
3. Web kiểm chữ ký và thời gian (PS22); hợp lệ thì làm mới thẻ, trả 204.
4. Lần tải kế tiếp của trang dựng lại bằng dữ liệu mới: nội dung đổi hiện trong ≤ 10 giây (AC3.12.1).
5. Khi bài hoặc mục đặt lịch tới giờ, tác vụ định kỳ của API (C15) cũng gọi bước 2 với tập thẻ theo PS37; kiểm thử đầu cuối của AC3.12 (lưu trong admin rồi xem trang public) làm ở U7, nơi U3 và U6 đã có; U3 kiểm phía nhận lệnh và phía gọi bằng bản giả.
6. Lệnh làm mới lỗi hoặc không tới: nội dung cũ tiếp tục hiện cho tới khi thời gian sống 60 giây hết; lưu vẫn thành công. Lưu thất bại thì không gửi lệnh, nội dung cũ nguyên vẹn (AC3.12.2).

## Luồng W6 – Dựng sitemap

1. Khi có yêu cầu `sitemap.xml` (hoặc thẻ `sitemap`, `projects`, `pages` được làm mới), web lấy danh sách dự án đã xuất bản và trang chính sách.
2. Với mỗi mục dựng URL theo từng ngôn ngữ mà mục có (PS3); mục có hai ngôn ngữ kèm hreflang (PS24).
3. Trả XML; API không gửi nháp nên sitemap không có nháp.

## Trạng thái và tình huống biên

| Tình huống | Hành vi |
|---|---|
| Chưa có Profile (API trả `profile: null`) | Trang chủ hiện khung tối thiểu: tên mặc định cấu hình, không có Hero giả; trang CV hiện "chưa có" cho cả hai ngôn ngữ |
| Profile có nhưng thiếu `fullName[L]` hoặc `headline[L]` ở ngôn ngữ đang xem | Dùng khung tối thiểu như khi chưa có Profile (tên mặc định cấu hình, không có Hero giả); `<title>` và mô tả theo chuỗi cố định (PS26); không thay bằng ngôn ngữ kia (PS2) |
| Chưa có dự án đã xuất bản | P2: "Case study đang được viết"; trang chủ ẩn khối dự án nổi bật |
| Lọc tag ra rỗng | P2: "Không có dự án với tag này" và nút bỏ lọc; chọn thể hiện bằng chữ và dấu tích |
| Ảnh lỗi hoặc chưa có | Khung giữ chỗ cùng tỷ lệ, không làm nhảy bố cục |
| API chậm | Trang phục vụ từ cache nếu có; không có thì chờ tới hết thời gian chờ rồi 503 |
| Đường dẫn có slug sai chuẩn | 404 như slug không tồn tại |
| Người dùng tắt JavaScript | Trang đọc được đủ; chỉ mất nút tải CV có thông báo tại chỗ (D5), lọc tag, chuyển sáng/tối thủ công và ngăn menu (menu hiển thị dạng danh sách liên kết) |
| Bộ nhớ trình duyệt bị chặn | Sáng/tối theo hệ điều hành (PS7); không báo lỗi |
| Hai ngôn ngữ trùng slug | Dùng một đường dẫn chung theo FR1.2; hreflang nối hai bản |

## Tiêu chí chấp nhận → quy tắc

| AC | Quy tắc, luồng |
|---|---|
| AC1.1.1–AC1.1.3 | PS1, PS2, PS3, PS4 |
| AC1.2.1–AC1.2.3 | PS3, PS4, PS6, PS24, W2 |
| AC1.3.1–AC1.3.3 | PS7, PS8, W3 |
| AC1.4.1, AC1.4.2 | PS9, PS10 |
| AC1.5.1–AC1.5.3 | PS13, PS18, PS19, PS21, W5 |
| AC1.6.1–AC1.6.3 | PS4, PS5, PS12, PS20 |
| AC1.7.1, AC1.7.2 | PS12 |
| AC1.9.1–AC1.9.3 | PS14, PS15, PS31, PS36, W4 |
| AC1.10.1, AC1.10.2 | PS35, W4 |
| AC1.13.1 | PS17, PS11 |
| AC1.14.2, AC1.14.3 | PS24, PS25, W6 |
| AC1.15.1, AC1.15.2 | PS27 |
| AC1.17.1, AC1.17.2 | PS8, PS30 |
| AC1.17.3 | PS10, PS30 (menu và nút `[EN|VI]`; phần form liên hệ thuộc U8) |
| AC2.2.1, AC2.2.2 | PS28, PS33, PS34 |
| AC3.12.1, AC3.12.2 | PS21, PS22, PS23, PS37, W5 (phép thử đầu cuối ở U7) |
| AC4.10.3 | PS29 |

## Quy ước tài liệu

- ER diagram và bảng quy tắc `BR` không có vì Unit không định nghĩa thực thể; các quy tắc đánh số `PS` ở trên là nguồn của hành vi.
- Thành phần giao diện, props, trạng thái và tích hợp API nằm ở `frontend-components.md`.

## Assumptions & Open Questions

### Assumptions

- P9 trả HTTP 200 kèm `noindex` thay vì 404 để khớp AC1.2.2 ("không phải 404") và tránh lập chỉ mục trang thông báo. [assumption]
- Ở danh sách của ngôn ngữ L, mục thiếu L bị ẩn thay vì hiện bằng ngôn ngữ kia, để không trộn ngôn ngữ (BR2.2). [assumption]
- Lọc tag ở P2 làm ở trình duyệt trên danh sách đã dựng sẵn và phản ánh vào `?tag=`; không có JavaScript thì hiện toàn bộ. Cách này giữ trang là một bản cache chung. [assumption]
- `utm_campaign` hợp lệ khi viết thường, số, gạch nối, dài ≤ 64; giới hạn 64 là đề xuất của bước này. [assumption]
- Slug case study cho khối "hệ thống production" mặc định `portfolio-platform`, đổi được bằng cấu hình; tên tệp CV do bước này đề xuất. [assumption]
- AC1.15.1: thông báo của trình duyệt về yêu cầu bị tiện ích chặn nằm ngoài tầm kiểm soát của site; tiêu chí được hiểu là không có lỗi do mã site phát ra. [assumption]
- Footer luôn có liên kết Chính sách; trang chưa xuất bản thì 404 (PS17). [assumption]
- Khi chưa có Profile, trang chủ hiện khung tối thiểu thay vì lỗi (xem bảng tình huống). [assumption]

- Điểm đọc `GET /api/public/cv/availability` (PS36) và các giao diện `ICvDownloadedPublisher`/`ICvDownloadedHandler` (PS33) là đề xuất của bước này để tránh cài quy tắc CV ở hai nơi và để U9 có chỗ cắm; chưa được hợp đồng C3, C11 ghi nhận, cần cập nhật hợp đồng khi duyệt. [assumption]
- Việc ghi `utm_campaign` vào bộ nhớ phiên (PS28) là đề xuất của bước này để giữ giá trị khi người xem đi từ trang khác sang CV. [assumption]

### Open questions

- Thời gian chờ và số lần thử lại của web khi gọi API (C1, C3) chốt ở NFR Design.
- Ngưỡng giới hạn tần suất của tải CV (PS35) chốt ở NFR Design.
- Danh sách header bảo mật và chính sách nội dung (PS29) chốt ở NFR Design.
- Thư viện sinh PDF, phông chữ tiếng Việt và bộ nhớ đệm kết quả PDF (ADR-013) chốt ở NFR Design.
- Tên cấu hình khóa chữ ký làm mới và cách API tới được web trong mạng Compose chốt ở Infrastructure Design.
- Nguồn số liệu uptime 30 ngày chốt ở Infrastructure Design/Operation; đến lúc đó khối hiện "Đang cập nhật".

## Sources

- `inception/user-stories/stories.md`
- `inception/requirements-analysis/requirements.md`
- `inception/refined-mockups/mockups.md`, `inception/refined-mockups/interaction-spec.md`
- `inception/contract-design/contract-summary.md`
- `construction/u2-content-api/functional-design/functional-spec.md`
- `construction/u3-public-site/functional-design/functional-design-questions.md` ([Q1]–[Q8])
