# CHANGES v7: dựng public site giống hệt prototype v7

Viết ngày 23/12/2026. Đầu vào cho Claude Code, dùng cùng `handoff-public-site-v2.md` (đã có trong repo).

Lần trước bản dựng lệch prototype ở nhiều chỗ: cỡ chữ, màu ở bản tối, khoảng lề, 404, Privacy, hình case trên trang chủ, timeline. Nguyên nhân chính là làm theo mô tả bằng lời và "dựng lại cho sạch" mà không đo lại với prototype. File này đổi cách làm: **prototype là bản vẽ kỹ thuật, có số đo, có bài test so từng px**. Không có chỗ cho "làm gần giống".

---

## 0. Bộ file và chỗ đặt trong repo

| File trong gói                    | Đặt vào repo                                                   | Là gì                                                                                                                                                   |
| --------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `prototype.html`                  | `docs/public-site-redesign/v2/prototype.html` (ghi đè bản cũ)  | **Chuẩn duy nhất về hình thức.** sha256 `a1ae5f309463e18c4f1cd73250b9e722a6d8c6fefce6c81e75791056c2f68481`, 368.226 byte. Mở thẳng bằng Chrome là chạy. |
| `CHANGES-v7.md` (file này)        | `docs/public-site-redesign/v2/CHANGES-v7.md`                   | Luật làm, chỗ đè lên handoff v2, data mock, cách kiểm                                                                                                   |
| `design-tokens-v7.json`           | `docs/public-site-redesign/v2/design-tokens-v7.json`           | Mọi biến màu và font, đo computed trong Chrome, 5 bộ màu × sáng/tối, cả vùng nền tối `.dk`                                                              |
| `mock/seed-v7.json`               | `docs/public-site-redesign/v2/mock/seed-v7.json`               | Data mock theo thực thể (Profile, Project, Experience, Skill, SiteSettings, kịch bản mô phỏng), rút y nguyên từ prototype                               |
| `mock/prototype-data.json`        | cùng thư mục                                                   | Dump nguyên các hằng số dữ liệu của prototype, để tra khi seed chưa đủ                                                                                  |
| `mock/rendered-text/*.txt`        | cùng thư mục                                                   | Chữ hiển thị của từng route, EN và VI, theo thứ tự trên trang                                                                                           |
| `parity/*`                        | `tests/e2e/parity/` (riêng `design-parity.ps1` vào `scripts/`) | Bài so bản local với prototype: chữ, font, cỡ, màu, vị trí, kích thước, ảnh chụp                                                                        |
| `lich-su/CHANGES-v7-tu-ban-cu.md` | `docs/public-site-redesign/v2/history/`                        | Danh sách thay đổi từ bản prototype cũ (bản đã dựng hôm 22/12) sang v7, mục 1 đến 16, kèm diff. Dùng để biết **chỗ nào trong code hiện tại phải sửa**   |

Thứ tự tin khi hai nguồn nói khác nhau về **hình thức** (bố cục, màu, chữ, cỡ, khoảng cách, chuyển động):

1. `prototype.html` chạy trong Chrome (giá trị computed).
2. Số đo do bài parity sinh ra: `tests/e2e/parity/__spec__/*.md` và ảnh `__prototype__/*.png`.
3. `design-tokens-v7.json`, `mock/*`.
4. File này.
5. `lich-su/CHANGES-v7-tu-ban-cu.md`.
6. `handoff-public-site-v2.md`. Handoff v2 vẫn là nguồn cho **dữ liệu, kiến trúc, quy trình** (mục 0, 3, 5.1, 5.2b, 7, 8, 9, 10), trừ những chỗ mục 2 dưới đây đè lên.

Quy trình của repo giữ nguyên: `/plan`, cỡ L, một Unit, duyệt Mục tiêu và Thiết kế trước khi code, một migration nên bắt buộc `/review`. Claude Code không chạy Playwright, e2e, vitest hay `dotnet test`. Lệnh cần chạy ghi vào "Cần bạn chạy". Không tự commit hay push.

---

## 1. Hợp đồng "giống hệt" (luật cứng, không ngoại lệ)

### 1.1 Thế nào là xong

Một màn chỉ được báo là xong khi chủ dự án chạy `scripts/design-parity.ps1` cho màn đó và **không còn lỗi**. Ngưỡng của bài test:

| Kiểm                                                                          | Ngưỡng                                         |
| ----------------------------------------------------------------------------- | ---------------------------------------------- |
| Chữ hiển thị trong vùng nội dung                                              | Trùng khớp từng ký tự sau khi gộp khoảng trắng |
| Font family (họ đầu tiên), font-weight, font-style, text-transform, gạch chân | Trùng khớp                                     |
| Cỡ chữ                                                                        | lệch tối đa 0,5 px                             |
| Line-height                                                                   | lệch tối đa 1 px                               |
| Letter-spacing                                                                | lệch tối đa 0,2 px                             |
| Màu chữ, nền, viền                                                            | lệch tối đa 3 trên mỗi kênh RGBA               |
| Vị trí x, y của mỗi khối `data-parity`                                        | lệch tối đa 3 px                               |
| Rộng, cao của mỗi khối                                                        | lệch tối đa 2 px                               |
| Padding, độ dày viền, bo góc, gap                                             | lệch tối đa 1 px                               |
| Chiều cao cả trang                                                            | lệch tối đa 8 px                               |
| Ảnh chụp mỗi khối                                                             | khác tối đa 0,5% số điểm ảnh (cả trang: 1%)    |
| Cuộn ngang                                                                    | không được có ở bất kỳ khổ nào                 |

Khổ màn: 390×844, 768×1024, 1024×768, 1366×650, 1440×900, 1920×1080. Sáng và tối. EN và VI. 13 route. Thêm 4 bộ màu còn lại ở trang chủ và trang NVR. Thêm đi hết từng bước của 7 mô phỏng, có và không bật công tắc lỗi. Thêm tường dụng cụ: Mượn rồi Trả.

### 1.2 Cấm

- Cấm "cải thiện" prototype: đổi khoảng cách cho thoáng, đổi màu cho dịu, đổi cỡ cho cân, thêm hover, thêm bóng, thêm chuyển động, bỏ chi tiết trang trí. Thấy prototype có chỗ chưa ổn thì ghi vào mục "Câu hỏi" của work file, vẫn làm đúng prototype.
- Cấm giá trị "gần đúng" của thư viện. Prototype ghi `1.0625rem` thì là 17px, không phải `text-lg` 18px. Prototype ghi `clamp(...)` thì chép đúng `clamp(...)` đó.
- Cấm thay font hay thêm font dự phòng khác. Bốn họ, đúng weight (mục 3.2).
- Cấm vẽ lại SVG theo ý mình hay dùng thư viện icon. Mọi SVG (tường dụng cụ, hình mô phỏng, sơ đồ case, icon) chép **nguyên** `viewBox`, `path`, toạ độ, `class` từ prototype vào component. Chỉ thay chữ bằng dữ liệu.
- Cấm đổi thứ tự section, gộp section, tách section.
- Cấm sửa chữ. Chữ lấy từ admin. Khi chạy với data mock v7, chữ phải trùng `mock/rendered-text`.
- Cấm gộp hay tách phần tử chứa chữ khác prototype. Ví dụ prototype để nhãn "Email" và địa chỉ trong hai phần tử riêng thì bản thật cũng hai phần tử, vì cỡ và màu của chúng khác nhau.
- Cấm đổi breakpoint hay container query. Chép đúng giá trị rem (mục 3.4).

### 1.3 Được phép

- Dựng lại CSS thành token và component sạch, bỏ lớp `!important` chồng nhau ở cuối file prototype. Điều kiện: **kết quả computed phải bằng prototype**. Sạch là cách viết, không phải lý do để ra số khác.
- Dùng router, i18n, data từ API của repo thay cho hash router, `tr()` và hằng số trong JS.

### 1.4 Lấy số đo đúng chỗ

Prototype có nhiều lớp CSS ghi đè nhau. Ví dụ chiều cao khung log được đặt ở 6 chỗ khác nhau (`.lk-log ol` 6.6rem, 8rem trên mobile, 4.9rem, `.loan-log ol` 9.5rem rồi 11rem, `.flow .loan-log ol` 8.6rem). **Không lấy dòng CSS đầu tiên grep được.** Lấy giá trị computed cuối cùng:

1. Đầu tiên chủ dự án chạy `pwsh scripts/design-parity.ps1 -PrototypeOnly` (không cần web local). Lệnh này đo prototype và ghi ra `tests/e2e/parity/__spec__/<route>.<khổ>.md`: vị trí, kích thước, padding, viền, bo góc, nền, màu, và mọi đoạn chữ với font, cỡ, đậm, line-height, letter-spacing, màu sáng và tối. Kèm ảnh chuẩn `__prototype__/*.png` cho từng khối, từng khổ, từng bước mô phỏng.
2. Claude Code đọc các file `__spec__` và ảnh đó **trước khi viết component của màn**, và ghi vào work file mỗi component lấy số từ file nào.
3. Khi cần số mà `__spec__` không có (trạng thái hover, focus, phần tử con nhỏ), đọc CSS của prototype theo đúng thứ tự áp dụng: tìm **mọi** selector khớp phần tử, kể cả `@media`, `@container`, `html.night`, `.dk`, `[data-p=…]` và lớp `!important` ở cuối file, rồi ghi rõ dòng nào thắng. Không chắc thì hỏi.

---

## 2. Chỗ v7 đè lên handoff v2

| Handoff v2 nói                                                       | v7 chốt lại                                                                                                                                                                                                                                                                                                                                                                                                                               |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mục 1: "không chép CSS nguyên khối"                                  | Vẫn đúng, nhưng thêm điều kiện ở mục 1.3: computed phải bằng prototype. Không có quyền "diễn giải lại".                                                                                                                                                                                                                                                                                                                                   |
| Mục 1: link Netlify để xem                                           | Netlify đang chạy đúng v7, nhưng **file `prototype.html` trong repo mới là chuẩn**. Bài test chạy trên file đó, không chạy trên Netlify.                                                                                                                                                                                                                                                                                                  |
| Mục 4 (đặc tả từng màn bằng lời)                                     | Thay bằng prototype v7 và mục 16 của `lich-su/CHANGES-v7-tu-ban-cu.md`. Lời trong handoff chỉ để hiểu ý, không dùng làm số.                                                                                                                                                                                                                                                                                                               |
| Mục 5.2 và Phụ lục A (bảng màu)                                      | Dùng `design-tokens-v7.json`. Phụ lục A đã cũ ở vài chỗ, ví dụ `board` sáng là `#1d2226` chứ không phải `#1e2a33` (`#1e2a33` giờ là `--wall`, nền của vùng tối). Tên trong Phụ lục A ứng với biến v7: `on` = `--on-signal`, `hi` = `--signal-hi`, `acc` = `--acc-text`, `soft` = `--acc-soft`, `onBoard` = `--on-board`. Mã `concrete` của prototype là `workshop` trong repo.                                                            |
| Mục 5.3 bảng renderer                                                | v7 có các renderer: `envelope` (Portfolio), `systems` với `scene: "factory"` (ERP, 9 bước, công tắc lỗi ở bước 2), `systems` với `scene: "nvr"` (NVR, 10 bước, công tắc "Database đang sập" ở bước 7), `pc-grid` (PC QC, 5 bước), `cabinet-stepper` (Smart Cabinet, 5 bước, stepper riêng có cửa tủ), `two-tanks` (NHG, 6 bước), `systems` với `scene: "lanes"` (Curricula, 6 bước). Không còn `camera-db`, `conveyor`, `lanes` riêng lẻ. |
| Mục 5.3: "trên điện thoại sân khấu `min-width: 36rem` và cuộn ngang" | Bỏ. v7 vẽ **hai hình** cho mỗi mô phỏng `systems`: hình ngang `.stg.wd` và hình dọc `.stg.nr`, đổi bằng container query: NVR ở `53rem`, ERP và Curricula ở `43.9rem`, các hình khác ở `43rem`. Chữ trong hình dùng biến `--gs`, 14px, lên 16px khi khung dưới `62rem` (ERP, Curricula). Không cuộn ngang trong khung.                                                                                                                     |
| Mục 5.3: "Log message cao cố định 11rem"                             | Lấy computed theo từng chỗ (mục 1.4).                                                                                                                                                                                                                                                                                                                                                                                                     |
| Mục 5.3 phác schema                                                  | Kịch bản lưu đúng cấu trúc của prototype (mục 4.3). Không dịch sang schema khác, vì mỗi lần dịch là một lần lệch.                                                                                                                                                                                                                                                                                                                         |
| Q6: hình case trang chủ là bước cuối của mô phỏng dạng tĩnh          | v7 dùng **sơ đồ riêng** cho từng case: `mqtt` (Smart Cabinet), `nvr` (NVR), `factory` (ERP). Chép đúng SVG của prototype. Ảnh bìa vẫn là dự phòng khi dự án không có sơ đồ. Đây là đổi quyết định, ghi vào mục "Quyết định" của work file, kèm "chủ dự án chốt ngày 23/12/2026".                                                                                                                                                          |
| Mục 6 (hệ thiết kế bằng lời)                                         | Số lấy từ `__spec__` và token json.                                                                                                                                                                                                                                                                                                                                                                                                       |

---

## 3. Những thứ dễ lệch nhất (đọc kỹ)

### 3.1 Lỗi của bản dựng 22/12, cấm lặp lại

Các lỗi về cách làm (vẫn đúng với v7):

1. Theme không giữ sau khi tải lại trang. Script đặt class theme nằm trong component React nên không chạy. Phải chạy trước khi vẽ, trong `<head>`.
2. Lệch hydration ở log mô phỏng vì giờ lấy từ `Date.now()` lúc render. Giờ trong log chỉ tạo phía client sau khi mount.
3. Nút "Next step" ở bản tối sai màu. Nút chính luôn nền `--signal`, chữ `--on-signal` (bản tối workshop: nền `#ff7a2e`, chữ `#1b1e21`).
4. Nội dung thụt vào 20px so với header và footer. Mọi khối dùng chung khung `.wrap`; vị trí x đo trong `__spec__`.
5. Ảnh chân dung không hiện, ra chữ "N". Seed phải có ảnh (mục 4.4).
6. Ngày ở "Also built" và trong danh sách dự án dùng Barlow. Phải là IBM Plex Mono, kèm nhãn trạng thái "In service" hoặc "Delivered".
7. Hình case trên trang chủ dùng bước cuối của mô phỏng nên chữ chỉ còn khoảng 9px. Dùng sơ đồ riêng (mục 2, Q6).
8. Bản tối: logo TA xám, `h1` sai màu. Lấy màu từ cột "màu tối" trong `__spec__`.
9. Timeline kinh nghiệm gộp các việc freelance thành một thanh. Phải là từng thanh theo `routeMap` (mục 4.2).
10. 404 khác hẳn prototype: thiếu số lớn có số 0 màu nhấn, thiếu câu "Compartment not found.", tiêu đề tab sai. Tiêu đề tab theo prototype: trang chủ `Nguyễn Hữu Tiến Anh · Back-end engineer` (VI `… · Kỹ sư back-end`), trang khác `<Tên trang> · Nguyễn Hữu Tiến Anh`, case study dùng tên dự án.
11. Privacy chỉ có chữ "not available". Phải đủ nội dung như prototype (`mock/rendered-text/privacy.*.txt`).
12. Danh sách dự án dùng hình mô phỏng làm ảnh nhỏ. v7: dự án có ảnh bìa thì dùng ảnh bìa, dự án chưa có thì dùng ảnh vẽ sẵn (SVG) theo mục 10 của lịch sử thay đổi.

Các chi tiết hình thức hôm 22/12 đã so với bản prototype cũ. **v7 đã đổi nhiều chỗ trong số đó**, ví dụ tag ở banner case study giờ là 14px/600, "Key decisions" là danh sách không có vạch màu bên trái, gạch đầu dòng ở "What I did" là ô vuông 7px màu `--frame`, thanh breadcrumb không còn viền, đầu footer là đường 1px. Đừng sửa theo trí nhớ hay theo ghi chú cũ. Sửa theo `__spec__`.

### 3.2 Font

Bốn họ, tự host, có subset `vietnamese`, `font-display: swap`:

| Biến     | Họ                    | Weight cần                         |
| -------- | --------------------- | ---------------------------------- |
| `--f`    | Barlow                | 400, 500, 600, 700, và 400 nghiêng |
| `--fd`   | Barlow Semi Condensed | 500, 600, 700                      |
| `--fx`   | Barlow Condensed      | 600, 700                           |
| `--mono` | IBM Plex Mono         | 400, 500, 600                      |

Chuỗi dự phòng chép đúng trong `design-tokens-v7.json` mục `fonts`. Bài test so họ đầu tiên, nên tên họ phải đúng y như trên (không phải `__Barlow_abc123` do `next/font` tự đặt). Nếu dùng `next/font`, đặt `variable` rồi khai báo `font-family` bằng tên thật, hoặc dùng `@font-face` tự viết với đúng tên họ.

### 3.3 Màu và chế độ tối

- Token ở `<html>`: `design-tokens-v7.json` mục `root`, khóa `<mã>-<light|dark>`.
- Vùng nền tối `.dk` (hero, banner case study, section kết trang) **ghi đè lại** một nhóm biến, ở cả bản sáng lẫn bản tối: mục `dkZone`. Có `color-mix(...)` thì giữ nguyên `color-mix`, đừng tự tính ra hex.
- Bản tối bật bằng class `night` trên `<html>` trong prototype. Repo dùng tên nào cũng được, miễn token ra đúng.
- Prototype chỉ lưu bộ màu vào `localStorage` khóa `pal` để thử. Bản thật lấy bộ màu từ `SiteSettings.PublicThemeId`, không có nút đổi trên public site.

### 3.4 Breakpoint và container query

Chép đúng các giá trị này từ prototype, không quy đổi sang breakpoint của Tailwind hay của repo:

- `min-width`: `34.01rem`, `40rem`, `44rem`, `48rem`, `52rem`, `56rem`, `60rem`, `64rem`, `68rem`, `72rem`.
- `max-width`: `23.99rem`, `24.99rem`, `34rem`, `40rem`, `43.99rem`, `47.99rem`, `51.99rem`, `55.99rem`, `59.99rem`.
- Ghép: `(min-width: 48rem) and (max-width: 63.99rem)`, `(min-width: 60rem) and (max-width: 76.99rem)`, `(max-width: 47.99rem) and (min-height: 34rem)`, `(max-height: 50rem)`.
- Container query của khung mô phỏng: `43rem`, `43.9rem`, `53rem`, `62rem`.
- Mục lục trang dự án: từ `60rem` đến `76.99rem` là hàng nút ngang trên đầu nội dung, từ `77rem` là cột trái. Đo được: màn 960 đến 1231px là hàng nút, từ 1232px là cột. Dưới `60rem` làm theo `__spec__` khổ 390 và 768.

Lấy danh sách và vị trí bằng `grep -n "@media\|@container" prototype.html`. Mỗi dòng phải có chỗ tương ứng trong code; ghi bảng đối chiếu vào work file.

### 3.5 Mô phỏng

- Hành vi đúng như prototype, gồm: Lùi xóa đúng các dòng log của bước đó; công tắc lỗi dừng đúng bước (`hold.before`), bấm Bước tiếp khi đang dừng chỉ tăng số đang chờ; bỏ tích thì chạy tiếp với `backLog`; bước cuối nút đổi thành "Run it again"/"Chạy lại"; "Play it all"/"Chạy hết" đổi thành "Pause"/"Dừng"; trên điện thoại tự cuộn để phần đang sáng không bị che (hàm `bring`).
- `prefers-reduced-motion`: không chạy chấm, vẫn chuyển bước.
- Chữ trong SVG là text node, không bao giờ `innerHTML`.
- Đọc mục 1 đến 6 và 12 của `lich-su/CHANGES-v7-tu-ban-cu.md` trước khi viết renderer.

---

## 4. Data mock để test giống hệt

### 4.1 Vì sao cần

Bài test so chữ từng ký tự và so ảnh. Muốn so được thì bản local phải chạy **đúng dữ liệu của prototype**. `mock/seed-v7.json` là dữ liệu đó, rút thẳng từ prototype bằng cách chạy chính file HTML. Không sửa chữ, dấu câu, khoảng trắng hay số trong file này.

### 4.2 Có gì trong `seed-v7.json`

| Khóa                                               | Nội dung                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Ghi chú                                                                                                                              |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `profile`                                          | Tên, `headline` (dòng vai trò ở CV), `heroRoleLine` (dòng vai trò dưới tên ở hero), ảnh chân dung, `statement` (h1 hero), `summaryHtml` (đoạn dẫn hero), link, `hobbies` (5 mục, mã icon trong danh sách đóng `plane`, `shuttle`, `film`, `phones`, `spark`)                                                                                                                                                                                                                                                                                        | `summaryHtml` hiện không có thẻ. Nếu có `<strong>` thì chỉ cho phép `<strong>`                                                       |
| `siteSettings`                                     | `publicThemeId: "workshop"`, tiêu đề và câu ở section kết trang                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |                                                                                                                                      |
| `projects` (7, theo thứ tự hiển thị ở trang Dự án) | slug, tên, nơi làm, tóm tắt, ảnh bìa, `since`, `status` (`live` hoặc `done`), `shortName`, `oneLiner` (dòng mô tả ở "Also built"), `featured` và `featuredOrder` (3 thẻ nổi bật ở trang Dự án: Smart Cabinet, NVR, Curricula), `homeCaseOrder` (3 case ở Selected work trang chủ: Smart Cabinet, NVR, ERP; khác danh sách nổi bật, đúng như prototype), `caseTitle`, `caseLead`, `caseFigure` (`mqtt`, `nvr`, `factory`), `proofBand` (dải con số trên trang chủ), `metrics`, `tags`, `problem`, `decisions`, `whatIDid`, `results`, `flowScenario` | Trong prototype phần lớn chữ dự án chỉ có tiếng Anh, nên `vi` = `en`. Giữ vậy để test khớp. Chủ dự án sẽ viết bản VI trong admin sau |
| `experience`                                       | 3 dòng ở CV và trang chủ, có `current`, `bullets`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |                                                                                                                                      |
| `routeMap`                                         | Các thanh của timeline: `lane`, tháng bắt đầu `a` và kết thúc `b` dạng `[năm, tháng]`, `kind` (`ft` full-time, `fl` freelance), `now`, `sh` (nhãn rút gọn)                                                                                                                                                                                                                                                                                                                                                                                          | Mỗi việc freelance một thanh, không gộp                                                                                              |
| `skills`                                           | 8 nhóm                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |                                                                                                                                      |
| `readings`                                         | Con số có nguồn                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |                                                                                                                                      |
| `education`                                        | Một dòng                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Chỉ hiện ở CV                                                                                                                        |

Một số chuỗi VI có dấu cách không ngắt (U+00A0) để chữ cuối không rớt dòng một mình. Giữ nguyên khi seed và khi hiển thị.

Số hiển thị theo ngôn ngữ: EN `5,070`, `40,000`; VI `5.070`, `40.000`. Seed lưu bản EN, giao diện định dạng theo locale như prototype.

### 4.3 Kịch bản mô phỏng (`flowScenario`)

Lưu đúng cấu trúc của prototype, bọc thêm `"version": 1`. Các trường:

| Trường        | Ý nghĩa                                                                                                                                                                                                                                   |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `t`           | Tiêu đề khối, `[en, vi]`                                                                                                                                                                                                                  |
| `renderer`    | Một mã trong danh sách đóng (mục 2)                                                                                                                                                                                                       |
| `scene`       | Chỉ với `systems`: `factory`, `nvr` hoặc `lanes`                                                                                                                                                                                          |
| `steps[]`     | Mỗi bước: `on` (id các khối sáng), `run` (các đường có chấm chạy, tiền tố `-` là chạy ngược), `en`/`vi` (`[tiêu đề, câu]`), `log` (`[nguồn, nội dung, trạng thái, độ trễ ms]`, trạng thái là `""`, `"ok"` hoặc `"err"`), có thể có `link` |
| `hold`        | Công tắc lỗi: `cls`, `before` (bước dừng, đếm từ 1), `count` (có đếm hàng đợi), `label`, `en`/`vi` (chữ khi dừng, `{n}` là số đang chờ), `off`, `bad`, `on`, `run`, `log`, `more` (`{e}` là mã sự kiện), `backEn`/`backVi`, `backLog`     |
| Smart Cabinet | `renderer: "cabinet-stepper"`, `steps[]` có `en`, `vi`, `btn` (chữ nút từng bước, `[en, vi]`) và `log`. Bước đầu có dòng "đang chờ thẻ" do code vẽ                                                                                        |

Id khối (`gw`, `rec`, `q`, `p`, `db`…) là của hình vẽ trong code. API phải từ chối id lạ. Thiếu kịch bản hoặc kịch bản lỗi thì hiện bản tĩnh.

### 4.4 Cách seed (Claude Code viết, chủ dự án chạy)

Claude Code viết hai thứ, đưa vào Thiết kế của work file trước khi code:

1. **Seeder chỉ chạy ở Development**: đọc `docs/public-site-redesign/v2/mock/seed-v7.json`, ánh xạ sang thực thể theo bảng 5.1 của handoff v2, upsert theo khóa tự nhiên (slug dự án, tên nhóm kỹ năng…), chạy lại không sinh bản trùng. Chặn cứng: môi trường không phải `Development` thì từ chối và thoát. Không có endpoint public nào gọi được seeder. Không ghi mật khẩu, cookie hay token vào log.
2. **`scripts/seed-design-mock.ps1`** (PowerShell 7): gọi seeder, tải 3 ảnh `.webp` trong seed (ảnh chân dung và 2 ảnh bìa, URL ở các trường `…UrlInPrototype`) vào kho media của môi trường dev rồi gán media id. Chỉ đọc (GET) từ site thật, không ghi gì lên đó.

Trường nào trong seed chưa có chỗ trong domain (ví dụ `shortName`, `oneLiner`, `proofBand`, `departureBoard`, `caseFigure`, `heroRoleLine`): không tự bịa chỗ. Liệt kê trong Thiết kế, đề xuất thêm vào migration chung của đợt (Q3) hoặc để cố định trong code nếu là nhãn giao diện, rồi chờ chủ dự án duyệt.

Dữ liệu mock chỉ dùng ở dev. Không chạy seeder trên VPS, không đụng `tienanh2709.id.vn` ngoài việc tải 3 ảnh.

---

## 5. Gắn `data-parity` cho bài test

Bài test tìm khối trong prototype bằng selector có sẵn, và tìm khối tương ứng ở bản local bằng `data-parity="<khóa>"`. Gắn attribute đúng lên phần tử **có cùng khung** với phần tử của prototype (cùng padding, cùng nền). Bảng đầy đủ ở `tests/e2e/parity/selectors.ts`.

| Route      | Khóa                                                                                                                                                                                                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mọi trang  | `app` (vùng nội dung, tương ứng `#app` của prototype, không gồm header và footer), `header`, `footer`, `theme-toggle`, `mobile-tabs`                                                                                                                                      |
| Trang chủ  | `hero`, `hero-title`, `hero-lead`, `hero-cta`, `toolwall`, `hero-run`, `proof`, `work`, `case-1`, `case-2`, `case-3`, `also-built`, `exp`, `route-map`, `roles`, `skills`, `off-duty`, `end`, và nút `wall-borrow`, `wall-return`, chú thích `wall-caption`               |
| Dự án      | `page-head`, `featured`, `all-title`, `filters`, `list`, `count`                                                                                                                                                                                                          |
| Case study | `banner`, `metrics`, `chips`, `toc`, `sec-problem`, `sec-flow`, `sec-decisions`, `sec-did`, `sec-results`, `pager`, và trong mô phỏng: `flow-stage`, `flow-caption`, `flow-next`, `flow-prev`, `flow-play`, `flow-hold`, `flow-log`, `log-time` (ô giờ của từng dòng log) |
| CV         | `cv-head`, `cv-sheet`, `cv-cta`                                                                                                                                                                                                                                           |
| Liên hệ    | `page-head`, `slip`, `contact-side`                                                                                                                                                                                                                                       |
| Privacy    | `prose`                                                                                                                                                                                                                                                                   |
| 404        | `not-found`                                                                                                                                                                                                                                                               |

`data-parity` là attribute vô hại, để lại trong bản build cũng được. Nếu muốn bỏ ở production thì bỏ bằng cấu hình build, không bỏ bằng tay từng chỗ.

Hai chỗ Claude Code phải tự kiểm trong repo rồi ghi vào work file:

- Tên attribute mà ThemeProvider đặt lên `<html>` để chọn bộ màu. Bài test mặc định là `data-theme`. Khác thì đặt biến `PARITY_THEME_ATTR` trong `design-parity.ps1`.
- Route local: bài test dùng `/en/...` và `/vi/...`. Khác thì sửa hàm `local` trong `selectors.ts`.

---

## 6. Cách làm từng màn

Thứ tự: token và font → header, footer → trang chủ → Dự án → một case study (NVR) → 6 case study còn lại → CV → Liên hệ → Privacy → 404.

Với mỗi màn:

1. Đọc `__spec__/<route>.<khổ>.md` của cả 6 khổ và xem ảnh `__prototype__/<route>.*.png`.
2. Đọc mục liên quan trong `lich-su/CHANGES-v7-tu-ban-cu.md` để biết code hiện tại phải đổi gì.
3. Viết component, gắn `data-parity`.
4. Ghi vào "Cần bạn chạy": `pwsh scripts/design-parity.ps1 -Route <route> -SkipPrototype`.
5. Chủ dự án gửi lại báo cáo (`*-diff.txt` trong report). Sửa đúng từng dòng lỗi, không sửa chỗ khác.

Một lỗi trong báo cáo có dạng `hero-title: "I build .NET…": cỡ 86.4≠72 (prototype≠local)`. Số bên trái là prototype, là số đúng.

---

## 7. Danh sách kiểm khi xong cả đợt

- [ ] `pwsh scripts/design-parity.ps1` chạy đủ bộ, không lỗi.
- [ ] Mọi mục "Kiểm tra sau khi làm" trong `lich-su/CHANGES-v7-tu-ban-cu.md` đều đạt.
- [ ] Không có lỗi console và lỗi hydration ở 13 route.
- [ ] Tải lại trang giữ đúng sáng/tối; không nháy sai màu lúc tải.
- [ ] Đổi theme trong admin thì public site đổi theo (5.2b của handoff).
- [ ] Không có chữ nào lấy cứng trong code mà handoff 5.1 nói là lấy từ admin.
- [ ] Tương phản chữ từ 4.5:1 ở 5 bộ màu, sáng và tối.

---

## 8. Cần bạn chạy (chủ dự án)

Lần đầu, trước khi Claude Code dựng màn nào:

```powershell
# trong thư mục repo, sau khi chép gói này vào đúng chỗ ở mục 0
pnpm add -D -w @playwright/test     # nếu repo chưa có; đã có thì bỏ qua
pnpm exec playwright install chromium
pwsh scripts/design-parity.ps1 -PrototypeOnly
```

Lệnh cuối mở `docs/public-site-redesign/v2/prototype.html` bằng Chrome headless (cần mạng để tải Google Fonts và 3 ảnh), đo 358 trường hợp và ghi số đo vào `tests/e2e/parity/__spec__/`, ảnh chuẩn vào `tests/e2e/parity/__prototype__/`. Đưa hai thư mục này cho Claude Code đọc. Nên thêm cả hai vào `.gitignore` vì sinh lại được.

Mỗi khi muốn so bản local:

```powershell
pwsh scripts/seed-design-mock.ps1            # một lần, sau khi Claude Code viết xong seeder
# bật API và web dev như thường lệ, web ở http://localhost:3000
pwsh scripts/design-parity.ps1 -SkipPrototype                       # đủ bộ
pwsh scripts/design-parity.ps1 -SkipPrototype -Route home -Vp m390,d1440 -Mode light -Lang en
pnpm exec playwright show-report tests/e2e/parity/__report__
```

Tham số `-Route` nhận khóa route trong `selectors.ts` (`home`, `projects`, `cv`, `contact`, `privacy`, `notfound`, `project-<slug>`), `-Vp` nhận `m390`, `t768`, `l1024`, `l1366`, `d1440`, `w1920`. Chạy đủ bộ khá lâu vì có khoảng 360 trường hợp; khi đang làm một màn thì lọc theo màn đó.

---

## 9. Cố ý khác prototype gốc (25/12/2026)

Chủ dự án chốt. `prototype.html` đã sửa theo, nên bài so parity vẫn đo giữa bản web và prototype.

- **Dải mượn đồ ở hero:** không tự chạy sau 900 ms; đứng ở trạng thái cuối, chỉ chạy khi bấm một món, "Mượn một món" hoặc "Trả lại". Mỗi chặng 800 ms (trước 420 ms). Thêm tiêu đề `h2` "What happens when someone borrows a tool?" / "Khi có người mượn một món, chuyện gì xảy ra?". Chữ dưới mỗi chặng là chữ thường, không còn mã (`card 0007`, `cabinet/01/card`).
- **Hình case NVR trên trang chủ:** bỏ lưới 500 ô và hàng ô cam; thay bằng hai con số lớn "about 500 pages read from the recorder" (xám) và "1 database query" (cam), dưới là "plus the newest records from the recorder".
- **Mô phỏng tủ (V17):** các bước là nút bấm được; thêm "Back" và "Play it all" / "Pause". Log của cả 7 mô phỏng nằm sau "Show the technical log" / "Xem log kỹ thuật", đóng sẵn. Bỏ câu "A simplified drawing…".
- **Hình NHG (V18):** bỏ vòng tròn Check; đường nối hai kho mang nhãn "1,000 of 1,000 records match" / "Đủ 1.000 / 1.000 hồ sơ" từ bước 5. Bước 5 đổi thành "Count both sides" / "Đếm lại hai bên".
- **Lời dẫn trang Projects (B1):** "Filter by technology" / "Lọc theo công nghệ" là link xuống nhóm lọc.
