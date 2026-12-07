# Mockups – Giao diện public site kiểu Magic UI (độ trung thực trung bình–cao)

Dựa trên `wireframes.md`, `user-flow.md`, `requirements.md` và câu trả lời `refined-mockups-questions.md` (Q1–Q7). Chỉ restyle các trang public hiện có trong `apps/web`; không thêm trang. Mockup dùng chữ đơn sắc; giá trị màu cụ thể nằm ở `design-system-mapping.md`.

## Quy ước chung

- Độ rộng nội dung tối đa khoảng 1100 px, căn giữa; đệm ngang 16 px (< 640 px), 24 px (≥ 640 px). [Q6]
- Mọi khối bên dưới hero vào bằng blur-fade khi cuộn; không hiệu ứng khi `prefers-reduced-motion`. [FR5.1]
- Đệm dưới (chiều cao dock + 24 px + vùng an toàn của thiết bị) đặt lên phần tử bao gồm cả `main` và footer (hoặc lên chính footer), không chỉ lên `main`, vì footer nằm ngoài `main` trong `[locale]/layout.tsx`. [FR3.1; R-02]
- Blur-fade áp dụng cho các phần tử có class `.reveal` (mỗi khối cấp h2 ở trang chủ và mỗi thẻ dự án); hero và dock không có `.reveal`. [R-03]
- Khối rỗng (không có dự án, không có timeline, không có số liệu) bị ẩn, không có thông báo "chưa có". [FR6.1]

## Màn hình 1 – Trang chủ (EN `/`, VI `/vi`)

```text
360 px                                  1280 px
+----------------------+   +--------------------------------------------------+
| ·  ·  ·  ·  ·  ·  ·  |   | ·   ·   ·   ·   ·   ·   ·   ·   ·   ·   ·   ·   |  nền lưới chấm,
|  ·  ·  ·  ·  ·  ·  · |   |   ·   ·   ·   ·   ·   ·   ·   ·   ·   ·   ·   · |  mờ dần xuống dưới
|       ( ảnh tròn )   |   |                    ( ảnh tròn 128 )              |
|    TÊN (h1, 32 px)   |   |               TÊN (h1, 56 px)                    |
|      tagline         |   |                  tagline                         |
|   mô tả 2-3 dòng    |   |           mô tả (tối đa 60 ký tự/dòng)           |
| [ Tải CV ]           |   |   [ Tải CV ] [ Liên hệ* ] [GitHub] [LinkedIn]    |
| [ Liên hệ* ]         |   |                                                  |
| [GitHub] [LinkedIn]  |   +--------------------------------------------------+
+----------------------+   |  [số liệu] [số liệu] [số liệu] [số liệu]         |
| số liệu (2x2)        |   +--------------------------------------------------+
+----------------------+   |  h2 Site này là hệ thống production              |
| h2 Site này là ...   |   |  [mô tả]                       [ Đọc case study ]|
| mô tả                |   +--------------------------------------------------+
| [ Đọc case study ]   |   |  h2 Dự án nổi bật                                |
+----------------------+   |  +----------+ +----------+ +----------+          |
| h2 Dự án nổi bật     |   |  | ảnh bìa  | | ảnh bìa  | | ảnh bìa  |          |
| +------------------+ |   |  | h3 tên   | | h3 tên   | | h3 tên   |          |
| | ảnh bìa          | |   |  | mô tả    | | mô tả    | | mô tả    |          |
| | h3 tên, mô tả    | |   |  | tag tag  | | tag tag  | | tag tag  |          |
| | tag tag          | |   |  | s1 s2 s3 | | s1 s2 s3 | | s1 s2 s3 |          |
| | s1 s2 s3         | |   |  +----------+ +----------+ +----------+          |
| +------------------+ |   |                      [ Xem tất cả dự án ]        |
| [ Xem tất cả ]       |   +--------------------------------------------------+
+----------------------+   |  h2 Kinh nghiệm  |--o Công ty / vai trò / thời gian
| h2 Kinh nghiệm       |   |                  |--o ...                        |
| |-o Công ty ...      |   +--------------------------------------------------+
+----------------------+   |  h2 Kỹ năng   [nhóm] [nhóm] [nhóm]               |
| h2 Kỹ năng           |   +--------------------------------------------------+
| [nhóm]               |   |  footer: © tên · Chính sách riêng tư             |
+----------------------+   +--------------------------------------------------+
| footer               |        +-------------------------------------+
|  ( dock viên thuốc ) |        | Home  Dự án  CV  Liên hệ*  ☼/☾  EN/VI |
+----------------------+        +-------------------------------------+
* chỉ khi FEATURE_CONTACT bật
```

Ghi chú:
- Hero: ảnh tròn lấy từ `profile.avatar`; không có ảnh thì hiện vòng tròn gradient nhạt chứa chữ cái đầu của tên. [Q3; FR6.1]
- Nút Tải CV là nút chính (nền màu nhấn); Liên hệ là nút viền; GitHub/LinkedIn là nút chữ. Thứ tự Tab theo thứ tự DOM hiện có của `Hero`: bỏ qua tới nội dung → Tải CV → Liên hệ → GitHub → LinkedIn → nội dung → footer → dock. Thứ tự này là có chủ ý và thay thứ tự "Liên hệ trước Tải CV" của wireframe, vì Tải CV là hành động chính của recruiter; không đổi DOM. [R-10]
- Thanh số liệu: mỗi số liệu là giá trị lớn (monospace), nhãn nhỏ và liên kết nguồn tới dự án như `MetricsStrip` hiện có; ẩn cả khối khi không có số liệu. [R-07]
- Khối production: khung viền mảnh có chấm trạng thái; giữ sơ đồ SVG 4 hộp (nét và nền lấy từ token `border`/`card`/`primary`, đúng ở sáng và tối; trên 360 px sơ đồ co theo chiều ngang, không cuộn ngang), dòng uptime, mô tả và nút "Đọc case study". Nút case study chỉ hiện khi dự án case study tồn tại. [FR1.3; R-07]
- Timeline: đường dọc mảnh bên trái, mỗi mốc có chấm màu nhấn; trên 360 px đường dọc nằm sát lề trái. Ẩn khối khi rỗng.
- Kỹ năng: mỗi nhóm là thẻ nhỏ có tiêu đề nhóm và danh sách chip; chip tự xuống dòng.

## Màn hình 2 – Danh sách dự án

```text
+--------------------------------------------------+
|  h1 Dự án                                        |
|  [ Tất cả ] [ tag ] [ tag ] [ tag ]  (chip lọc)  |
|  +----------+ +----------+ +----------+          |
|  | ảnh bìa  | | ảnh bìa  | | ảnh bìa  |  lưới 1/2/3 cột
|  | tên, mô tả| ...                                |
|  +----------+ +----------+ +----------+          |
|   dock nổi                                       |
+--------------------------------------------------+
```

- Chip lọc đang chọn: nền màu nhấn nhạt, viền màu nhấn và dấu tích ở đầu (không chỉ dựa vào màu). Hành vi lọc giữ nguyên. [FR2.1; Q3 của Requirements]
- Danh sách rỗng: không có thẻ; tiêu đề h1 và bộ lọc vẫn hiện (giữ hành vi hiện tại). [FR6.1]

## Màn hình 3 – Chi tiết dự án

```text
+--------------------------------------------------+
|  < Dự án                    (liên kết quay lại)  |
|  h1 Tên dự án (tự xuống dòng)                    |
|  [ s1 ] [ s2 ] [ s3 ]       tag tag tag          |
|  ---- nội dung Markdown, cột đọc ~70 ký tự ----  |
|   dock nổi                                       |
+--------------------------------------------------+
```

- Ảnh bìa (nếu `cover` có) hiện dưới tiêu đề, tỉ lệ 16:9, đường dẫn `/media/...`; không có thì không có khung giữ chỗ ở trang chi tiết. Dự án không có tag hoặc số liệu thì ẩn dòng tương ứng. [R-08]
- Nội dung Markdown dùng cột đọc hẹp hơn nội dung chung; khối mã cuộn ngang trong chính khối, không làm trang cuộn ngang. [NFR2]
- Số liệu và tag giữ như hiện nay, chỉ restyle.

## Màn hình 4 – CV

```text
+--------------------------------------------------+
|  h1 CV                         [ Tải CV PDF ]    |
|  Kinh nghiệm (timeline)  Học vấn  Kỹ năng        |
|   dock nổi                                       |
+--------------------------------------------------+
```

- Khi CV chưa có sẵn để tải, nút Tải CV hiển thị trạng thái hiện tại của `CvAction` (không đổi logic), restyle theo nút vô hiệu.

## Màn hình 5 – Chính sách riêng tư

```text
+--------------------------------------------------+
|  h1 Chính sách riêng tư                          |
|  văn bản, cột đọc ~70 ký tự                      |
|   dock nổi                                       |
+--------------------------------------------------+
```

## Màn hình 6 – Trang lỗi và 404 [FR3.6]

```text
+--------------------------------------------------+
|  h1 Không tìm thấy trang / Đã có lỗi             |
|  mô tả ngắn          [ Về trang chủ ] [ Thử lại ]|
|   dock nổi (chỉ ca 1 và 3 bên dưới)              |
+--------------------------------------------------+
```

Ba ca khác nhau: [R-04]

| Ca | Tệp | Dock/footer | Ghi chú |
|---|---|---|---|
| 1. 404 trong cây ngôn ngữ | `[locale]/not-found.tsx` | Có (dùng layout locale) | "Về trang chủ" theo locale hiện tại |
| 2. 404 gốc, không có locale | `app/not-found.tsx` | Không có dock, `nav` và footer; trang chỉ có h1, mô tả và liên kết "Về trang chủ" tới `/` (EN). Không thêm dock độc lập vì ngoài layout locale | Ngoại lệ có chủ ý của A2 |
| 3. Lỗi vận hành | `[locale]/error.tsx` | Có | Có "Thử lại" |

## Dock nổi (dùng chung)

```text
360 px (viên thuốc, biểu tượng trên nhãn)
+--------------------------------------------------+
|  ⌂      ▦       ▤       ☼       EN               |
|  Home  Dự án    CV     Giao diện  VI             |
+--------------------------------------------------+
1280 px (biểu tượng cạnh nhãn)
+-------------------------------------------------------+
| ⌂ Tên site | ▦ Dự án | ▤ CV | ✉ Liên hệ* |  ☼/☾  | EN VI |
+-------------------------------------------------------+
```

- Cố định cách đáy 16 px (cộng vùng an toàn của thiết bị), căn giữa, nền kính mờ nhẹ có viền; khi trình duyệt không hỗ trợ `backdrop-filter` thì dùng nền đặc. [Q1; FR3.1]
- Trên 360 px, mục tên site rút thành biểu tượng "Home" với `aria-label` là tên site; mỗi mục cao ≥ 44 px, rộng ≥ 44 px. [Q1; FR3.1]
- Bố cục 360 px khi `FEATURE_CONTACT` bật (6 mục: Home, Dự án, CV, Liên hệ, sáng/tối, EN/VI): dock rộng tối đa viewport − 32 px (328 px), mỗi mục tối thiểu 44 px; dư chiều ngang thì chia đều. Nhãn chữ tối đa 8 ký tự (VI: "Trang chủ" → "Home" dùng biểu tượng, "Dự án", "CV", "Liên hệ"); nút sáng/tối và EN/VI chỉ có biểu tượng/mã ngôn ngữ kèm `aria-label`, không có nhãn chữ. Nhãn chưa có trong i18n phải thêm khóa mới (`nav.theme`, `nav.language`) ở cả EN và VI. [R-05]
- Mục đang ở trang hiện tại có dấu nhấn (chấm hoặc nền nhạt) và `aria-current="page"`.
- Mục Blog không hiển thị trong bản này vì chưa có route blog; mục Liên hệ chỉ hiện khi `FEATURE_CONTACT` bật. [Q7; FR3.2]

## Trạng thái dữ liệu thiếu (tóm tắt)

| Tình huống | Hiển thị |
|---|---|
| Không có `profile.avatar` | Vòng tròn gradient nhạt với chữ cái đầu của tên |
| Dự án không có ảnh bìa | Khung cùng tỉ lệ 16:9, gradient nhạt theo màu nhấn |
| Không có số liệu (thanh số liệu hoặc thẻ) | Ẩn khối |
| Danh sách dự án nổi bật rỗng | Ẩn khối "Dự án nổi bật" |
| Timeline rỗng | Ẩn khối |
| API lỗi | Trang lỗi (màn hình 6), giữ logic hiện tại |
| Hero không có headline hoặc summary | Bỏ dòng đó, không để khoảng trống |
| Không có liên kết GitHub/LinkedIn | Bỏ nút tương ứng |
| CV chưa có để tải | `CvAction` giữ trạng thái hiện tại, restyle thành nút vô hiệu có chữ giải thích |
| `profile` null (tên rỗng) | Không render h1 rỗng: dùng tên site làm h1 dự phòng để mỗi trang vẫn có đúng một h1 |
| Không có dự án case study | Ẩn nút "Đọc case study" |
| Dự án không có tag hoặc số liệu | Ẩn dòng tag hoặc khối số liệu của thẻ/trang chi tiết |

## Tiêu chí đạt (checklist theo màn hình) [Q5]

| Màn hình | Tiêu chí đạt/không đạt |
|---|---|
| Trang chủ | Không cuộn ngang ở 360, 768, 1280 px (sáng và tối); có một h1, landmark `main`, `nav`, `footer`; hero đủ ảnh/chữ cái đầu, tên, tagline, nút Tải CV; Liên hệ chỉ khi cờ bật; ba khối trạng thái thiếu dữ liệu không để lại khung rỗng; Lighthouse ≥ 95 cho EN và VI |
| Danh sách dự án | Lưới 1/2/3 cột đúng điểm ngắt; chip lọc có trạng thái chọn không chỉ bằng màu; tên dài và tag dài tự xuống dòng |
| Chi tiết dự án | Có liên kết quay lại; khối mã không làm trang cuộn ngang; ảnh chỉ từ `/media/...` |
| CV | Có nút Tải CV PDF và nội dung CV hiện có |
| Chính sách riêng tư | Văn bản đọc được, cột đọc ≤ 75 ký tự |
| Trang lỗi/404 | Dùng cùng phong cách, có đường về trang chủ |
| Dock | Cố định đáy; liên kết cuối footer vẫn thấy và bấm được khi cuộn hết trang ở 360 px; mục ≥ 44 px; có nhãn `nav`; hiện đủ khi không có JavaScript; không rộng quá viewport − 32 px ở 360 px khi cả `FEATURE_CONTACT` và `FEATURE_BLOG` bật; không có mục Blog dù `FEATURE_BLOG` bật |
| Cờ tính năng | `FEATURE_CONTACT` bật: nút Liên hệ ở hero và mục Liên hệ ở dock cùng hiện; tắt: cùng ẩn |
| Kiểm chứng hình ảnh | Ảnh chụp, axe và đo tương phản chạy với `reducedMotion: 'reduce'`; thêm một ca riêng không dùng reduced-motion để xác nhận blur-fade có chạy |

## Sources

- [desc] Initial description: làm lại public site kiểu Magic UI (intent-statement.md).
- [scope] Workflow-selected scope: feature.
- [Q1] Dock viên thuốc nổi, biểu tượng + nhãn ngắn.
- [Q2] Nền lưới chấm mờ ở hero.
- [Q3] Khung giữ chỗ gradient nhạt + chữ cái đầu.
- [Q5] Checklist theo màn hình cộng ngưỡng đo được.
- [Q6] Điểm ngắt 360/768/1280, nội dung ~1100 px, lưới 1/2/3 cột.
- [Q7] Liên hệ theo `FEATURE_CONTACT`, Blog không hiển thị.
- [Q4] Màu nhấn chỉ áp dụng cho `apps/web` (xem `design-system-mapping.md`).

## Assumptions & Open Questions

None.
