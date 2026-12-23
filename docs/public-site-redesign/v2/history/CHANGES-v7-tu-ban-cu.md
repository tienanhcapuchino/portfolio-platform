# Danh sách thay đổi: portfolio prototype

Cập nhật code theo các thay đổi dưới đây.

Chỉ cần file này và code bản cũ, không cần file nào khác.

- **Bản cũ:** file HTML prototype đã chốt trước ngày 23/12/2026.
- **Phần mô tả (mục 1 đến 16):** nói rõ cần đổi gì và vì sao. Đọc phần này trước.
- **Phụ lục ở cuối file:** toàn bộ diff từ bản cũ sang bản mới. Phần này rất dài, đừng đọc hết một lượt, hãy tách ra file rồi tra khi cần:

```bash
sed -n '/^~~~~~~diff$/,/^~~~~~~$/p' CHANGES.md | sed '1d;$d' > thay-doi.patch
patch -o prototype-moi.html prototype-cu.html thay-doi.patch
```

`prototype-moi.html` là chuẩn để làm theo, mở bằng trình duyệt để xem. Số dòng trong tài liệu là số dòng của file này. Nếu code thật là React/Next.js hay cấu trúc khác thì dùng nó để tham chiếu, rồi viết lại theo component của dự án.

## Nguyên tắc

1. Chỉ sửa những phần có trong danh sách. Phần không nhắc tới thì giữ nguyên.
2. Chữ, bước và log trong mô phỏng là dữ liệu. Hình vẽ và bố cục là code. Giữ cách tách này để sau còn sửa nội dung trong admin.
3. Mọi chữ hiển thị đều có hai bản EN và VI. Lấy đúng chữ trong bản mới, không dịch lại. Chỗ nào ghi "chưa có bản VI" thì để nguyên tiếng Anh.
4. Dùng biến màu có sẵn (`--signal`, `--on-signal`, `--acc-text`, `--ink`, `--muted`, `--paper`, `--panel`, `--frame`, `--rule`), không viết cứng màu theo từng bộ. Phải đúng ở cả 5 bộ màu, sáng và tối.
5. Tôn trọng `prefers-reduced-motion`: không chạy chấm, các bước vẫn chuyển được.

## Tổng quan

| # | Thay đổi | Mức |
|---|---|---|
| 1 | Bộ vẽ mô phỏng mới, dùng chung cho 3 dự án | Lớn |
| 2 | Mô phỏng ERP: quy trình 5 hệ thống, 9 bước | Lớn |
| 3 | Mô phỏng NVR camera: 10 bước, có subscribe và 3 loại sự kiện | Lớn |
| 4 | Sơ đồ Curricula: vẽ lại, chấm không đè chữ | Vừa |
| 5 | Bố cục khối mô phỏng trên desktop và mobile | Lớn |
| 6 | Hành vi chạy, lùi, dừng, tự cuộn và log | Vừa |
| 7 | Trang chủ: chữ và sơ đồ ERP 5 hệ thống | Vừa |
| 8 | Sửa lỗi: mục lục ra 404, chuyển trang bị trượt | Nhỏ, cần có |
| 9 | Mobile toàn trang: hero, tab bar, timeline, mục lục, footer | Vừa |
| 10 | Ảnh bìa dự án và luật màu cho ảnh cover | Vừa |
| 11 | Bo góc thống nhất | Vừa |
| 12 | Smart Cabinet: tủ vẽ mới và log có dòng chờ | Vừa |
| 13 | Dụng cụ ở hero trang chủ | Vừa |
| 14 | Card dự án và chỗ nhỏ | Nhỏ |
| 15 | Chữ về Smart Cabinet | Nhỏ, cần đúng từng câu |
| 16 | Design lại toàn trang: hero, dải con số, việc tiêu biểu, trang dự án, Công cụ, CV, Liên hệ | Lớn |

---

## 1. Bộ vẽ mô phỏng mới (`systems`)

**Bỏ** ba renderer cũ `conveyor`, `camera-db`, `lanes`. **Thêm** một renderer `systems`, chọn hình bằng trường `scene`: `factory`, `nvr`, `lanes`.

Vị trí: `SCENES` 2481, `gPath` 2444, `gBox` 2451, `gFloor` 2461, `systems` 2544, `runPackets` 2553, CSS từ 1467.

Cấu trúc dữ liệu một mô phỏng:

```js
{
  t: ['Tiêu đề EN', 'Tiêu đề VI'],
  renderer: 'systems',
  scene: 'factory',            // factory | nvr | lanes
  note: ['EN', 'VI'],          // tùy chọn, một dòng dưới sơ đồ
  hold: { ... },               // tùy chọn, công tắc làm quy trình dừng lại (thay cho `toggles: ['db-down']` cũ)
  steps: [{
    on: ['erp', 'wms'],                  // các khối sáng lên ở bước này
    run: [['erp-wms'], ['-erp-wms']],    // chấm chạy theo nhóm, lần lượt; trong một nhóm thì cùng lúc; dấu "-" là chạy ngược
    en: ['Tiêu đề', 'Mô tả'], vi: ['Tiêu đề', 'Mô tả'],
    log: [['nguồn', 'nội dung', 'ok | err | rỗng', msCộngThêm]],
    link: ['#/projects/...', 'EN', 'VI'] // tùy chọn
  }]
}
```

Quy tắc của renderer:

- Đường nối chỉ vẽ **giữa** hai khối, không chạy xuyên qua khối hay chữ.
- Chấm tròn chỉ chạy trên đường nối và nằm **dưới** lớp khối. Chạy xong thì chấm biến mất, không đậu lại trên hình.
- Bước đang chạy: khối dùng nền `--signal`, chữ và icon dùng `--on-signal`. Khối có chi tiết bên trong (server ERP, Analytics) chỉ tô thanh tiêu đề, phần thân giữ nền thường để chữ luôn đọc được.
- Bỏ viền chữ (`paint-order: stroke`) quanh nhãn sơ đồ. Đây là nguyên nhân chữ bị lem và sai màu ở bản cũ.
- Font trong sơ đồ và phần chú thích là Barlow. IBM Plex Mono chỉ dùng trong khung log.
- Mỗi mô phỏng có **hai hình SVG riêng**: `.stg.wd` cho màn rộng, `.stg.nr` (viewBox rộng 360) cho màn hẹp. Đổi bằng container query trên `.flow-stage`, theo bề rộng khung thật sự có: NVR đổi tại `53rem`, ERP và Curricula tại `43.9rem`, các hình còn lại tại `43rem`. Chữ phụ trong hình rộng lấy theo biến `--gs`: 14px, tăng lên 16px khi hình bị thu nhỏ (tablet, màn thấp), để trên màn hình không nhỏ hơn 12px. Hình dọc trên tablet lớn theo chiều cao màn hình, tối đa 36rem. Không còn cuộn ngang sơ đồ.
- Ba mô phỏng cũ còn lại (`envelope`, `pc-grid`, `two-tanks`) giữ nguyên hình trên màn rộng, thêm hình dọc cho mobile: `PHONE` 2598.

> Nếu database hoặc admin đang lưu tên renderer cũ hoặc `toggles`, cần chuyển dữ liệu sang `systems` + `scene` + `hold`.

## 2. Mô phỏng ERP (`factory-order-integration-server`, dòng 2363, hình ở 2482)

Tiêu đề mới: "Một đơn hàng qua năm hệ thống, từng bước" / "One order across five systems, step by step".

Năm hệ thống: **Customer ERP, Our ERP server, WMS, MES, Camera AI Tracking**, thêm màn hình nhập đơn của ERP và một dải nhà xưởng (kho, sản xuất, AMR, humanoid, khách). Mọi giao tiếp giữa các hệ thống là REST API, có dòng ghi chú dưới sơ đồ.

| # | Tiêu đề VI | Tiêu đề EN | Khối sáng (`on`) | Đường chấm chạy (`run`) |
|---|---|---|---|---|
| 1 | Đơn hàng đến từ hai nơi | An order can start in two places | cust, screen, erp | cust-erp + screen-erp |
| 2 | ERP kiểm tra tồn kho trước | The ERP checks stock first | erp, wms | erp-wms, rồi -erp-wms |
| 3 | Đơn được tạo | The order is created | erp, mes, cam | erp-mes + erp-cam |
| 4 | MES và WMS cùng sản xuất | MES and WMS make it together | mes, wms, floor | mes-wms, rồi wms-floor |
| 5 | MES báo lại trạng thái | The MES reports back | mes, erp | -erp-mes |
| 6 | ERP yêu cầu phát quà | The ERP asks for the gift to go out | erp, mes | erp-mes |
| 7 | Robot nhận việc | Robots take it from here | mes, wms, floor | mes-wms, rồi wms-floor |
| 8 | Quà đến tay khách | The customer gets the gift | mes, erp, floor | -erp-mes |
| 9 | ERP theo dõi được khách hàng | The ERP can follow the customer | cam, erp, eye | cam-eye, rồi -erp-cam |

- Trong khối server ERP có 4 dòng trạng thái, tích dần: đã kiểm tồn kho (bước 2), đã tạo đơn (3), sản xuất xong (5), đã giao quà (8).
- Dải nhà xưởng có thùng hàng đi từ kho sang máy, lên AMR, sang humanoid rồi tới tay khách. Vị trí theo từng bước nằm trong `data-mv` của `gFloor`.
- Bước 9 có link sang dự án NVR camera.
- **Công tắc "Kho đang hết hàng"**: tích từ bước 2 trở đi thì dừng ngay ở bước 2, không cần bấm thêm. Các dòng log của bước 2 được thay bằng `200 { inStock: false }`. WMS và đường nối của nó viền đỏ nét đứt, chữ đổi thành "hết hàng", kệ mờ đi. Trong Server ERP, dòng "Đã kiểm tồn kho" đổi thành dấu X và "Không đủ hàng". Số bước ghi thêm "đang dừng". Bỏ tích thì ERP hỏi kho lại, log có `inStock: true`, rồi chạy tiếp được.

## 3. Mô phỏng NVR camera (`nvr-camera-alert-platform`, dòng 2384, hình ở 2499)

Tiêu đề mới: "Một sự kiện camera, từng bước" / "One camera event, step by step".

| # | Tiêu đề VI | Tiêu đề EN | Khối sáng (`on`) | Đường chấm chạy (`run`) |
|---|---|---|---|---|
| 1 | Server của chúng tôi đăng ký trước | Our server subscribes first | gw, rec | sub |
| 2 | Camera quan sát liên tục | The cameras keep watching | cams, rec | c1 + c2 + c3 |
| 3 | Ba trường hợp tạo sự kiện | Three cases raise an event | rec | (không có) |
| 4 | Sự kiện đi theo kênh đã đăng ký | The event uses the open channel | rec, gw | evt |
| 5 | Gateway đổi về một định dạng | The gateway turns it into one format | gw | (không có) |
| 6 | Nằm chờ an toàn trong queue | It waits safely in the queue | q | gw-q |
| 7 | Processor xử lý đúng một lần | The processor handles it once | p | q-p |
| 8 | Cảnh báo được lưu trước | The alert is saved first | p, db | p-db |
| 9 | Rồi mới đẩy đi | Then it is pushed out | s | p-s |
| 10 | Chuông kêu trên trình duyệt | The bell rings in the browser | web | s-web |

- Có 3 camera (03, 14, 21) nối vào đầu ghi. Đầu ghi có 3 ô: **người lạ**, **nhân viên vào khu vực không được phép**, **người quen**. Khung mặt màu đỏ cho hai ô đầu, xanh cho người quen, hiện từ bước 3.
- Camera server **subscribe vào đầu ghi trước** (bước 1), sau đó sự kiện mới đi về theo kênh đó (bước 4). Hai chiều là hai đường riêng: `sub` và `evt`.
- Từ Gateway trở đi giữ luồng cũ: RabbitMQ, Processor, PostgreSQL, SignalR, trình duyệt.
- **Công tắc "Database đang sập"**: tích từ bước 7 trở đi thì dừng ngay ở bước 7. RabbitMQ sáng vì sự kiện đang nằm ở đó, kèm số đang chờ. Processor viền đỏ, ghi "không lưu được", đường tới database đỏ nét đứt. Mỗi lần bấm tiếp thì số đang chờ tăng một. Bỏ tích thì log báo đã lưu đủ các sự kiện đang chờ.
- Hình rộng thu bớt khoảng trống giữa các khối (viewBox rộng 1030 thay vì 1080) để chữ to hơn.

## 4. Sơ đồ Curricula (`curricula-corporate-learning`, dòng 2424, hình ở 2528)

Nội dung 6 bước giữ nguyên, chỉ vẽ lại hình.

| # | Tiêu đề VI | Tiêu đề EN | Khối sáng (`on`) | Đường chấm chạy (`run`) |
|---|---|---|---|---|
| 1 | Học viên vào một buổi học | A learner joins a session | me | (không có) |
| 2 | Gateway xác định tenant | The gateway finds the tenant | gw | me-gw |
| 3 | Course service ghi nhận | The course service records it | course | gw-course |
| 4 | Một sự kiện vào queue | An event goes on the queue | q | course-q |
| 5 | Teams hoặc Zoom nhận cuộc họp | Teams or Zoom gets the meeting | meet | q-meet |
| 6 | Tiến độ hiện trong analytics | Progress shows in analytics | an | meet-an |

- Màn rộng ghi tên nước đầy đủ, mobile dùng mã SG, JP, VN, AU, US, UK.
- Chỉ công ty đang theo dõi (Singapore) dùng màu nhấn, kể cả thanh của nó trong Analytics. Các công ty khác để màu trung tính.

## 5. Bố cục khối mô phỏng (`flowBlock` 2618, CSS 1551 đến 1573)

**Từ 48rem trở lên**, thứ tự từ trên xuống:

1. Chú thích bước ở bên trái. Nút Lùi, Bước tiếp, Chạy hết ở bên phải, công tắc nằm dưới nút.
2. Sơ đồ, rộng hết khối.
3. Ghi chú (nếu có).
4. Log, rộng hết khối.

Sơ đồ có `max-height: max(28rem, calc(100vh - 17.5rem))` để chữ, nút và hình cùng nằm trong một màn hình. Chú thích có chiều cao tối thiểu để sơ đồ không nhảy khi đổi bước.

**Dưới 48rem**, thứ tự: chú thích, sơ đồ, ghi chú, nút, công tắc, log.

- Chú thích dính (`sticky`) ngay dưới header, `top: 4rem`, chỉ khi màn cao từ `34rem`.
- Thanh nút dính phía trên tab bar, ba nút chia đều.
- Sơ đồ chạy ở giữa hai phần dính đó.

**Khung log**, dùng chung cho mọi mô phỏng:

- Nền tối ở mọi bộ màu, cả chế độ sáng và tối. Đây là chủ ý, không đổi.
- Chiều cao theo nội dung: `height: auto`, thấp nhất 2.9rem, cao nhất 11rem. Từ 48rem trở lên thì cao nhất 8.6rem, riêng Smart Cabinet vẫn 11rem. Quá mức đó thì cuộn. CSS ở dòng 1706.
- `color-scheme: dark`, thanh cuộn mảnh, dòng lỗi màu `#ff9d91`.

## 6. Hành vi (`initFlow` 2625, `bring` 2670, `logLine` 2841, `play` 2848)

- **Tự cuộn khi chạy:** trên mobile, mỗi bước cuộn vừa đủ để các khối đang sáng nằm giữa phần chú thích và thanh nút. Trên desktop chỉ cuộn khi bấm "Chạy hết" mà khối chưa nằm trọn trong màn hình. Nếu người xem đã cuộn đi chỗ khác thì không kéo họ về.
- **Chạy hết:** 3,2 giây một bước với 3 mô phỏng mới, 1,7 giây với mô phỏng cũ. Tới bước cuối thì dừng ngay, nút "Dừng" đổi lại thành "Chạy hết".
- **Bước cuối:** nút "Bước tiếp" đổi thành "Chạy lại".
- **Lùi:** xóa khỏi log các dòng của những bước vừa lùi qua.
- **Rời trang khi đang chạy:** dừng timer, log của trang cũ không được ghi sang trang mới.
- Công tắc dừng (`mark` dòng 2654, `halt` dòng 2659): mỗi khối và đường nối có `data-id`. `hold` khai báo `off` (hỏng khi mới bật), `bad` (đỏ khi đã dừng), `on` (vẫn sáng khi đã dừng), `log` và `more` (khi bấm tiếp lúc đang dừng). `logRewind` bỏ các dòng của bước bị làm lại, kể cả dòng đang chờ ghi.

## 7. Trang chủ, mục ERP (dòng 2241 và 2252, CSS 1576 đến 1588)

- Đổi tiêu đề thành "Một đơn hàng, năm hệ thống, một server tại chỗ" và đổi đoạn mô tả theo quy trình mới.
- Sơ đồ nhỏ đổi thành: 2 nguồn (ERP của khách, giao diện ERP) → server ERP → Camera AI, MES, WMS. Có một dòng về AMR và humanoid ở dưới.
- Dưới `34rem` thì sơ đồ xếp dọc.

## 8. Sửa lỗi

- **Mục lục trong trang dự án mở ra trang 404** (`initToc`, dòng 2988). Link `#sec-...` đụng với hash routing. Giờ chặn click, cuộn tới tiêu đề của phần đó và đặt focus vào tiêu đề, không đổi hash. Nếu code thật không dùng hash routing thì chỉ cần kiểm tra link mục lục chạy đúng.
- **Chuyển trang bị trượt** (`render`, dòng 2814). Trang mới phải mở ngay ở đầu trang: dùng `behavior: 'instant'`, vì `html` đang đặt `scroll-behavior: smooth`.
- **Hai đường kẻ đen khi chuyển trang** (dòng 1595). Bỏ outline trên `#main` khi nhận focus. Outline của link và nút vẫn giữ.

## 9. Mobile toàn trang (CSS 1594 đến 1616)

- **Tab đang chọn:** nền trong suốt, icon và chữ màu `--acc-text`, thêm vạch 3px màu `--signal` phía trên. Bỏ ô tô màu kín.
- **Timeline kinh nghiệm:** vừa màn hình, không còn mất mấy năm đầu ở mép trái. Chú giải nằm ngang phía trên. Thanh "PC QC" quá ngắn nên tên nằm bên cạnh (cờ `sh: true`, dòng 2116 và 2122).
- **Mục lục trang dự án:** dạng nút bo 4px, ẩn khi chỉ có một mục.
- **Nút chọn màu ở footer:** ô vuông 2rem, bo 4px, không bị méo.
- **Chừa chỗ dưới cùng** cho tab bar và safe area.
- Nút quay lại ở breadcrumb không bị xuống dòng, footer các trang con cách nội dung gọn hơn.

## 10. Ảnh bìa dự án

### 10.1 Ảnh vẽ sẵn

- Dự án chưa có ảnh từ admin thì dùng hình vẽ phẳng mới (`sysPic`, xem mục 16.6). Bỏ hẳn bộ hình nét cũ trong `art()`.

### 10.2 Luật màu cho ảnh cover

Áp cho **mọi ảnh admin tải lên**, không chỉnh riêng từng ảnh:

- Khung có ảnh thêm class `im`: nền graphite `--wall`, ảnh nằm gọn bên trong với lề 0.75rem, `object-fit: contain`.
- Ảnh: `saturate(0.4) brightness(0.93)`. Chế độ tối: `saturate(0.4) brightness(0.74)` (dòng 1637 và 1643). Không dùng duotone để logo khách hàng còn nhận ra màu.
- Nền mờ phía sau chuyển thành xám.
- Không có dấu góc hay khung trang trí quanh ảnh.
- Ảnh nhỏ trong danh sách dự án dùng cùng bộ lọc màu.

## 11. Bo góc

CSS nằm trong khối "round 15", từ dòng 1618.

| Loại | Trước | Giờ |
|---|---|---|
| Card, panel, khung sơ đồ, form, CV | 12 đến 18px | 8px |
| Log, card trước/tiếp, dòng dự án | 10px | 6px |
| Nút, ô nhập, chip công nghệ, bộ lọc, mục lục, bước, khối nhỏ trong diagram | 6 đến 10px hoặc 999px | 4px |
| Khối trong các sơ đồ mô phỏng (`rx` trong SVG) | 9 đến 14 | 4 đến 6 |

Nên gom thành token, ví dụ `--r-panel: 8px`, `--r-inner: 6px`, `--r-control: 4px`. Chỉ để tròn ở thứ vốn tròn: đèn, camera, chấm chạy.

## 12. Tủ trong mô phỏng Smart Cabinet (`cabinetArt`, dòng 2707)

Bỏ khối chữ nhật tối cũ, thay bằng SVG một tủ 6 cửa. Trên cùng có màn hình và đầu đọc thẻ. Mỗi cửa có kính mờ thấy dụng cụ bên trong, khe thông gió, tay nắm, số cửa và đèn.

| Bước (`data-st`) | Màn hình | Hình |
|---|---|---|
| 0 | SẴN SÀNG / READY | Mọi cửa đóng, đèn xanh |
| 1 | THẺ 0007 / CARD 0007 | Thẻ chạm đầu đọc, sóng sáng màu nhấn |
| 2 | ĐANG KIỂM / CHECKING | Sóng vẫn sáng |
| 3 | MỞ CỬA 03 / DOOR 03 OPEN | Cửa 03 mở, thấy cờ lê |
| 4 | ĐÃ GHI / LOAN SAVED | Cửa 03 đóng, chỗ cờ lê còn nét đứt, đèn đổi màu nhấn |

Các bước và nội dung log cũ giữ nguyên, thêm hai điểm:

- Bước đầu có sẵn dòng "waiting for card…" / "đang chờ thẻ…" trong log, chữ xám. Bấm "Làm lại" thì log xóa sạch rồi hiện lại dòng này (`waitLine` trong `initLoan`, dòng 2725).
- Bấm nhanh qua các bước không còn để sót dòng của lượt cũ.

## 13. Dụng cụ ở hero trang chủ (`toolWall`, dòng 2145)

- Bỏ tấm bảng, bốn con vít và khung quanh bảng. 30 dụng cụ treo thẳng lên nền tối của hero.
- Kim loại và tay cầm dùng gradient nhẹ `tw-steel`, `tw-grip`, có bóng đổ dưới từng món.
- Khi mở trang, dụng cụ hiện lần lượt trong khoảng 0,9 giây (`--k` là thứ tự). Tắt khi giảm chuyển động.
- Hình dáng, vị trí 30 dụng cụ và cách mượn/trả giữ nguyên.

## 14. Card dự án và chỗ nhỏ

- **Card ở trang Dự án** (ảnh trên card xem mục 16.6): hai số liệu chuyển xuống đáy card: số to ở trên, nhãn ở dưới, có đường kẻ mảnh. Đáy các card thẳng hàng với nhau. Dùng `<dl>`.
- **Ảnh chân dung, cả sáng và tối:** `brightness(0.78) saturate(0.92)`, viền `--frame`.
- Mô phỏng Portfolio (2575): nhãn "tự xóa sau 6 tháng" rộng hơn để chữ không tràn.
- Trang dự án (2985): dòng đếm có bản tiếng Việt, "Đang hiện 7 trên 7 hệ thống".

## 15. Chữ về Smart Cabinet

Toàn bộ back end của Smart Cabinet, gồm cả MQTT broker server, do **một mình chủ trang build**. Đồng đội chỉ phụ trách UI. Không dùng "we", "our back end", "co-developed", "chúng tôi" khi nói về back end hay broker của dự án này. Số liệu "Team size: 2" giữ nguyên.

| Dòng | Chỗ hiện | EN | VI |
|---|---|---|---|
| 2272 | Trang chủ, đoạn mở đầu | The tool cabinets at Noi Bai Airport run on a back end I built alone, MQTT broker included. | Tủ dụng cụ ở sân bay Nội Bài chạy trên back end do một mình tôi xây, gồm cả MQTT broker. |
| 2239 | Trang chủ, tiêu đề case | Why I wrote my own MQTT broker | Vì sao tôi tự viết MQTT broker |
| 2239 | Trang chủ, cuối đoạn case | With an off-the-shelf broker, my back end would have been one more client. So I wrote one myself and put it inside. | Dùng broker có sẵn thì back end của tôi chỉ là thêm một client. Nên tôi tự viết một broker và đặt nó vào trong back end. |
| 2244 | Trang chủ, mô tả cho trình đọc màn hình của sơ đồ | Before: Android app, cabinets and my back end are all clients of Mosquitto. After: the broker runs inside my back end. | (giữ nguyên) |
| 2245 | Trang chủ, nhãn sơ đồ trên | With Mosquitto, my back end is one more client | (giữ nguyên) |
| 2247 | Trang chủ, nhãn sơ đồ dưới | What I built: the broker lives inside my back end | Cái tôi làm: broker nằm trong back end |
| 2246 | Trang chủ, khối trong sơ đồ (2 chỗ) | My back end | Back end của tôi |
| 1999 | Smart Cabinet, bài toán | It was a freelance project for two people: I built the whole back end on my own, and my teammate made the UI. | (chưa có bản VI) |
| 2000 | Smart Cabinet, quyết định chính | I wrote it myself, for two-way, real-time communication... My back end is the main server of the system... Owning the broker let me shape it... | (chưa có bản VI) |
| 2001 | Smart Cabinet, việc đã làm, dòng 1 | Designed and built the whole back end on my own: cabinet operations, user authentication, transaction tracking and device status monitoring. | (chưa có bản VI) |
| 2001 | Smart Cabinet, việc đã làm, dòng 2 | Integrated MQTT and wrote the custom broker server. It connects the Android app, the web server and the cabinet hardware. | (chưa có bản VI) |
| 2696 | Smart Cabinet, mô phỏng bước 1 | The cabinet keeps a connection open to the broker. | Tủ giữ một kết nối mở tới broker. |
| 2697 | Smart Cabinet, mô phỏng bước 2 | The cabinet sends the card ID to the broker inside the back end. | (giữ nguyên) |
| 2017 | Kinh nghiệm và CV, mục Freelance | Smart Cabinet: built the whole back end for asset lending and RFID access control on my own, MQTT broker server included, while a teammate made the UI; version 1 live... | (chưa có bản VI) |
| 2033 | Mô tả ngắn của dự án, EN | ...talking to an Android app. I built the whole back end myself, MQTT broker included. Live since 10/2025. | xem dòng dưới |
| 2037 | Mô tả ngắn của dự án, VI | xem dòng trên | ...nói chuyện với app Android. Một mình tôi xây toàn bộ back end, gồm cả MQTT broker, chạy từ 10/2025. |
| 2055 | Nhãn cửa tủ ở trang chủ | cabinets live at Noi Bai Airport, on the MQTT broker I built | (chưa có bản VI) |

Nếu các câu này nằm trong database của admin thì sửa ở dữ liệu, không chỉ ở code.

## 16. Design lại toàn trang

CSS nằm trong hai khối "round 16" và "round 17", từ dòng 1710 tới hết thẻ `<style>`. JS của phần này từ dòng 2181.

Ý chính: mở trang bằng nền tối có hệ thống đang chạy, phần giữa sáng và để hình vẽ nói thay chữ, đóng trang bằng nền tối như lúc mở. Màu nhấn chỉ dùng cho chỗ cần chú ý.

### 16.1 Nền tối và kiểu chữ

- Class `.dk` là một vùng nền graphite `--wall`, tự đổi lại các biến màu bên trong (`--ink`, `--muted`, `--signal`...). Header, breadcrumb, hero, đầu trang dự án, khối "Cái tôi làm", phần kết trang chủ và chân trang đều dùng. Áp ở cả chế độ sáng và tối, đúng với 5 bộ màu.
- Thêm font **Barlow Condensed** (600, 700) cho tiêu đề lớn, biến `--fx`. Chữ thường vẫn là Barlow.
- Bỏ vạch màu nhấn trước tiêu đề trang dự án và CV, cạnh trái các ý, và cạnh trên phiếu mượn. Thay bằng đường kẻ mảnh.

### 16.2 Hero (`.hz`)

- Nền tối tràn hết chiều ngang. Chữ to bên trái, dụng cụ bên phải, vừa một màn hình ở 1440x900.
- Bên dưới là đường đi của một lượt mượn, 5 chặng: Đầu đọc thẻ, MQTT broker, Quy định mượn, Cửa tủ, App và web. Hai chặng giữa nằm trong khung "Back end của tôi".
- Bấm "Mượn một món", "Trả lại" hoặc bấm vào một dụng cụ thì message chạy qua 5 chặng, 420 ms một chặng (`runLine`, dòng 2184). Chạy một lần khi mở trang. Bấm nhanh thì lượt mới thay lượt cũ. Giảm chuyển động: hiện luôn kết quả.
- Mobile: chỉ hiện chữ của chặng đang chạy, nằm ngay dưới chấm của chặng đó.
- Mobile (dưới 48rem): bảng dụng cụ rộng 9.5rem đứng cạnh chú thích và hai nút, không xếp chồng. Dưới 24rem thì bảng còn 8.25rem. Khung "Back end của tôi" vẫn hiện quanh hai chặng giữa. Ở 390x844, dụng cụ, chú thích, nút và chấm của 5 chặng đều nằm trên thanh tab.
- Ảnh chân dung giảm sáng ở cả chế độ sáng và tối, vì hero luôn nền tối.

### 16.3 Dải con số (`proofBand`, dòng 2203)

- Ngay dưới hero: 4 tủ, 32 camera, 5.070 máy tính, 40.000 nhân viên y tế. Chỉ có số lớn, một dòng giải thích và tên dự án, ngăn nhau bằng vạch dọc mảnh.
- Mỗi ô dẫn sang dự án tương ứng. Desktop 4 cột, mobile 2 cột. Không dùng hiệu ứng đếm số.

### 16.4 Việc tiêu biểu (`.wk`)

- Tiêu đề bên trái, mô tả bên phải, hình rộng hết trang ở dưới. Tiêu đề từng việc nhỏ hơn hẳn tiêu đề mục "Việc tiêu biểu".
- MQTT broker: hai khối cạnh nhau, "Dùng Mosquitto" nền sáng và "Cái tôi làm" nền tối, lớn hơn.
- Chế độ tối: khối "Dùng Mosquitto" sáng hơn khối "Cái tôi làm" một bậc.
- NVR: đúng 500 ô xám và 2 ô màu nhấn cùng kích thước. Desktop 50 x 10, mobile 25 x 20 để ô đủ to. Mép ô thẳng với lề trang.
- ERP: khối "Server ERP của chúng tôi" cao vừa phải ở giữa, từ 48rem trở lên. Hai ô nguồn giữ chiều cao tự nhiên và nằm đúng trên đường nối.
- "Còn nữa" trên desktop thành một hàng 3 cột: tên, mô tả, trạng thái.

### 16.5 Kinh nghiệm, Công cụ, phần kết

- **Kinh nghiệm:** cùng nền với trang. Chức danh, công ty, thời gian ở cột trái, nội dung ở cột phải. Trong timeline, nhãn Full-time và Freelance nằm ngang với đường của nó. Quãng trước giữa 2025 được thu ngắn, nên trên thanh có dấu ngắt (`.rm-br`).
- **Công cụ:** bỏ chip. Mỗi công nghệ hiện kèm tên các hệ thống đã dùng nó, chia 4 cột.
- **Phần kết:** nền tối giống hero và nối liền với chân trang. Chữ "Mượn một kỹ sư" to, bên phải là phiếu mượn (`.sg-slip`). Màu nhấn chỉ ở nút chính và cạnh trên của phiếu.

### 16.6 Trang Dự án

- Mỗi dự án có một hình vẽ phẳng cùng kiểu (`sysPic`, dòng 2207), thay cho `art()` cũ. Hình này chỉ hiện khi dự án chưa có ảnh từ admin.
- Ba card đầu có hình lớn (`leadPic`, dòng 2222): 4 tủ, 32 ô camera với một ô báo động, sơ đồ ERP. Smart Cabinet rộng hết hàng, hai card còn lại mỗi card nửa hàng.
- Danh sách "Tất cả hệ thống" xếp mới nhất lên đầu (`byNew`). Lọc theo `data-id`, không theo thứ tự.
- Ảnh thật trong danh sách nằm gọn trên nền graphite, lề 0.6rem, cùng nền với các hình vẽ.

### 16.7 Trang từng dự án

- Đầu trang là vùng nền tối: tên dự án to, ảnh khách hàng nhỏ lại (tối đa 24rem trên desktop), số liệu lớn (`dl.pb-m`). Bỏ bốn góc ngắm và dòng chú thích dưới ảnh vì trùng với chữ bên cạnh. Tên dài hơn 55 ký tự thì cỡ chữ nhỏ hơn một bậc.
- Trang chỉ có một mục thì ẩn mục lục và cho nội dung rộng hết trang (từ 60rem).
- **Laptop nhỏ, từ 60rem tới dưới 77rem:** mục lục thành một hàng nút ở trên, nội dung rộng hết trang. Cột mục lục chỉ còn từ 77rem trở lên. Nếu giữ cột ở cỡ này, khung mô phỏng hẹp lại và sơ đồ đổi sang hình dọc của điện thoại.
- Nút **"Chạy mô phỏng"** ở dự án nào có mô phỏng: cuộn tới mô phỏng rồi tự chạy (`runSim`, dòng 2229). Với Smart Cabinet, người xem bấm nút trong mô phỏng thì dừng tự chạy.
- "Quyết định chính" chia 2 cột: tên quyết định và lý do.

### 16.8 CV và Liên hệ

- **CV:** cả 3 công việc mở sẵn, vẫn thu gọn được.
- **Liên hệ:** từ 60rem trở lên, form nằm bên phải và bắt đầu ngang tiêu đề. "Cách khác" nằm dưới tiêu đề. Mobile giữ thứ tự: tiêu đề, form, cách khác.
- **Form:** không chừa sẵn chỗ trống cho báo lỗi. Số đếm 0/5000 nằm ngay dưới ô, căn phải. Ba câu báo lỗi có bản tiếng Việt.

### 16.9 Trang chủ trên mobile (dưới 48rem)

- "Còn nữa" chỉ còn tên, khách hàng và trạng thái.
- Kinh nghiệm chỉ còn đoạn tóm tắt mỗi công việc, chi tiết nằm ở trang CV.
- Công cụ thành danh sách hai cột: nhóm và tên công nghệ.
- Phiếu mượn ở phần kết ẩn đi, vì trang Liên hệ đã có.

---

## Kiểm tra sau khi làm

- [ ] Ba mô phỏng chạy hết từ bước 1 tới bước cuối, cả EN và VI, không lỗi console.
- [ ] Không có chữ nào bị chấm, đường nối hay khối khác đè lên.
- [ ] Hai công tắc dừng đúng bước (ERP bước 2, NVR bước 7) và bỏ tích thì chạy tiếp được.
- [ ] Lùi thì log mất đúng các dòng của bước đó. Chuyển trang giữa lúc chạy không ghi log sang trang mới.
- [ ] Desktop 1440x900 và 1366x680: chú thích, nút và sơ đồ cùng nằm trong một màn hình.
- [ ] Mobile 360 đến 430 px: không cuộn ngang, chú thích và nút luôn hiện, phần đang sáng không bị che.
- [ ] Tablet 768 đến 1024 px: bố cục không vỡ.
- [ ] 5 bộ màu, sáng và tối: tương phản chữ từ 4.5:1 trở lên.
- [ ] Mục lục trong trang dự án cuộn đúng phần, không ra 404.
- [ ] Smart Cabinet: chạy đủ 5 bước, cửa 03 mở rồi đóng, thẻ hiện ở bước 2.
- [ ] Ảnh cover sáng màu (thử logo nền xanh) không phá bộ màu, cả sáng và tối.
- [ ] Mobile 390x844: dụng cụ, chú thích và hai nút thấy trọn ở màn hình đầu, không bị thanh tab che.
- [ ] Tích từng công tắc ở bước cuối, ở đúng bước dừng và trước bước dừng: hình, chữ và log luôn khớp nhau, log không có cả `inStock: true` lẫn `inStock: false` khi đang dừng.
- [ ] Đang dừng: phần hỏng viền đỏ nét đứt, có chữ và dấu X, không còn khối nào sáng như đang chạy, trừ RabbitMQ đang giữ sự kiện.
- [ ] Chữ trong sơ đồ khoảng 12px trở lên từ màn 390px, chữ không tràn khỏi khối và không đè nhau.
- [ ] Màn 960 đến 1231px: mục lục là hàng nút, sơ đồ là hình ngang. Từ 1232px: mục lục ở cột trái.
- [ ] Màn 1366x650 (laptop 1366x768 trừ thanh trình duyệt): chú thích, nút và sơ đồ nằm trong một màn hình.
- [ ] Trang chủ 1440x900: hero và đường đi của lượt mượn nằm trọn trong một màn hình.
- [ ] Bấm "Mượn một món" liên tục: số món đúng, đường chạy dừng ở "App và web".
- [ ] "Chạy mô phỏng" ở đầu 7 trang dự án: cuộn đúng chỗ và tự chạy.
- [ ] CV: 3 công việc mở sẵn. Liên hệ trên desktop: form ngang với tiêu đề.
- [ ] Vùng nền tối, phần kết và chân trang đọc rõ ở cả 5 bộ màu.
- [ ] Smart Cabinet: bước đầu có dòng chờ thẻ, bấm "Làm lại" thì chỉ còn dòng đó.
- [ ] Tìm "our back end", "co-developed", "chúng tôi" trong phần Smart Cabinet: không còn câu nào nói back end hay broker làm chung.
- [ ] Bật giảm chuyển động: không có chấm chạy, vẫn chuyển bước được.

## Không cần sửa trong code

Nhãn "Powered by Netlify" che tab CV và Liên hệ trên mobile là do Netlify chèn vào bản prototype.

---

## Phụ lục: toàn bộ diff

Tách ra file bằng lệnh ở đầu tài liệu.

~~~~~~diff
--- a/prototype.html
+++ b/prototype.html
@@ -7,7 +7,7 @@
 <!-- PROTOTYPE ONLY. Fonts load from Google Fonts and pictures from the production site; the real build self-hosts fonts (CSP). -->
 <link rel="preconnect" href="https://fonts.googleapis.com" />
 <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
-<link href="https://fonts.googleapis.com/css2?family=Barlow:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Barlow+Semi+Condensed:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
+<link href="https://fonts.googleapis.com/css2?family=Barlow:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Barlow+Semi+Condensed:wght@500;600;700&family=Barlow+Condensed:wght@600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
 <style>
   :root {
     --paper: #f2f3f4; --paper2: #e7e9eb; --ink: #121417; --text: #1b1d20; --muted: #4e555d; --steel: #e3e6e9; --steel2: #cdd2d7; --steel-soft: #eceef0; --cav: #121417; --cavtext: #eef0f2;
@@ -1322,9 +1322,6 @@
   .sg-tb, .sg-scr, .sg-badge text, .sg-ten text { font-weight: 600; }
   .d-link, .tabs a, .filters button, .w-btns button { font-weight: 600; }
 
-  /* Diagram labels never sit under a line: each label gets a halo the colour of the stage */
-  .stg .sg-t, .stg .sg-tb { paint-order: stroke fill; stroke: var(--panel); stroke-width: 5px; stroke-linejoin: round; }
-
   /* Buttons: one set of states for every page and both themes */
   .btn { transition: background-color 0.15s, color 0.15s, border-color 0.15s; }
   html .btn:not(.primary):hover { background: var(--ink) !important; border-color: var(--ink) !important; color: var(--paper) !important; }
@@ -1466,6 +1463,500 @@
   .tl .sp:not(.nb) { fill: color-mix(in srgb, var(--wall, #1e2a33), #fff 9%); stroke: color-mix(in srgb, var(--wall, #1e2a33), #fff 18%); }
   html.night .w-board, html.night .tl .sp.nb, html.night .tl .mp.nb { fill: color-mix(in srgb, var(--wall, #1e2a33), #000 14%) !important; }
   .tl.out .sp:not(.nb) { fill: var(--on-board) !important; stroke: var(--on-board) !important; }
+
+  /* ================= round 14: systems simulations (ERP, NVR, Curricula) =================
+     Text never depends on a halo: on the accent it takes --on-signal, everywhere else --ink or --muted.
+     Lines are drawn between boxes only, and the moving packet travels on a line and goes under the box it reaches. */
+  .flow-stage { container-type: inline-size; padding: clamp(0.5rem, 1.4vw, 1rem); }
+  .stg.nr { display: none; }
+  @container (max-width: 43rem) { .stg.wd { display: none; } .stg.nr { display: block; max-width: 27rem; margin-inline: auto; } }
+  .stg.wd, .stg.nr { min-width: 0; }
+  .g-e { fill: none; stroke: color-mix(in srgb, var(--frame), var(--ink) 14%); stroke-width: 1.5; stroke-linejoin: round; transition: stroke 0.25s, stroke-width 0.25s; }
+  .g-e.lit { stroke: var(--acc-text); stroke-width: 3; }
+  .g-a { fill: var(--acc-text); opacity: 0; transition: opacity 0.25s; } .g-a.lit { opacity: 1; }
+  .g-pk { fill: var(--signal); stroke: var(--acc-text); stroke-width: 2; }
+  .g-n rect.bg { fill: var(--paper); stroke: var(--frame); stroke-width: 1.25; transition: fill 0.25s, stroke 0.25s; }
+  .g-n .ti { font-size: 16px; font-weight: 600; fill: var(--ink); transition: fill 0.25s; }
+  .g-n .su { font-size: 13px; font-weight: 500; fill: var(--muted); transition: fill 0.25s; }
+  .nr .g-n .ti { font-size: 14px; } .nr .g-n .su { font-size: 12px; }
+  .g-n .sg-ic g { stroke: var(--ink); }
+  .g-n.lit rect.bg { fill: var(--signal); stroke: var(--acc-text); }
+  .g-n.lit .ti, .g-n.lit .su { fill: var(--on-signal); }
+  .g-n.lit .sg-ic g { stroke: var(--on-signal); }
+  .g-l { font-size: 13px; font-weight: 500; fill: var(--muted); }
+  .g-h { font-size: 14px; font-weight: 600; fill: var(--ink); }
+  /* a box that holds detail: only its title bar takes the accent, so the detail stays readable */
+  .g-w .bg { fill: var(--paper); stroke: var(--frame); stroke-width: 1.25; transition: stroke 0.25s; }
+  .g-w .bar { fill: var(--paper2); transition: fill 0.25s; }
+  .g-w .wt { font-size: 17px; font-weight: 600; fill: var(--ink); transition: fill 0.25s; }
+  .g-w .ws { font-size: 14px; font-weight: 500; fill: var(--ink); }
+  .g-w .wk { fill: none; stroke: var(--frame); stroke-width: 1.5; }
+  .g-w .wd1 circle { fill: var(--ink); } .g-w .wd1 path { fill: none; stroke: var(--paper); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
+  .g-w.lit .bg { stroke: var(--acc-text); stroke-width: 2; } .g-w.lit .bar { fill: var(--signal); } .g-w.lit .wt { fill: var(--on-signal); }
+  .g-grp { fill: var(--paper2); stroke: var(--rule); stroke-width: 1.25; }
+  .g-mv { transition: transform 0.9s var(--out); }
+
+  /* shop floor: the same dark board and steel as the tool wall on the home page */
+  .fl-bg, .rc-bg { fill: var(--wall, #1e2a33); }
+  html.night .fl-bg, html.night .rc-bg { fill: color-mix(in srgb, var(--wall, #1e2a33), #000 22%); }
+  .fl-g { stroke: #7f8e99; stroke-width: 2; }
+  .fl-b { fill: none; stroke: #7f8e99; stroke-width: 7; stroke-linecap: round; } .fl-b2 { fill: none; stroke: #2b343b; stroke-width: 2; stroke-dasharray: 5 7; }
+  .fl-s { fill: #cfd6dc; } .fl-h { fill: #7f8e99; } .fl-k { fill: var(--wall, #1e2a33); } .fl-c { fill: var(--on-board); }
+  .fl-ln { fill: none; stroke: #7f8e99; stroke-width: 3; }
+  .fl-t { font-size: 13px; font-weight: 500; fill: #dfe4e8; } .nr .fl-t { font-size: 12px; }
+  .fl-cone { fill: #cfd6dc; opacity: 0.1; transition: opacity 0.4s, fill 0.4s; } .fl-cone.lit { fill: var(--on-board); opacity: 0.34; }
+  .fl-box rect { fill: #d9a566; stroke: #6d4a20; stroke-width: 1.5; } .fl-box path { fill: none; stroke: #6d4a20; stroke-width: 1.5; }
+  .fl-box .rb { stroke: #b3261e; stroke-width: 3; }
+  .fl-gear { transform-box: fill-box; transform-origin: center; } .lit .fl-gear { animation: spin 3s linear infinite; }
+  .no-stock .fl-goods { opacity: 0.12; }
+  .no-stock .only-in { display: none; } .stg:not(.no-stock) .only-out { display: none; }
+
+  /* recorder: one tile per kind of event */
+  .rc-t { font-size: 16px; font-weight: 600; fill: #f0f3f5; } .rc-n { font-size: 14px; font-weight: 600; fill: #f0f3f5; } .rc-s { font-size: 13px; font-weight: 500; fill: #c3cbd2; }
+  .rc-tile { fill: color-mix(in srgb, var(--wall, #1e2a33), #fff 9%); stroke: color-mix(in srgb, var(--wall, #1e2a33), #fff 24%); stroke-width: 1.25; }
+  .rc-p { fill: #aeb8c0; } .rc-door { fill: none; stroke: #aeb8c0; stroke-width: 2; }
+  .rc-f { fill: none; stroke-width: 2.5; stroke-linecap: round; opacity: 0; transition: opacity 0.4s; } .rc-f.vis { opacity: 1; }
+  .rc-f.bad { stroke: #ff8d7f; } .rc-f.good { stroke: #7fdcaa; }
+  .rc-sc { fill: none; stroke: #c3cbd2; stroke-width: 1.5; stroke-dasharray: 4 4; }
+  .lit .rc-bg { stroke: var(--on-board); stroke-width: 3; }
+  .g-cam rect, .g-cam path { fill: var(--ink); } .g-cam circle { fill: var(--paper); }
+  .q-m { fill: var(--frame); } .lit .q-m { fill: var(--on-signal); }
+  .q-n { font-size: 14px; font-weight: 600; fill: var(--ink); }
+  .db-x { opacity: 0; } .db-x path { stroke: #c4301f; stroke-width: 5; stroke-linecap: round; } .db-x text { font-size: 13px; font-weight: 600; fill: #b3261e; }
+  html.night .db-x path { stroke: #ff8d7f; } html.night .db-x text { fill: #ff9d91; }
+  .db-down .db-x { opacity: 1; } .db-down .db-ok { display: none; }
+  .br-row { fill: var(--rule); } .br-new { fill: var(--signal); } .br-dot { fill: var(--on-signal); }
+
+  /* curricula: only the company you follow carries the accent */
+  .an-bar { fill: var(--frame); opacity: 0.4; } .an-bar.me { opacity: 1; transition: fill 0.4s; } .lit .an-bar.me { fill: var(--signal); stroke: var(--acc-text); stroke-width: 1; }
+
+  /* caption, controls and log under every simulation: Barlow for words, mono only inside the log */
+  .flow-n { font: 500 0.9375rem/1.4 var(--f) !important; color: var(--muted) !important; }
+  .flow-cap b, .loan-cap b { font: 600 1.375rem/1.3 var(--f) !important; color: var(--ink) !important; }
+  .flow-cap b { margin-top: 0.15rem; }
+  .flow-cap p, .loan-cap p { color: var(--text) !important; }
+  .flow-cap .d-link { min-height: 2.25rem; }
+  .flow-cap .d-link[hidden] { display: none; }
+  .flow-note { margin-top: 0; color: var(--muted); font-size: 0.9375rem !important; max-width: none !important; }
+  html[data-p] .lk-log { background: #14181b; } html[data-p].night .lk-log { background: #101314; }
+  .lk-log header { color: #e6eaed; font-weight: 600; } .lk-log header small { color: #aab3bb; } .lk-log .t { color: #9aa4ad; }
+  .flow-ctl .btn:disabled { opacity: 1; color: var(--muted) !important; border-color: var(--rule) !important; background: transparent !important; }
+  .flow-hold { font-size: 1rem; font-weight: 500; color: var(--ink); justify-self: start; }
+  .flow-hold input:focus-visible { outline: 3px solid var(--signal); outline-offset: 2px; }
+  .sg-tok rect, .sg-tok path { stroke: var(--on-signal); }
+  .stg-qc .sg-tok.ring rect { stroke: var(--ink); } .stg-qc.st-0 .sg-tok, .stg-qc.st-4 .sg-tok { opacity: 0; }
+  @media (max-width: 40rem) { .flow-stage { overflow: hidden; } .stg { min-width: 0; } }
+  .lk-log ol { color-scheme: dark; scrollbar-width: thin; scrollbar-color: #56616a transparent; }
+  html[data-p] .lk-log .err .msg { color: #ff9d91; }
+  /* one order everywhere: words and buttons, then the picture, then the log. The picture never outgrows the window, so a click and its result are seen together */
+  .flow-body { display: contents; }
+  .flow-body .loan-log { margin-top: 0; }
+  @media (min-width: 48rem) {
+    .flow { grid-template-columns: minmax(0, 1fr) auto; grid-template-rows: auto 1fr; column-gap: 2rem; row-gap: 0.9rem; }
+    .flow-cap { grid-column: 1; grid-row: 1 / 3; min-height: 9.6rem; }
+    .flow-ctl { grid-column: 2; grid-row: 1; flex-wrap: nowrap; padding-top: 1.35rem; }
+    .flow-hold { grid-column: 2; grid-row: 2; align-self: start; }
+    .flow-stage { grid-column: 1 / -1; grid-row: 3; } .flow-note { grid-column: 1 / -1; grid-row: 4; }
+    .flow-body .loan-log { grid-column: 1 / -1; grid-row: 5; } .flow .loan-log ol { height: 8.6rem; }
+    .flow-stage .stg.wd { max-height: max(28rem, calc(100vh - 17.5rem)); }
+  }
+  @media (min-width: 72rem) { .flow-cap { min-height: 7.9rem; } }
+  /* phones: the words stay under the header and the buttons above the tab bar while the picture moves between them */
+  @media (max-width: 47.99rem) {
+    .flow { gap: 0.8rem; }
+    .flow-cap { order: -1; display: grid; align-content: start; min-height: 7.6rem; margin-inline: -0.4rem; padding: 0.5rem 0.4rem 0.6rem; background: var(--paper); }
+    .flow-cap b { font-size: 1.1875rem !important; margin-top: 0; } .flow-cap p { margin-top: 0.15rem; font-size: 1rem !important; line-height: 1.45; } .flow-n { font-size: 0.875rem !important; }
+    .flow-ctl { position: sticky; bottom: calc(3.6rem + env(safe-area-inset-bottom, 0px)); z-index: 5; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.5rem; margin-inline: -0.4rem; padding: 0.6rem 0.4rem; background: var(--paper); border-top: 1px solid var(--rule); }
+    .flow-ctl .btn { min-width: 0; padding: 0 0.4rem; white-space: nowrap; font-size: 0.9375rem !important; }
+    .doc .lk-log li { grid-template-columns: minmax(0, 1fr); gap: 0; padding-bottom: 0.45rem; }
+  }
+  @media (max-width: 47.99rem) and (min-height: 34rem) { .flow-cap { position: sticky; top: 4rem; z-index: 4; border-bottom: 1px solid var(--rule); } }
+  @media (prefers-reduced-motion: reduce) { .g-mv, .g-e, .g-a { transition: none; } .lit .fl-gear { animation: none; } }
+
+  /* home: the ERP picture with five systems */
+  .dg-flow.five { grid-template-columns: minmax(0, 1fr) 1.4rem minmax(0, 1.05fr) 1.4rem minmax(0, 1.05fr); }
+  .dg-flow.five .dg-st { align-self: stretch; grid-auto-rows: 1fr; }
+  .dg-flow.five .dg-n { display: flex; flex-direction: column; justify-content: center; }
+  .dg-flow.five .dg-n.on { align-self: stretch; }
+  .dg-fan { align-self: stretch; position: relative; }
+  .dg-fan::before { content: ''; position: absolute; left: 50%; top: 25%; bottom: 25%; border-left: 1.5px solid var(--frame); } .dg-fan.out::before { top: 16%; bottom: 16%; }
+  .dg-fan i { position: absolute; left: 0; right: 50%; border-top: 1.5px solid var(--frame); } .dg-fan.out i { left: 50%; right: 0; }
+  .dg-fan b { position: absolute; left: 50%; right: 0; top: 50%; border-top: 1.5px solid var(--frame); }
+  .dg-fan i:nth-of-type(1) { top: 25%; } .dg-fan i:nth-of-type(2) { bottom: 25%; } .dg-fan i:nth-of-type(3) { top: 50%; left: 0 !important; }
+  .dg-fan.out i:nth-of-type(1) { top: 16%; } .dg-fan.out i:nth-of-type(2) { bottom: 16%; }
+  .dg-then { margin-top: 1rem; color: var(--text); font-size: 0.9375rem; line-height: 1.5; }
+  @media (max-width: 34rem) { .dg-flow.five { grid-template-columns: minmax(0, 1fr); } .dg-fan { height: 1rem; } .dg-fan i { display: none; } .dg-fan::before, .dg-fan.out::before { top: 0; bottom: 0; } .dg-fan b { display: none; } .dg-flow.five .dg-st { grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); } .dg-flow.five .dg-n { padding: 0.5rem 0.55rem; } .dg-flow.five .dg-n.on { text-align: center; } }
+  .g-n .cy { fill: var(--paper); stroke: var(--frame); stroke-width: 1.25; transition: fill 0.25s; } .g-n.lit .cy { fill: var(--signal); stroke: var(--acc-text); }
+  .g-plus circle { fill: var(--ink); stroke: var(--paper); stroke-width: 1.5; } .g-plus text { font-size: 11px; font-weight: 700; fill: var(--paper); }
+  .g-bell .sg-ic g { stroke: var(--ink); }
+  .g-me rect.bg { stroke: var(--acc-text); stroke-width: 2.5; } .g-oth .ti { fill: var(--muted); font-weight: 500; } .g-l.me { fill: var(--ink); font-weight: 600; }
+
+  /* ---------- phone round ---------- */
+  #main:focus, #main:focus-visible { outline: none; } /* focus moves here on every page change; the ring drew two black lines across the page */
+  body:not([data-route='home']) #foot { margin-top: clamp(3rem, 6vw, 4.5rem); }
+  body:not([data-route='home']) .tabs a.home-t:not([aria-current]) { box-shadow: none; }
+  .crumb a.back { white-space: nowrap; }
+  .ft-pal { gap: 0.7rem; } .ft-pal .sw { width: 2rem; height: 2rem; min-height: 0; flex: none; }
+  @media (max-width: 47.99rem) { body { padding-bottom: calc(4.2rem + env(safe-area-inset-bottom, 0px)); } }
+  @media (max-width: 59.99rem) {
+    .toc:not(:has(a + a)) { display: none; }
+    .toc a, .toc a:hover, .toc a.on { padding: 0.4rem 0.95rem; box-shadow: none; font-size: 0.9375rem; font-weight: 600; } .toc a.on { border-color: var(--ink); }
+    .pbody { margin-top: 2.75rem; gap: 2.25rem; }
+  }
+  /* the career map fits the screen on phones instead of hiding its first years off the left edge */
+  @media (max-width: 47.99rem) {
+    .rm { grid-template-columns: minmax(0, 1fr); gap: 0.9rem; overflow: visible; padding: 1.1rem 1rem; }
+    .rm-tracks { height: auto; margin: 0; display: flex; gap: 1.4rem; }
+    .rm-k, .rm-k:first-child, .rm-k + .rm-k { position: static; padding: 0; display: inline-flex; align-items: center; gap: 0.5rem; }
+    .rm-k::before { content: ''; width: 1.1rem; height: 4px; border-radius: 4px; background: var(--ink); } .rm-k + .rm-k::before { background: color-mix(in srgb, var(--signal) 78%, #000); }
+    .rm-plot { min-width: 0; }
+    .rm-y { font-size: 0.75rem !important; } .rm-today i { left: auto; right: -0.6rem; transform: none; font-size: 0.75rem !important; }
+    .rm-k { white-space: nowrap; } .rm-s b.sh { left: auto; right: calc(100% + 0.45rem); top: 1.05rem; }
+  }
+  .art text.on { fill: var(--on-signal); }
+
+  /* ================= round 15: harder corners, material, one rule for photos =================
+     Panels 8px, parts inside a panel and buttons 4px. Round shapes stay only where the real thing is round. */
+  html .w-wall, html .dg, html .rm, html .pj-card, html .pd-cover, html .slip, html .sheetcv, html .flow-stage, html .pal-box { border-radius: 8px; }
+  html .loan-log, html .pn a, html .irow, html .irow .thumb { border-radius: 6px; }
+  html .btn, html .ibtn, html .crumb a.back, html .w-btns button, html .filters button, html .slip input, html .slip textarea, html .field input, html .field textarea, html .brand i, html .role-row .pm,
+  html .chips li, html .tags li, html .tags li:nth-child(n), html .toc a, html .x-skills dd p, html .doc .loan-steps li, html .dg-l li, html .dg-n, html .dg-b { border-radius: 4px; }
+  html .pd-cover .pic { border-radius: 4px !important; }
+  html .doc li { border-radius: 0 4px 4px 0; } html .doc ul.plain li, html .doc .lk-log li { border-radius: 0; }
+  @media (min-width: 60rem) { html .toc a { border-radius: 0; } }
+
+  /* tool board: pegboard holes, light from above, and a shadow under every tool */
+  .tw-hole { fill: #000; opacity: 0.3; } .tw-lip { fill: none; stroke: #fff; stroke-width: 0.8; opacity: 0.13; }
+  .tw-screw circle { fill: color-mix(in srgb, var(--wall, #1e2a33), #fff 34%); } .tw-screw path { stroke: var(--wall, #1e2a33); stroke-width: 1.6; }
+  .tl .ds { fill: #000; opacity: 0.34; } .tl .bd .ds rect, .tl .bd .ds circle, .tl .bd .ds polygon, .tl .bd .ds ellipse { fill: #000; }
+  .tl .mp:not(.nb) { fill: url(#tw-steel); } .tl .hp { fill: url(#tw-grip); }
+
+  /* any photo or logo an admin uploads: mounted on graphite, colour held back, corner marks like a drawing sheet */
+  .pd-cover .pic.im { background: var(--wall, #1e2a33) !important; }
+  .pd-cover .pic.im .pd-fill { filter: blur(26px) grayscale(1) brightness(0.6) !important; opacity: 0.28; }
+  .pd-cover .pic.im img:not(.pd-fill) { inset: 1.15rem; width: calc(100% - 2.3rem); height: calc(100% - 2.3rem); filter: saturate(0.4) brightness(0.93); transform: none !important; }
+  html.night .pd-cover .pic.im img:not(.pd-fill) { filter: saturate(0.4) brightness(0.74) !important; }
+  .pd-cover .pic::after { --c: var(--frame); content: ''; position: absolute; inset: 0.5rem; pointer-events: none;
+    background: linear-gradient(var(--c), var(--c)) 0 0 / 14px 1px, linear-gradient(var(--c), var(--c)) 0 0 / 1px 14px, linear-gradient(var(--c), var(--c)) 100% 0 / 14px 1px, linear-gradient(var(--c), var(--c)) 100% 0 / 1px 14px,
+      linear-gradient(var(--c), var(--c)) 0 100% / 14px 1px, linear-gradient(var(--c), var(--c)) 0 100% / 1px 14px, linear-gradient(var(--c), var(--c)) 100% 100% / 14px 1px, linear-gradient(var(--c), var(--c)) 100% 100% / 1px 14px; background-repeat: no-repeat; }
+  .pd-cover .pic.im::after { --c: rgba(255, 255, 255, 0.6); }
+  .irow .thumb img { filter: saturate(0.4) brightness(0.93); } html.night .irow .thumb img { filter: saturate(0.4) brightness(0.74) !important; }
+
+  /* portrait: a square plate, dimmed at night so its white background does not glow */
+  html .w-face, html .w-id .ph { border-radius: 8px; }
+  html.night .w-face { filter: brightness(0.78) saturate(0.92); box-shadow: 0 0 0 1px var(--frame) !important; }
+
+  /* projects: the figures sit at the foot of each card, on one line across the row */
+  .pj-card { padding: 1.4rem 1.4rem 0.9rem; }
+  .pj-fig { margin: auto 0 0; padding-top: 1.1rem; display: grid; grid-template-columns: 1fr 1fr; gap: 0 1rem; }
+  .pj-fig > div { display: flex; flex-direction: column-reverse; justify-content: flex-end; border-top: 1px solid var(--rule); padding-top: 0.6rem; }
+  .pj-fig dt { font: 500 0.875rem/1.35 var(--f); color: var(--muted); } .pj-fig dd { margin: 0; font: 600 1.375rem/1.25 var(--fd); color: var(--ink); }
+  .pj-card .d-link { margin-top: 0.5rem; padding-top: 0; }
+
+  /* Smart Cabinet: a drawn cabinet with six doors */
+  .loan-cab.lc { width: 100%; max-width: 14rem; aspect-ratio: auto; padding: 0; background: none; border-radius: 0; perspective: none; margin-inline: auto; }
+  @media (max-width: 43.99rem) { .loan-cab.lc { max-width: 11rem; } }
+  .lc svg { display: block; width: 100%; height: auto; }
+  @media (min-width: 44rem) { .loan { grid-template-columns: 14rem minmax(0, 1fr); gap: 2rem; } }
+  .lc-foot { fill: #59646d; } .lc-edge { fill: none; stroke: #fff; stroke-opacity: 0.35; }
+  .lc-head, .lc-cav { fill: color-mix(in srgb, var(--wall, #1e2a33), #000 28%); }
+  .lc-lcd { fill: #0c1114; } .lc-tx { font: 500 11px var(--mono); fill: var(--on-board); opacity: 0; }
+  .lc[data-st='0'] .t0, .lc[data-st='1'] .t1, .lc[data-st='2'] .t2, .lc[data-st='3'] .t3, .lc[data-st='4'] .t4 { opacity: 1; }
+  .lc-rd { fill: color-mix(in srgb, var(--wall, #1e2a33), #fff 14%); } .lc-wave { fill: none; stroke: #aeb8c0; stroke-width: 2.2; stroke-linecap: round; transition: stroke 0.25s; }
+  .lc[data-st='1'] .lc-wave, .lc[data-st='2'] .lc-wave { stroke: var(--on-board); }
+  .lc-d { fill: color-mix(in srgb, var(--wall, #1e2a33), #fff 15%); stroke: color-mix(in srgb, var(--wall, #1e2a33), #fff 36%); stroke-width: 1; }
+  .lc-gl { fill: var(--wall, #1e2a33); opacity: 0.62; } .lc-gle { fill: none; stroke: color-mix(in srgb, var(--wall, #1e2a33), #000 35%); stroke-width: 1.5; } .lc-sh { fill: #fff; opacity: 0.06; }
+  .lc-vent { stroke: color-mix(in srgb, var(--wall, #1e2a33), #000 35%); stroke-width: 1.6; stroke-linecap: round; }
+  .lc-hd { fill: #cfd6dc; } .lc-hs { fill: #000; opacity: 0.3; } .lc-no { font: 500 11px var(--mono); fill: #dfe4e8; }
+  .lc-led { fill: #7fdcaa; transition: fill 0.25s; }
+  .lc-t { fill: #cfd6dc; stroke: none; } .lc-t .ln { fill: none; stroke: #cfd6dc; stroke-linecap: round; stroke-linejoin: round; } .lc-t .ho { fill: color-mix(in srgb, var(--wall, #1e2a33), #000 28%); }
+  .lc-gone { fill: none; stroke: var(--on-board); stroke-width: 2; stroke-dasharray: 4 3; opacity: 0; }
+  .lc-door { transform-box: fill-box; transform-origin: left center; transition: transform 0.6s var(--out); }
+  .lc[data-st='3'] .d3 .lc-door { transform: skewY(-20deg) scaleX(0.24); }
+  .lc[data-st='3'] .d3 .lc-cav { fill: color-mix(in srgb, var(--wall, #1e2a33), #fff 8%); stroke: var(--on-board); stroke-width: 2; } .lc[data-st='3'] .d3 .ho { fill: color-mix(in srgb, var(--wall, #1e2a33), #fff 8%); }
+  .lc[data-st='4'] .d3 .lc-tool { opacity: 0; } .lc[data-st='4'] .d3 .lc-gone { opacity: 1; } .lc[data-st='4'] .d3 .lc-gl { opacity: 0.2; }
+  .lc[data-st='3'] .d3 .lc-led, .lc[data-st='4'] .d3 .lc-led { fill: var(--on-board); }
+  .lc-card { opacity: 0; transform: translate(34px, 10px); transition: transform 0.45s var(--out), opacity 0.25s; } .lc[data-st='1'] .lc-card { opacity: 1; transform: none; }
+  .lc-card rect { fill: var(--signal); stroke: var(--on-signal); stroke-opacity: 0.25; } .lc-card path { stroke: var(--on-signal); stroke-width: 2; }
+  @media (prefers-reduced-motion: reduce) { .lc-door, .lc-card { transition: none; } }
+
+  /* tab bar: the open page is an accent icon and label with a short mark above, not a filled block */
+  html .tabs a[aria-current='page'] { background: transparent !important; color: var(--acc-text) !important; font-weight: 700 !important; }
+  html .tabs a[aria-current='page']::before { content: ''; position: absolute; top: -1px; left: 50%; width: 2rem; height: 3px; margin-left: -1rem; background: var(--signal); }
+
+  /* colour picker: paint chips, not sweets */
+  html .ft-pal .sw { width: 2rem; height: 2rem; border-radius: 4px; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.16); }
+  html .ft-pal .sw[aria-pressed='true'] { box-shadow: 0 0 0 2px var(--paper), 0 0 0 4px var(--ink); }
+
+  /* phone hero: shorter words, and the board beside its caption so both show on the first screen */
+  @media (max-width: 40rem) {
+    .w-hero { padding-block: 1.2rem 2.25rem; } .w-hero-g { gap: 1.25rem; }
+    .w-id { margin-bottom: 0.9rem; } .w-face { width: 3.5rem !important; border-radius: 6px !important; }
+    .w-h1 { font-size: clamp(1.75rem, 1.05rem + 3.4vw, 2.15rem) !important; }
+    .w-intro .d-lead { margin-top: 0.7rem; font-size: 1.0625rem !important; line-height: 1.5 !important; } .w-intro .d-cta { margin-top: 1rem; }
+    html .w-wall { max-width: none; width: 100%; padding: 0.6rem; display: grid; grid-template-columns: minmax(0, 11.5rem) minmax(0, 1fr); gap: 0.9rem; align-items: stretch; }
+    html .w-wall figcaption { display: flex; flex-direction: column; flex-wrap: nowrap; align-items: stretch; justify-content: space-between; padding: 0.3rem 0.2rem 0.1rem 0; font-size: 0.9375rem !important; }
+    html .w-wall figcaption > span:first-child { flex: 0 1 auto; } .w-btns { display: grid; gap: 0.4rem; } html .w-btns button { padding: 0 0.4rem; }
+  }
+  html.night .lc svg { filter: brightness(0.86); }
+  .lc-tool { transition: transform 0.6s var(--out); } .lc[data-st='3'] .d3 .lc-tool { transform: translate(21px, 4px) scale(0.78); }
+  @media (prefers-reduced-motion: reduce) { .lc-tool { transition: none; } }
+
+  /* message log: as tall as its lines, up to the old height, so a run never opens on an empty black block */
+  html .loan-log ol, html .flow .loan-log ol { height: auto; min-height: 2.9rem; max-height: 11rem; }
+  @media (min-width: 48rem) { html .flow .loan-log ol { max-height: 8.6rem; } }
+  .lk-log .wait .msg { color: #a3acb5; }
+
+  /* ================= round 16: redesign. Dark opening that runs, systems drawn to count, wide pictures, one accent band to close ================= */
+  :root { --fx: 'Barlow Condensed', 'Barlow Semi Condensed', 'Barlow', Arial, sans-serif; }
+
+  /* one graphite context: everything inside takes light text and the lighter accent */
+  .dk, .hdr, #crumb, #foot { --paper: var(--wall); --paper2: color-mix(in srgb, var(--wall), #000 18%); --panel: color-mix(in srgb, var(--wall), #fff 7%); --ink: #f4f6f7; --text: #dde3e7; --muted: #a9b4bc;
+    --rule: color-mix(in srgb, var(--wall), #fff 17%); --frame: color-mix(in srgb, var(--wall), #fff 48%); --steel: color-mix(in srgb, var(--wall), #fff 10%); --steel2: color-mix(in srgb, var(--wall), #fff 17%);
+    --signal: var(--on-board); --on-signal: #14171a; --signal-hi: color-mix(in srgb, var(--on-board), #fff 32%); --acc: #f4f6f7; --on-acc: var(--wall); --acc-text: var(--on-board); color: var(--text); }
+  html .hdr { background: var(--wall) !important; border-bottom-color: var(--rule); backdrop-filter: none; }
+  html .hdr .brand span, html .hdr .nav a { color: var(--ink); }
+  html .hdr .brand i { background: var(--signal) !important; color: var(--on-signal) !important; box-shadow: none; }
+  html .hdr .nav a::after { background: var(--signal); }
+  #crumb { background: var(--wall); } #crumb .crumb { background: none; border-bottom: 0; } #crumb .crumb [aria-current] { color: var(--ink); }
+  #crumb .crumb a.back { border-color: var(--frame); }
+
+  /* display type */
+  html .hz-h, html .d-sec h2, html .d-head h2, html .d-split > header h2, html .d-end h2, html .head h1, html .pd h1, html .cvbar h1, html .wk h3 { font-family: var(--fx) !important; font-weight: 700 !important; letter-spacing: -0.005em !important; text-wrap: balance; }
+  html .d-sec h2, html .d-head h2, html .d-split > header h2 { font-size: clamp(2.25rem, 1.6rem + 2vw, 3.25rem) !important; line-height: 1.1 !important; }
+  @media (min-width: 40rem) { .cvbar h1 { white-space: nowrap; max-width: none !important; } }
+  html .head h1, html .cvbar h1 { font-size: clamp(2.75rem, 1.6rem + 4vw, 5rem) !important; line-height: 1.08 !important; }
+
+  /* ---------- hero ---------- */
+  .hz { position: relative; padding-top: 0; background: var(--wall); overflow: hidden; isolation: isolate; }
+  .hz::before { content: ''; position: absolute; inset: 0; z-index: -1; background: radial-gradient(circle at 50% 50%, rgba(0, 0, 0, 0.34) 0 2px, transparent 2.6px) 0 0 / 28px 28px; -webkit-mask-image: linear-gradient(90deg, transparent 30%, #000 75%); mask-image: linear-gradient(90deg, transparent 30%, #000 75%); }
+  .hz-g { display: grid; gap: 1.5rem; padding-top: 1.5rem; }
+  .hz .w-id { margin-bottom: 1.25rem; gap: 0.9rem; }
+  html .hz .w-face { width: 3.75rem !important; border-radius: 6px !important; box-shadow: none !important; }
+  html .hz .w-id .ph { width: 3.75rem; height: 3.75rem; }
+  .hz-h { margin: 0; color: var(--ink); font-size: clamp(2.6rem, 1.55rem + 4.35vw, 5.4rem) !important; line-height: 1.02 !important; max-width: 19ch; }
+  html:lang(vi) .hz-h { line-height: 1.12 !important; font-size: clamp(2.4rem, 1.5rem + 3.9vw, 5.1rem) !important; }
+  .hz-p { margin-top: 1.25rem; max-width: 46ch; font-size: 1.1875rem; line-height: 1.55; color: var(--text); }
+  .hz .d-cta { margin-top: 1.6rem; }
+  .hz .w-svg { width: 100%; height: 19rem; }
+  .hz .w-board, .hz .tw-screw, .hz .w-svg > rect[fill^='url'] { display: none; }
+  html .hz .tl .sp.nb, html .hz .tl .mp.nb, html.night .hz .tl .sp.nb, html.night .hz .tl .mp.nb { fill: var(--wall) !important; }
+  .hz-run { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; margin-top: 1.25rem; padding-block: 1.25rem 1.75rem; border-top: 1px solid var(--rule); }
+  .hz-cap { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.9rem; align-content: start; }
+  .hz-cap b { display: block; font: 600 1.0625rem/1.35 var(--f); color: var(--ink); } .hz-cap small { display: block; margin-top: 0.3rem; font-size: 0.875rem; line-height: 1.45; color: var(--muted); }
+  .hz .w-btns { display: flex; gap: 0.5rem; }
+  .hz-line { position: relative; --at: 0; min-height: 4.75rem; }
+  .hz-line ol { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); position: relative; }
+  .hz-line li::before { content: ''; display: block; width: 14px; height: 14px; border-radius: 50%; background: var(--wall); box-shadow: inset 0 0 0 2px var(--frame); transition: background-color 0.2s, box-shadow 0.2s; }
+  .hz-line li.on::before { background: var(--signal); box-shadow: inset 0 0 0 2px var(--signal); }
+  .hz-line::before, .hz-line::after { content: ''; position: absolute; left: 7px; top: 6px; width: 80%; height: 2px; background: var(--rule); }
+  .hz-line::after { background: var(--signal); transform: scaleX(calc(var(--at) / 4)); transform-origin: left; transition: transform 0.36s linear; }
+  .hz-pk { position: absolute; z-index: 1; left: 0; top: 0; width: 20%; height: 14px; transform: translateX(calc(var(--at) * 100%)); transition: transform 0.36s linear; pointer-events: none; }
+  .hz-pk::before { content: ''; position: absolute; left: -5px; top: -5px; width: 24px; height: 24px; border-radius: 50%; box-shadow: 0 0 0 2px var(--signal); opacity: 0.55; }
+  .hz-line.jump::after, .hz-line.jump .hz-pk { transition: none; }
+  .hz-line li b { font: 600 1rem/1.3 var(--f); color: var(--ink); } .hz-line li span { font: 500 0.875rem/1.4 var(--mono); color: var(--signal-hi); }
+  .hz-me { display: none; }
+  .hz-line li { position: relative; min-height: 4.4rem; } .hz-line li b, .hz-line li span { position: absolute; left: 0; opacity: 0; white-space: nowrap; } .hz-line li b { top: 1.75rem; } .hz-line li span { top: 3.1rem; }
+  .hz-line li.cur b, .hz-line li.cur span { opacity: 1; }
+  @media (max-width: 47.99rem) { .hz-line li:nth-child(n+4) :is(b, span) { left: auto; right: calc(100% - 14px); } }
+  @media (min-width: 48rem) {
+    .rm-k:first-child, .rm-k + .rm-k { padding-top: 1.24rem; }
+    .hz-line li { min-height: 0; } .hz-line li b { white-space: normal; }
+    .hz-g { grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr); align-items: center; gap: 2rem; padding-top: clamp(1.25rem, 3.5vh, 2.5rem); }
+    .hz .w-svg { height: clamp(24rem, calc(100vh - 19.5rem), 42rem); }
+    .hz-line { padding-top: 2.75rem; min-height: 8.25rem; } .hz-line::before, .hz-line::after { top: calc(2.75rem + 6px); } .hz-pk { top: 2.75rem; }
+    .hz-line li b, .hz-line li span { position: static; display: block; opacity: 1; padding-right: 0.75rem; } .hz-line li b { margin-top: 0.8rem; }
+    .hz-line li span { min-height: 1.3rem; margin-top: 0.15rem; opacity: 0; transition: opacity 0.2s; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .hz-line li.on span { opacity: 1; }
+    .hz-me { display: block; position: absolute; left: calc(20% - 1rem); top: 0; bottom: 0; width: calc(40% - 0.25rem); margin: 0; padding: 0.55rem 1rem; border-radius: 6px; background: color-mix(in srgb, var(--wall), #fff 8%); font: 600 0.9375rem/1.3 var(--f); color: var(--muted); }
+  }
+  @media (min-width: 68rem) { .hz-run { grid-template-columns: 21rem minmax(0, 1fr); gap: 3.5rem; } }
+  @media (prefers-reduced-motion: no-preference) {
+    .hz .tl { animation: tlHang 0.45s var(--out) backwards; animation-delay: calc(var(--k, 0) * 16ms); }
+    @keyframes tlHang { from { opacity: 0; transform: translateY(-16px); } }
+  }
+  @media (prefers-reduced-motion: reduce) { .hz-line::after, .hz-pk, .hz-line li::before, .hz-line li span { transition: none; } .hz-pk { display: none; } }
+
+  /* ---------- the systems, counted ---------- */
+  .pf { padding-block: clamp(2.5rem, 4vw, 3.75rem) 0; }
+  .pf-g { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.75rem 0; }
+  .pf-g li { padding-left: 1.25rem; border-left: 1px solid var(--rule); } .pf-g li:nth-child(odd) { padding-left: 0; border-left: 0; }
+  .pf-g a { display: flex; flex-direction: column; height: 100%; color: var(--text); text-decoration: none; }
+  .pf-g b { font: 700 clamp(2.75rem, 2rem + 2.6vw, 4.75rem)/1 var(--fx); color: var(--ink); font-variant-numeric: tabular-nums; }
+  .pf-l { margin-top: 0.5rem; font-size: 1.0625rem; line-height: 1.4; max-width: 24ch; } .pf-g small { margin-top: 0.4rem; font-size: 0.875rem; font-weight: 600; color: var(--muted); }
+  .pf-g a:hover .pf-l { text-decoration: underline; text-underline-offset: 4px; } .pf-g a:focus-visible { outline: 3px solid var(--signal); outline-offset: 6px; }
+  @media (min-width: 60rem) { .pf-g { grid-template-columns: repeat(4, minmax(0, 1fr)); } .pf-g li:nth-child(n+2) { padding-left: 2rem; border-left: 1px solid var(--rule); } }
+
+  /* ---------- selected work: words on top, the picture at full width ---------- */
+  .wk { margin-top: clamp(3.25rem, 6vw, 5.5rem); } .d-head + .wk { margin-top: clamp(1.5rem, 3vw, 2.5rem); }
+  .wk-t { display: grid; gap: 1rem 3rem; margin-bottom: 1.75rem; }
+  html .wk h3 { font-size: clamp(1.75rem, 1.3rem + 1.4vw, 2.5rem) !important; font-weight: 600 !important; line-height: 1.12 !important; color: var(--ink); max-width: 26ch; }
+  .wk-t p { max-width: 54ch; color: var(--text); font-size: 1.125rem; }
+  @media (min-width: 60rem) { .wk-t { grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); align-items: start; } .wk-t > div p { margin-top: 0.35rem; } }
+  html .dg.two, html .dg.pages { padding: 0; background: none; box-shadow: none; border-radius: 0; }
+  .dg.two { display: grid; gap: 1rem; } .dg-h { padding: clamp(1.25rem, 2.5vw, 2rem); border-radius: 8px; background: var(--panel); box-shadow: inset 0 0 0 1px var(--rule); }
+  .dg-h.mine { background: var(--wall); box-shadow: none; } html .dg-h.mine .dg-l li { background: var(--panel); display: flex; align-items: center; } .dg-h.mine .dg-l { align-self: stretch; grid-auto-rows: 1fr; } .dg-h.mine .dg-j { margin-block: 1.5rem; }
+  html .dg-h .dg-k { margin-top: 0; }
+  @media (min-width: 60rem) { .dg.two { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); } .dg-h { display: grid; align-content: space-between; gap: 1.25rem; } .dg-h .dg-l li { padding: 0.8rem 1rem; font-size: 1rem; } .dg-h .dg-b { padding: 1.25rem 1.4rem; font-size: 1.25rem; } .dg-h.mine .dg-b { padding-block: 2rem; font-size: 1.5rem; } .dg-h .dg-b small { font-size: 0.9375rem; } }
+  .pages { --pc: 2%; } html .dg-pages { max-width: none; width: calc(100% + 3px); margin-left: -3px; height: auto; aspect-ratio: 50 / 10; opacity: 1; background-color: color-mix(in srgb, var(--frame), var(--paper) 58%); background-image: linear-gradient(90deg, var(--paper) 3px, transparent 3px), linear-gradient(var(--paper) 3px, transparent 3px); background-size: 2% 10%; }
+  html .dg-now { display: block; font-size: 0; margin-left: -3px; width: calc(100% + 3px); } html .dg-now i { display: inline-block; width: calc(var(--pc) - 3px); height: auto; aspect-ratio: 1; margin-left: 3px; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--on-signal), transparent 55%); }
+  .pages .dg-k { font-size: 1.125rem !important; }
+  @media (min-width: 48rem) { .wk .dg-flow.five .dg-n.on { align-self: center; min-height: 6.5rem; } }
+  @media (min-width: 60rem) { .wk .dg-flow.five .dg-n { padding: 1rem 1.2rem; font-size: 1.125rem; } .wk .dg-flow.five .dg-n small { font-size: 0.9375rem; } .wk .dg-flow.five .dg-n.on { min-height: 8.5rem; font-size: 1.375rem; } .wk .dg-k:has(+ .dg-flow) { margin-bottom: 1.25rem; } .wk .dg { padding: 2rem; } }
+
+  .w-more { margin-top: clamp(4rem, 8vw, 6.5rem); } html .w-more h3 { font: 700 1.75rem/1.2 var(--fd) !important; }
+  @media (min-width: 60rem) { .d-sys a { grid-template-columns: minmax(0, 4fr) minmax(0, 5fr) 9rem !important; grid-template-areas: 't m s' 'w m s'; column-gap: 3rem; padding: 1.35rem 0; } .d-sys-t { grid-area: t; } .d-sys-w { grid-area: w; } .d-sys-s { grid-area: s; } .d-sys-sum { grid-area: m; margin-top: 0; } }
+
+  /* ---------- experience: who and when on the left, what on the right ---------- */
+  #s-exp .d-split { display: block; } #s-exp .d-split > header { position: static; margin-bottom: 2rem; }
+  @media (min-width: 60rem) {
+    .d-roles > li { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 8fr); column-gap: 3rem; padding: 2rem 0; border-top-color: var(--frame); }
+    .d-roles > li > * { grid-column: 2; } .d-roles .d-rh { grid-column: 1; grid-row: 1 / span 4; flex-direction: column; align-items: flex-start; align-content: flex-start; flex-wrap: nowrap; margin: 0; } .d-roles .d-when { margin: 0; }
+  }
+
+  /* ---------- tools, each with the systems that used it ---------- */
+  html .x-skills { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2rem 1.25rem; }
+  html .x-skills > div, html .x-skills > div:first-child, html .x-skills > div:last-child { display: block; padding: 0.9rem 0 0; border: 0; border-top: 2px solid var(--ink); }
+  html .x-skills dt { margin-bottom: 0.7rem; color: var(--muted); }
+  html .x-skills dd { display: grid !important; grid-template-columns: minmax(0, 1fr) !important; gap: 0.7rem !important; margin: 0; }
+  html .x-skills dd p { display: block !important; padding: 0 !important; background: none !important; box-shadow: none !important; border-radius: 0 !important; }
+  html .x-skills dd p b { display: block; font: 600 1.25rem/1.3 var(--fd) !important; color: var(--ink); }
+  html .x-skills dd p span { display: block !important; margin-top: 0.1rem; font: 400 0.875rem/1.4 var(--f) !important; color: var(--muted); }
+  #s-skills .d-split { display: block; } #s-skills .d-split > header { position: static; margin-bottom: 2rem; } #s-skills header p { display: block; }
+  html #s-off h2 { font-size: 1.75rem !important; } #s-off .d-split > header { position: static; }
+  @media (min-width: 60rem) { html .x-skills { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 3rem 2rem; } }
+
+  /* ---------- closing: dark again, like the opening ---------- */
+  .d-end.sg { margin-top: clamp(4.5rem, 9vw, 7rem); padding-block: clamp(3.5rem, 7vw, 5.5rem); background: var(--wall); border: 0; }
+  .sg-g { display: grid; gap: 2.5rem 4rem; }
+  html .d-end.sg h2 { font-size: clamp(3rem, 1.4rem + 5.6vw, 6.25rem) !important; line-height: 1 !important; max-width: 9ch; } html:lang(vi) .d-end.sg h2 { line-height: 1.12 !important; }
+  .sg p { max-width: 40ch; }
+  .sg-slip { margin: 0; border-top: 5px solid var(--signal); align-self: center; background: #fbfbf9; color: #1d2226; border-radius: 4px; box-shadow: 0 18px 40px -24px rgba(0, 0, 0, 0.55); }
+  .sg-slip > div { padding: 0.9rem 1.4rem; border-top: 1px dashed #b9bdb8; } .sg-slip dt { font-size: 0.9375rem; color: #575d63; } .sg-slip dd { margin: 0.1rem 0 0; font: 600 1.25rem/1.3 var(--fd); }
+  .sg-slip .sg-top { display: flex; justify-content: space-between; align-items: baseline; border: 0; padding-block: 1rem; } .sg-top dt { font: 700 1.5rem/1.2 var(--fd); color: #1d2226; } .sg-top dd { font: 500 0.9375rem var(--mono); }
+  @media (min-width: 60rem) { .sg-g { grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); } }
+  /* the footer closes every page on the same wall, edge to edge */
+  html #foot { background: var(--wall); border-top: 1px solid var(--rule); box-shadow: 0 0 0 100vmax var(--wall); clip-path: inset(0 -100vmax -100vmax); }
+
+  /* ---------- project page ---------- */
+  .pb { background: var(--wall); padding-bottom: clamp(2rem, 4vw, 3rem); } html .pb .pd { padding-top: clamp(1.25rem, 3vw, 2.5rem); }
+  html .pb .pd h1 { font-size: clamp(2.5rem, 1.6rem + 3.6vw, 4.9rem) !important; line-height: 1.06 !important; color: var(--ink); margin: 0.6rem 0 1.1rem; } html:lang(vi) .pb .pd h1 { line-height: 1.12 !important; }
+  .pb .lead { color: var(--text) !important; } .pb-go { margin-top: 1.6rem; }
+  html .pb .pd-cover { width: 100%; max-width: 30rem; } @media (min-width: 60rem) { html .pb .pd-cover { max-width: 24rem; } } html .pb .pd-cover, html .pb .pd-cover .pic { background: var(--panel); }
+  .pb-m { margin: clamp(2rem, 4vw, 3rem) 0 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.5rem 1.25rem; }
+  .pb-m > div { display: flex; flex-direction: column-reverse; justify-content: flex-end; border-top: 1px solid var(--frame); padding-top: 0.8rem; }
+  .pb-m dd { margin: 0; display: flex; align-items: flex-end; min-height: 3.5rem; font: 700 clamp(2.5rem, 1.8rem + 2vw, 3.75rem)/1 var(--fx); color: var(--ink); } .pb-m dd.s { font-size: clamp(1.5rem, 1.2rem + 0.9vw, 2rem); line-height: 1.15; } .pb-m dt { margin-top: 0.4rem; font-size: 0.9375rem; color: var(--muted); }
+  .pb .chips { margin-bottom: 0; }
+  /* the picture stands on its own: place and dates are already in the text next to it */
+  .pb .pd-cover figcaption { display: none; } html .pd-cover .pic::after { content: none; } .pd-cover .pic.im img:not(.pd-fill) { inset: 0.75rem; width: calc(100% - 1.5rem); height: calc(100% - 1.5rem); }
+  .pb .pd-cover:not(:has(.im)) { padding: 0; box-shadow: none; } html .pb .pd-cover:not(:has(.im)), html .pb .pd-cover:not(:has(.im)) .pic { background: none !important; aspect-ratio: auto; } .pd-cover .art-f { position: static; display: block; height: auto; }
+  @media (min-width: 60rem) { html .pb .pd { grid-template-columns: minmax(0, 8fr) minmax(0, 4fr); align-items: center; gap: 4rem; } html .pb .pd-cover { justify-self: end; } .pb-m { grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr)); gap: 2rem; } }
+
+  /* rules instead of accent bars; a decision reads as name, then reason */
+  html .slip header { box-shadow: inset 0 -1px 0 var(--rule); }
+  html .doc h2::before, html .sheetcv h2::before { display: none; } html .sheetcv h2 { padding-left: 0; }
+  html .doc h2, html .sheetcv h2 { font: 700 clamp(1.75rem, 1.4rem + 1.2vw, 2.4rem)/1.15 var(--fd) !important; }
+  html .doc ul.dc { max-width: none; gap: 0; border-bottom: 1px solid var(--rule); }
+  html .doc ul.dc li { padding: 1.25rem 0; border: 0; border-top: 1px solid var(--rule); border-radius: 0; background: none; display: grid; gap: 0.4rem 2.5rem; } html .doc ul.dc li b { margin: 0; color: var(--ink); }
+  @media (min-width: 64rem) { html .doc ul.dc li { grid-template-columns: minmax(0, 4fr) minmax(0, 7fr); } }
+  @media (min-width: 60rem) { .toc:not(:has(a + a)) { display: none; } .pbody:not(:has(.toc a + a)) { grid-template-columns: minmax(0, 1fr); } }
+  .role-row .when b { white-space: nowrap; }
+  html .pb .pd h1.lg { font-size: clamp(2.25rem, 1.5rem + 2.6vw, 3.75rem) !important; }
+  .irow .thumb:has(.art-f) { background: var(--wall); } .irow .thumb .art-f { position: absolute; inset: 10%; width: 80%; height: 80%; }
+  html .doc ul.plain li::before { background: var(--frame); }
+
+  /* ---------- projects page ---------- */
+  html .pj-card { padding: 0; gap: 0; overflow: hidden; } .pj-in { display: flex; flex-direction: column; gap: 0.55rem; flex: 1; padding: 1.4rem 1.4rem 0.9rem; }
+  .pj-pic { --signal: var(--on-board); display: flex; align-items: center; justify-content: center; height: 13rem; padding: 1.25rem; background: var(--wall); }
+  .pj-pic.pj-cab { gap: 4%; padding-inline: 6%; } .pj-pic.pj-cab .lc { flex: 1 1 0; max-width: 9.5rem; }
+  .pj-svg { width: 100%; height: 100%; } .pj-svg rect { fill: color-mix(in srgb, var(--wall), #fff 11%); stroke: color-mix(in srgb, var(--wall), #fff 30%); } .pj-svg circle, .pj-svg path { fill: color-mix(in srgb, var(--wall), #fff 34%); } .pj-svg text { fill: #e8ecef; font: 600 13px var(--f); }
+  .pj-svg .ln { fill: none; stroke: color-mix(in srgb, var(--wall), #fff 45%); stroke-width: 2; } .pj-svg .hot rect { fill: var(--on-board); stroke: none; } .pj-svg .hot text, .pj-svg .hot circle, .pj-svg .hot path { fill: #14171a; }
+  @media (min-width: 56rem) { html .pj-feat { grid-template-columns: repeat(2, minmax(0, 1fr)); } .pj-card:first-child { grid-column: 1 / -1; flex-direction: row-reverse; } .pj-card:first-child .pj-pic { flex: 0 0 60%; height: 21rem; } .pj-card:first-child .pj-in { padding: 2rem; } html .pj-card:first-child h2 { font-size: 2.25rem !important; line-height: 1.12 !important; } }
+
+  html .ct-g { margin-top: 0; } .ct-g .head { padding-bottom: 0; }
+  /* ---------- contact: the form starts beside the title ---------- */
+  @media (min-width: 60rem) {
+    html .ct-g { grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); grid-template-rows: auto 1fr; gap: 2.5rem 4rem; padding-top: 3rem; }
+    .ct-g .head { padding-top: 0; } .ct-g .ct-side { grid-column: 1; grid-row: 2; } .ct-g .slip, .ct-g #done { grid-column: 2; grid-row: 1 / span 2; align-self: start; max-width: none; }
+  }
+
+  /* ---------- phone: fewer screens ---------- */
+  @media (max-width: 47.99rem) {
+    .d-sys-sum { display: none; } .d-sys a { padding: 0.9rem 0; grid-template-columns: minmax(0, 1fr) auto; } .d-sys-t { grid-column: 1; } .d-sys-w { grid-column: 1; } .d-sys-s { grid-column: 2; grid-row: 1 / span 2; text-align: right; }
+    .d-roles > li > ul, .d-roles > li > details { display: none; } .d-roles > li > p { margin-top: 0.4rem; }
+    html .x-skills { grid-template-columns: minmax(0, 1fr); gap: 0; } html .x-skills > div, html .x-skills > div:first-child, html .x-skills > div:last-child { display: grid; grid-template-columns: 7.25rem minmax(0, 1fr); gap: 0.75rem; padding: 0.7rem 0; border-top: 1px solid var(--rule); }
+    html .x-skills dt { margin: 0; font-size: 0.875rem !important; line-height: 1.4 !important; } html .x-skills dd { display: flex !important; flex-wrap: wrap; gap: 0.1rem 0.9rem !important; } html .x-skills dd p b { font-size: 1.0625rem !important; } html .x-skills dd p span, #s-skills header p { display: none !important; }
+    .wk { margin-top: 3.25rem; } .wk-t { margin-bottom: 1.25rem; } .w-more { margin-top: 3.25rem; }
+    html .dg-pages { width: calc(100% + 2px); margin-left: -2px; background-image: linear-gradient(90deg, var(--paper) 2px, transparent 2px), linear-gradient(var(--paper) 2px, transparent 2px); } html .dg-now { margin-left: -2px; } html .dg-now i { width: calc(var(--pc) - 2px); margin-left: 2px; }
+    .d-rh h3 { flex: 0 0 100%; }
+    .d-end.sg { margin-top: 3.5rem; } .sg-slip { display: none; }
+    .pj-pic { height: 11rem; } .d-end.sg { padding-bottom: 3rem; }
+  }
+  /* ================= round 17: a stopped system looks stopped; phone opening; small fixes ================= */
+  /* simulations: what is out of order is red, dashed and says so; the part that holds the work stays lit */
+  .g-n.bad rect.bg, .g-n.lit.bad rect.bg { fill: var(--paper); stroke: var(--bad); stroke-width: 2; stroke-dasharray: 6 4; }
+  .g-n.bad .cy, .g-n.lit.bad .cy { fill: var(--paper); stroke: var(--bad); stroke-width: 2; stroke-dasharray: 6 4; }
+  .g-n.bad .ti, .g-n.lit.bad .ti { fill: var(--ink); } .g-n.bad .su, .g-n.lit.bad .su { fill: var(--bad); font-weight: 600; } .g-n.bad .sg-ic g, .g-n.lit.bad .sg-ic g { stroke: var(--bad); }
+  .g-e.bad, .g-e.lit.bad { stroke: var(--bad); stroke-width: 2.5; stroke-dasharray: 6 5; } .g-a.bad, .g-a.lit.bad { fill: var(--bad); opacity: 1; }
+  .wx, .ws.no, .su.no { display: none; } .stuck .wx, .stuck .ws.no, .stuck .su.no { display: inline; } .stuck .ws.yes, .stuck .su.yes, .stuck .wd1.yes { display: none; }
+  .g-w .wx circle { fill: var(--bad); } .g-w .wx path { fill: none; stroke: var(--paper); stroke-width: 2.2; stroke-linecap: round; } .g-w .ws.no { fill: var(--bad); font-weight: 600; }
+  .flow.held .flow-n { color: var(--bad) !important; font-weight: 600 !important; }
+  /* words in the drawings never fall under 12px on screen: --gs grows where the drawing is shown smaller */
+  .stg.wd { --gs: 14px; } .wd .g-n .su, .wd .g-l, .wd .rc-s, .wd .fl-t, .wd .db-x text, .wd .g-w .ws, .wd .g-plus text { font-size: var(--gs); } .wd .rc-n { font-size: 15px; }
+  .nr .g-n .su, .nr .g-l, .nr .rc-s, .nr .fl-t, .nr .sg-t.sm, .nr .g-plus text { font-size: 13px; } .nr .g-n .ti { font-size: 14.5px; } .sg-badge text, .sg-bot text { font-size: 13px; }
+  /* which drawing, by the width it really gets: the camera one needs more room than the ERP and Curricula ones */
+  @container (max-width: 62rem) { .flow:is([data-id^='factory'], [data-id^='curricula']) .stg.wd { --gs: 16px; } }
+  @container (max-width: 53rem) { .flow[data-id^='nvr'] .stg.wd { display: none; } .flow[data-id^='nvr'] .stg.nr { display: block; margin-inline: auto; } }
+  @container (max-width: 43.9rem) { .stg.g.wd { display: none; } .stg.g.nr { display: block; margin-inline: auto; } }
+  @media (max-height: 50rem) { .flow[data-id^='factory'] .stg.wd { --gs: 16px; } }
+  /* a 1366x768 laptop leaves about 650px for the page: words, buttons and drawing still fit in it */
+  @media (min-width: 48rem) { .flow-stage .stg.wd { max-height: max(25.5rem, calc(100vh - 17.5rem)); } }
+  /* on tablets the tall drawing grows with the screen, but the words above it and the drawing still fit together */
+  .flow .stg.nr { max-width: max(27rem, min(36rem, calc((100vh - 16.5rem) * 0.676))); }
+  @media (max-width: 51.99rem) { .flow-stage { padding: 0.25rem; } }
+  .hdr kbd { font-size: 0.75rem; } .doc .btn { max-width: 100%; } @media (max-width: 24.99rem) { .doc p > .btn { white-space: normal; overflow-wrap: anywhere; } }
+
+  /* small laptops: the contents list becomes a row of buttons, so the drawing keeps the full width and its wide version */
+  @media (min-width: 60rem) and (max-width: 76.99rem) {
+    .pbody { grid-template-columns: minmax(0, 1fr); gap: 2.25rem; margin-top: 2.75rem; }
+    .toc { position: static; display: flex; flex-wrap: wrap; gap: 0.5rem; border: 0; }
+    html .toc a, html .toc a:hover, html .toc a.on { padding: 0.4rem 0.95rem; border: 1px solid var(--rule); border-radius: 4px; box-shadow: none; font-size: 0.9375rem; font-weight: 600; } html .toc a.on { border-color: var(--ink); }
+  }
+
+  /* the portrait sits on a dark opening in both themes */
+  html .hz .w-face { filter: brightness(0.78) saturate(0.92); }
+
+  /* home, two sources: each box keeps its own height, on the line that leaves it */
+  @media (min-width: 34.01rem) { .dg-flow.five .dg-st:first-child .dg-n { align-self: center; } }
+  /* night: the "before" block is one step lighter than the block of the finished system */
+  html.night .dg-h:not(.mine) { background: color-mix(in srgb, var(--panel), #fff 7%); }
+  /* the years before mid-2025 are drawn shorter: the bar says so with a break */
+  .rm-br { position: absolute; z-index: 1; top: calc(3.15rem - 6px); width: 9px; height: 16px; margin-left: -5px; background: var(--panel); border-inline: 2px solid var(--ink); transform: skewX(-18deg); }
+
+  /* projects list: real pictures sit on the same graphite as the drawings */
+  .irow .thumb { background: var(--wall); } html .irow .thumb img { inset: 0.6rem; width: calc(100% - 1.2rem); height: calc(100% - 1.2rem); object-fit: contain; }
+
+  /* contact: no empty space kept for errors, the counter sits right under the box */
+  .field .err { min-height: 0; } .field .err:empty { margin-top: -0.4rem; }
+  .field:has(#cnt) { grid-template-columns: minmax(0, 1fr) auto; } .field:has(#cnt) > :is(label, textarea) { grid-column: 1 / -1; } .field:has(#cnt) .err { margin-top: 0; } #cnt { font-size: 0.875rem !important; line-height: 1.4; }
+
+  /* phone: words, then the tools beside what they do, all above the tab bar; the frame shows which stops are the owner's */
+  @media (max-width: 47.99rem) {
+    .hz-g { gap: 0; padding-top: 1rem; } .hz .w-id { margin-bottom: 0.85rem; } html .hz .w-face, html .hz .w-id .ph { width: 3.25rem !important; height: 3.25rem; }
+    .hz-h { font-size: clamp(2.3rem, 1.5rem + 3.5vw, 3.2rem) !important; } html:lang(vi) .hz-h { font-size: clamp(2.1rem, 1.35rem + 3.3vw, 3rem) !important; }
+    .hz-p { margin-top: 0.8rem; font-size: 1.0625rem; line-height: 1.5; } .hz .d-cta { margin-top: 1.1rem; }
+    .hz { display: grid; grid-template-columns: minmax(0, 9.5rem) minmax(0, 1fr); column-gap: 1.1rem; padding-inline: 1.25rem; } .hz > .wrap { display: contents; }
+    .hz-t { grid-column: 1 / -1; padding-top: 1rem; }
+    .hz-b, .hz-cap { margin-top: 1.1rem; padding-top: 1.1rem; border-top: 1px solid var(--rule); } .hz-b { grid-column: 1; } .hz .w-svg { height: 10.8rem; }
+    .hz-cap { grid-column: 2; align-content: space-between; }
+    .hz-line { grid-column: 1 / -1; margin: 1.1rem 0 1.25rem; padding-top: 1.85rem; }
+    .hz-line::before, .hz-line::after { top: calc(1.85rem + 6px); } .hz-pk { top: 1.85rem; }
+    .hz-me { display: block; position: absolute; left: calc(20% - 0.55rem); top: 0; width: calc(40% - 0.15rem); height: 3.25rem; margin: 0; padding: 0.35rem 0.55rem; border-radius: 5px; background: color-mix(in srgb, var(--wall), #fff 9%); font: 600 0.875rem/1.2 var(--f); color: var(--muted); white-space: nowrap; }
+    /* 500 pages on a phone: 25 across, so one page is big enough to see */
+    .pages { --pc: 4%; } html .dg-pages { aspect-ratio: 25 / 20; background-size: 4% 5%; }
+  }
+  @media (max-width: 23.99rem) { .hz .d-cta { gap: 0.75rem; } .hz .d-cta .btn { padding-inline: 0.85rem; } html .hz .w-btns button { padding-inline: 0.45rem; font-size: 0.875rem; }
+    .hz { grid-template-columns: minmax(0, 8.25rem) minmax(0, 1fr); column-gap: 0.9rem; } .hz .w-svg { height: 9.4rem; } }
+  @media print { .pb, .hz { background: none; } }
 </style>
 </head>
 <body data-route="home">
@@ -1505,9 +1996,9 @@
   { id: 'smart-cabinet', kind: 'cabinet', img: M + '01a26d9a-cdb5-76a0-8a37-e3417d37e5aa.webp', title: 'Smart Cabinet: an IoT smart locker system', place: 'Noi Bai International Airport',
     summary: 'An IoT smart locker system that manages asset lending and access control through RFID cabinets, connected to a mobile app and devices in real time. Live in production at Noi Bai International Airport.',
     metrics: [['Cabinets in operation', '4'], ['Version 1 in production', '10/2025'], ['Version 2 released', '03/2026'], ['Team size', '2']], tags: ['C#', 'MQTT', 'IoT', 'RFID', 'CI/CD'],
-    problem: 'The customer Etek needed a system for asset lending and access control through RFID cabinets, where an Android app, a web server and the cabinet hardware talk to each other in real time. I built it as a freelance project in a team of two.',
-    decisions: [['MQTT for all real-time messages', 'Between the app, the web server and the cabinets.'], ['A custom MQTT broker instead of Mosquitto', 'Written by us, for two-way, real-time communication with the cabinet hardware. Our back end is the main server of the system; with Mosquitto it would have become a client behind a third-party broker. Owning the broker let us shape it around the business rules, depend less on third-party software and keep full control of the real-time layer.'], ['CI/CD and infrastructure owned end to end', 'To keep production stable and easy to maintain.']],
-    did: ['Designed and built the back-end services: cabinet operations, user authentication, transaction tracking and device status monitoring.', 'Integrated MQTT and built the custom broker between the Android app, the web server and the cabinet hardware.', 'Led the production deployment.'],
+    problem: 'The customer Etek needed a system for asset lending and access control through RFID cabinets, where an Android app, a web server and the cabinet hardware talk to each other in real time. It was a freelance project for two people: I built the whole back end on my own, and my teammate made the UI.',
+    decisions: [['MQTT for all real-time messages', 'Between the app, the web server and the cabinets.'], ['A custom MQTT broker instead of Mosquitto', 'I wrote it myself, for two-way, real-time communication with the cabinet hardware. My back end is the main server of the system; with Mosquitto it would have become a client behind a third-party broker. Owning the broker let me shape it around the business rules, depend less on third-party software and keep full control of the real-time layer.'], ['CI/CD and infrastructure owned end to end', 'To keep production stable and easy to maintain.']],
+    did: ['Designed and built the whole back end on my own: cabinet operations, user authentication, transaction tracking and device status monitoring.', 'Integrated MQTT and wrote the custom broker server. It connects the Android app, the web server and the cabinet hardware.', 'Led the production deployment.'],
     results: ['Version 1 live in production at Noi Bai International Airport since October 2025.', 'Version 2 released in March 2026, expanding features and operational coverage.', 'Scale: 4 cabinets with about 30 tools each, and 10 RFID access cards.'] },
   { id: 'nhg-learning-management-cluster', kind: 'nhg', title: 'Learning management system for National Healthcare Group (Singapore)', place: 'AvePoint',
     summary: 'A learning management system for the medical staff of National Healthcare Group, with third-party integrations and migration of legacy training data. Built at AvePoint Vietnam, Feb 2025 – Feb 2026.',
@@ -1523,7 +2014,7 @@
 const FEATURED = ['smart-cabinet', 'nvr-camera-alert-platform', 'curricula-corporate-learning'];
 const EXP = [
   { when: '04/2026 – Present', kind: 'On duty', role: 'Middle Software Developer', org: 'NTQ Solution JSC', live: true, d: 'Software development across several company projects: e-commerce for European customers, internal company systems, and a real estate platform built from scratch.', b: ['Worked on a real estate platform built from scratch: a mobile app backed by a .NET API, with Stripe, Google, Apple and Singpass integrations.', 'Developed an e-commerce website for customers in Europe.', 'Built internal company systems with Odoo, Python and Java.'] },
-  { when: 'Part-time, alongside full-time roles', kind: 'On duty', role: 'Software Engineer (end-to-end delivery)', org: 'Freelance', live: true, d: 'I own each project end to end and take on every role it needs: meeting customers, gathering requirements, planning, back-end development, DevOps and customer support.', b: ['Smart Cabinet: co-developed asset lending and RFID access control in a team of two; version 1 live at Noi Bai International Airport in October 2025, version 2 in March 2026.', 'Factory order integration server linking ERP, MES and WMS for Etek and EIU (Becamex Bình Dương), team of three.', 'NVR camera and alert platform with realtime alerts and zone reports for Etek and EIU, team of three.', 'PC quality check platform with an Open API for QC agents, team of two.', 'All three systems went live on customer sites and passed customer acceptance in December 2026.'] },
+  { when: 'Part-time, alongside full-time roles', kind: 'On duty', role: 'Software Engineer (end-to-end delivery)', org: 'Freelance', live: true, d: 'I own each project end to end and take on every role it needs: meeting customers, gathering requirements, planning, back-end development, DevOps and customer support.', b: ['Smart Cabinet: built the whole back end for asset lending and RFID access control on my own, MQTT broker server included, while a teammate made the UI; version 1 live at Noi Bai International Airport in October 2025, version 2 in March 2026.', 'Factory order integration server linking ERP, MES and WMS for Etek and EIU (Becamex Bình Dương), team of three.', 'NVR camera and alert platform with realtime alerts and zone reports for Etek and EIU, team of three.', 'PC quality check platform with an Open API for QC agents, team of two.', 'All three systems went live on customer sites and passed customer acceptance in December 2026.'] },
   { when: '08/2022 – 03/2026', kind: '', role: 'Software Developer', org: 'AvePoint', d: 'Back-end development of learning management systems (LMS) and corporate learning platforms on a microservices architecture.', b: ['Delivered back-end features for about five LMS projects, each serving over 20,000 students.', 'Designed and operated a production-grade microservice platform serving 3,000+ concurrent users and 10+ tenants.', 'Implemented cloud-native storage, caching, messaging and database solutions (Azure Storage, Redis, RabbitMQ, PostgreSQL) for reliability and fault-tolerant asynchronous processing.', 'Automated CI/CD pipelines (GitLab CI), reducing release time by about 60%.'] }
 ];
 const SKILLS = [['Programming languages', ['C#', 'SQL', 'JavaScript', 'TypeScript']], ['Frameworks', ['ASP.NET Core', 'React']], ['ORM', ['Entity Framework Core']], ['Architecture', ['Microservices', 'CQRS', 'Clean Architecture']], ['Messaging & service communication', ['RabbitMQ', 'MQTT', 'gRPC', 'REST']], ['Data', ['PostgreSQL', 'Redis']], ['DevOps & cloud', ['Docker', 'Kubernetes', 'GitLab CI', 'Azure Storage', 'Azure Key Vault']], ['Spoken languages', ['English (good working proficiency)']]];
@@ -1539,11 +2030,11 @@
   en: { home: 'Home', projects: 'Projects', cv: 'CV', contact: 'Contact', role: 'Back-end Developer (.NET / C#)', tap: 'Tap to open', tapSub: 'Experience first', dl: 'Download CV (PDF)', contactMe: 'Contact me',
     lead: '<strong>4+ years</strong> building .NET back ends in production: a microservice platform for 3,000+ concurrent users, AI camera surveillance across 32 cameras, and a smart locker system live at Noi Bai International Airport.',
     exp: 'Experience', expP: 'Who ran which system, and when.', work: 'Selected work', workP: 'Every system here is real. Open the datasheet.', skills: 'Tools', skillsP: 'What I reach for every day. Please return after use.', read: 'Readings from real systems', prod: 'This site is a production system', all: 'All projects', open: 'Read the datasheet',
-    borrow: 'Borrow an', borrow2: 'engineer.', borrowP: 'Lending period: negotiable. Return condition: better documented than I found it.', slip: 'Fill in a slip', back: 'Back to Home', nextDoor: 'Next door', runningH: 'Running in production today', cabLabel: 'Locker cabinet: each door opens one piece of proof', tapAll: 'open every door', illus: 'Illustration · topics and card IDs are examples', lockAll: 'Lock all doors', clearLog: 'Clear log', conHint: 'Open a door, or tap the card, to watch the messages.', nvrH: 'Follow one camera event', nvrP: 'NVR platform for EIU, Becamex Bình Dương. Step through what happens between a face on camera and the alert on screen.', nvrLink: 'Follow an event', pipeH: 'From camera to alert, in seven steps', pBack: 'Back', pNext: 'Next step', pAgain: 'Send another event', pStep: 'Step', dbDown: 'The database is down', queued: 'queued', pStuck: 'Database down', pBackOn: 'Database back', pQueued: 'The processor cannot save, so the message stays in RabbitMQ. {n} waiting, none lost. Switch the database back on.', pDrained: 'Database back. The processor works through the {n} queued, saves each once thanks to the idempotency key, and creates the alerts.', repH: 'Why wide reports got fast', repRange: 'Report range', repBefore: 'Before: page through the recorder', repAfter: 'After: database, plus a live tail', repNote: 'Illustration built on the case study: a wide report meant about 16,000 records in pages of 32, roughly 500 pages, and took several minutes. Here a wide range is taken as 30 days, and the last sync as an hour ago.', daysU: 'days', pagesU: 'recorder pages', queryU: 'database query', pageU: 'recorder page', kLabel: 'Smart cabinet: type a door number, or tap the visitor pass on the reader', kKeys: 'Keypad: type a door number', kIdle1: 'DOOR __', kIdle2: 'Type 02 to 09', kOkHint: 'PRESS OK', kDoor: 'DOOR', kOpen: 'OPEN', kAlready: 'ALREADY OPEN', kNo: 'NO DOOR', kTry: 'TRY 02-09', kMe1: 'DOOR 01 · THAT IS ME', kMe2: 'ALWAYS ON DUTY', kPass1: 'PASS 0001 OK', kPass2: 'UNLOCKING {n} DOORS', kLocked: 'ALL DOORS LOCKED', kTapPad: 'Tap pass here', kPass: 'Visitor pass', kPassSub: 'Pass 0001 · every door', kPassAria: 'Visitor pass: tap it on the reader to open every door', kHint: 'Type a door number on the keypad or your keyboard, then OK. Or drag the visitor pass onto the reader.', kSound: 'Sound', kClear: 'Clear', cvP: 'one page, in English or Vietnamese', cvLink: 'Open the CV', dLead: 'Back-end engineer working in .NET and C#. I build systems that run in real places: smart lockers at Noi Bai Airport, a 32-camera AI platform, and learning platforms used by thousands of people.', dTop: 'Departures', dSys: 'Systems', dSysP: 'Seven systems I built, newest first. Each one opens its case study.', dTopSub: 'Systems I built that are running', dPick: 'Point at a row to read about it. Click to open the case study.', dSum: { 'portfolio-platform': 'This site: a .NET 10 API, a Next.js site and a React admin on one VPS, with no open ports.', 'factory-order-integration-server': 'Takes orders from the customer ERP and drives them through manufacturing and warehouse systems. Team of 3.', 'nvr-camera-alert-platform': '32 cameras with realtime alerts. Wide reports went from about 500 recorder pages to one database query.', 'pc-quality-check-platform': '5,070 computers report their QC checks through an Open API, with history and Excel export.', 'smart-cabinet': 'RFID tool cabinets at Noi Bai Airport, talking to an Android app over our own MQTT broker since 10/2025.', 'nhg-learning-management-cluster': 'A learning system for about 40,000 medical staff in Singapore. I led the legacy data migration.', 'curricula-corporate-learning': 'A multi-tenant learning platform on microservices, for clients in six countries.' }, dExp: 'Experience', dExpP: 'A full-time job and freelance systems, side by side since April 2026.', dCase: 'Follow one camera event', dTools: 'Tools', dToolsP: 'Each one with the systems I used it in.', dOff: 'Off duty', dOffList: [['plane', 'Away somewhere with friends whenever we can'], ['shuttle', 'Badminton now and then'], ['film', 'Action films, the louder the better'], ['phones', 'Lofi playlists while I code'], ['spark', 'Something new to take apart and try for real']], dEnd: 'Borrow an engineer.', dEndP: 'Lending period: negotiable. Returned better documented than I found it.', dMore: 'more', xLead: 'I build back ends that drive real hardware and serve real crowds: smart lockers at Noi Bai Airport, a 32-camera AI platform, and learning platforms for 3,000+ people at once.', xLog: 'Message log', xIllus: 'illustration, example IDs', xSys: 'Selected systems', xSysP: 'Seven systems I built, newest first. Every row opens its case study.', xRead: 'By the numbers', xReadP: 'Figures from systems in production, each with where it comes from.', xSite: 'This site', xSiteP: 'The portfolio itself runs as a small production system.', xSay: 'The portfolio is a case study too.', xSayP: 'A PDF cannot show how I design, secure and run a system. This site can, and the source is open.', xHow: 'Read how it is built', xEnd: 'Borrow an engineer.', xGo: 'Read the case study', xAll: 'See all 7 systems', xExpP: 'Since April 2026 I work two tracks at once: a full-time job, and freelance systems I deliver end to end.', xSkillsP: 'Each tool with the systems I used it in.', xOff: 'Off duty', xOffP: 'What I do when the laptop is closed.', xTags: [['plane', 'Trips with friends', 'Away somewhere with the group whenever we can'], ['shuttle', 'Badminton', 'Now and then, mostly for the fun of it'], ['film', 'Action films', 'The louder the better'], ['phones', 'Lofi', 'Chill playlists while I code'], ['spark', 'New things', 'Find something new, then try it out for real']], xMe2: ['OFF DUTY: BADMINTON', 'OFF DUTY: LOFI ON', 'OFF DUTY: NEXT TRIP?', 'OFF DUTY: ACTION FILM'], xPeople: 'I spend a lot of my week in client meetings and over lunch with the people I work with. With someone new I start a little quiet, so a short email first works best.' },
+    borrow: 'Borrow an', borrow2: 'engineer.', borrowP: 'Lending period: negotiable. Return condition: better documented than I found it.', slip: 'Fill in a slip', back: 'Back to Home', nextDoor: 'Next door', runningH: 'Running in production today', cabLabel: 'Locker cabinet: each door opens one piece of proof', tapAll: 'open every door', illus: 'Illustration · topics and card IDs are examples', lockAll: 'Lock all doors', clearLog: 'Clear log', conHint: 'Open a door, or tap the card, to watch the messages.', nvrH: 'Follow one camera event', nvrP: 'NVR platform for EIU, Becamex Bình Dương. Step through what happens between a face on camera and the alert on screen.', nvrLink: 'Follow an event', pipeH: 'From camera to alert, in seven steps', pBack: 'Back', pNext: 'Next step', pAgain: 'Send another event', pStep: 'Step', dbDown: 'The database is down', queued: 'queued', pStuck: 'Database down', pBackOn: 'Database back', pQueued: 'The processor cannot save, so the message stays in RabbitMQ. {n} waiting, none lost. Switch the database back on.', pDrained: 'Database back. The processor works through the {n} queued, saves each once thanks to the idempotency key, and creates the alerts.', repH: 'Why wide reports got fast', repRange: 'Report range', repBefore: 'Before: page through the recorder', repAfter: 'After: database, plus a live tail', repNote: 'Illustration built on the case study: a wide report meant about 16,000 records in pages of 32, roughly 500 pages, and took several minutes. Here a wide range is taken as 30 days, and the last sync as an hour ago.', daysU: 'days', pagesU: 'recorder pages', queryU: 'database query', pageU: 'recorder page', kLabel: 'Smart cabinet: type a door number, or tap the visitor pass on the reader', kKeys: 'Keypad: type a door number', kIdle1: 'DOOR __', kIdle2: 'Type 02 to 09', kOkHint: 'PRESS OK', kDoor: 'DOOR', kOpen: 'OPEN', kAlready: 'ALREADY OPEN', kNo: 'NO DOOR', kTry: 'TRY 02-09', kMe1: 'DOOR 01 · THAT IS ME', kMe2: 'ALWAYS ON DUTY', kPass1: 'PASS 0001 OK', kPass2: 'UNLOCKING {n} DOORS', kLocked: 'ALL DOORS LOCKED', kTapPad: 'Tap pass here', kPass: 'Visitor pass', kPassSub: 'Pass 0001 · every door', kPassAria: 'Visitor pass: tap it on the reader to open every door', kHint: 'Type a door number on the keypad or your keyboard, then OK. Or drag the visitor pass onto the reader.', kSound: 'Sound', kClear: 'Clear', cvP: 'one page, in English or Vietnamese', cvLink: 'Open the CV', dLead: 'Back-end engineer working in .NET and C#. I build systems that run in real places: smart lockers at Noi Bai Airport, a 32-camera AI platform, and learning platforms used by thousands of people.', dTop: 'Departures', dSys: 'Systems', dSysP: 'Seven systems I built, newest first. Each one opens its case study.', dTopSub: 'Systems I built that are running', dPick: 'Point at a row to read about it. Click to open the case study.', dSum: { 'portfolio-platform': 'This site: a .NET 10 API, a Next.js site and a React admin on one VPS, with no open ports.', 'factory-order-integration-server': 'Takes orders from the customer ERP and drives them through manufacturing and warehouse systems. Team of 3.', 'nvr-camera-alert-platform': '32 cameras with realtime alerts. Wide reports went from about 500 recorder pages to one database query.', 'pc-quality-check-platform': '5,070 computers report their QC checks through an Open API, with history and Excel export.', 'smart-cabinet': 'RFID tool cabinets at Noi Bai Airport, talking to an Android app. I built the whole back end myself, MQTT broker included. Live since 10/2025.', 'nhg-learning-management-cluster': 'A learning system for about 40,000 medical staff in Singapore. I led the legacy data migration.', 'curricula-corporate-learning': 'A multi-tenant learning platform on microservices, for clients in six countries.' }, dExp: 'Experience', dExpP: 'A full-time job and freelance systems, side by side since April 2026.', dCase: 'Follow one camera event', dTools: 'Tools', dToolsP: 'Each one with the systems I used it in.', dOff: 'Off duty', dOffList: [['plane', 'Away somewhere with friends whenever we can'], ['shuttle', 'Badminton now and then'], ['film', 'Action films, the louder the better'], ['phones', 'Lofi playlists while I code'], ['spark', 'Something new to take apart and try for real']], dEnd: 'Borrow an engineer.', dEndP: 'Lending period: negotiable. Returned better documented than I found it.', dMore: 'more', xLead: 'I build back ends that drive real hardware and serve real crowds: smart lockers at Noi Bai Airport, a 32-camera AI platform, and learning platforms for 3,000+ people at once.', xLog: 'Message log', xIllus: 'illustration, example IDs', xSys: 'Selected systems', xSysP: 'Seven systems I built, newest first. Every row opens its case study.', xRead: 'By the numbers', xReadP: 'Figures from systems in production, each with where it comes from.', xSite: 'This site', xSiteP: 'The portfolio itself runs as a small production system.', xSay: 'The portfolio is a case study too.', xSayP: 'A PDF cannot show how I design, secure and run a system. This site can, and the source is open.', xHow: 'Read how it is built', xEnd: 'Borrow an engineer.', xGo: 'Read the case study', xAll: 'See all 7 systems', xExpP: 'Since April 2026 I work two tracks at once: a full-time job, and freelance systems I deliver end to end.', xSkillsP: 'Each tool with the systems I used it in.', xOff: 'Off duty', xOffP: 'What I do when the laptop is closed.', xTags: [['plane', 'Trips with friends', 'Away somewhere with the group whenever we can'], ['shuttle', 'Badminton', 'Now and then, mostly for the fun of it'], ['film', 'Action films', 'The louder the better'], ['phones', 'Lofi', 'Chill playlists while I code'], ['spark', 'New things', 'Find something new, then try it out for real']], xMe2: ['OFF DUTY: BADMINTON', 'OFF DUTY: LOFI ON', 'OFF DUTY: NEXT TRIP?', 'OFF DUTY: ACTION FILM'], xPeople: 'I spend a lot of my week in client meetings and over lunch with the people I work with. With someone new I start a little quiet, so a short email first works best.' },
   vi: { home: 'Trang chủ', projects: 'Dự án', cv: 'CV', contact: 'Liên hệ', role: 'Lập trình viên Back-end (.NET / C#)', tap: 'Chạm để mở', tapSub: 'Xem kinh nghiệm trước', dl: 'Tải CV (PDF)', contactMe: 'Liên hệ tôi',
     lead: '<strong>Hơn 4 năm</strong> xây dựng back-end .NET chạy production: nền tảng microservices cho 3.000+ người dùng đồng thời, giám sát camera AI với 32 camera và hệ thống tủ khóa thông minh đang chạy tại Sân bay Quốc tế Nội Bài.',
     exp: 'Kinh nghiệm', expP: 'Tôi đã vận hành hệ thống nào, khi nào.', work: 'Dự án tiêu biểu', workP: 'Mọi hệ thống ở đây đều là thật. Mở bảng thông số.', skills: 'Công cụ', skillsP: 'Những thứ tôi dùng hằng ngày. Xin trả lại sau khi dùng.', read: 'Số liệu từ hệ thống thật', prod: 'Site này là một hệ thống production', all: 'Tất cả dự án', open: 'Đọc bảng thông số',
-    borrow: 'Mượn một', borrow2: 'kỹ sư.', borrowP: 'Thời hạn mượn: thỏa thuận. Tình trạng khi trả: tài liệu đầy đủ hơn lúc nhận.', slip: 'Điền phiếu mượn', back: 'Về trang chủ', nextDoor: 'Cửa tiếp theo', runningH: 'Đang chạy production hôm nay', cabLabel: 'Tủ khóa: mỗi cửa mở ra một bằng chứng', tapAll: 'mở mọi cửa', illus: 'Minh họa · topic và mã thẻ là ví dụ', lockAll: 'Khóa mọi cửa', clearLog: 'Xóa log', conHint: 'Mở một cửa, hoặc chạm thẻ, để xem các message.', nvrH: 'Theo chân một sự kiện camera', nvrP: 'Nền tảng NVR cho EIU, Becamex Bình Dương. Bấm qua từng bước, từ lúc camera thấy một khuôn mặt đến lúc cảnh báo hiện trên màn hình.', nvrLink: 'Theo chân sự kiện', pipeH: 'Từ camera đến cảnh báo, qua bảy bước', pBack: 'Lùi', pNext: 'Bước tiếp', pAgain: 'Gửi sự kiện khác', pStep: 'Bước', dbDown: 'Database đang sập', queued: 'đang chờ', pStuck: 'Database sập', pBackOn: 'Database chạy lại', pQueued: 'Processor không lưu được, nên message nằm lại trong RabbitMQ. {n} đang chờ, không mất cái nào. Bật database lại.', pDrained: 'Database đã chạy lại. Processor xử lý {n} message đang chờ, nhờ idempotency key mỗi cái chỉ lưu một lần, rồi tạo cảnh báo.', repH: 'Vì sao báo cáo dài đã nhanh', repRange: 'Khoảng thời gian báo cáo', repBefore: 'Trước: lật từng trang của đầu ghi', repAfter: 'Sau: database, cộng phần mới nhất', repNote: 'Minh họa dựa trên case study: một báo cáo dài cần khoảng 16.000 bản ghi, mỗi trang 32, tức khoảng 500 trang và mất vài phút. Ở đây khoảng dài được tính là 30 ngày, và lần đồng bộ gần nhất là một giờ trước.', daysU: 'ngày', pagesU: 'trang đầu ghi', queryU: 'truy vấn database', pageU: 'trang đầu ghi', kLabel: 'Tủ thông minh: bấm số cửa, hoặc chạm thẻ khách vào đầu đọc', kKeys: 'Bàn phím: bấm số cửa', kIdle1: 'CỬA __', kIdle2: 'Bấm 02 đến 09', kOkHint: 'BẤM OK', kDoor: 'CỬA', kOpen: 'ĐÃ MỞ', kAlready: 'ĐANG MỞ SẴN', kNo: 'KHÔNG CÓ CỬA', kTry: 'THỬ 02-09', kMe1: 'CỬA 01 · CHÍNH TÔI', kMe2: 'LUÔN TRỰC', kPass1: 'THẺ 0001 HỢP LỆ', kPass2: 'ĐANG MỞ {n} CỬA', kLocked: 'ĐÃ KHÓA MỌI CỬA', kTapPad: 'Chạm thẻ vào đây', kPass: 'Thẻ khách', kPassSub: 'Thẻ 0001 · mọi cửa', kPassAria: 'Thẻ khách: chạm vào đầu đọc để mở mọi cửa', kHint: 'Bấm số cửa trên bàn phím của tủ, hoặc bàn phím máy tính, rồi OK. Hoặc kéo thẻ khách vào đầu đọc.', kSound: 'Âm thanh', kClear: 'Xóa', cvP: 'một trang, tiếng Anh hoặc tiếng Việt', cvLink: 'Mở CV', dLead: 'Kỹ sư back-end, làm .NET và C#. Tôi xây những hệ thống chạy ở nơi thật: tủ khóa thông minh ở sân bay Nội Bài, nền tảng camera AI 32 mắt, và nền tảng học tập cho hàng nghìn người dùng.', dTop: 'Khởi hành', dSys: 'Hệ thống', dSysP: 'Bảy hệ thống tôi đã xây, mới nhất ở trên. Bấm vào để mở case study.', dTopSub: 'Các hệ thống tôi xây đang chạy', dPick: 'Rê chuột vào một dòng để đọc nhanh. Bấm để mở case study.', dSum: { 'portfolio-platform': 'Chính trang này: API .NET 10, site Next.js và trang admin React trên một VPS, không mở cổng nào.', 'factory-order-integration-server': 'Nhận đơn từ ERP của khách rồi đẩy qua hệ thống sản xuất và kho. Nhóm 3 người.', 'nvr-camera-alert-platform': '32 camera, cảnh báo tức thì. Báo cáo dài từ khoảng 500 trang đầu ghi còn một truy vấn database.', 'pc-quality-check-platform': '5.070 máy tính gửi kết quả kiểm tra QC qua Open API, có lịch sử và xuất Excel.', 'smart-cabinet': 'Tủ dụng cụ RFID ở sân bay Nội Bài, nói chuyện với app Android qua MQTT broker tự viết, chạy từ 10/2025.', 'nhg-learning-management-cluster': 'Hệ thống học tập cho khoảng 40.000 nhân viên y tế ở Singapore. Tôi dẫn phần chuyển dữ liệu cũ.', 'curricula-corporate-learning': 'Nền tảng học tập nhiều tenant trên microservices, cho khách ở sáu nước.' }, dExp: 'Kinh nghiệm', dExpP: 'Việc full-time và các hệ thống freelance, chạy song song từ tháng 4/2026.', dCase: 'Theo chân một sự kiện camera', dTools: 'Công cụ', dToolsP: 'Mỗi công cụ kèm các hệ thống tôi đã dùng nó.', dOff: 'Ngoài giờ', dOffList: [['plane', 'Rảnh là cùng bạn bè xách ba lô đi'], ['shuttle', 'Thỉnh thoảng đánh cầu lông'], ['film', 'Phim hành động, càng cháy nổ càng thích'], ['phones', 'Nhạc lofi lúc ngồi code'], ['spark', 'Thấy cái gì mới là muốn mổ ra làm thử']], dEnd: 'Mượn một kỹ sư.', dEndP: 'Thời hạn mượn: thỏa thuận. Khi trả, tài liệu đầy đủ hơn lúc nhận.', dMore: 'ý nữa', xLead: 'Tôi xây back end điều khiển phần cứng thật và phục vụ người dùng thật: tủ khóa thông minh ở sân bay Nội Bài, nền tảng camera AI 32 mắt, và nền tảng học tập cho hơn 3.000 người dùng cùng lúc.', xLog: 'Log message', xIllus: 'minh họa, mã là ví dụ', xSys: 'Hệ thống tiêu biểu', xSysP: 'Bảy hệ thống tôi đã xây, mới nhất ở trên. Bấm vào dòng nào cũng mở case study.', xRead: 'Con số', xReadP: 'Số liệu từ các hệ thống đang chạy, kèm nguồn của từng số.', xSite: 'Trang này', xSiteP: 'Chính portfolio này chạy như một hệ thống production nhỏ.', xSay: 'Portfolio cũng là một case study.', xSayP: 'File PDF không cho thấy tôi thiết kế, bảo mật và vận hành hệ thống thế nào. Trang này thì có, và mã nguồn để công khai.', xHow: 'Xem cách xây trang này', xEnd: 'Mượn một kỹ sư.', xGo: 'Đọc case study', xAll: 'Xem cả 7 hệ thống', xExpP: 'Từ tháng 4/2026 tôi chạy hai đường song song: việc full-time, và các hệ thống freelance tôi làm từ đầu đến cuối.', xSkillsP: 'Mỗi công cụ kèm các hệ thống tôi đã dùng nó.', xOff: 'Ngoài giờ', xOffP: 'Những lúc gập laptop lại.', xTags: [['plane', 'Đi chơi cùng bạn bè', 'Rảnh là cả nhóm lại xách ba lô đi'], ['shuttle', 'Cầu lông', 'Thỉnh thoảng đánh, chủ yếu cho vui'], ['film', 'Phim hành động', 'Càng cháy nổ càng thích'], ['phones', 'Lofi', 'Nhạc chill để ngồi code'], ['spark', 'Cái mới', 'Thấy cái gì mới là muốn làm thử ngay']], xMe2: ['NGOÀI GIỜ: CẦU LÔNG', 'NGOÀI GIỜ: BẬT LOFI', 'NGOÀI GIỜ: ĐI ĐÂU TIẾP?', 'NGOÀI GIỜ: PHIM HÀNH ĐỘNG'], xPeople: 'Tuần của tôi có nhiều buổi họp với khách hàng và những bữa ăn với người cùng làm. Với người mới gặp tôi hơi ít nói lúc đầu, nên nhắn một email ngắn trước là dễ nhất.' }
+    borrow: 'Mượn một', borrow2: 'kỹ sư.', borrowP: 'Thời hạn mượn: thỏa thuận. Tình trạng khi trả: tài liệu đầy đủ hơn lúc nhận.', slip: 'Điền phiếu mượn', back: 'Về trang chủ', nextDoor: 'Cửa tiếp theo', runningH: 'Đang chạy production hôm nay', cabLabel: 'Tủ khóa: mỗi cửa mở ra một bằng chứng', tapAll: 'mở mọi cửa', illus: 'Minh họa · topic và mã thẻ là ví dụ', lockAll: 'Khóa mọi cửa', clearLog: 'Xóa log', conHint: 'Mở một cửa, hoặc chạm thẻ, để xem các message.', nvrH: 'Theo chân một sự kiện camera', nvrP: 'Nền tảng NVR cho EIU, Becamex Bình Dương. Bấm qua từng bước, từ lúc camera thấy một khuôn mặt đến lúc cảnh báo hiện trên màn hình.', nvrLink: 'Theo chân sự kiện', pipeH: 'Từ camera đến cảnh báo, qua bảy bước', pBack: 'Lùi', pNext: 'Bước tiếp', pAgain: 'Gửi sự kiện khác', pStep: 'Bước', dbDown: 'Database đang sập', queued: 'đang chờ', pStuck: 'Database sập', pBackOn: 'Database chạy lại', pQueued: 'Processor không lưu được, nên message nằm lại trong RabbitMQ. {n} đang chờ, không mất cái nào. Bật database lại.', pDrained: 'Database đã chạy lại. Processor xử lý {n} message đang chờ, nhờ idempotency key mỗi cái chỉ lưu một lần, rồi tạo cảnh báo.', repH: 'Vì sao báo cáo dài đã nhanh', repRange: 'Khoảng thời gian báo cáo', repBefore: 'Trước: lật từng trang của đầu ghi', repAfter: 'Sau: database, cộng phần mới nhất', repNote: 'Minh họa dựa trên case study: một báo cáo dài cần khoảng 16.000 bản ghi, mỗi trang 32, tức khoảng 500 trang và mất vài phút. Ở đây khoảng dài được tính là 30 ngày, và lần đồng bộ gần nhất là một giờ trước.', daysU: 'ngày', pagesU: 'trang đầu ghi', queryU: 'truy vấn database', pageU: 'trang đầu ghi', kLabel: 'Tủ thông minh: bấm số cửa, hoặc chạm thẻ khách vào đầu đọc', kKeys: 'Bàn phím: bấm số cửa', kIdle1: 'CỬA __', kIdle2: 'Bấm 02 đến 09', kOkHint: 'BẤM OK', kDoor: 'CỬA', kOpen: 'ĐÃ MỞ', kAlready: 'ĐANG MỞ SẴN', kNo: 'KHÔNG CÓ CỬA', kTry: 'THỬ 02-09', kMe1: 'CỬA 01 · CHÍNH TÔI', kMe2: 'LUÔN TRỰC', kPass1: 'THẺ 0001 HỢP LỆ', kPass2: 'ĐANG MỞ {n} CỬA', kLocked: 'ĐÃ KHÓA MỌI CỬA', kTapPad: 'Chạm thẻ vào đây', kPass: 'Thẻ khách', kPassSub: 'Thẻ 0001 · mọi cửa', kPassAria: 'Thẻ khách: chạm vào đầu đọc để mở mọi cửa', kHint: 'Bấm số cửa trên bàn phím của tủ, hoặc bàn phím máy tính, rồi OK. Hoặc kéo thẻ khách vào đầu đọc.', kSound: 'Âm thanh', kClear: 'Xóa', cvP: 'một trang, tiếng Anh hoặc tiếng Việt', cvLink: 'Mở CV', dLead: 'Kỹ sư back-end, làm .NET và C#. Tôi xây những hệ thống chạy ở nơi thật: tủ khóa thông minh ở sân bay Nội Bài, nền tảng camera AI 32 mắt, và nền tảng học tập cho hàng nghìn người dùng.', dTop: 'Khởi hành', dSys: 'Hệ thống', dSysP: 'Bảy hệ thống tôi đã xây, mới nhất ở trên. Bấm vào để mở case study.', dTopSub: 'Các hệ thống tôi xây đang chạy', dPick: 'Rê chuột vào một dòng để đọc nhanh. Bấm để mở case study.', dSum: { 'portfolio-platform': 'Chính trang này: API .NET 10, site Next.js và trang admin React trên một VPS, không mở cổng nào.', 'factory-order-integration-server': 'Nhận đơn từ ERP của khách rồi đẩy qua hệ thống sản xuất và kho. Nhóm 3 người.', 'nvr-camera-alert-platform': '32 camera, cảnh báo tức thì. Báo cáo dài từ khoảng 500 trang đầu ghi còn một truy vấn database.', 'pc-quality-check-platform': '5.070 máy tính gửi kết quả kiểm tra QC qua Open API, có lịch sử và xuất Excel.', 'smart-cabinet': 'Tủ dụng cụ RFID ở sân bay Nội Bài, nói chuyện với app Android. Một mình tôi xây toàn bộ back end, gồm cả MQTT broker, chạy từ 10/2025.', 'nhg-learning-management-cluster': 'Hệ thống học tập cho khoảng 40.000 nhân viên y tế ở Singapore. Tôi dẫn phần chuyển dữ liệu cũ.', 'curricula-corporate-learning': 'Nền tảng học tập nhiều tenant trên microservices, cho khách ở sáu nước.' }, dExp: 'Kinh nghiệm', dExpP: 'Việc full-time và các hệ thống freelance, chạy song song từ tháng 4/2026.', dCase: 'Theo chân một sự kiện camera', dTools: 'Công cụ', dToolsP: 'Mỗi công cụ kèm các hệ thống tôi đã dùng nó.', dOff: 'Ngoài giờ', dOffList: [['plane', 'Rảnh là cùng bạn bè xách ba lô đi'], ['shuttle', 'Thỉnh thoảng đánh cầu lông'], ['film', 'Phim hành động, càng cháy nổ càng thích'], ['phones', 'Nhạc lofi lúc ngồi code'], ['spark', 'Thấy cái gì mới là muốn mổ ra làm thử']], dEnd: 'Mượn một kỹ sư.', dEndP: 'Thời hạn mượn: thỏa thuận. Khi trả, tài liệu đầy đủ hơn lúc nhận.', dMore: 'ý nữa', xLead: 'Tôi xây back end điều khiển phần cứng thật và phục vụ người dùng thật: tủ khóa thông minh ở sân bay Nội Bài, nền tảng camera AI 32 mắt, và nền tảng học tập cho hơn 3.000 người dùng cùng lúc.', xLog: 'Log message', xIllus: 'minh họa, mã là ví dụ', xSys: 'Hệ thống tiêu biểu', xSysP: 'Bảy hệ thống tôi đã xây, mới nhất ở trên. Bấm vào dòng nào cũng mở case study.', xRead: 'Con số', xReadP: 'Số liệu từ các hệ thống đang chạy, kèm nguồn của từng số.', xSite: 'Trang này', xSiteP: 'Chính portfolio này chạy như một hệ thống production nhỏ.', xSay: 'Portfolio cũng là một case study.', xSayP: 'File PDF không cho thấy tôi thiết kế, bảo mật và vận hành hệ thống thế nào. Trang này thì có, và mã nguồn để công khai.', xHow: 'Xem cách xây trang này', xEnd: 'Mượn một kỹ sư.', xGo: 'Đọc case study', xAll: 'Xem cả 7 hệ thống', xExpP: 'Từ tháng 4/2026 tôi chạy hai đường song song: việc full-time, và các hệ thống freelance tôi làm từ đầu đến cuối.', xSkillsP: 'Mỗi công cụ kèm các hệ thống tôi đã dùng nó.', xOff: 'Ngoài giờ', xOffP: 'Những lúc gập laptop lại.', xTags: [['plane', 'Đi chơi cùng bạn bè', 'Rảnh là cả nhóm lại xách ba lô đi'], ['shuttle', 'Cầu lông', 'Thỉnh thoảng đánh, chủ yếu cho vui'], ['film', 'Phim hành động', 'Càng cháy nổ càng thích'], ['phones', 'Lofi', 'Nhạc chill để ngồi code'], ['spark', 'Cái mới', 'Thấy cái gì mới là muốn làm thử ngay']], xMe2: ['NGOÀI GIỜ: CẦU LÔNG', 'NGOÀI GIỜ: BẬT LOFI', 'NGOÀI GIỜ: ĐI ĐÂU TIẾP?', 'NGOÀI GIỜ: PHIM HÀNH ĐỘNG'], xPeople: 'Tuần của tôi có nhiều buổi họp với khách hàng và những bữa ăn với người cùng làm. Với người mới gặp tôi hơi ít nói lúc đầu, nên nhắn một email ngắn trước là dễ nhất.' }
 };
 const t = (k) => I[lang][k];
 
@@ -1553,19 +2044,7 @@
 const ic = { home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>', grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>', file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>', mail: '<rect x="3" y="5" width="18" height="14"/><path d="M3 7l9 6 9-6"/>', cmd: '<path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 0 0 0-6z"/>', moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>', down: '<path d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14"/>', back: '<path d="M15 18l-6-6 6-6"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>' };
 const svg = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${ic[n]}</svg>`;
 const byId = (id) => P.find((p) => p.id === id);
-function art(kind) {
-  const g = {
-    factory: '<g fill="none" stroke-width="3"><rect x="30" y="70" width="70" height="44"/><rect x="125" y="28" width="70" height="44"/><rect x="125" y="112" width="70" height="44"/><rect x="225" y="70" width="70" height="44"/><path d="M100 92h25M195 50l30 42M195 134l30-42"/></g><rect class="fill" x="125" y="28" width="70" height="44"/><text x="42" y="97">ERP</text><text x="141" y="55">MES</text><text x="141" y="139">WMS</text>',
-    qc: '<g fill="none" stroke-width="3">' + Array.from({ length: 24 }, (_, i) => `<rect x="${22 + (i % 8) * 36}" y="${30 + Math.floor(i / 8) * 48}" width="26" height="20"/>`).join('') + '</g><rect class="fill" x="130" y="78" width="26" height="20"/>',
-    portfolio: '<g fill="none" stroke-width="3"><rect x="50" y="26" width="220" height="34"/><rect x="50" y="73" width="220" height="34"/><rect x="50" y="120" width="220" height="34"/></g><rect class="fill" x="50" y="73" width="70" height="34"/><text x="60" y="95">API</text>',
-    nhg: '<g fill="none" stroke-width="3"><circle cx="160" cy="90" r="56"/><path d="M160 34v112M104 90h112"/></g><rect class="fill" x="146" y="76" width="28" height="28"/>',
-    curricula: '<g fill="none" stroke-width="3"><circle cx="160" cy="90" r="60"/><ellipse cx="160" cy="90" rx="60" ry="22"/><ellipse cx="160" cy="90" rx="22" ry="60"/></g>' + [[110, 58], [222, 68], [192, 134], [118, 124], [252, 112]].map(([x, y]) => `<rect class="fill" x="${x - 6}" y="${y - 6}" width="12" height="12"/>`).join(''),
-    nvr: '<g fill="none" stroke-width="3"><rect x="52" y="28" width="216" height="124"/><circle cx="160" cy="90" r="28"/></g><circle class="fill" cx="160" cy="90" r="12"/>',
-    cabinet: '<g fill="none" stroke-width="3"><rect x="60" y="22" width="200" height="136"/><path d="M127 22v136M193 22v136M60 90h200"/></g><rect class="fill" x="127" y="22" width="66" height="68"/>'
-  };
-  return `<svg class="art" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect class="bg" width="320" height="180"/>${g[kind] || ''}</svg>`;
-}
-const pic = (p, alt) => (p.img ? `<img src="${p.img}" alt="${alt || ''}" loading="lazy" data-kind="${p.kind}" />` : art(p.kind));
+const pic = (p, alt) => (p.img ? `<img src="${p.img}" alt="${alt || ''}" loading="lazy" data-kind="${p.kind}" />` : sysPic(p.kind));
 const pad = (n) => String(n).padStart(2, '0');
 
 /* ================== VIEWS ================== */
@@ -1573,7 +2052,7 @@
 /* each door holds one piece of proof; opening it also runs the message flow in the console */
 const DOORS = [
   { k: 'exp', n: 2, label: () => t('exp'), big: '4+', p: () => 'years of .NET back ends, across 3 roles', go: '#s-exp', link: () => t('exp') + ' →', proof: () => 'profile: 4+ years · AvePoint → freelance → NTQ Solution' },
-  { k: 'cab', n: 3, label: () => 'Smart Cabinet', big: '4', p: () => 'cabinets live at Noi Bai Airport, on our own MQTT broker', go: '#/projects/smart-cabinet', link: () => t('open') + ' →', proof: () => 'smart-cabinet: 4 cabinets · v1 live 10/2025 · v2 03/2026 · custom broker' },
+  { k: 'cab', n: 3, label: () => 'Smart Cabinet', big: '4', p: () => 'cabinets live at Noi Bai Airport, on the MQTT broker I built', go: '#/projects/smart-cabinet', link: () => t('open') + ' →', proof: () => 'smart-cabinet: 4 cabinets · v1 live 10/2025 · v2 03/2026 · custom broker' },
   { k: 'nvr', n: 4, label: () => 'NVR platform', big: '32', p: () => 'cameras; wide reports no longer page through the recorder', go: '#s-nvr', link: () => t('nvrLink') + ' →', proof: () => 'nvr-gateway: ~500 recorder pages → database up to last sync + live tail' },
   { k: 'ave', n: 5, label: () => 'AvePoint', big: '3,000+', p: () => 'concurrent users on a platform with 10+ tenants', go: '#/projects/curricula-corporate-learning', link: () => t('open') + ' →', proof: () => 'platform: 3,000+ concurrent users · 10+ tenants · releases ~60% faster' },
   { k: 'tools', n: 6, label: () => t('skills'), big: String(NSKILLS), p: () => 'tools I run in production', go: '#s-skills', link: () => t('skills') + ' →', proof: () => `inventory: ${NSKILLS} tools · C#, ASP.NET Core, RabbitMQ, MQTT, PostgreSQL, Kubernetes` },
@@ -1634,14 +2113,14 @@
   { lane: 0, a: [2022, 8], b: [2026, 3], en: 'AvePoint', vi: 'AvePoint', kind: 'ft' },
   { lane: 0, a: [2026, 4], b: [2026, 12], en: 'NTQ Solution', vi: 'NTQ Solution', kind: 'ft', now: true },
   { lane: 1, a: [2025, 10], b: [2026, 3], en: 'Smart Cabinet v1 to v2', vi: 'Smart Cabinet v1 đến v2', kind: 'fl' },
-  { lane: 2, a: [2026, 3], b: [2026, 5], en: 'PC QC', vi: 'PC QC', kind: 'fl' },
+  { lane: 2, a: [2026, 3], b: [2026, 5], en: 'PC QC', vi: 'PC QC', kind: 'fl', sh: true },
   { lane: 2, a: [2026, 7], b: [2026, 12], en: 'Factory server', vi: 'Factory server', kind: 'fl', end: true },
   { lane: 3, a: [2026, 5], b: [2026, 12], en: 'NVR, 32 cameras', vi: 'NVR, 32 camera', kind: 'fl', end: true }
 ];
 function routeMap() {
   const years = [2023, 2024, 2025, 2026].map((y) => `<span class="rm-y" style="left:${X(y, 1)}">${y}</span>`).join('');
-  const seg = (r) => `<span class="rm-s ${r.kind}${r.now ? ' now' : ''}" style="left:${X(...r.a)};width:calc(${X(...r.b)} - ${X(...r.a)});top:calc(${r.lane} * var(--lane))"><b${r.end ? ' class="end"' : ''}>${lang === 'en' ? r.en : r.vi}</b></span>`;
-  return `<figure class="rm rv" aria-hidden="true"><div class="rm-tracks"><span class="rm-k" style="top:0">${tr('Full-time', 'Toàn thời gian')}</span><span class="rm-k" style="top:var(--lane)">${lang === 'en' ? 'Freelance' : 'Freelance'}</span></div><div class="rm-plot">${years}${ROUTE.map(seg).join('')}<span class="rm-today" style="left:${X(2026, 12)}"><i>${lang === 'en' ? 'Today' : 'Hôm nay'}</i></span></div></figure>`;
+  const seg = (r) => `<span class="rm-s ${r.kind}${r.now ? ' now' : ''}" style="left:${X(...r.a)};width:calc(${X(...r.b)} - ${X(...r.a)});top:calc(${r.lane} * var(--lane))"><b${r.end ? ' class="end"' : r.sh ? ' class="sh"' : ''}>${lang === 'en' ? r.en : r.vi}</b></span>`;
+  return `<figure class="rm rv" aria-hidden="true"><div class="rm-tracks"><span class="rm-k" style="top:0">${tr('Full-time', 'Toàn thời gian')}</span><span class="rm-k" style="top:var(--lane)">${lang === 'en' ? 'Freelance' : 'Freelance'}</span></div><div class="rm-plot">${years}<span class="rm-br" style="left:34%"></span>${ROUTE.map(seg).join('')}<span class="rm-today" style="left:${X(2026, 12)}"><i>${lang === 'en' ? 'Today' : 'Hôm nay'}</i></span></div></figure>`;
 }
 /* ---- skills, each with the systems it was used in ---- */
 const SHORT = { 'smart-cabinet': 'Smart Cabinet', 'nvr-camera-alert-platform': 'NVR', 'factory-order-integration-server': 'Factory server', 'pc-quality-check-platform': 'PC QC', 'portfolio-platform': 'This site', 'nhg-learning-management-cluster': 'NHG LMS', 'curricula-corporate-learning': 'Curricula' };
@@ -1690,26 +2169,91 @@
   { const x = col(5) + 14; add('hm', [R(x - 36, by, 72, 20, 'm', 3), R(x - 6, by + 18, 12, 136, 'h', 5)]); }
   { const x = col(7) - 4; add('ml', [R(x - 26, by, 52, 30, 'h', 8), R(x - 5, by + 28, 10, 126, 'm', 4)]); }
   const shp = (pt, cls) => `<${pt.t} ${pt.a} class="${cls}${pt.p === 'n' ? ' nb' : ''}"/>`;
-  const tools = T.map((tl) => `<g class="tl" data-i="${tl.i}" data-k="${tl.k}"><g class="sh">${tl.parts.map((p) => shp(p, 'sp')).join('')}</g><g class="bd">${tl.parts.map((p) => shp(p, p.p === 'h' ? 'hp' : 'mp')).join('')}</g></g>`).join('');
-  return `<svg class="w-svg" viewBox="0 0 580 660" role="img" aria-label="${tr('A shadow board of 30 tools. Each tool has its own outline, so a missing one shows at once.', 'Bảng dụng cụ 30 món. Mỗi món có hình in riêng, thiếu món nào là thấy ngay.')}"><rect class="w-board" x="0" y="0" width="580" height="660" rx="10"/>${tools}</svg>`;
+  const tools = T.map((tl) => `<g class="tl" data-i="${tl.i}" data-k="${tl.k}"><g class="sh">${tl.parts.map((p) => shp(p, 'sp')).join('')}</g><g class="bd"><g class="ds" transform="translate(3.5 5.5)">${tl.parts.filter((p) => p.p !== 'n').map((p) => `<${p.t} ${p.a}/>`).join('')}</g>${tl.parts.map((p) => shp(p, p.p === 'h' ? 'hp' : 'mp')).join('')}</g></g>`).join('');
+  const screw = (x, y) => `<g class="tw-screw"><circle cx="${x}" cy="${y}" r="5"/><path d="M${x - 3} ${y - 2}L${x + 3} ${y + 2}"/></g>`;
+  return `<svg class="w-svg" viewBox="0 0 580 660" role="img" aria-label="${tr('A shadow board of 30 tools. Each tool has its own outline, so a missing one shows at once.', 'Bảng dụng cụ 30 món. Mỗi món có hình in riêng, thiếu món nào là thấy ngay.')}"><defs><pattern id="tw-peg" width="33" height="33" patternUnits="userSpaceOnUse" x="2.500" y="8"><circle class="tw-hole" cx="16.500" cy="16.500" r="2.600"/><path class="tw-lip" d="M13.900 17.500a2.800 2.800 0 0 0 5.200 0"/></pattern>
+    <linearGradient id="tw-light" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.08"/><stop offset="0.45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.2"/></linearGradient>
+    <linearGradient id="tw-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e6ebee"/><stop offset="0.5" stop-color="#cdd5db"/><stop offset="1" stop-color="#a7b2ba"/></linearGradient>
+    <linearGradient id="tw-grip" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#94a2ad"/><stop offset="1" stop-color="#697782"/></linearGradient></defs>
+    <rect class="w-board" x="0" y="0" width="580" height="660" rx="6"/><rect width="580" height="660" rx="6" fill="url(#tw-peg)"/>${[[14, 14], [566, 14], [14, 646], [566, 646]].map(([x, y]) => screw(x, y)).join('')}${tools}<rect width="580" height="660" rx="6" fill="url(#tw-light)" pointer-events="none"/></svg>`;
+}
+/* ---------- redesign: hero that runs, systems drawn to count, one slip to close ---------- */
+const RUN_N = () => [tr('Card reader', 'Đầu đọc thẻ'), 'MQTT broker', tr('Lending rules', 'Quy định mượn'), tr('Cabinet door', 'Cửa tủ'), tr('App and web', 'App và web')];
+let runT = [];
+/* one loan, or one return, travels through the system; each stop shows what happened there */
+function runLine(kind, i) {
+  const box = $('#hz-line'); if (!box) return; runT.forEach(clearTimeout); runT = [];
+  const d = pad((i % 6) + 1), li = $$('li', box);
+  const v = kind === 'out'
+    ? ['card 0007', `cabinet/01/card`, tr('loan allowed', 'được mượn'), tr(`door ${d} opens`, `mở cửa ${d}`), tr('loan on the list', 'hiện lượt mượn')]
+    : ['card 0007', `cabinet/01/door/${d}`, tr('loan closed', 'xong lượt mượn'), tr(`door ${d} locked`, `khóa cửa ${d}`), tr('tool is back', 'món đã về')];
+  li.forEach((e, k) => { $('span', e).textContent = v[k]; });
+  const set = (n) => { box.style.setProperty('--at', n); li.forEach((e, k) => { e.classList.toggle('on', k <= n); e.classList.toggle('cur', k === n); }); };
+  if (reduce) return set(4);
+  box.classList.add('jump'); set(0); void box.offsetWidth; box.classList.remove('jump');
+  [1, 2, 3, 4].forEach((n) => runT.push(setTimeout(() => set(n), n * 420)));
+}
+/* the size of each system, straight under the hero; every number opens its project */
+const PROOF = () => [
+  ['smart-cabinet', '4', tr('tool cabinets live at Noi Bai Airport', 'tủ dụng cụ đang chạy ở sân bay Nội Bài'), 'Smart Cabinet'],
+  ['nvr-camera-alert-platform', '32', tr('cameras on one alert platform', 'camera trên một nền tảng cảnh báo'), tr('NVR camera platform', 'Nền tảng camera NVR')],
+  ['pc-quality-check-platform', tr('5,070', '5.070'), tr('computers reporting their QC checks', 'máy tính gửi kết quả kiểm tra QC'), tr('PC quality check', 'Kiểm tra chất lượng PC')],
+  ['nhg-learning-management-cluster', tr('40,000', '40.000'), tr('medical staff on a learning system in Singapore', 'nhân viên y tế trên hệ thống học tập ở Singapore'), tr('NHG learning platform', 'Hệ thống học tập NHG')]
+];
+function proofBand() {
+  return `<section class="pf" aria-labelledby="h-pf"><div class="wrap"><h2 id="h-pf" class="vh">${tr('Systems in use', 'Các hệ thống đang dùng')}</h2><ul class="pf-g">${PROOF().map(([id, n, l, k]) => `<li><a href="#/projects/${id}"><b>${n}</b><span class="pf-l">${l}</span><small>${k}</small></a></li>`).join('')}</ul></div></section>`;
+}
+/* one drawing per system, all in the same flat style: used on the Projects page and at the top of a project page. A real picture from admin replaces it */
+function sysPic(kind) {
+  const n = (x, y, w, h, s, on) => `<g transform="translate(${x} ${y})"${on ? ' class="hot"' : ''}><rect width="${w}" height="${h}" rx="2"/><text x="${w / 2}" y="${h / 2 + 5}" text-anchor="middle">${s}</text></g>`;
+  const ln = (d) => `<path class="ln" d="${d}"/>`, many = (c, f) => Array.from({ length: c }, (_, i) => f(i)).join('');
+  const cell = (i, inner, on) => `<g transform="translate(${8 + (i % 8) * 38} ${8 + Math.floor(i / 8) * 42})"${on ? ' class="hot"' : ''}>${inner}</g>`;
+  const pics = {
+    nvr: () => many(32, (i) => cell(i, '<rect width="34" height="36" rx="2"/><circle cx="17" cy="15" r="5"/><path d="M7 32c0-7 4-10 10-10s10 3 10 10"/>', i === 13)),
+    qc: () => many(32, (i) => cell(i, '<rect width="34" height="25" rx="2"/><path d="M14 25h6v5h5v3H9v-3h5z"/>', i === 13)),
+    factory: () => ln('M78 50H98V128H78M98 89H118M198 89H238M238 33H218V145H238') + n(8, 32, 70, 36, tr('Customer', 'Khách')) + n(8, 110, 70, 36, tr('Screen', 'Nhập đơn')) + n(118, 57, 80, 64, 'ERP', 1) + n(238, 15, 70, 36, 'Camera') + n(238, 71, 70, 36, 'MES') + n(238, 127, 70, 36, 'WMS'),
+    portfolio: () => ln('M78 50H98V128H78M98 89H118M198 89H224') + n(8, 32, 70, 36, 'Next.js') + n(8, 110, 70, 36, 'Admin') + n(118, 57, 80, 64, '.NET API', 1) + n(224, 71, 84, 36, 'PostgreSQL'),
+    curricula: () => ln('M78 33H98V145H78M78 89H118M198 89H238M238 33H218V145H238') + n(118, 57, 80, 64, 'Curricula', 1) + many(6, (i) => n(i < 3 ? 8 : 238, 15 + (i % 3) * 56, 70, 36, tr('Country ', 'Nước ') + (i + 1))),
+    nhg: () => ln('M106 89H210M198 79l12 10-12 10') + [0, 1].map((s) => `<text x="${s ? 263 : 53}" y="20" text-anchor="middle">${s ? tr('New LMS', 'LMS mới') : tr('Old system', 'Hệ cũ')}</text>` + many(6, (i) => `<g transform="translate(${s ? 220 : 10} ${32 + i * 23})"${s && i < 4 ? ' class="hot"' : ''}><rect width="86" height="17" rx="2"/></g>`)).join(''),
+    cabinet: () => many(4, (c) => `<rect x="${8 + c * 77}" y="14" width="69" height="150" rx="2"/>` + many(8, (i) => `<g transform="translate(${14 + c * 77 + (i % 2) * 30} ${22 + Math.floor(i / 2) * 34})"${c === 1 && i === 2 ? ' class="hot"' : ''}><rect width="27" height="30" rx="2"/></g>`))
+  };
+  return `<svg class="pj-svg art-f" viewBox="0 0 316 178" aria-hidden="true">${pics[kind] ? pics[kind]() : ''}</svg>`;
+}
+function leadPic(id) {
+  if (id === 'smart-cabinet') return `<span class="pj-pic pj-cab" aria-hidden="true">${[0, 3, 0, 4].map((n, i) => `<span class="lc" data-st="${n}">${cabinetArt().replace(/lc-steel/g, 'lc-steel-' + i)}</span>`).join('')}</span>`;
+  return `<span class="pj-pic" aria-hidden="true">${sysPic(byId(id).kind)}</span>`;
+}
+
+/* "Run the simulation" at the top of a project page: go there, then start it. Any click on the page's own buttons takes over */
+let simT;
+function runSim() {
+  clearInterval(simT); const play = $('#flow-play'), next = $('#loan-next');
+  if (play) { if (play.textContent === tr('Play it all', 'Chạy hết')) play.click(); return; }
+  if (!next) return;
+  const at = () => LOAN.findIndex((s) => (lang === 'en' ? s.en[0] : s.vi[0]) === $('#loan-h').textContent);
+  if (at() === LOAN.length - 1) next.click();
+  next.addEventListener('pointerdown', () => clearInterval(simT), { once: true });
+  simT = setInterval(() => { if (!next.isConnected || at() === LOAN.length - 1) return clearInterval(simT); next.click(); }, 1500);
 }
 const CASES = [
-  { id: 'smart-cabinet', en: ['Why two of us wrote our own MQTT broker', 'Four RFID tool cabinets at Noi Bai Airport talk to an Android app and a web server in real time. With an off-the-shelf broker, our own back end would have been one more client. So we put the broker inside it.'], vi: ['Vì sao hai chúng tôi tự viết MQTT broker', 'Bốn tủ dụng cụ RFID ở sân bay Nội Bài nói chuyện với app Android và web server theo thời gian thực. Dùng broker có sẵn thì back end của chúng tôi chỉ là thêm một client. Nên chúng tôi đặt broker vào trong back end.'], dg: 'mqtt' },
+  { id: 'smart-cabinet', en: ['Why I wrote my own MQTT broker', 'Four RFID tool cabinets at Noi Bai Airport talk to an Android app and a web server in real time. With an off-the-shelf broker, my back end would have been one more client. So I wrote one myself and put it inside.'], vi: ['Vì sao tôi tự viết MQTT broker', 'Bốn tủ dụng cụ RFID ở sân bay Nội Bài nói chuyện với app Android và web server theo thời gian thực. Dùng broker có sẵn thì back end của tôi chỉ là thêm một client. Nên tôi tự viết một broker và đặt nó vào trong back end.'], dg: 'mqtt' },
   { id: 'nvr-camera-alert-platform', en: ['A report that no longer reads 500 pages from a camera recorder', 'The recorder returns face history 32 records at a time, so a wide report took several minutes. Now 30 days of history are synced to PostgreSQL, and only the newest records are read live.'], vi: ['Báo cáo không còn phải đọc 500 trang từ đầu ghi camera', 'Đầu ghi chỉ trả lịch sử khuôn mặt 32 bản ghi mỗi lần, nên một báo cáo dài mất vài phút. Giờ 30 ngày lịch sử được đồng bộ vào PostgreSQL, chỉ phần mới nhất mới đọc trực tiếp.'], dg: 'nvr' },
-  { id: 'factory-order-integration-server', en: ['One order, three factory systems, one server on site', 'A factory needed orders from the customer’s ERP to flow into its production and warehouse systems. This on-premise server takes each order and drives it through both, over 12 open API endpoints. Team of three.'], vi: ['Một đơn hàng, ba hệ thống nhà máy, một server tại chỗ', 'Nhà máy cần đơn từ ERP của khách chảy sang hệ thống sản xuất và kho. Server chạy tại chỗ này nhận từng đơn rồi đẩy qua cả hai, qua 12 endpoint Open API. Nhóm ba người.'], dg: 'factory' }
+  { id: 'factory-order-integration-server', en: ['One order, five systems, one server on site', 'An order comes in from the customer’s ERP or our own screen. This on-premise server checks stock, starts production and has robots bring the finished gift to the customer. 12 open API endpoints, team of three.'], vi: ['Một đơn hàng, năm hệ\u00a0thống, một server tại chỗ', 'Đơn đến từ ERP của khách hoặc từ màn hình của chúng tôi. Server tại chỗ này kiểm tồn kho, cho chạy sản xuất, rồi điều robot mang quà tới tay khách. 12 endpoint Open API, nhóm ba người.'], dg: 'factory' }
 ];
 function diagram(k) {
-  if (k === 'mqtt') return `<div class="dg" role="img" aria-label="${tr('Before: Android app, cabinets and our back end are all clients of Mosquitto. After: the broker runs inside our back end.', 'Trước: app Android, tủ và back end đều là client của Mosquitto. Sau: broker chạy bên trong back end.')}">
-    <p class="dg-k">${tr('With Mosquitto, our back end is one more client', 'Dùng Mosquitto, back end chỉ là thêm một client')}</p>
-    <div class="dg-row"><ul class="dg-l"><li>Android app</li><li>${tr('Cabinets', 'Tủ')}</li><li>${tr('Our back end', 'Back end của chúng tôi')}</li></ul><span class="dg-j" aria-hidden="true"></span><b class="dg-b">Mosquitto</b></div>
-    <p class="dg-k">${tr('What we built: the broker lives inside the back end', 'Cái chúng tôi làm: broker nằm trong back end')}</p>
-    <div class="dg-row"><ul class="dg-l"><li>Android app</li><li>${tr('Cabinets', 'Tủ')}</li></ul><span class="dg-j" aria-hidden="true"></span><b class="dg-b on">${tr('Our back end', 'Back end của chúng tôi')}<small>${tr('MQTT broker inside', 'có MQTT broker bên trong')}</small></b></div></div>`;
-  if (k === 'nvr') return `<div class="dg" role="img" aria-label="${tr('Before: about 500 pages of 32 records read from the recorder. Now: one database query plus the newest records.', 'Trước: khoảng 500 trang, mỗi trang 32 bản ghi. Giờ: một truy vấn database cộng phần mới nhất.')}">
+  if (k === 'mqtt') return `<div class="dg two" role="img" aria-label="${tr('Before: Android app, cabinets and my back end are all clients of Mosquitto. After: the broker runs inside my back end.', 'Trước: app Android, tủ và back end đều là client của Mosquitto. Sau: broker chạy bên trong back end.')}">
+    <div class="dg-h"><p class="dg-k">${tr('With Mosquitto, my back end is one more client', 'Dùng Mosquitto, back end chỉ là thêm một client')}</p>
+    <div class="dg-row"><ul class="dg-l"><li>Android app</li><li>${tr('Cabinets', 'Tủ')}</li><li>${tr('My back end', 'Back end của tôi')}</li></ul><span class="dg-j" aria-hidden="true"></span><b class="dg-b">Mosquitto</b></div></div>
+    <div class="dg-h mine dk"><p class="dg-k">${tr('What I built: the broker lives inside my back end', 'Cái tôi làm: broker nằm trong back end')}</p>
+    <div class="dg-row"><ul class="dg-l"><li>Android app</li><li>${tr('Cabinets', 'Tủ')}</li></ul><span class="dg-j" aria-hidden="true"></span><b class="dg-b on">${tr('My back end', 'Back end của tôi')}<small>${tr('MQTT broker inside', 'có MQTT broker bên trong')}</small></b></div></div></div>`;
+  if (k === 'nvr') return `<div class="dg pages rv" role="img" aria-label="${tr('Before: about 500 pages of 32 records read from the recorder. Now: one database query plus the newest records.', 'Trước: khoảng 500 trang, mỗi trang 32 bản ghi. Giờ: một truy vấn database cộng phần mới nhất.')}">
     <p class="dg-k">${tr('Before: about 500 pages from the recorder, 32 records each', 'Trước: khoảng 500 trang từ đầu ghi, mỗi trang 32 bản ghi')}</p><div class="dg-pages" aria-hidden="true"></div>
     <p class="dg-k">${tr('Now: one database query, plus the newest records from the recorder', 'Giờ: một truy vấn database, cộng phần mới nhất từ đầu ghi')}</p><div class="dg-now" aria-hidden="true"><i></i><i></i></div></div>`;
-  return `<div class="dg" role="img" aria-label="${tr('The customer ERP sends orders to our on-site server, which drives them through the production system (MES) and the warehouse system (WMS).', 'ERP của khách gửi đơn sang server tại chỗ, server đẩy đơn qua hệ thống sản xuất (MES) và kho (WMS).')}">
-    <p class="dg-k">${tr('One order, followed from the ERP to the warehouse', 'Một đơn, theo từ ERP đến kho')}</p>
-    <div class="dg-flow"><span class="dg-n">ERP<small>${tr('customer’s orders', 'đơn của khách')}</small></span><span class="dg-a" aria-hidden="true"></span><span class="dg-n on">${tr('Our server', 'Server của chúng tôi')}<small>${tr('on site, 12 open API endpoints', 'tại chỗ, 12 endpoint Open API')}</small></span><span class="dg-a" aria-hidden="true"></span><span class="dg-st"><span class="dg-n">MES<small>${tr('production', 'sản xuất')}</small></span><span class="dg-n">WMS<small>${tr('warehouse', 'kho')}</small></span></span></div></div>`;
+  return `<div class="dg" role="img" aria-label="${tr('Orders come from the customer ERP or our own order screen into our ERP server. It checks stock in the WMS, sends work to the MES and saves the customer photo in Camera AI Tracking. Robots then deliver the gift.', 'Đơn đến từ ERP của khách hoặc màn hình đặt đơn của chúng tôi, vào server ERP. Server kiểm tồn kho ở WMS, giao việc cho MES và lưu ảnh khách vào Camera AI Tracking. Sau đó robot giao quà.')}">
+    <p class="dg-k">${tr('One order, from two sources to the customer', 'Một đơn, từ hai nguồn đến tay khách')}</p>
+    <div class="dg-flow five"><span class="dg-st"><span class="dg-n">${tr('Customer ERP', 'ERP của khách')}<small>${tr('sends orders in', 'gửi đơn sang')}</small></span><span class="dg-n">${tr('Our ERP screen', 'Giao diện ERP')}<small>${tr('orders typed in', 'nhập đơn tại đây')}</small></span></span><span class="dg-fan" aria-hidden="true"><i></i><i></i><b></b></span><span class="dg-n on">${tr('Our ERP server', 'Server ERP của chúng tôi')}<small>${tr('on site, REST API', 'tại chỗ, REST API')}</small></span><span class="dg-fan out" aria-hidden="true"><i></i><i></i><i></i></span><span class="dg-st"><span class="dg-n">Camera AI<small>${tr('photo', 'ảnh khách')}</small></span><span class="dg-n">MES<small>${tr('production', 'sản xuất')}</small></span><span class="dg-n">WMS<small>${tr('stock', 'tồn kho')}</small></span></span></div>
+    <p class="dg-then">${tr('When the order is done, MES and WMS send an AMR and a humanoid robot with the gift.', 'Đơn xong, MES và WMS điều xe AMR và robot humanoid mang quà tới khách.')}</p></div>`;
+
 }
 function howBlock() {
   return `<div class="w-how">
@@ -1721,19 +2265,25 @@
 function home() {
   const rest = FIDS.filter(([id]) => !CASES.some((c) => c.id === id));
   return `<main id="main" tabindex="-1" class="d w12">
-  <section class="w-hero" aria-labelledby="h-top"><div class="wrap w-hero-g">
-    <div class="w-intro">
+  <section class="hz dk" aria-labelledby="h-top"><div class="wrap hz-g">
+    <div class="hz-t">
       <div class="w-id"><img class="w-face" src="${AVATAR}" alt="${tr('Portrait of Nguyễn Hữu Tiến Anh', 'Ảnh chân dung Nguyễn Hữu Tiến Anh')}" data-ph="TA" /><div><p class="w-name">Nguyễn Hữu Tiến Anh</p><p class="w-role">${tr('Back-end engineer, .NET and C#', 'Kỹ sư back-end, .NET và C#')}</p></div></div>
-      <h1 class="w-h1" id="h-top">${tr('I build .NET back ends that have to work with real hardware.', 'Tôi xây back end .NET phải chạy cùng phần cứng thật.')}</h1>
-      <p class="d-lead">${tr('The tool cabinets at Noi Bai Airport run on an MQTT broker my teammate and I wrote. About 30 tools in each, and every loan is tracked against a staff card.', 'Tủ dụng cụ ở sân bay Nội Bài chạy trên MQTT broker tôi và một đồng đội tự viết. Mỗi tủ khoảng 30 món, và lượt mượn nào cũng ghi theo thẻ nhân viên.')}</p>
+      <h1 class="hz-h" id="h-top">${tr('I build .NET back ends that have to work with real hardware.', 'Tôi xây back end .NET phải chạy cùng phần cứng thật.')}</h1>
+      <p class="hz-p">${tr('The tool cabinets at Noi Bai Airport run on a back end I built alone, MQTT broker included. About 30 tools in each, and every loan is tracked against a staff card.', 'Tủ dụng cụ ở sân bay Nội Bài chạy trên back end do một mình tôi xây, gồm cả MQTT broker. Mỗi tủ khoảng 30 món, và lượt mượn nào cũng ghi theo thẻ nhân viên.')}</p>
       <div class="d-cta"><a class="btn primary" href="#/cv" data-dl>${svg('down')}${t('dl')}</a><a class="d-link" href="#s-work" data-go="s-work">${tr('See selected work', 'Xem việc tiêu biểu')}</a></div>
     </div>
-    <figure class="w-wall">${toolWall()}<figcaption><span id="w-cap" aria-live="polite"></span><span class="w-btns"><button type="button" id="w-borrow">${tr('Borrow one', 'Mượn một món')}</button><button type="button" id="w-return">${tr('Return it', 'Trả lại')}</button></span></figcaption></figure>
+    <div class="hz-b">${toolWall()}</div>
+  </div>
+  <div class="wrap hz-run">
+    <div class="hz-cap"><p><b id="w-cap" aria-live="polite"></b><small>${tr('Take a tool and watch the loan go through. Illustration, example IDs.', 'Lấy một món để xem lượt mượn chạy qua hệ thống. Minh họa, mã là ví dụ.')}</small></p><span class="w-btns"><button type="button" id="w-borrow">${tr('Borrow one', 'Mượn một món')}</button><button type="button" id="w-return">${tr('Return it', 'Trả lại')}</button></span></div>
+    <div class="hz-line" id="hz-line" aria-hidden="true"><p class="hz-me">${tr('My back end', 'Back end của tôi')}</p><i class="hz-pk"></i><ol>${RUN_N().map((n) => `<li><b>${n}</b><span></span></li>`).join('')}</ol></div>
   </div></section>
 
-  <section class="d-sec" id="s-work" tabindex="-1" aria-labelledby="h-work"><div class="wrap">
+  ${proofBand()}
+
+  <section class="d-sec wk-sec" id="s-work" tabindex="-1" aria-labelledby="h-work"><div class="wrap">
     <header class="d-head"><h2 id="h-work">${tr('Selected work', 'Việc tiêu biểu')}</h2><p>${tr('Three systems, each told by the problem it solved.', 'Ba hệ thống, mỗi cái kể theo bài toán nó giải.')}</p></header>
-    <div class="w-cases">${CASES.map((c) => { const [h, p] = lang === 'en' ? c.en : c.vi; return `<article class="w-case"><div class="w-ct"><h3>${h}</h3><p>${p}</p><a class="d-link" href="#/projects/${c.id}">${tr('Read the case study', 'Đọc case study')}</a></div>${diagram(c.dg)}</article>`; }).join('')}</div>
+    ${CASES.map((c) => { const [h, p] = lang === 'en' ? c.en : c.vi; return `<article class="wk"><div class="wk-t"><h3>${h}</h3><div><p>${p}</p><a class="d-link" href="#/projects/${c.id}">${tr('Read the case study', 'Đọc case study')}</a></div></div>${diagram(c.dg)}</article>`; }).join('')}
     <div class="w-more"><h3>${tr('Also built', 'Còn nữa')}</h3><ul class="d-sys">${rest.map(([id, since, , , k]) => { const p = byId(id); return `<li><a href="#/projects/${id}"><span class="d-sys-t">${p.title}</span><span class="d-sys-w">${p.place}</span><span class="d-sys-s ${k}">${k === 'live' ? tr('In service', 'Đang chạy') : tr('Delivered', 'Đã giao')}<small>${tr('since', 'từ')} ${since}</small></span><span class="d-sys-sum">${t('dSum')[id]}</span></a></li>`; }).join('')}</ul>
     <p class="d-after"><a class="btn" href="#/projects">${tr('See all 7 systems', 'Xem cả 7 hệ thống')}</a></p></div>
   </div></section>
@@ -1756,9 +2306,10 @@
     <ul class="d-off">${t('dOffList').map(([ic, x]) => `<li><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${TAGI[ic]}</svg><span>${x}</span></li>`).join('')}</ul>
   </div></section>
 
-  <section class="d-end" id="s-borrow" tabindex="-1" aria-labelledby="h-end"><div class="wrap">
+  <section class="d-end sg dk" id="s-borrow" tabindex="-1" aria-labelledby="h-end"><div class="wrap sg-g"><div>
     <h2 id="h-end">${t('dEnd')}</h2><p>${tr('Tell me what the system does and where it hurts. I answer by email.', 'Kể tôi nghe hệ thống làm gì và đang đau ở đâu. Tôi trả lời qua email.')}</p>
-    <div class="d-cta"><a class="btn primary" href="#/contact">${t('slip')}</a><a class="d-link" href="#/cv" data-dl>${t('dl')}</a></div>
+    <div class="d-cta"><a class="btn primary" href="#/contact">${t('slip')}</a><a class="d-link" href="#/cv" data-dl>${t('dl')}</a></div></div>
+    <dl class="sg-slip"><div class="sg-top"><dt>${tr('Lending slip', 'Phiếu mượn')}</dt><dd>No. 0001</dd></div><div><dt>${tr('Item', 'Món mượn')}</dt><dd>${tr('One back-end engineer, .NET and C#', 'Một kỹ sư back-end, .NET và C#')}</dd></div><div><dt>${tr('Lending period', 'Thời hạn')}</dt><dd>${tr('Negotiable', 'Thỏa thuận')}</dd></div><div><dt>${tr('Return condition', 'Khi trả')}</dt><dd>${tr('Better documented than I found it', 'Tài liệu đầy đủ hơn lúc nhận')}</dd></div></dl>
   </div></section>
   </main>`;
 }
@@ -1773,10 +2324,10 @@
     $('#w-cap').textContent = n ? tr(`${inPlace} of ${tools.length} in place. Out on loan: ${what}.`, `${inPlace}/${tools.length} món đúng chỗ. Đang cho mượn: ${what}.`) : tr(`${tools.length} of ${tools.length} in place. Nothing out on loan.`, `Đủ ${tools.length}/${tools.length} món. Không món nào đang được mượn.`);
     const rb = $('#w-return'); rb.hidden = !n; rb.textContent = n > 1 ? tr('Return all', 'Trả hết') : tr('Return it', 'Trả lại');
   };
-  tools.forEach((g) => g.addEventListener('click', () => { const i = +g.dataset.i; out.has(i) ? out.delete(i) : (out.delete(i), out.add(i)); draw(); }));
-  $('#w-borrow').onclick = () => { const free = tools.filter((g) => !out.has(+g.dataset.i)); if (!free.length) return; out.add(+free[Math.floor(Math.random() * free.length)].dataset.i); draw(); };
-  $('#w-return').onclick = () => { out.clear(); draw(); };
-  draw();
+  tools.forEach((g, k) => { g.style.setProperty('--k', k); g.addEventListener('click', () => { const i = +g.dataset.i, back = out.has(i); back ? out.delete(i) : out.add(i); draw(); runLine(back ? 'in' : 'out', i); }); });
+  $('#w-borrow').onclick = () => { const free = tools.filter((g) => !out.has(+g.dataset.i)); if (!free.length) return; const i = +free[Math.floor(Math.random() * free.length)].dataset.i; out.add(i); draw(); runLine('out', i); };
+  $('#w-return').onclick = () => { const i = [...out].pop() || 0; out.clear(); draw(); runLine('in', i); };
+  draw(); if (reduce) runLine('out', 2); else runT.push(setTimeout(() => runLine('out', 2), 900));
 }
 function initHome() {
   $$('[data-go]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); const el = document.getElementById(a.dataset.go); if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }));
@@ -1794,7 +2345,7 @@
   bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'
 };
 const sic = (k, x, y, s = 1) => `<g class="sg-ic" transform="translate(${x - 12 * s} ${y - 12 * s}) scale(${s})"><g fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${FI[k]}</g></g>`;
-const box = (x, y, w, h, on, label, k) => `<g data-on="${on}"><rect class="sg-box" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="12"/>${k ? sic(k, x, y) : ''}</g>${label ? `<text class="sg-t" x="${x}" y="${y + h / 2 + 18}" text-anchor="middle">${label}</text>` : ''}`;
+const box = (x, y, w, h, on, label, k) => `<g data-on="${on}"><rect class="sg-box" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="6"/>${k ? sic(k, x, y) : ''}</g>${label ? `<text class="sg-t" x="${x}" y="${y + h / 2 + 18}" text-anchor="middle">${label}</text>` : ''}`;
 const cyl = (x, y, on, label) => `<g data-on="${on}" class="sg-db"><path class="sg-box" d="M${x - 24} ${y - 20}v40c0 5 10.7 9 24 9s24-4 24-9v-40"/><ellipse class="sg-box" cx="${x}" cy="${y - 20}" rx="24" ry="8"/></g><text class="sg-t" x="${x}" y="${y + 50}" text-anchor="middle">${label}</text>`;
 const SVG = (cls, inner, label) => `<svg class="stg ${cls}" viewBox="0 0 640 250" role="img" aria-label="${label}">${inner}</svg>`;
 /* Scenario data per project: what the admin would store. Renderers below draw it; the admin only picks one by name. */
@@ -1806,28 +2357,50 @@
       { p: [155, 36], en: ['Cloudflare checks it first', 'All traffic comes in through Cloudflare Tunnel. Turnstile turns the bot away.'], vi: ['Cloudflare kiểm trước', 'Mọi lưu lượng đi qua Cloudflare Tunnel. Turnstile chặn bot lại.'], log: [['cloudflare', 'bot blocked, visitor allowed', 'ok', 40]] },
       { p: [255, 70], en: ['The site passes it on', 'The public site calls the API with a typed client.'], vi: ['Site chuyển tiếp', 'Site public gọi API bằng client có kiểu.'], log: [['next.js', 'api.contact.create()', '', 12]] },
       { p: [355, 70], en: ['The API validates it', 'Name, email and length are checked before anything is stored.'], vi: ['API kiểm tra', 'Tên, email và độ dài được kiểm trước khi lưu.'], log: [['api', '201 Created', 'ok', 18]] },
-      { p: [460, 92], en: ['Stored, with a delete date', 'The message is kept for 6 months, then deleted on its own.'], vi: ['Lưu lại, kèm ngày xóa', 'Tin nhắn giữ 6 tháng rồi tự xóa.'], log: [['postgres', 'INSERT contact_message', 'ok', 6]] },
+      { p: [460, 82], en: ['Stored, with a delete date', 'The message is kept for 6 months, then deleted on its own.'], vi: ['Lưu lại, kèm ngày xóa', 'Tin nhắn giữ 6 tháng rồi tự xóa.'], log: [['postgres', 'INSERT contact_message', 'ok', 6]] },
       { p: [582, 140], en: ['I read it in the admin', 'Behind Cloudflare Access and a two-factor sign-in.'], vi: ['Tôi đọc trong admin', 'Sau Cloudflare Access và đăng nhập hai lớp.'], log: [['admin', 'signed in with 2FA, 1 new message', 'ok', 900]] }
     ] },
-  'factory-order-integration-server': { t: ['One order on the line, step by step', 'Một đơn hàng trên dây chuyền, từng bước'],
-    renderer: 'conveyor',
+  'factory-order-integration-server': { t: ['One order across five systems, step by step', 'Một đơn hàng qua năm hệ thống, từng bước'],
+    renderer: 'systems', scene: 'factory',
+    note: ['Every line between two systems is a REST API call.', 'Mỗi đường nối giữa hai hệ thống là một lời gọi REST API.'],
+    hold: { cls: 'no-stock', before: 2, label: ['The warehouse is out of stock', 'Kho đang hết hàng'],
+      en: ['Not enough stock, so no order', 'The WMS answers that stock is short. The ERP does not create the order. Untick the box to restock and go on.'],
+      vi: ['Không đủ hàng, không tạo đơn', 'WMS trả lời là thiếu hàng, nên ERP không tạo đơn. Bỏ tích để có hàng lại và chạy tiếp.'],
+      off: ['wms'], bad: ['wms', 'erp-wms', '-erp-wms'], on: [], run: [['erp-wms'], ['-erp-wms']],
+      log: [['erp', 'GET wms/stock for ORD-1042', '', 4], ['wms', '200 { inStock: false }', 'err', 21], ['erp', 'order not created, not enough stock', 'err', 3]],
+      more: [['erp', 'GET wms/stock for ORD-1042', '', 4], ['wms', '200 { inStock: false }', 'err', 21]],
+      backEn: ['Back in stock', 'The ERP can create the order now. Press Next step.'], backVi: ['Đã có hàng lại', 'Giờ ERP tạo đơn được rồi. Bấm Bước tiếp.'], backLog: [['wms', 'stock updated', 'ok', 40], ['erp', 'GET wms/stock for ORD-1042', '', 4], ['wms', '200 { inStock: true }', 'ok', 21]] },
     steps: [
-      { p: [70, 199], en: ['An order leaves the ERP', 'The customer’s ERP sends a new order through the Open API.'], vi: ['Đơn rời ERP', 'ERP của khách gửi đơn mới qua Open API.'], log: [['erp', 'POST /api/orders ORD-1042', '', 0]] },
-      { p: [224, 199], en: ['The server takes it in', 'One record for the order, with a light for each stage.'], vi: ['Server nhận đơn', 'Một bản ghi cho đơn, mỗi công đoạn một đèn.'], log: [['server', 'order 1042 saved, stage received', 'ok', 14]] },
-      { p: [360, 199], en: ['Production gets a task', 'The server opens the matching task in the production system.'], vi: ['Sản xuất nhận việc', 'Server mở việc tương ứng trong hệ thống sản xuất.'], log: [['server', 'MES create task for 1042', '', 8], ['mes', 'task MES-88 started', 'ok', 60]] },
-      { p: [481, 199], en: ['Goods go to the warehouse', 'When production is done, the warehouse system receives them.'], vi: ['Hàng vào kho', 'Sản xuất xong, hệ thống kho nhập hàng.'], log: [['mes', 'task MES-88 done', 'ok', 0], ['server', 'WMS receive 1042', '', 9]] },
-      { p: [589, 199], en: ['The floor sees where it is', 'Screens around the line show the order as it moves.'], vi: ['Xưởng thấy đơn ở đâu', 'Màn hình quanh dây chuyền hiện đơn khi nó di chuyển.'], log: [['screens', 'ORD-1042 in warehouse', 'ok', 30]] }
+      { on: ['cust', 'screen', 'erp'], run: [['cust-erp', 'screen-erp']], en: ['An order can start in two places', 'The customer’s ERP sends it, or someone enters it on our own ERP screen.'], vi: ['Đơn hàng đến từ hai nơi', 'ERP của khách gửi sang, hoặc nhập thẳng trên giao diện ERP của chúng tôi.'], log: [['customer erp', 'POST /api/orders ORD-1042', '', 0], ['erp', 'request received, not an order yet', '', 6]] },
+      { on: ['erp', 'wms'], run: [['erp-wms'], ['-erp-wms']], en: ['The ERP checks stock first', 'It asks the WMS. Only when there is enough stock can the order be created.'], vi: ['ERP kiểm tra tồn kho trước', 'ERP hỏi WMS. Đủ hàng thì mới được tạo đơn.'], log: [['erp', 'GET wms/stock for ORD-1042', '', 4], ['wms', '200 { inStock: true }', 'ok', 21]] },
+      { on: ['erp', 'mes', 'cam'], run: [['erp-mes', 'erp-cam']], en: ['The order is created', 'The ERP sends it to the MES and saves the customer’s photo in Camera AI Tracking.'], vi: ['Đơn được tạo', 'ERP gửi đơn xuống MES và lưu hình ảnh khách hàng vào Camera AI Tracking.'], log: [['erp', 'ORD-1042 created', 'ok', 9], ['erp', 'POST mes/orders ORD-1042', '', 5], ['erp', 'POST camera/customers photo', '', 5]] },
+      { on: ['mes', 'wms', 'floor'], run: [['mes-wms'], ['wms-floor']], en: ['MES and WMS make it together', 'The MES plans the work with the WMS. Goods leave the shelf and go into production.'], vi: ['MES và WMS cùng sản xuất', 'MES phối hợp với WMS để điều phối. Hàng rời kệ và vào dây chuyền.'], log: [['mes', 'POST wms/pick for ORD-1042', '', 7], ['wms', 'goods sent to the line', 'ok', 60], ['mes', 'production started', 'ok', 12]] },
+      { on: ['mes', 'erp'], run: [['-erp-mes']], en: ['The MES reports back', 'Each status goes up to the ERP, until the order is done.'], vi: ['MES báo lại trạng thái', 'Từng trạng thái được cập nhật lên ERP, cho đến khi đơn hoàn thành.'], log: [['mes', 'PUT erp/orders/1042 in production', '', 0], ['mes', 'PUT erp/orders/1042 completed', 'ok', 900]] },
+      { on: ['erp', 'mes'], run: [['erp-mes']], en: ['The ERP asks for the gift to go out', 'The order is complete, so the ERP sends a delivery request to the MES.'], vi: ['ERP yêu cầu phát quà', 'Đơn đã xong, ERP gửi yêu cầu giao quà cho khách xuống MES.'], log: [['erp', 'POST mes/deliveries ORD-1042', '', 6]] },
+      { on: ['mes', 'wms', 'floor'], run: [['mes-wms'], ['wms-floor']], en: ['Robots take it from here', 'The MES works with the WMS again. An AMR carries the gift to a humanoid robot.'], vi: ['Robot nhận việc', 'MES lại làm việc với WMS. Xe AMR chở quà tới robot humanoid.'], log: [['mes', 'POST wms/dispatch AMR, humanoid', '', 8], ['wms', 'gift loaded on the AMR', 'ok', 40]] },
+      { on: ['mes', 'erp', 'floor'], run: [['-erp-mes']], en: ['The customer gets the gift', 'The MES sends every delivery status to the ERP, up to the moment of handover.'], vi: ['Quà đến tay khách', 'MES cập nhật từng trạng thái giao quà lên ERP, đến khi khách nhận được.'], log: [['mes', 'PUT erp/deliveries/1042 on the way', '', 0], ['mes', 'PUT erp/deliveries/1042 handed over', 'ok', 600]] },
+      { on: ['cam', 'erp', 'eye'], run: [['cam-eye'], ['-erp-cam']], en: ['The ERP can follow the customer', 'It reads the customer’s position from Camera AI Tracking, a system I also built.'], vi: ['ERP theo dõi được khách hàng', 'ERP lấy vị trí khách từ Camera AI Tracking, cũng là một dự án tôi làm.'], log: [['erp', 'GET camera/customers/1042/track', '', 5], ['camera ai', '200, seen by 1 camera', 'ok', 30]], link: ['#/projects/nvr-camera-alert-platform', 'See the camera project', 'Xem dự án camera'] }
     ] },
-  'nvr-camera-alert-platform': { t: ['One face on camera, step by step', 'Một khuôn mặt trên camera, từng bước'], toggles: ['db-down'],
-    renderer: 'camera-db',
+  'nvr-camera-alert-platform': { t: ['One camera event, step by step', 'Một sự kiện camera, từng bước'],
+    renderer: 'systems', scene: 'nvr',
+    hold: { cls: 'db-down', before: 7, count: true, label: ['The database is down', 'Database đang sập'],
+      en: ['The database is down', 'The processor cannot save, so events stay in RabbitMQ. {n} waiting, none lost. Untick the box to bring the database back.'],
+      vi: ['Database đang sập', 'Processor không lưu được, nên sự kiện nằm lại trong RabbitMQ. {n} đang chờ, không mất cái nào. Bỏ tích để database chạy lại.'],
+      off: ['db'], bad: ['db', 'p', 'p-db'], on: ['q'], run: [['q-p'], ['-q-p']],
+      log: [['processor', 'evt-7781 received, saving', '', 11], ['processor', 'save failed, evt-7781 back in the queue', 'err', 30]],
+      more: [['rabbitmq', 'evt-{e} waits too, {n} queued', '', 12]],
+      backEn: ['The database is back', 'The waiting events are saved, each one once. Press Next step.'], backVi: ['Database đã chạy lại', 'Các sự kiện đang chờ được lưu, mỗi cái một lần. Bấm Bước tiếp.'], backLog: [['processor', 'database back, queued events saved once each: {n}', 'ok', 40]] },
     steps: [
-      { p: [86, 98], en: ['A camera sees a face', 'The recorder fires a raw callback. Callbacks like this are easy to lose.'], vi: ['Camera thấy một khuôn mặt', 'Đầu ghi bắn một callback thô, loại dễ thất lạc.'], log: [['nvr-02', 'callback face_match cam 14', '', 0]] },
-      { p: [212, 76], en: ['The gateway turns it into one format', 'Every vendor’s payload becomes the same event.'], vi: ['Gateway đổi về một định dạng', 'Payload của hãng nào cũng thành một kiểu sự kiện.'], log: [['gateway', 'event face.matched evt-7781', 'ok', 6]] },
-      { p: [336, 112], en: ['It waits safely in the queue', 'Tick “The database is down” and see what happens next.'], vi: ['Nằm chờ an toàn trong queue', 'Thử tích “Database đang sập” rồi xem chuyện gì xảy ra.'], log: [['rabbitmq', 'queued evt-7781', '', 3]] },
-      { p: [420, 76], en: ['The processor handles it once', 'An idempotency key drops duplicates.'], vi: ['Processor xử lý đúng một lần', 'Idempotency key bỏ bản trùng.'], log: [['processor', 'evt-7781 new, creating alert', 'ok', 11]] },
-      { p: [420, 196], en: ['The alert is saved first', 'So history is right for anyone who was offline.'], vi: ['Cảnh báo được lưu trước', 'Nên lịch sử đúng cả với người đang offline.'], log: [['postgres', 'INSERT alert 3301', 'ok', 5]] },
-      { p: [520, 76], en: ['Then it is pushed out', 'Redis and SignalR send it to everyone watching.'], vi: ['Rồi mới đẩy đi', 'Redis và SignalR gửi tới mọi người đang xem.'], log: [['signalr', 'alert 3301 to 3 clients', 'ok', 4]] },
-      { p: [604, 140], en: ['The bell rings in the browser', 'Live view and the alert list update together.'], vi: ['Chuông kêu trên trình duyệt', 'Màn hình live và danh sách cảnh báo cập nhật cùng lúc.'], log: [['browser', 'bell +1, alert 3301', 'ok', 20]] }
+      { on: ['gw', 'rec'], run: [['sub']], en: ['Our server subscribes first', 'The gateway opens a channel to the recorder and listens for events.'], vi: ['Server của chúng tôi đăng ký trước', 'Gateway subscribe vào đầu ghi và mở sẵn một kênh để nghe sự kiện.'], log: [['gateway', 'subscribe nvr-01, face events', '', 0], ['nvr-01', 'subscribed, channel open', 'ok', 35]] },
+      { on: ['cams', 'rec'], run: [['c1', 'c2', 'c3']], en: ['The cameras keep watching', 'Every camera feeds the recorder, and each face is checked.'], vi: ['Camera quan sát liên tục', 'Mọi camera đưa hình về đầu ghi, từng khuôn mặt được kiểm tra.'], log: [['cam 03', 'face found', '', 0], ['cam 14', 'face found', '', 8], ['cam 21', 'face found', '', 5]] },
+      { on: ['rec'], run: [], en: ['Three cases raise an event', 'Someone who is not staff, a staff member in a zone they may not enter, or a known person.'], vi: ['Ba trường hợp tạo sự kiện', 'Người không phải nhân viên, nhân viên vào khu vực không được phép, hoặc người quen.'], log: [['nvr-01', 'cam 03 stranger, not staff', 'err', 12], ['nvr-01', 'cam 14 staff in a closed zone', 'err', 4], ['nvr-01', 'cam 21 known person', 'ok', 4]] },
+      { on: ['rec', 'gw'], run: [['evt']], en: ['The event uses the open channel', 'The recorder pushes it to the gateway as a raw callback.'], vi: ['Sự kiện đi theo kênh đã đăng ký', 'Đầu ghi bắn sự kiện sang gateway dưới dạng callback thô.'], log: [['nvr-01', 'callback stranger cam 03', '', 3]] },
+      { on: ['gw'], run: [], en: ['The gateway turns it into one format', 'Every vendor’s payload becomes the same kind of event.'], vi: ['Gateway đổi về một định dạng', 'Payload của hãng nào cũng thành cùng một kiểu sự kiện.'], log: [['gateway', 'event face.stranger evt-7781', 'ok', 6]] },
+      { on: ['q'], run: [['gw-q']], en: ['It waits safely in the queue', 'Tick “The database is down” and see what happens next.'], vi: ['Nằm chờ an toàn trong queue', 'Thử tích “Database đang sập” rồi xem chuyện gì xảy ra.'], log: [['rabbitmq', 'queued evt-7781', '', 3]] },
+      { on: ['p'], run: [['q-p']], en: ['The processor handles it once', 'An idempotency key drops duplicates.'], vi: ['Processor xử lý đúng một lần', 'Idempotency key bỏ bản trùng.'], log: [['processor', 'evt-7781 new, creating alert', 'ok', 11]] },
+      { on: ['p', 'db'], run: [['p-db']], en: ['The alert is saved first', 'So history is right for anyone who was offline.'], vi: ['Cảnh báo được lưu trước', 'Nên lịch sử đúng cả với người đang offline.'], log: [['postgres', 'INSERT alert 3301', 'ok', 5]] },
+      { on: ['s'], run: [['p-s']], en: ['Then it is pushed out', 'Redis and SignalR send it to everyone watching.'], vi: ['Rồi mới đẩy đi', 'Redis và SignalR gửi tới mọi người đang xem.'], log: [['signalr', 'alert 3301 to 3 clients', 'ok', 4]] },
+      { on: ['web'], run: [['s-web']], en: ['The bell rings in the browser', 'Live view and the alert list update together.'], vi: ['Chuông kêu trên trình duyệt', 'Màn hình live và danh sách cảnh báo cập nhật cùng lúc.'], log: [['browser', 'bell +1, alert 3301', 'ok', 20]] }
     ] },
   'pc-quality-check-platform': { t: ['One quality check round, step by step', 'Một lượt kiểm tra QC, từng bước'],
     renderer: 'pc-grid',
@@ -1849,16 +2422,147 @@
       { p: [556, 60], en: ['All 40 batches later', 'About 40,000 medical staff keep their training records.'], vi: ['Sau đủ 40 lô', 'Khoảng 40.000 nhân viên y tế giữ nguyên hồ sơ đào tạo.'], log: [['lms', 'batches 40 of 40, history available', 'ok', 30]] }
     ] },
   'curricula-corporate-learning': { t: ['One learner in one company, step by step', 'Một học viên ở một công ty, từng bước'],
-    renderer: 'lanes',
+    renderer: 'systems', scene: 'lanes',
     steps: [
-      { p: [64, 35], en: ['A learner joins a session', 'From one of many client companies on the same platform.'], vi: ['Học viên vào một buổi học', 'Từ một trong nhiều công ty khách trên cùng nền tảng.'], log: [['browser', 'join session 552', '', 0]] },
-      { p: [173, 35], en: ['The gateway finds the tenant', 'Every request is tied to its company, so data never mixes.'], vi: ['Gateway xác định tenant', 'Request nào cũng gắn với công ty của nó, dữ liệu không lẫn.'], log: [['gateway', 'tenant acme-sg routed', 'ok', 4]] },
-      { p: [290, 44], en: ['The course service records it', 'The enrolment is saved for that tenant only.'], vi: ['Course service ghi nhận', 'Lượt tham gia được lưu riêng cho tenant đó.'], log: [['course', 'enrolment saved, acme-sg', 'ok', 12]] },
-      { p: [290, 176], en: ['An event goes on the queue', 'Slow work happens later, so the learner never waits.'], vi: ['Một sự kiện vào queue', 'Việc chậm làm sau, học viên không phải chờ.'], log: [['rabbitmq', 'session.joined queued', '', 2]] },
-      { p: [430, 150], en: ['Teams or Zoom gets the meeting', 'Through Microsoft Graph or the Zoom API.'], vi: ['Teams hoặc Zoom nhận cuộc họp', 'Qua Microsoft Graph hoặc Zoom API.'], log: [['integrations', 'Teams meeting created', 'ok', 180]] },
-      { p: [500, 65], en: ['Progress shows in analytics', 'Each company sees only its own learners.'], vi: ['Tiến độ hiện trong analytics', 'Mỗi công ty chỉ thấy học viên của mình.'], log: [['analytics', 'progress updated, acme-sg', 'ok', 40]] }
+      { on: ['me'], run: [], en: ['A learner joins a session', 'From one of many client companies on the same platform.'], vi: ['Học viên vào một buổi học', 'Từ một trong nhiều công ty khách trên cùng nền tảng.'], log: [['browser', 'join session 552', '', 0]] },
+      { on: ['gw'], run: [['me-gw']], en: ['The gateway finds the tenant', 'Every request is tied to its company, so data never mixes.'], vi: ['Gateway xác định tenant', 'Request nào cũng gắn với công ty của nó, dữ liệu không lẫn.'], log: [['gateway', 'tenant acme-sg routed', 'ok', 4]] },
+      { on: ['course'], run: [['gw-course']], en: ['The course service records it', 'The enrolment is saved for that tenant only.'], vi: ['Course service ghi nhận', 'Lượt tham gia được lưu riêng cho tenant đó.'], log: [['course', 'enrolment saved, acme-sg', 'ok', 12]] },
+      { on: ['q'], run: [['course-q']], en: ['An event goes on the queue', 'Slow work happens later, so the learner never waits.'], vi: ['Một sự kiện vào queue', 'Việc chậm làm sau, học viên không phải chờ.'], log: [['rabbitmq', 'session.joined queued', '', 2]] },
+      { on: ['meet'], run: [['q-meet']], en: ['Teams or Zoom gets the meeting', 'Through Microsoft Graph or the Zoom API.'], vi: ['Teams hoặc Zoom nhận cuộc họp', 'Qua Microsoft Graph hoặc Zoom API.'], log: [['integrations', 'Teams meeting created', 'ok', 180]] },
+      { on: ['an'], run: [['meet-an']], en: ['Progress shows in analytics', 'Each company sees only its own learners.'], vi: ['Tiến độ hiện trong analytics', 'Mỗi công ty chỉ thấy học viên của mình.'], log: [['analytics', 'progress updated, acme-sg', 'ok', 40]] }
     ] }
 };
+/* ---------- systems renderer: named boxes, lines between them, one drawing for wide screens and one for phones ---------- */
+Object.assign(FI, {
+  cam: '<rect x="2.5" y="7" width="13" height="10" rx="2"/><path d="M15.5 11l6-3.5v9l-6-3.5"/>',
+  box: '<path d="M4 7.5l8-4 8 4v9l-8 4-8-4z"/><path d="M4 7.5l8 4 8-4M12 11.5v9"/>',
+  book: '<path d="M12 6c-2-1.6-5-2-8-2v14c3 0 6 .4 8 2 2-1.6 5-2 8-2V4c-3 0-6 .4-8 2zM12 6v14"/>',
+  call: '<rect x="3" y="6" width="12" height="12" rx="2.5"/><path d="M15 11l6-3.5v9L15 13"/>',
+  push: '<circle cx="12" cy="12" r="2"/><path d="M8 8a5.6 5.6 0 0 0 0 8M16 8a5.6 5.6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>'
+});
+/* a line through points, with soft corners */
+const gPath = (p, r = 9) => p.map(([x, y], i) => {
+  if (!i) return `M${x} ${y}`; if (i === p.length - 1) return `L${x} ${y}`;
+  const toward = ([a, b]) => { const d = Math.hypot(a - x, b - y), k = Math.min(r, d / 2) / d; return [x + (a - x) * k, y + (b - y) * k]; };
+  const a = toward(p[i - 1]), b = toward(p[i + 1]); return `L${a[0]} ${a[1]}Q${x} ${y} ${b[0]} ${b[1]}`;
+}).join('');
+const gTip = ([x0, y0], [x, y]) => { const d = Math.hypot(x - x0, y - y0), u = (x - x0) / d, v = (y - y0) / d; return `M${x} ${y}L${x - 11 * u - 6 * v} ${y - 11 * v + 6 * u}L${x - 11 * u + 6 * v} ${y - 11 * v - 6 * u}Z`; };
+/* a box: icon beside the words, or above them (v) when there is little width */
+const gBox = (h, id, [x, y, w, ht, v], ic, ti, su = '', o = '') => { const L = x - w / 2, T = y - ht / 2, [a, b, c] = ht < 78 ? [19, 43, 59] : [22, 52, 69];
+  return `<g class="g-n" data-id="${id}" data-on="${h.on(id)}"><rect class="bg" x="${L}" y="${T}" width="${w}" height="${ht}" rx="6"/>${v
+    ? `${ic ? sic(ic, x, T + a, 0.95) : o}<text class="ti" x="${x}" y="${T + b}" text-anchor="middle">${ti}</text>${su ? `<text class="su" x="${x}" y="${T + c}" text-anchor="middle">${su}</text>` : ''}`
+    : `${sic(ic, L + 27, y, 1.1)}<text class="ti" x="${L + 52}" y="${su ? y - 3 : y + 5}">${ti}</text>${su ? `<text class="su" x="${L + 52}" y="${y + 15}">${su}</text>` : ''}`}</g>`; };
+const gTxt = (c, x, y, s, a = 'start') => `<text class="${c}" x="${x}" y="${y}" text-anchor="${a}">${s}</text>`;
+/* one row of the order record: an empty ring until the step is reached, then a tick */
+/* no: the words for a step that was refused; a cross takes the place of the tick */
+const gRow = (x, y, s, from, no) => `<circle class="wk" cx="${x + 8}" cy="${y - 5}" r="8"/><g class="wd1${no ? ' yes' : ''}" data-from="${from}"><circle cx="${x + 8}" cy="${y - 5}" r="9"/><path d="M${x + 4} ${y - 5}l3 3 5.5-6"/></g>${no ? `<g class="wx"><circle cx="${x + 8}" cy="${y - 5}" r="9"/><path d="M${x + 4.5} ${y - 8.5}l7 7m0 -7l-7 7"/></g><text class="ws no" x="${x + 26}" y="${y}">${no}</text>` : ''}<text class="ws${no ? ' yes' : ''}" x="${x + 26}" y="${y}">${s}</text>`;
+
+/* the shop floor under the ERP picture. k: scale of the figures, x: where each thing stands, g: ground line */
+function gFloor(h, { x0, w, y, ht, g, lab, k, x }) {
+  const at = (px, py, s, inner, extra = '') => `<g transform="translate(${px} ${py}) scale(${s})"${extra}>${inner}</g>`;
+  const mv = (list, inner, cls = '') => `<g class="g-mv ${cls}" data-mv="${list.map((p) => p.map((n) => Math.round(n * 10) / 10).join(',')).join(' ')}">${inner}</g>`;
+  const L = [[x.rack, tr('Warehouse', 'Kho')], [x.mach, tr('Production', 'Sản xuất')], [x.amrL, 'AMR'], [x.humL, 'Humanoid'], [x.cus, tr('Customer', 'Khách')]];
+  const box = [[x.rack + 16 * k, g - 57 * k], [x.mach, g - 22 * k], [x.out, g - 22 * k], [x.amr[1], g - 35 * k], [x.hand, g - 47 * k]];
+  const amr = `<rect class="fl-s" x="-36" y="-21" width="72" height="15" rx="5"/><circle class="fl-h" cx="-20" cy="-6" r="6"/><circle class="fl-h" cx="20" cy="-6" r="6"/><rect class="fl-c" x="25" y="-17" width="7" height="5" rx="1.5"/>`;
+  const hum = `<rect class="fl-h" x="-11" y="-34" width="8" height="34" rx="3"/><rect class="fl-h" x="3" y="-34" width="8" height="34" rx="3"/><rect class="fl-s" x="-13" y="-65" width="26" height="34" rx="6"/><rect class="fl-s" x="-10" y="-86" width="20" height="18" rx="6"/><rect class="fl-c" x="-6" y="-80" width="12" height="5" rx="2.5"/><rect class="fl-h" x="-20" y="-62" width="6" height="27" rx="3"/><g data-to="6"><rect class="fl-h" x="14" y="-62" width="6" height="27" rx="3"/></g><g data-from="7"><rect class="fl-h" x="11" y="-54" width="25" height="6" rx="3"/></g>`;
+  const cus = `<path class="fl-s" d="M-13 0V-50q0-12 13-12t13 12V0h-9v-28h-8V0z"/><circle class="fl-s" cx="0" cy="-75" r="10"/><g data-from="7"><rect class="fl-s" x="-32" y="-52" width="22" height="6" rx="3"/></g>`;
+  return `<g data-on="${h.on('floor')}"><rect class="fl-bg" x="${x0}" y="${y}" width="${w}" height="${ht}" rx="6"/>
+      <path class="fl-cone" data-on="${h.on('eye')}" d="M${x.eye} ${y + 16}L${x.cus - 40 * k} ${g}H${Math.min(x.cus + 40 * k, x0 + w - 6)}Z"/>
+      <path class="fl-g" d="M${x0 + 14} ${g}H${x0 + w - 14}"/><path class="fl-b" d="M${x.belt[0]} ${g - 4}H${x.belt[1]}"/><path class="fl-b2" d="M${x.belt[0]} ${g - 4}H${x.belt[1]}"/>
+      ${at(x.rack, g, k, `<path class="fl-ln" d="M-44 0V-78M44 0V-78M-46 -6H46M-46 -42H46"/><g class="fl-goods"><rect class="fl-h" x="-36" y="-31" width="22" height="23" rx="2"/><rect class="fl-s" x="-9" y="-28" width="20" height="20" rx="2"/><rect class="fl-h" x="16" y="-31" width="20" height="23" rx="2"/><rect class="fl-s" x="-35" y="-67" width="25" height="23" rx="2"/></g>`)}
+      ${at(x.mach, g, k, `<rect class="fl-h" x="-43" y="-62" width="9" height="62" rx="2"/><rect class="fl-h" x="34" y="-62" width="9" height="62" rx="2"/><rect class="fl-s" x="-47" y="-90" width="94" height="32" rx="6"/><rect class="fl-h" x="-6" y="-58" width="12" height="13" rx="2"/><g transform="translate(-26 -74)"><g class="fl-gear"><circle class="fl-k" r="10"/><path d="M-10 0H10M0 -10V10M-7 -7L7 7M7 -7L-7 7" fill="none" stroke="#cfd6dc" stroke-width="2"/><circle r="3.5" class="fl-c"/></g></g><rect class="fl-k" x="-6" y="-80" width="42" height="12" rx="3"/><g data-from="3" data-to="3"><rect class="fl-c" x="-3" y="-77" width="36" height="6" rx="2"/></g>`)}
+      ${mv([0, 0, 0, 0, 0, 0, 1, 1, 1].map((i) => [x.amr[i], g]), `<g transform="scale(${k})">${amr}</g>`)}
+      ${at(x.cus, g, k, cus)}
+      ${mv([0, 0, 0, 0, 0, 0, 0, 1, 1].map((i) => [x.hum[i], g]), `<g transform="scale(${k})">${hum}</g>`)}
+      <g class="fl-goods">${mv([0, 0, 0, 1, 2, 2, 3, 4, 4].map((i) => box[i]), `<g transform="scale(${k})"><rect x="-15" y="-14" width="30" height="28" rx="3"/><path d="M-15 -5H15"/><g data-from="4"><path class="rb" d="M0 -14V14M0 -14c-9 -9 -13 0 0 0c13 0 9 -9 0 0"/></g></g>`, 'fl-box')}</g>
+      ${at(x.eye, y, k, '<rect class="fl-h" x="-4" y="0" width="8" height="9"/><rect class="fl-s" x="-15" y="7" width="30" height="13" rx="4"/><circle class="fl-c" cx="0" cy="20" r="4.5"/>')}
+      ${L.map(([px, s]) => gTxt('fl-t', px, lab, s, 'middle')).join('')}</g>`;
+}
+const SCENES = {
+  factory: (h) => {
+    const N = { cust: ['server', tr('Customer ERP', 'ERP của khách'), tr('sends orders in', 'gửi đơn sang')], screen: ['web', tr('Our ERP screen', 'Giao diện ERP'), tr('orders typed in here', 'nhập đơn tại đây')], cam: ['cam', 'Camera AI Tracking', tr('follows the customer', 'theo dõi khách hàng')], mes: ['gear', 'MES', tr('runs production', 'điều phối sản xuất')], wms: ['box', 'WMS', tr('stock and goods', 'tồn kho và hàng')] };
+    const S = { ...N, screen: ['web', tr('Our ERP screen', 'Giao diện ERP'), tr('typed in here', 'nhập đơn ở đây')], cam: ['cam', 'Camera AI', 'Tracking'], mes: ['gear', 'MES', tr('production', 'sản xuất')], wms: ['box', 'WMS', tr('stock', 'tồn kho')] };
+    const wms = (id, p, n) => gBox(h, id, p, ...n).replace(/<text class="su"([^>]*)>.*?<\/text>/, (m, at) => `<text class="su only-in"${at}>${n[2]}</text><text class="su only-out"${at}>${tr('out of stock', 'hết hàng')}</text>`);
+    const rows = [[tr('Stock checked', 'Đã kiểm tồn kho'), 1, tr('Not enough stock', 'Không đủ hàng')], [tr('Order created', 'Đã tạo đơn'), 2], [tr('Production done', 'Sản xuất xong'), 4], [tr('Gift delivered', 'Đã giao quà'), 7]];
+    const win = (x, y, w, ht, bar, at) => `<g class="g-w" data-on="${h.on('erp')}"><rect class="bg" x="${x}" y="${y}" width="${w}" height="${ht}" rx="6"/><path class="bar" d="M${x + 1} ${y + bar}V${y + 6}q0 -5 5 -5H${x + w - 6}q5 0 5 5V${y + bar}Z"/>${gTxt('wt', x + w / 2, y + bar / 2 + 6, tr('Our ERP server', 'Server ERP của chúng tôi'), 'middle')}${rows.map(([s, f, no], i) => gRow(...at(i), s, f, no)).join('')}</g>`;
+    return {
+      label: tr('Orders come from the customer ERP or our ERP screen. Our ERP server talks to Camera AI Tracking, MES and WMS over REST API. MES and WMS run the warehouse, production, AMR and humanoid robot until the customer has the gift.', 'Đơn đến từ ERP của khách hoặc màn hình ERP của chúng tôi. Server ERP làm việc với Camera AI Tracking, MES và WMS qua REST API. MES và WMS điều phối kho, sản xuất, xe AMR và robot humanoid đến khi khách nhận quà.'),
+      wd: { vb: [960, 556], e: { 'cust-erp': [[210, 118], [292, 118]], 'screen-erp': [[210, 244], [292, 244]], 'erp-cam': [[506, 70], [676, 70]], 'erp-mes': [[506, 181], [676, 181]], 'erp-wms': [[506, 292], [676, 292]], 'mes-wms': [[784, 213], [784, 260]], 'wms-floor': [[784, 324], [784, 384]], 'cam-eye': [[892, 70], [920, 70], [920, 384]] },
+        over: () => `${gBox(h, 'cust', [112, 118, 196, 64], ...N.cust)}${gBox(h, 'screen', [112, 244, 196, 64], ...N.screen)}${win(292, 34, 214, 294, 46, (i) => [314, 130 + i * 50])}${gBox(h, 'cam', [784, 70, 216, 64], ...N.cam)}${gBox(h, 'mes', [784, 181, 216, 64], ...N.mes)}${wms('wms', [784, 292, 216, 64], N.wms)}
+          ${gTxt('g-l', 591, 60, tr('photo, position', 'ảnh, vị trí khách'), 'middle')}${gTxt('g-l', 591, 171, tr('order, gift, status', 'đơn, quà, trạng thái'), 'middle')}${gTxt('g-l', 591, 282, tr('stock check', 'kiểm tra tồn kho'), 'middle')}
+          ${gFloor(h, { x0: 14, w: 932, y: 384, ht: 160, g: 506, lab: 530, k: 1.08, x: { rack: 120, mach: 320, belt: [186, 424], out: 404, amr: [500, 612], amrL: 540, hum: [702, 806], humL: 730, hand: 849, cus: 888, eye: 920 } })}` },
+      nr: { vb: [360, 478], e: { 'cust-erp': [[91, 56], [91, 84]], 'screen-erp': [[269, 56], [269, 84]], 'erp-wms': [[60, 200], [60, 228]], 'erp-mes': [[180, 200], [180, 228]], 'erp-cam': [[300, 200], [300, 228]], 'mes-wms': [[131, 264], [109, 264]], 'wms-floor': [[60, 300], [60, 328]], 'cam-eye': [[326, 300], [326, 328]] },
+        over: () => `${gBox(h, 'cust', [91, 30, 166, 52], ...S.cust)}${gBox(h, 'screen', [269, 30, 166, 52], ...S.screen)}${win(8, 84, 344, 116, 36, (i) => [24 + (i % 2) * 168, 148 + Math.floor(i / 2) * 34])}${wms('wms', [60, 264, 98, 72, 1], S.wms)}${gBox(h, 'mes', [180, 264, 98, 72, 1], ...S.mes)}${gBox(h, 'cam', [300, 264, 98, 72, 1], ...S.cam)}
+          ${gFloor(h, { x0: 4, w: 352, y: 328, ht: 146, g: 434, lab: 459, k: 0.8, x: { rack: 46, mach: 132, belt: [92, 188], out: 182, amr: [220, 222], amrL: 208, hum: [272, 284], humL: 262, hand: 308, cus: 327, eye: 326 } })}` }
+    };
+  },
+  nvr: (h) => {
+    const person = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><circle class="rc-p" cx="0" cy="-8" r="9"/><path class="rc-p" d="M-17 22c0-13 7-20 17-20s17 7 17 20z"/></g>`;
+    const cases = [['bad', tr('Stranger', 'Người lạ'), tr('not staff', 'không phải nhân viên')], ['bad', tr('Staff', 'Nhân viên'), tr('in a closed zone', 'vào khu vực cấm')], ['good', tr('Known person', 'Người quen'), tr('recognised', 'đã nhận ra')]];
+    const face = (i, x, y, k) => `${person(x, y, k)}<g data-from="1" data-to="1"><rect class="rc-sc" x="${x - 23 * k}" y="${y - 24 * k}" width="${46 * k}" height="${50 * k}" rx="4"/></g><path class="rc-f ${cases[i][0]}" data-from="2" d="M${x - 23 * k} ${y - 13 * k}v${-7 * k}q0 -4 4 -4h${7 * k}M${x + 12 * k} ${y - 24 * k}h${7 * k}q4 0 4 4v${7 * k}M${x + 23 * k} ${y + 15 * k}v${7 * k}q0 4 -4 4h${-7 * k}M${x - 12 * k} ${y + 26 * k}h${-7 * k}q-4 0 -4 -4v${-7 * k}"/>`;
+    const cam = (x, y, flip) => `<g class="g-cam" transform="translate(${x} ${y})${flip ? ' rotate(90)' : ''}"><path d="M-22 -3h5v-9h4v24h-4v-9h-5z"/><rect x="-13" y="-10" width="28" height="19" rx="4"/><path d="M15 -5l8 -4v17l-8 -4z"/></g>`;
+    const q = (x, y) => [-17, -5, 7].map((d) => `<rect class="q-m" x="${x + d}" y="${y - 7}" width="9" height="14" rx="2"/>`).join('');
+    const db = (x, y, w, ht) => { const L = x - w / 2, T = y - ht / 2, c = 9; return `<g class="g-n" data-id="db" data-on="${h.on('db')}"><path class="cy" d="M${L} ${T + c}v${ht - 2 * c}c0 5 ${w * 0.22} ${c} ${w / 2} ${c}s${w / 2} -4 ${w / 2} -${c}v-${ht - 2 * c}"/><ellipse class="cy" cx="${x}" cy="${T + c}" rx="${w / 2}" ry="${c}"/><text class="ti" x="${x}" y="${y + (ht < 78 ? 8 : 13)}" text-anchor="middle">PostgreSQL</text><text class="su db-ok" x="${x}" y="${y + (ht < 78 ? 24 : 30)}" text-anchor="middle">${tr('saved first', 'lưu trước')}</text></g><g class="db-x"><text x="${x}" y="${y + (ht < 78 ? 24 : 30)}" text-anchor="middle">${tr('down', 'đang sập')}</text><path d="M${L + w - 16} ${T - 6}l18 18m0 -18l-18 18"/></g>`; };
+    const web = (x, y, w, ht) => `<g class="g-w" data-on="${h.on('web')}"><rect class="bg" x="${x}" y="${y}" width="${w}" height="${ht}" rx="6"/><path class="bar" d="M${x + 1} ${y + 34}V${y + 6}q0 -5 5 -5H${x + w - 6}q5 0 5 5V${y + 34}Z"/>${gTxt('wt', x + 12, y + 23, tr('Browser', 'Trình duyệt'))}`;
+    const bell = (x, y) => `<g class="g-bell">${sic('bell', x, y, 1.15)}</g><g data-from="9" class="g-plus"><circle cx="${x + 13}" cy="${y - 11}" r="10"/><text x="${x + 13}" y="${y - 7}" text-anchor="middle">+1</text></g>`;
+    const G = (p) => gBox(h, 'gw', p, 'link', 'Gateway', tr('one format', 'một định dạng')), Q = (p) => gBox(h, 'q', p, '', 'RabbitMQ', tr('queue', 'hàng đợi'), q(p[0], p[1] - p[3] / 2 + (p[3] < 78 ? 19 : 22))), PR = (p) => gBox(h, 'p', p, 'server', 'Processor', tr('once only', 'đúng một lần')).replace(/<text class="su"([^>]*)>(.*?)<\/text>/, (m, a, s) => `<text class="su yes"${a}>${s}</text><text class="su no"${a}>${tr('cannot save', 'không lưu được')}</text>`), SR = (p) => gBox(h, 's', p, 'push', 'SignalR', tr('live push', 'đẩy trực tiếp'));
+    const ys = [116, 226, 336];
+    return {
+      label: tr('Three cameras feed the recorder. Our camera server subscribes to the recorder, receives events for strangers, staff in the wrong zone and known people, then runs them through the gateway, queue, processor, database and SignalR to the browser.', 'Ba camera đưa hình về đầu ghi. Camera server đăng ký nghe đầu ghi, nhận sự kiện người lạ, nhân viên sai khu vực và người quen, rồi chuyển qua gateway, hàng đợi, processor, database và SignalR tới trình duyệt.'),
+      wd: { vb: [14, 0, 1030, 420], e: { c1: [[74, 116], [112, 116]], c2: [[74, 226], [112, 226]], c3: [[74, 336], [112, 336]], sub: [[444, 132], [336, 132]], evt: [[336, 176], [444, 176]], 'gw-q': [[554, 154], [598, 154]], 'q-p': [[708, 154], [752, 154]], 'p-db': [[784, 197], [784, 236], [653, 236], [653, 268]], 'p-s': [[828, 197], [828, 268]], 's-web': [[862, 311], [906, 311]] },
+        under: () => `<rect class="g-grp" x="418" y="22" width="462" height="376" rx="6"/>${gTxt('g-h', 438, 50, tr('Our camera server', 'Camera server của chúng tôi'))}`,
+        over: () => `<g data-on="${h.on('rec')}"><rect class="rc-bg" x="112" y="22" width="224" height="376" rx="6"/></g>${gTxt('rc-t', 128, 50, tr('Recorder (NVR)', 'Đầu ghi (NVR)'))}
+          ${ys.map((y, i) => `<g data-on="${h.on('cams')}">${cam(44, y)}</g>${gTxt('g-l', 46, y + 32, 'Cam ' + ['03', '14', '21'][i], 'middle')}<rect class="rc-tile" x="124" y="${y - 47}" width="200" height="94" rx="4"/>${face(i, 154, y, 1)}${gTxt('rc-n', 184, y - 3, cases[i][1])}${gTxt('rc-s', 184, y + 16, cases[i][2])}`).join('')}
+          ${gTxt('g-l', 377, 122, tr('subscribe', 'đăng ký'), 'middle')}${gTxt('g-l', 377, 195, tr('events', 'sự kiện'), 'middle')}
+          ${G([499, 154, 110, 86, 1])}${Q([653, 154, 110, 86, 1])}${gTxt('q-n', 653, 102, '', 'middle')}${PR([807, 154, 110, 86, 1])}${db(653, 311, 112, 86)}${SR([807, 311, 110, 86, 1])}
+          ${web(906, 214, 130, 184)}<g data-from="9"><rect class="br-new" x="918" y="302" width="106" height="20" rx="4"/><circle class="br-dot" cx="929" cy="312" r="3.5"/><path d="M939 312h70" stroke="var(--on-signal)" stroke-width="3" stroke-linecap="round"/></g><rect class="br-row" x="918" y="330" width="106" height="20" rx="4"/><rect class="br-row" x="918" y="358" width="106" height="20" rx="4"/></g>${bell(971, 276)}` },
+      nr: { vb: [360, 532], e: { c1: [[63, 38], [63, 60]], c2: [[180, 38], [180, 60]], c3: [[297, 38], [297, 60]], sub: [[48, 284], [48, 218]], evt: [[82, 218], [82, 284]], 'gw-q': [[114, 318], [131, 318]], 'q-p': [[229, 318], [246, 318]], 'p-db': [[278, 352], [278, 366], [180, 366], [180, 382]], 'p-s': [[312, 352], [312, 382]], 's-web': [[295, 450], [295, 478]] },
+        under: () => `<rect class="g-grp" x="6" y="248" width="348" height="212" rx="6"/>${gTxt('g-h', 344, 271, tr('Our camera server', 'Camera server của chúng tôi'), 'end')}`,
+        over: () => `<g data-on="${h.on('rec')}"><rect class="rc-bg" x="6" y="60" width="348" height="158" rx="6"/></g>${gTxt('rc-t', 20, 82, tr('Recorder (NVR)', 'Đầu ghi (NVR)'))}
+          ${[63, 180, 297].map((x, i) => `<g data-on="${h.on('cams')}">${cam(x, 18, 1)}</g>${gTxt('g-l', x + 18, 22, ['03', '14', '21'][i])}<rect class="rc-tile" x="${x - 52}" y="92" width="104" height="116" rx="4"/>${face(i, x, 123, 0.85)}${gTxt('rc-n', x, 168, cases[i][1], 'middle')}${[tr(['not staff'], ['không phải', 'nhân viên']), tr(['in a closed', 'zone'], ['vào khu vực', 'không được phép']), [cases[2][2]]][i].map((w, n) => gTxt('rc-s', x, 184 + n * 15, w, 'middle')).join('')}`).join('')}
+          ${gTxt('g-l', 92, 238, tr('subscribe, then events', 'đăng ký, rồi nhận sự kiện'))}
+          ${G([65, 318, 98, 68, 1])}${Q([180, 318, 98, 68, 1])}${gTxt('q-n', 166, 373, '', 'end')}${PR([295, 318, 98, 68, 1])}${db(180, 416, 98, 68)}${SR([295, 416, 98, 68, 1])}
+          ${gBox(h, 'web', [180, 503, 348, 50], 'bell', tr('Browser', 'Trình duyệt'), tr('live view and alert list', 'màn hình live và danh sách cảnh báo'))}<g data-from="9" class="g-plus"><circle cx="46" cy="492" r="10"/><text x="46" y="496" text-anchor="middle">+1</text></g>` }
+    };
+  },
+  lanes: (h) => {
+    const C = [['Singapore', 'Singapore'], ['Japan', 'Nhật Bản'], ['Vietnam', 'Việt Nam'], ['Australia', 'Úc'], ['United States', 'Mỹ'], ['United Kingdom', 'Anh']].map((c) => tr(...c)), W = [118, 146, 92, 126, 78, 152];
+    const pill = (i, x, y, w, ht, s) => `<g class="g-n${i ? ' g-oth' : ' g-me'}" data-on="${i ? '-1' : h.on('me')}"><rect class="bg" x="${x - w / 2}" y="${y - ht / 2}" width="${w}" height="${ht}" rx="5"/><text class="ti" x="${x}" y="${y + 5}" text-anchor="middle">${s || C[i]}</text></g>`;
+    const q = (x, y) => [-17, -5, 7].map((d) => `<rect class="q-m" x="${x + d}" y="${y - 7}" width="9" height="14" rx="2"/>`).join('');
+    const an = (x, y, w, ht, k, dy = 23) => `<g class="g-w" data-on="${h.on('an')}"><rect class="bg" x="${x}" y="${y}" width="${w}" height="${ht}" rx="6"/><path class="bar" d="M${x + 1} ${y + 36}V${y + 6}q0 -5 5 -5H${x + w - 6}q5 0 5 5V${y + 36}Z"/>${gTxt('wt', x + 16, y + 24, 'Analytics')}${C.map((c, i) => `<text class="g-l${i ? '' : ' me'}" x="${x + 16}" y="${y + 60 + i * dy - (23 - dy)}">${c}</text><rect class="an-bar${i ? '' : ' me'}" x="${x + 134}" y="${y + 50 + i * dy - (23 - dy)}" width="${W[i] * k}" height="11" rx="3"/>`).join('')}</g>`;
+    const Y = (i) => 40 + i * 58;
+    return {
+      label: tr('Six client companies share one gateway. A learner from Singapore passes it into the course service, the queue, Teams or Zoom, and analytics, without touching the other companies’ data.', 'Sáu công ty khách dùng chung một gateway. Học viên ở Singapore đi qua đó vào course service, hàng đợi, Teams hoặc Zoom rồi analytics, không đụng dữ liệu công ty khác.'),
+      wd: { vb: [960, 370], e: { 'me-gw': [[164, 40], [242, 40]], x1: [[164, 98], [242, 98]], x2: [[164, 156], [242, 156]], x3: [[164, 214], [242, 214]], x4: [[164, 272], [242, 272]], x5: [[164, 330], [242, 330]], 'gw-course': [[362, 98], [414, 98]], 'course-q': [[507, 134], [507, 236]], 'q-meet': [[592, 272], [696, 272]], 'meet-an': [[790, 236], [790, 200]] },
+        over: () => `${C.map((c, i) => pill(i, 90, Y(i), 148, 42)).join('')}<g class="g-n" data-on="${h.on('gw')}"><rect class="bg" x="242" y="14" width="120" height="342" rx="6"/>${sic('link', 302, 158, 1.3)}<text class="ti" x="302" y="200" text-anchor="middle">Gateway</text><text class="su" x="302" y="219" text-anchor="middle">${tr('finds the tenant', 'xác định tenant')}</text></g>
+          ${gBox(h, 'course', [507, 98, 186, 72], 'book', 'Course service', tr('per tenant', 'riêng từng tenant'))}${gBox(h, 'q', [507, 272, 170, 80, 1], '', 'RabbitMQ', tr('slow work waits here', 'việc chậm chờ ở đây'), q(507, 254))}${gBox(h, 'meet', [790, 272, 188, 72], 'call', tr('Teams or Zoom', 'Teams hoặc Zoom'), tr('makes the meeting', 'tạo cuộc họp'))}${an(634, 14, 312, 186, 1.02)}` },
+      nr: { vb: [360, 494], e: { 'me-gw': [[33, 54], [33, 80]], x1: [[92, 54], [92, 80]], x2: [[151, 54], [151, 80]], x3: [[209, 54], [209, 80]], x4: [[268, 54], [268, 80]], x5: [[327, 54], [327, 80]], 'gw-course': [[92, 130], [92, 156]], 'course-q': [[172, 192], [188, 192]], 'q-meet': [[268, 228], [268, 254]], 'meet-an': [[180, 304], [180, 330]] },
+        over: () => `${gTxt('g-l', 8, 14, tr('Client companies', 'Các công ty khách'))}${['SG', 'JP', 'VN', 'AU', 'US', 'UK'].map((c, i) => pill(i, [33, 92, 151, 209, 268, 327][i], 38, 50, 32, c)).join('')}${gBox(h, 'gw', [180, 105, 344, 50], 'link', 'Gateway', tr('finds the tenant', 'xác định tenant'))}${gBox(h, 'course', [90, 192, 164, 72, 1], 'book', 'Course service', tr('per tenant', 'riêng từng tenant'))}${gBox(h, 'q', [270, 192, 164, 72, 1], '', 'RabbitMQ', tr('slow work waits here', 'việc chậm chờ ở đây'), q(270, 175))}${gBox(h, 'meet', [180, 279, 344, 50], 'call', tr('Teams or Zoom', 'Teams hoặc Zoom'), tr('makes the meeting', 'tạo cuộc họp'))}${an(8, 330, 344, 160, 1.24, 19)}` }
+    };
+  }
+};
+function systems(cfg) {
+  const idx = (f) => cfg.steps.map((s, i) => (f(s) ? i : -1)).filter((i) => i >= 0).join(' ') || '-1';
+  const runs = (s) => (s.run || []).flat();
+  const h = { on: (id) => idx((s) => (s.on || []).includes(id)) }, sc = SCENES[cfg.scene](h);
+  return ['wd', 'nr'].map((k) => { const v = sc[k];
+    const lines = Object.entries(v.e).map(([id, p]) => `<path class="g-e" data-e="${id}" data-id="${id}" data-on="${idx((s) => runs(s).some((r) => r === id || r === '-' + id))}" d="${gPath(p)}"/><path class="g-a" data-id="+${id}" data-on="${idx((s) => runs(s).includes(id))}" d="${gTip(p[p.length - 2], p[p.length - 1])}"/><path class="g-a" data-id="-${id}" data-on="${idx((s) => runs(s).includes('-' + id))}" d="${gTip(p[1], p[0])}"/>`).join('');
+    return `<svg class="stg g ${k}" viewBox="${v.vb.length > 2 ? v.vb.join(' ') : '0 0 ' + v.vb.join(' ')}" role="img" aria-label="${sc.label}">${v.under ? v.under() : ''}${lines}<g class="g-pks"></g>${v.over()}</svg>`; }).join('');
+}
+/* packets travel along the lines of the current step, one group after another; nothing is left on the picture afterwards */
+function runPackets(sv, groups, alive) {
+  const layer = $('.g-pks', sv); if (!layer) return; layer.innerHTML = '';
+  if (reduce || !groups || !groups.length || !sv.getClientRects().length) return;
+  let g = 0; const go = () => {
+    if (!alive() || g >= groups.length) { layer.innerHTML = ''; return; }
+    const set = groups[g++].map((r) => { const back = r[0] === '-', path = $(`[data-e="${back ? r.slice(1) : r}"]`, sv), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', '7'); c.setAttribute('class', 'g-pk'); layer.appendChild(c); return { path, c, back, len: path.getTotalLength() }; });
+    const ms = Math.min(1000, Math.max(520, Math.max(...set.map((x) => x.len)) * 5)), t0 = performance.now();
+    const tick = (now) => { if (!alive()) return; const k = Math.min(1, Math.max(0, (now - t0) / ms)), e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
+      set.forEach((x) => { const pt = x.path.getPointAtLength(x.len * (x.back ? 1 - e : e)); x.c.setAttribute('cx', pt.x); x.c.setAttribute('cy', pt.y); });
+      if (k < 1) requestAnimationFrame(tick); else { layer.innerHTML = ''; go(); } };
+    requestAnimationFrame(tick);
+  }; go();
+}
 /* Renderers: fixed in code, one per kind of picture. The admin never sends markup, only the scenario above. */
 const RENDERERS = {
   'envelope': (cfg) => SVG('stg-port', `<path class="sg-line dash" d="M60 120H580"/>
@@ -1868,112 +2572,165 @@
       ${box(255, 120, 62, 62, '2', tr('Next.js site', 'Site Next.js'), 'web')}
       ${box(355, 120, 62, 62, '3', '.NET API', 'server')}
       ${cyl(460, 124, '4', 'PostgreSQL')}
-      <g data-from="4" class="sg-badge"><rect x="408" y="44" width="104" height="24" rx="12"/><text x="460" y="60" text-anchor="middle">${tr('deletes in 6 months', 'tự xóa sau 6 tháng')}</text></g>
-      <g data-on="5"><rect class="sg-box" x="556" y="78" width="52" height="88" rx="10"/><path class="sg-line" d="M574 154h16"/></g><text class="sg-t" x="582" y="190" text-anchor="middle">Admin</text>
-      <g data-from="5" class="sg-badge"><rect x="550" y="96" width="64" height="22" rx="11"/><text x="582" y="111" text-anchor="middle">2FA ✓</text></g>
+      <g data-from="4" class="sg-badge"><rect x="397" y="40" width="126" height="24" rx="6"/><text x="460" y="56" text-anchor="middle">${tr('deletes in 6 months', 'tự xóa sau 6 tháng')}</text></g>
+      <g data-on="5"><rect class="sg-box" x="556" y="78" width="52" height="88" rx="6"/><path class="sg-line" d="M574 154h16"/></g><text class="sg-t" x="582" y="190" text-anchor="middle">Admin</text>
+      <g data-from="5" class="sg-badge"><rect x="550" y="96" width="64" height="22" rx="4"/><text x="582" y="111" text-anchor="middle">2FA ✓</text></g>
       <g class="sg-tok"><rect x="-13" y="-9" width="26" height="18" rx="2"/><path d="M-13 -9l13 10 13-10"/></g>`, tr('A message travels from the visitor through Cloudflare, the site and the API into the database, then to the admin.', 'Tin nhắn đi từ khách qua Cloudflare, site và API vào database, rồi tới admin.')),
-  'conveyor': (cfg) => SVG('stg-fac', `<rect class="sg-belt" x="16" y="214" width="608" height="22" rx="11"/><path class="sg-run" d="M30 225H610"/>
-      ${box(70, 96, 66, 62, '0', tr('Customer ERP', 'ERP của khách'), 'server')}
-      <g data-on="1"><rect class="sg-box" x="160" y="56" width="128" height="86" rx="12"/></g><text class="sg-tb" x="224" y="78" text-anchor="middle">${tr('Our server', 'Server của chúng tôi')}</text>
-      ${[[tr('Received', 'Đã nhận'), 1], [tr('Production', 'Sản xuất'), 2], [tr('Warehouse', 'Kho'), 3]].map(([l, f], i) => `<g data-from="${f}" class="sg-led"><circle cx="178" cy="${96 + i * 16}" r="5"/></g><text class="sg-t sm" x="190" y="${100 + i * 16}">${l}</text>`).join('')}
-      <g data-on="2" class="sg-mes"><rect class="sg-box" x="324" y="64" width="72" height="72" rx="12"/><g class="sg-spin">${sic('gear', 360, 100, 1.5)}</g></g><text class="sg-t" x="360" y="158" text-anchor="middle">MES</text>
-      <g data-on="3"><rect class="sg-box" x="436" y="60" width="90" height="80" rx="10"/><path class="sg-line" d="M446 88h70M446 114h70"/></g><g data-from="3" class="sg-crate"><rect x="452" y="96" width="18" height="16" rx="2"/></g><text class="sg-t" x="481" y="158" text-anchor="middle">WMS</text>
-      <g data-on="4"><rect class="sg-screen" x="550" y="66" width="78" height="54" rx="6"/></g><text class="sg-scr" x="589" y="90" text-anchor="middle">ORD-1042</text><text class="sg-scr sm" x="589" y="106" text-anchor="middle"><tspan data-from="1" data-to="2">${tr('in production', 'đang sản xuất')}</tspan><tspan data-from="3" x="589">${tr('in warehouse', 'đã vào kho')}</tspan></text><text class="sg-t" x="589" y="158" text-anchor="middle">${tr('Floor screen', 'Màn hình xưởng')}</text>
-      <g class="sg-tok crate"><rect x="-15" y="-13" width="30" height="26" rx="3"/><path d="M-15 -4h30"/><text x="0" y="9" text-anchor="middle">1042</text></g>`, tr('An order box moves along a conveyor from the ERP through our server, production and the warehouse to the floor screen.', 'Một thùng hàng chạy trên băng chuyền từ ERP qua server, sản xuất và kho tới màn hình xưởng.')),
-  'camera-db': (cfg) => SVG('stg-nvr', `<path class="sg-line dash" d="M160 112H600M420 166V176"/>
-      <g data-on="0"><rect class="sg-cam" x="16" y="38" width="140" height="148" rx="10"/></g><circle class="sg-face" cx="86" cy="98" r="20"/><path class="sg-face" d="M50 168c4-24 18-36 36-36s32 12 36 36"/><g data-from="0" data-to="0" class="sg-scan"><rect x="58" y="70" width="56" height="58" rx="4"/></g><text class="sg-t" x="86" y="208" text-anchor="middle">${tr('Recorder', 'Đầu ghi')}</text>
-      ${box(212, 112, 56, 56, '1', 'Gateway', 'link')}
-      <g data-on="2"><rect class="sg-box" x="270" y="92" width="96" height="40" rx="20"/></g><g class="sg-q"><rect x="282" y="104" width="14" height="16" rx="2"/><rect x="300" y="104" width="14" height="16" rx="2"/></g><text class="sg-t" x="318" y="158" text-anchor="middle">RabbitMQ</text><text class="sg-qn" x="318" y="84" text-anchor="middle" id="q-n"></text>
-      ${box(420, 112, 56, 56, '3', 'Processor', 'server')}
-      <g data-on="4" class="sg-db"><path class="sg-box" d="M396 178v34c0 4 10.7 8 24 8s24-4 24-8v-34"/><ellipse class="sg-box" cx="420" cy="178" rx="24" ry="8"/></g><g class="sg-x"><path d="M408 186l24 24M432 186l-24 24"/></g><text class="sg-t" x="470" y="208">PostgreSQL</text>
-      ${box(520, 112, 56, 56, '5', 'SignalR', 'link')}
-      <g data-on="6">${sic('bell', 604, 112, 1.6)}</g><g data-from="6" class="sg-badge"><rect x="606" y="80" width="28" height="20" rx="10"/><text x="620" y="94" text-anchor="middle">+1</text></g>
-      <g class="sg-tok"><circle r="8"/></g>`, tr('An event travels from the camera recorder through the gateway, the queue and the processor, is saved, then rings the bell in the browser.', 'Một sự kiện đi từ đầu ghi qua gateway, queue và processor, được lưu, rồi làm chuông kêu trên trình duyệt.')),
   'pc-grid': (cfg) => SVG('stg-qc', `${Array.from({ length: 60 }, (_, i) => `<rect class="sg-pc" data-pc="${i}" x="${18 + (i % 10) * 26}" y="${30 + Math.floor(i / 10) * 26}" width="20" height="15" rx="3"/>`).join('')}
       <text class="sg-t sm" x="18" y="200">${tr('Each square stands for about', 'Mỗi ô là khoảng')}</text><text class="sg-t sm" x="18" y="216">${tr('85 of the 5,070 computers', '85 trong 5.070 máy')}</text>
-      <rect class="sg-card" x="300" y="22" width="322" height="200" rx="14"/>
+      <rect class="sg-card" x="300" y="22" width="322" height="200" rx="6"/>
       <g data-show="0">${['Disk health', 'Memory', 'Battery', 'Drivers'].map((x, i) => `<rect class="sg-chk" x="324" y="${56 + i * 34}" width="16" height="16" rx="4"/><text class="sg-tb" x="352" y="${69 + i * 34}">${x}</text>`).join('')}<text class="sg-t" x="324" y="44">${tr('Checklist: office laptop, v3', 'Checklist: laptop văn phòng, v3')}</text></g>
-      <g data-show="1"><text class="sg-big" x="461" y="118" text-anchor="middle" id="qc-n">0</text><text class="sg-t" x="461" y="146" text-anchor="middle">${tr('computers checked', 'máy đã kiểm')}</text></g>
+      <g data-show="1"><text class="sg-big qc-n" x="461" y="118" text-anchor="middle">0</text><text class="sg-t" x="461" y="146" text-anchor="middle">${tr('computers checked', 'máy đã kiểm')}</text></g>
       <g data-show="2"><text class="sg-big" x="461" y="118" text-anchor="middle">201</text><text class="sg-t" x="461" y="146" text-anchor="middle">POST /results, PC-0412</text></g>
       <g data-show="3"><text class="sg-t" x="324" y="44">${tr('PC-0412, last 7 runs', 'PC-0412, 7 lần gần nhất')}</text>${[60, 64, 58, 70, 66, 72, 40].map((h, i) => `<rect class="sg-bar${i === 6 ? ' bad' : ''}" x="${340 + i * 38}" y="${196 - h * 1.8}" width="22" height="${h * 1.8}" rx="3"/>`).join('')}</g>
       <g data-show="4"><rect class="sg-xl" x="410" y="58" width="102" height="118" rx="8"/><path class="sg-xlg" d="M410 96h102M410 124h102M410 152h102M444 58v118M478 58v118"/><text class="sg-t" x="461" y="200" text-anchor="middle">qc-report.xlsx, 5,070 ${tr('rows', 'dòng')}</text></g>
       <g class="sg-tok ring"><rect x="-14" y="-11" width="28" height="22" rx="5"/></g>`, tr('A grid of computers turns green as the agents report their checks.', 'Lưới máy tính chuyển xanh khi agent báo kết quả.')),
-  'two-tanks': (cfg) => SVG('stg-nhg', `<rect class="sg-tank" x="28" y="36" width="112" height="164" rx="14"/><rect class="sg-lv lv-a" x="34" y="42" width="100" height="152" rx="10"/><text class="sg-t" x="84" y="224" text-anchor="middle">${tr('Legacy system', 'Hệ thống cũ')}</text>
+  'two-tanks': (cfg) => SVG('stg-nhg', `<rect class="sg-tank" x="28" y="36" width="112" height="164" rx="6"/><rect class="sg-lv lv-a" x="34" y="42" width="100" height="152" rx="6"/><text class="sg-t" x="84" y="224" text-anchor="middle">${tr('Legacy system', 'Hệ thống cũ')}</text>
       <path class="sg-pipe" d="M140 118H500"/>
       ${[[220, tr('Export', 'Xuất'), '1'], [320, tr('Map and clean', 'Ánh xạ, làm sạch'), '2'], [420, tr('Check', 'Đối soát'), '4']].map(([x, l, on]) => `<g data-on="${on}"><circle class="sg-box" cx="${x}" cy="118" r="18"/></g><text class="sg-t" x="${x}" y="160" text-anchor="middle">${l}</text>`).join('')}
-      <rect class="sg-tank" x="500" y="36" width="112" height="164" rx="14"/><rect class="sg-lv lv-b" x="506" y="42" width="100" height="152" rx="10"/><text class="sg-t" x="556" y="224" text-anchor="middle">${tr('New LMS', 'LMS mới')}</text>
-      <g data-from="4" class="sg-badge"><rect x="372" y="62" width="96" height="24" rx="12"/><text x="420" y="78" text-anchor="middle">1,000 = 1,000</text></g>
+      <rect class="sg-tank" x="500" y="36" width="112" height="164" rx="6"/><rect class="sg-lv lv-b" x="506" y="42" width="100" height="152" rx="6"/><text class="sg-t" x="556" y="224" text-anchor="middle">${tr('New LMS', 'LMS mới')}</text>
+      <g data-from="4" class="sg-badge"><rect x="372" y="62" width="96" height="24" rx="6"/><text x="420" y="78" text-anchor="middle">1,000 = 1,000</text></g>
       <g data-from="5" class="sg-ppl">${[0, 1, 2, 3].map((i) => sic('user', 526 + i * 20, 22, 0.8)).join('')}</g>
       <g class="sg-tok blk"><rect x="-17" y="-10" width="34" height="20" rx="4"/></g>`, tr('Records flow in batches from the legacy tank, through export, mapping and checks, into the new LMS tank.', 'Dữ liệu chảy theo lô từ bồn cũ, qua xuất, ánh xạ và đối soát, vào bồn LMS mới.')),
-  'lanes': (cfg) => SVG('stg-cur', `${['SG', 'JP', 'VN', 'AU', 'US', 'UK'].map((c, i) => `<g class="sg-ten t${i}${i === 0 ? ' me' : ''}"><rect x="18" y="${22 + i * 34}" width="92" height="26" rx="13"/><text x="64" y="${39 + i * 34}" text-anchor="middle">${tr('Client', 'Khách')} ${c}</text></g>`).join('')}
-      <g data-on="1"><rect class="sg-gate" x="160" y="22" width="26" height="196" rx="8"/></g><text class="sg-t" x="173" y="238" text-anchor="middle">Gateway</text>
-      ${box(290, 72, 104, 56, '2', '', '')}<text class="sg-tb" x="290" y="77" text-anchor="middle">${tr('Course service', 'Course service')}</text>
-      <g data-on="3"><rect class="sg-box" x="244" y="156" width="92" height="40" rx="20"/></g><text class="sg-tb" x="290" y="181" text-anchor="middle">RabbitMQ</text>
-      ${box(430, 176, 108, 50, '4', '', '')}<text class="sg-tb" x="430" y="181" text-anchor="middle">Teams, Zoom</text>
-      <rect class="sg-card" x="392" y="26" width="230" height="102" rx="12"/><text class="sg-t" x="408" y="50">Analytics</text>
-      ${[0, 1, 2, 3, 4, 5].map((i) => `<rect class="sg-seg t${i}${i === 0 ? ' me' : ''}" x="408" y="${62 + i * 9.5}" width="${[60, 140, 96, 120, 80, 150][i]}" height="6" rx="3"/>`).join('')}
-      <path class="sg-line dash" d="M110 35H160M186 72H238M290 100V156M336 176H376M484 176H560V128"/>
-      <g class="sg-tok ten"><circle r="10"/></g>`, tr('A learner from one client company passes the gateway into the course service, the queue, Teams or Zoom, and analytics, on its own lane.', 'Học viên của một công ty khách đi qua gateway vào course service, queue, Teams hoặc Zoom, rồi analytics, trên làn riêng.'))
+  'systems': (cfg) => systems(cfg)
+};
+/* phone drawings of the three older simulations: same parts, stacked for a narrow screen */
+const PHONE = {
+  'envelope': () => { const mv = [[60, 34], [180, 34], [300, 34], [300, 170], [180, 170], [60, 240]].map((p) => p.join(',')).join(' ');
+    return `<svg class="stg stg-port nr" viewBox="0 0 360 320" role="img" aria-label="${tr('A message travels from the visitor through Cloudflare, the site and the API into the database, then to the admin.', 'Tin nhắn đi từ khách qua Cloudflare, site và API vào database, rồi tới admin.')}"><path class="sg-line dash" d="M94 86H154M206 86H266M300 142V188M266 222H206M154 222H94"/>
+      ${box(60, 86, 62, 62, '0', tr('Visitor', 'Khách'), 'user')}<g data-on="1"><rect class="sg-wall" x="163" y="50" width="34" height="74" rx="6"/></g><text class="sg-t" x="180" y="144" text-anchor="middle">Cloudflare</text>
+      <g data-from="1" data-to="1" class="sg-bot"><rect x="118" y="56" width="22" height="15" rx="2"/><path d="M118 56l11 8 11-8"/><text x="129" y="50" text-anchor="middle">bot</text></g>
+      ${box(300, 86, 62, 62, '2', tr('Next.js site', 'Site Next.js'), 'web')}${box(300, 222, 62, 62, '3', '.NET API', 'server')}${cyl(180, 226, '4', 'PostgreSQL')}
+      <g data-from="4" class="sg-badge"><rect x="116" y="288" width="128" height="24" rx="6"/><text x="180" y="304" text-anchor="middle">${tr('deletes in 6 months', 'tự xóa sau 6 tháng')}</text></g>
+      <g data-on="5"><rect class="sg-box" x="29" y="178" width="62" height="88" rx="6"/><path class="sg-line" d="M52 256h16"/></g><text class="sg-t" x="60" y="286" text-anchor="middle">Admin</text><g data-from="5" class="sg-badge"><rect x="28" y="196" width="64" height="22" rx="4"/><text x="60" y="211" text-anchor="middle">2FA ✓</text></g>
+      <g class="sg-tok" data-mv="${mv}"><rect x="-13" y="-9" width="26" height="18" rx="2"/><path d="M-13 -9l13 10 13-10"/></g></svg>`; },
+  'pc-grid': () => { const wide = RENDERERS['pc-grid'](), i = wide.indexOf('<rect class="sg-card"'), j = wide.indexOf('<g class="sg-tok ring">');
+    return `<svg class="stg stg-qc nr" viewBox="0 0 360 424" role="img" aria-label="${tr('A grid of computers turns green as the agents report their checks.', 'Lưới máy tính chuyển xanh khi agent báo kết quả.')}">${Array.from({ length: 60 }, (_, n) => `<rect class="sg-pc" data-pc="${n}" x="${20 + (n % 10) * 33}" y="${10 + Math.floor(n / 10) * 26}" width="24" height="17" rx="3"/>`).join('')}
+      <text class="sg-t sm" x="19" y="184">${tr('One square is about 85 of the 5,070 computers', 'Một ô là khoảng 85 trong 5.070 máy')}</text><g transform="translate(-281 180)">${wide.slice(i, j)}</g>
+      <g class="sg-tok ring" data-mv="131,70 131,70 131,70 131,70 131,70"><rect x="-16" y="-12" width="32" height="24" rx="5"/></g></svg>`; },
+  'two-tanks': () => `<svg class="stg stg-nhg nr" viewBox="0 0 360 312" role="img" aria-label="${tr('Records flow in batches from the legacy tank, through export, mapping and checks, into the new LMS tank.', 'Dữ liệu chảy theo lô từ bồn cũ, qua xuất, ánh xạ và đối soát, vào bồn LMS mới.')}"><path class="sg-pipe" d="M58 182V252H302V182"/>
+      <text class="sg-t" x="58" y="20" text-anchor="middle">${tr('Legacy system', 'Hệ thống cũ')}</text><rect class="sg-tank" x="12" y="32" width="92" height="150" rx="6"/><rect class="sg-lv lv-a" x="18" y="38" width="80" height="138" rx="6"/>
+      <text class="sg-t" x="302" y="20" text-anchor="middle">${tr('New LMS', 'LMS mới')}</text><rect class="sg-tank" x="256" y="32" width="92" height="150" rx="6"/><rect class="sg-lv lv-b" x="262" y="38" width="80" height="138" rx="6"/>
+      ${[[92, tr('Export', 'Xuất'), '1'], [180, tr('Map and clean', 'Ánh xạ, làm sạch'), '2'], [268, tr('Check', 'Đối soát'), '4']].map(([x, l, on]) => `<g data-on="${on}"><circle class="sg-box" cx="${x}" cy="252" r="18"/></g><text class="sg-t" x="${x}" y="294" text-anchor="middle">${l}</text>`).join('')}
+      <g data-from="4" class="sg-badge"><rect x="130" y="76" width="100" height="24" rx="6"/><text x="180" y="92" text-anchor="middle">1,000 = 1,000</text></g><g data-from="5" class="sg-ppl">${[0, 1, 2, 3].map((i) => sic('user', 150 + i * 20, 130, 0.8)).join('')}</g>
+      <g class="sg-tok blk" data-mv="58,60 92,252 180,252 302,150 268,252 302,60"><rect x="-17" y="-10" width="34" height="20" rx="4"/></g></svg>`
 };
 function flowBlock(id) {
   const f = FLOWS[id];
-  return `<div class="flow" id="flow" data-id="${id}"><div class="flow-stage">${RENDERERS[f.renderer](f)}</div>
-    <div class="flow-body"><div class="flow-cap" aria-live="polite"><span class="flow-n" id="flow-n"></span><b id="flow-h"></b><p id="flow-p"></p></div>
-    <div class="flow-ctl"><button class="btn" type="button" id="flow-prev">${t('pBack')}</button><button class="btn primary" type="button" id="flow-next">${t('pNext')}</button><button class="btn" type="button" id="flow-play">${tr('Play it all', 'Chạy hết')}</button>${(f.toggles || []).includes('db-down') ? `<label class="sw"><input type="checkbox" id="flow-db" /> ${t('dbDown')}</label>` : ''}</div>
+  return `<div class="flow" id="flow" data-id="${id}"><div class="flow-stage">${RENDERERS[f.renderer](f).replace('class="stg stg-', 'class="stg wd stg-')}${PHONE[f.renderer] ? PHONE[f.renderer]() : ''}</div>${f.note ? `<p class="flow-note">${tr(...f.note)}</p>` : ''}
+    <div class="flow-body${f.hold ? ' hs' : ''}"><div class="flow-cap" aria-live="polite"><span class="flow-n" id="flow-n"></span><b id="flow-h"></b><p id="flow-p"></p><a class="d-link" id="flow-l" href="#/" hidden></a></div>
+    <div class="flow-ctl"><button class="btn" type="button" id="flow-prev">${t('pBack')}</button><button class="btn primary" type="button" id="flow-next">${t('pNext')}</button><button class="btn" type="button" id="flow-play">${tr('Play it all', 'Chạy hết')}</button></div>${f.hold ? `<label class="sw flow-hold"><input type="checkbox" id="flow-hold" /> ${tr(...f.hold.label)}</label>` : ''}
     <div class="lk-log loan-log"><header><span>${t('xLog')}</span><small>${t('xIllus')}</small></header><ol id="log" role="log" aria-live="polite"></ol></div></div></div>`;
 }
 function initFlow() {
-  const wrap = $('#flow'); if (!wrap) return; const f = FLOWS[wrap.dataset.id], sv = $('.stg', wrap), tok = $('.sg-tok', sv); let st = 0, timer = null, held = 0, qcT = null;
-  clockMs = Date.now(); logQ = Promise.resolve();
+  const wrap = $('#flow'); if (!wrap) return; const f = FLOWS[wrap.dataset.id], svs = $$('.stg', wrap), sv = svs[0], tok = $('.sg-tok:not([data-mv])', sv), H = f.hold; let st = 0, timer = null, held = 0, qcT = null, turn = 0, stuck = false;
+  clockMs = Date.now(); logQ = Promise.resolve(); logMax = 99;
   const cap = (h, p) => { $('#flow-h').textContent = h; $('#flow-p').textContent = p; };
-  const qc = () => { clearInterval(qcT); const pcs = $$('.sg-pc', sv); pcs.forEach((r) => r.removeAttribute('data-s')); if (st < 1) { const n = $('#qc-n'); n && (n.textContent = '0'); return; } if (st > 1 || reduce) { pcs.forEach((r, i) => r.dataset.s = i === 23 || i === 41 ? 'bad' : 'ok'); const n = $('#qc-n'); n && (n.textContent = '5,070'); return; } let k = 0; qcT = setInterval(() => { if (k >= pcs.length) return clearInterval(qcT); pcs[k].dataset.s = k === 23 || k === 41 ? 'bad' : 'ok'; k++; const n = $('#qc-n'); n && (n.textContent = Math.round(5070 * k / pcs.length).toLocaleString('en-US')); }, 22); };
+  const qc = () => { clearInterval(qcT);
+    const sets = svs.map((v) => $$('.sg-pc', v)), pcs = sets[0], num = (s) => $$('.qc-n', wrap).forEach((e) => { e.textContent = s; }), mark = (i, s) => sets.forEach((x) => { x[i].dataset.s = s; }); sets.flat().forEach((r) => r.removeAttribute('data-s'));
+    if (st < 1) return num('0'); const bad = (i) => (i === 23 || i === 41 ? 'bad' : 'ok');
+    if (st > 1 || reduce) { pcs.forEach((r, i) => mark(i, bad(i))); return num('5,070'); }
+    let k = 0; qcT = setInterval(() => { if (k >= pcs.length) return clearInterval(qcT); mark(k, bad(k)); k++; num(Math.round(5070 * k / pcs.length).toLocaleString('en-US')); }, 22); };
   const draw = (log) => {
-    const s = f.steps[st];
-    sv.setAttribute('class', sv.getAttribute('class').replace(/ st-\d+/g, '') + ' st-' + st);
-    $$('[data-on]', sv).forEach((e) => e.classList.toggle('lit', e.dataset.on.split(' ').map(Number).includes(st)));
-    $$('[data-from],[data-to]', sv).forEach((e) => { const a = e.dataset.from === undefined ? -1 : +e.dataset.from, b = e.dataset.to === undefined ? 99 : +e.dataset.to; e.classList.toggle('vis', st >= a && st <= b); });
-    $$('[data-show]', sv).forEach((e) => e.classList.toggle('vis', +e.dataset.show === st));
-    tok.style.transform = `translate(${s.p[0]}px, ${s.p[1]}px)`;
+    const s = f.steps[st], me = ++turn; logMax = st;
+    svs.forEach((v) => {
+      v.setAttribute('class', v.getAttribute('class').replace(/ st-\d+/g, '') + ' st-' + st);
+      $$('[data-on]', v).forEach((e) => e.classList.toggle('lit', e.dataset.on.split(' ').map(Number).includes(st)));
+      $$('[data-from],[data-to]', v).forEach((e) => { const a = e.dataset.from === undefined ? -1 : +e.dataset.from, b = e.dataset.to === undefined ? 99 : +e.dataset.to; e.classList.toggle('vis', st >= a && st <= b); });
+      $$('[data-show]', v).forEach((e) => e.classList.toggle('vis', +e.dataset.show === st));
+      $$('[data-mv]', v).forEach((e) => { const [x, y] = e.dataset.mv.split(' ')[st].split(','); e.style.transform = `translate(${x}px, ${y}px)`; });
+      runPackets(v, log ? s.run : null, () => me === turn && v.isConnected);
+    });
+    mark();
+    if (tok) tok.style.transform = `translate(${s.p[0]}px, ${s.p[1]}px)`;
     $('#flow-n').textContent = `${t('pStep')} ${st + 1} / ${f.steps.length}`; cap(...(lang === 'en' ? s.en : s.vi));
+    const l = $('#flow-l'); l.hidden = !s.link; if (s.link) { l.href = s.link[0]; l.textContent = tr(s.link[1], s.link[2]); }
     $('#flow-prev').disabled = st === 0; $('#flow-next').textContent = st === f.steps.length - 1 ? tr('Run it again', 'Chạy lại') : t('pNext');
     if (wrap.dataset.id === 'pc-quality-check-platform') qc();
-    if (log && s.log) play(s.log);
+    if (log && s.log) play(s.log, st);
   };
-  const db = $('#flow-db'), qn = $('#q-n');
+  const hold = $('#flow-hold'), num = (s) => s.replace('{n}', held), count = (s) => $$('.q-n', wrap).forEach((e) => { e.textContent = s; });
+  /* the switch is on: what is out of order is marked. Stopped by it: only the part that holds the work stays lit */
+  const mark = () => { if (!H) return; wrap.classList.toggle('held', stuck); const bad = !hold.checked ? [] : stuck ? H.bad : H.off;
+    svs.forEach((v) => { v.classList.toggle(H.cls, hold.checked); v.classList.toggle('stuck', stuck); if (stuck) $$('.lit', v).forEach((e) => e.classList.remove('lit'));
+      $$('[data-id]', v).forEach((e) => { e.classList.toggle('bad', bad.includes(e.dataset.id)); if (stuck && H.on.includes(e.dataset.id)) e.classList.add('lit'); }); }); };
+  const back = (to) => { st = to; stuck = false; held = 0; count(''); $$('#log li').forEach((li) => { if (+li.dataset.step > st) li.remove(); }); draw(false); };
+  /* the step where the switch bites: picture, words and log say so at once, and pressing Next again changes nothing but the count */
+  const halt = () => { const first = !stuck; stop(); held++; stuck = true; if (first) { st = H.before - 1; logRewind(st); draw(false); }
+    const c = lang === 'en' ? H.en : H.vi; cap(c[0], num(c[1])); $('#flow-n').textContent = `${t('pStep')} ${st + 1} / ${f.steps.length}, ${tr('stopped', 'đang dừng')}`; if (H.count) count(held + ' ' + t('queued'));
+    const me = turn; svs.forEach((v) => runPackets(v, H.run, () => me === turn && v.isConnected));
+    play((first ? H.log : H.more).map((x) => [x[0], num(x[1]).replace('{e}', 7780 + held), x[2], x[3]]), st); };
   const next = () => {
-    if (db && db.checked && st === 3) { held++; sv.classList.add('dbdown'); qn.textContent = held + ' ' + t('queued'); cap(tr('The database is down', 'Database đang sập'), tr(`The processor cannot save, so the event stays in RabbitMQ. ${held} waiting, none lost. Untick the box to bring the database back.`, `Processor không lưu được, nên sự kiện nằm lại trong RabbitMQ. ${held} đang chờ, không mất cái nào. Bỏ tích để database chạy lại.`)); play([['processor', 'save failed, message returned to queue', 'err', 30]]); stop(); return; }
-    if (st === f.steps.length - 1) { st = 0; $('#log').innerHTML = ''; } else st++; draw(true);
+    if (stuck) return halt();
+    if (st === f.steps.length - 1) { st = 0; $('#log').innerHTML = ''; } else st++;
+    if (hold && hold.checked && st === H.before - 1) return halt(); draw(true);
+  };
+  /* keep the part of the picture this step is about on screen: on phones the words stick under the header and the buttons above the tab bar */
+  const phone = matchMedia('(max-width: 47.99rem)');
+  const bring = (asked) => {
+    const v = svs.find((x) => x.getClientRects().length); if (!v) return;
+    const stage = $('.flow-stage', wrap).getBoundingClientRect(), head = $('.hdr').getBoundingClientRect().bottom, capEl = $('.flow-cap', wrap), y = scrollY; let want = y;
+    if (!asked && (stage.bottom < head || stage.top > innerHeight)) return; /* they scrolled away: leave them there */
+    if (phone.matches) {
+      const stuck = getComputedStyle(capEl).position === 'sticky', top = head + (stuck ? capEl.offsetHeight : 0) + 8, low = innerHeight - $('#tabs').offsetHeight - $('.flow-ctl', wrap).offsetHeight - 10, base = y + stage.top - top;
+      const b = $$('.lit, [data-id].bad', v).filter((e) => !e.matches('.g-a')).map((e) => e.getBoundingClientRect()); if (!b.length) return;
+      const hi = y + Math.min(...b.map((q) => q.top)), lo = y + Math.max(...b.map((q) => q.bottom));
+      want = Math.max(y, base); if (hi - want < top) want = Math.max(base, hi - top); if (lo - want > low) want = lo - low;
+    } else { const t0 = capEl.getBoundingClientRect().top; if (t0 >= head && stage.bottom <= innerHeight) return; want = y + t0 - head - 14; }
+    if (Math.abs(want - y) > 6) scrollTo({ top: want, behavior: reduce ? 'instant' : 'smooth' });
   };
   const stop = () => { clearInterval(timer); timer = null; $('#flow-play').textContent = tr('Play it all', 'Chạy hết'); };
-  if (db) db.onchange = () => { sv.classList.toggle('dbdown', db.checked); if (!db.checked && held) { play([['processor', `database back, ${held} queued events saved once each`, 'ok', 40]]); held = 0; qn.textContent = ''; cap(tr('The database is back', 'Database đã chạy lại'), tr('The queued events are saved, each one once. Press Next step.', 'Các sự kiện đang chờ được lưu, mỗi cái một lần. Bấm Bước tiếp.')); } };
-  $('#flow-next').onclick = () => { stop(); next(); };
-  $('#flow-prev').onclick = () => { stop(); if (st > 0) { st--; draw(false); } };
-  $('#flow-play').onclick = () => { if (timer) return stop(); if (st === f.steps.length - 1) { st = 0; $('#log').innerHTML = ''; draw(true); } $('#flow-play').textContent = tr('Pause', 'Dừng'); timer = setInterval(() => { if (st === f.steps.length - 1) return stop(); next(); }, reduce ? 700 : 1700); };
+  if (hold) hold.onchange = () => {
+    stop(); if (hold.checked) { if (st >= H.before - 1) halt(); else mark(); return; }
+    if (!stuck) return mark();
+    const lines = H.backLog.map((x) => [x[0], num(x[1]), x[2], x[3]]); stuck = false; held = 0; count(''); draw(false); play(lines, st); cap(...(lang === 'en' ? H.backEn : H.backVi));
+  };
+  $('#flow-next').onclick = () => { stop(); next(); if (phone.matches) bring(true); };
+  $('#flow-prev').onclick = () => { stop(); if (st > 0) back(st - 1); if (phone.matches) bring(true); };
+  $('#flow-play').onclick = () => { if (timer) return stop(); if (stuck) return next(); if (st === f.steps.length - 1) { st = 0; $('#log').innerHTML = ''; draw(true); } bring(true); $('#flow-play').textContent = tr('Pause', 'Dừng'); timer = setInterval(() => { if (!wrap.isConnected) return clearInterval(timer); next(); if (st === f.steps.length - 1) stop(); bring(false); }, reduce ? 700 : f.scene ? 3200 : 1700); };
   draw(true);
 }
 
 /* ---- Smart Cabinet page: one loan, step by step (illustration) ---- */
 const LOAN = [
-  { en: ['The cabinet waits', 'All doors are locked. The cabinet keeps a connection open to our broker.'], vi: ['Tủ đang chờ', 'Mọi cửa đều khóa. Tủ giữ một kết nối mở tới broker của chúng tôi.'], btn: ['Hold a card to the reader', 'Chạm thẻ vào đầu đọc'], log: [] },
-  { en: ['A card touches the reader', 'The cabinet sends the card ID to the broker inside our back end.'], vi: ['Thẻ chạm đầu đọc', 'Tủ gửi mã thẻ tới broker nằm trong back end.'], btn: ['Check the card', 'Kiểm tra thẻ'], log: [['cabinet-01', 'PUBLISH cabinet/01/card card=0007', '', 0]] },
+  { en: ['The cabinet waits', 'All doors are locked. The cabinet keeps a connection open to the broker.'], vi: ['Tủ đang chờ', 'Mọi cửa đều khóa. Tủ giữ một kết nối mở tới broker.'], btn: ['Hold a card to the reader', 'Chạm thẻ vào đầu đọc'], log: [] },
+  { en: ['A card touches the reader', 'The cabinet sends the card ID to the broker inside the back end.'], vi: ['Thẻ chạm đầu đọc', 'Tủ gửi mã thẻ tới broker nằm trong back end.'], btn: ['Check the card', 'Kiểm tra thẻ'], log: [['cabinet-01', 'PUBLISH cabinet/01/card card=0007', '', 0]] },
   { en: ['The back end checks the card', 'It looks up this person and the lending rules, then answers on the same connection.'], vi: ['Back end kiểm tra thẻ', 'Nó tra người này và quy định mượn, rồi trả lời trên chính kết nối đó.'], btn: ['Open the door', 'Mở cửa'], log: [['back end', 'card 0007 allowed, door 03', 'ok', 18], ['back end', 'PUBLISH cabinet/01/door/03/unlock', '', 4]] },
   { en: ['Door 3 opens', 'The person takes a wrench and closes the door.'], vi: ['Cửa 3 mở', 'Người mượn lấy một cờ lê rồi đóng cửa.'], btn: ['Close the door', 'Đóng cửa'], log: [['cabinet-01', 'ACK door 03 unlocked', 'ok', 26]] },
   { en: ['The loan is recorded', 'The cabinet reports the door closed. The back end saves the loan against the card, and the app and the web show it straight away.'], vi: ['Lượt mượn được ghi lại', 'Tủ báo cửa đã đóng. Back end lưu lượt mượn theo thẻ, app và web hiện ngay.'], btn: ['Start again', 'Làm lại'], log: [['cabinet-01', 'PUBLISH cabinet/01/door/03/closed', '', 0], ['back end', 'loan saved, card 0007, cabinet 01', 'ok', 12], ['web, app', 'loan list updated', 'ok', 30]] }
 ];
+/* the cabinet on the Smart Cabinet page: reader and screen on top, six doors with smoked glass, door 03 opens */
+const LC_T = ['<rect x="14" y="26" width="26" height="12" rx="4"/><rect x="40" y="30" width="30" height="4"/>', '<rect x="14" y="29" width="46" height="6" rx="2"/><rect x="55" y="19" width="13" height="26" rx="2"/>',
+  '<path class="ln" stroke-width="7" d="M22 32H56"/><circle cx="60" cy="32" r="11"/><path class="ho" d="M60 28h12v8H60z"/><circle cx="20" cy="32" r="8.5"/><circle class="ho" cx="20" cy="32" r="4"/>',
+  '<circle cx="21" cy="32" r="10"/><circle cx="44" cy="32" r="8.5"/><circle cx="64" cy="32" r="7"/><circle class="ho" cx="21" cy="32" r="5"/><circle class="ho" cx="44" cy="32" r="4"/><circle class="ho" cx="64" cy="32" r="3"/>',
+  '<path class="ln" stroke-width="6" d="M18 42H58V20"/>', '<path class="ln" stroke-width="6" d="M16 23L50 34M16 43L50 32"/><ellipse cx="60" cy="33" rx="12" ry="7"/>'];
+function cabinetArt() {
+  const door = (n) => { const x = 18 + (n % 2) * 92, y = 76 + Math.floor(n / 2) * 74;
+    return `<g class="d${n + 1}" transform="translate(${x} ${y})"><rect class="lc-cav" width="84" height="66" rx="3"/><g class="lc-tool lc-t" transform="translate(3.8 5) scale(0.72)">${LC_T[n]}</g>${n === 2 ? '<path class="lc-gone" d="M20 25h26a8 8 0 1 1 0 6h-26a6.500 6.500 0 1 1 0-6z"/>' : ''}
+      <g class="lc-door"><path class="lc-d" fill-rule="evenodd" d="M3 0H81q3 0 3 3V63q0 3 -3 3H3q-3 0 -3 -3V3q0 -3 3 -3zM8 9V46H60V9z"/><rect class="lc-gl" x="8" y="9" width="52" height="37"/><path class="lc-sh" d="M30 9H46L26 46H10z"/><rect class="lc-gle" x="8" y="9" width="52" height="37"/>
+      <path class="lc-vent" d="M9 52H34M9 56H34M9 60H34"/><text class="lc-no" x="60" y="60" text-anchor="end">0${n + 1}</text><rect class="lc-hs" x="70" y="22" width="7" height="28" rx="2"/><rect class="lc-hd" x="68.500" y="20" width="6.500" height="28" rx="2"/><circle class="lc-led" cx="72" cy="10" r="3"/></g></g>`; };
+  const tx = [tr('READY', 'SẴN SÀNG'), tr('CARD 0007', 'THẺ 0007'), tr('CHECKING', 'ĐANG KIỂM'), tr('DOOR 03 OPEN', 'MỞ CỬA 03'), tr('LOAN SAVED', 'ĐÃ GHI')];
+  return `<svg viewBox="0 0 212 318"><defs><linearGradient id="lc-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c9d1d7"/><stop offset="0.5" stop-color="#b3bdc5"/><stop offset="1" stop-color="#8f9ba4"/></linearGradient></defs>
+    <rect class="lc-foot" x="22" y="304" width="26" height="11" rx="2"/><rect class="lc-foot" x="164" y="304" width="26" height="11" rx="2"/><rect x="6" y="4" width="200" height="302" rx="6" fill="url(#lc-steel)"/><path class="lc-edge" d="M12 5.500H200"/>
+    <rect class="lc-head" x="18" y="14" width="176" height="52" rx="3"/><rect class="lc-lcd" x="25" y="22" width="106" height="36" rx="2"/>${tx.map((s, i) => `<text class="lc-tx t${i}" x="33" y="44">${s}</text>`).join('')}
+    <rect class="lc-rd" x="139" y="22" width="48" height="36" rx="3"/><path class="lc-wave" d="M156 35q5 5 0 10M162 31q9 9 0 18M168 27q13 13 0 26"/>${[0, 1, 2, 3, 4, 5].map(door).join('')}
+    <g class="lc-card"><g transform="rotate(-9 172 56)"><rect x="154" y="42" width="38" height="26" rx="3"/><path d="M160 50h9M160 60h22"/></g></g></svg>`;
+}
 function loanBlock() {
-  return `<div class="loan"><div class="loan-cab" id="loan-cab" aria-hidden="true"><div class="loan-in">${Array.from({ length: 6 }, (_, i) => `<i class="${i === 2 ? 'wr' : ''}"></i>`).join('')}</div><div class="loan-door"><span></span></div><div class="loan-rd"></div></div>
+  return `<div class="loan"><div class="loan-cab lc" id="loan-cab" data-st="0" aria-hidden="true">${cabinetArt()}</div>
     <div class="loan-side"><ol class="loan-steps" id="loan-steps">${LOAN.map((s) => `<li>${lang === 'en' ? s.en[0] : s.vi[0]}</li>`).join('')}</ol><div class="loan-cap" aria-live="polite"><b id="loan-h"></b><p id="loan-p"></p></div><button class="btn primary" type="button" id="loan-next"></button>
     <div class="lk-log loan-log"><header><span>${t('xLog')}</span><small>${t('xIllus')}</small></header><ol id="log" role="log" aria-live="polite"></ol></div></div></div>
     <p class="fine">${tr('A simplified drawing. The real cabinets hold about 30 tools each.', 'Hình vẽ đơn giản. Tủ thật chứa khoảng 30 món mỗi tủ.')}</p>`;
 }
 function initLoan() {
   const cab = $('#loan-cab'); if (!cab) return; let st = 0; clockMs = Date.now(); logQ = Promise.resolve();
-  const draw = () => { const s = LOAN[st]; $('#loan-h').textContent = lang === 'en' ? s.en[0] : s.vi[0]; $('#loan-p').textContent = lang === 'en' ? s.en[1] : s.vi[1]; $('#loan-next').textContent = lang === 'en' ? s.btn[0] : s.btn[1]; $$('#loan-steps li').forEach((li, i) => { li.classList.toggle('on', i === st); li.classList.toggle('done', i < st); }); cab.dataset.st = st; };
-  $('#loan-next').onclick = () => { st = (st + 1) % LOAN.length; if (st === 0) $('#log').innerHTML = ''; if (LOAN[st].log.length) play(LOAN[st].log); draw(); };
-  draw();
+  const waitLine = () => play([['cabinet-01', tr('waiting for card…', 'đang chờ thẻ…'), 'wait', 0]], 0);
+  const draw = () => { const s = LOAN[st]; logMax = st; $('#loan-h').textContent = lang === 'en' ? s.en[0] : s.vi[0]; $('#loan-p').textContent = lang === 'en' ? s.en[1] : s.vi[1]; $('#loan-next').textContent = lang === 'en' ? s.btn[0] : s.btn[1]; $$('#loan-steps li').forEach((li, i) => { li.classList.toggle('on', i === st); li.classList.toggle('done', i < st); }); cab.dataset.st = st; };
+  $('#loan-next').onclick = () => { st = (st + 1) % LOAN.length; draw(); if (st === 0) { $('#log').innerHTML = ''; waitLine(); } else play(LOAN[st].log, st); };
+  draw(); waitLine();
 }
 function roleRows(list, firstOpen = true) {
-  return `<div class="roles">${list.map((e, i) => `<div class="role-row rv ${firstOpen && i === 0 ? 'open' : ''}"><button type="button" aria-expanded="${firstOpen && i === 0}" aria-controls="rb${i}${list.length}"><span class="when">${e.when}${e.live ? `<b>${tr('Current', 'Hiện tại')}</b>` : ''}</span><h3>${e.role}<span>${e.org}</span></h3><i class="pm" aria-hidden="true"></i></button><div class="role-body" id="rb${i}${list.length}"><div><div class="in"><p>${e.d}</p><ul>${e.b.map((x) => `<li>${x}</li>`).join('')}</ul></div></div></div></div>`).join('')}</div>`;
+  return `<div class="roles">${list.map((e, i) => `<div class="role-row rv ${firstOpen ? 'open' : ''}"><button type="button" aria-expanded="${firstOpen}" aria-controls="rb${i}${list.length}"><span class="when">${e.when}${e.live ? `<b>${tr('Current', 'Hiện tại')}</b>` : ''}</span><h3>${e.role}<span>${e.org}</span></h3><i class="pm" aria-hidden="true"></i></button><div class="role-body" id="rb${i}${list.length}"><div><div class="in"><p>${e.d}</p><ul>${e.b.map((x) => `<li>${x}</li>`).join('')}</ul></div></div></div></div>`).join('')}</div>`;
 }
 function sheet(p, i) {
   return `<article class="sheet rv"><a class="shot" href="#/projects/${p.id}" aria-label="${p.title}"><span class="big" aria-hidden="true">${pad(i + 1)}</span><div class="pic">${pic(p, '')}</div><div class="cap"><span>Fig. ${pad(i + 1)}</span><span>${p.place}</span></div></a>
@@ -1985,12 +2742,14 @@
 }
 function nextDoor(n, id, label) { return `<p class="nextdoor rv"><a href="#${id}" data-go="${id}"><b aria-hidden="true">↓</b><span><small>${t('nextDoor')}</small><br>${label} <i>→</i></span></a></p>`; }
 const sinceOf = (id) => { const r = (typeof FIDS !== 'undefined' ? FIDS : []).find((f) => f[0] === id); return r ? r[1] : ''; };
+/* newest first; the date is written month/year */
+const byNew = () => { const k = (p) => sinceOf(p.id).split('/').reverse().join(''); return [...P].sort((a, b) => k(b).localeCompare(k(a))); };
 function projects() {
   return `<main id="main" tabindex="-1"><div class="wrap"><header class="head"><span class="eyebrow">${tr(P.length + ' systems', P.length + ' hệ thống')}</span><h1>${t('projects')}</h1><p>${tr('Every system here is real. Filter by technology, then open a case study.', 'Hệ thống nào ở đây cũng có thật. Lọc theo công nghệ, rồi mở case study.')}</p></header>
-  <div class="pj-feat">${CASES.map((c) => { const p = byId(c.id); return `<a class="pj-card" href="#/projects/${c.id}"><span class="pj-w">${p.place}</span><h2>${p.title}</h2><span class="pj-m">${p.metrics.slice(0, 2).map((m) => `${m[0]}: <b>${m[1]}</b>`).join(' · ')}</span><span class="d-link">${tr('Read the case study', 'Đọc case study')}</span></a>`; }).join('')}</div>
+  <div class="pj-feat">${CASES.map((c) => { const p = byId(c.id); return `<a class="pj-card" href="#/projects/${c.id}">${leadPic(c.id)}<span class="pj-in"><span class="pj-w">${p.place}</span><h2>${p.title}</h2><dl class="pj-fig">${p.metrics.slice(0, 2).map((m) => `<div><dt>${m[0]}</dt><dd>${m[1]}</dd></div>`).join('')}</dl><span class="d-link">${tr('Read the case study', 'Đọc case study')}</span></span></a>`; }).join('')}</div>
   <h2 class="pj-all">${tr('All systems', 'Tất cả hệ thống')}</h2>
   <div class="filters" id="filters" role="group" aria-label="${tr('Filter by technology', 'Lọc theo công nghệ')}"><button type="button" aria-pressed="true" data-tag="">${tr('All', 'Tất cả')}</button>${['.NET', 'React', 'PostgreSQL', 'RabbitMQ', 'MQTT', 'Docker', 'Kubernetes', 'Microservices'].map((x) => `<button type="button" aria-pressed="false" data-tag="${x}">${x}</button>`).join('')}</div>
-  <div class="index" id="plist">${P.map((p, i) => `<a class="irow" href="#/projects/${p.id}"><span class="n" aria-hidden="true">${sinceOf(p.id)}</span><h3>${p.title}</h3><span class="meta m">${p.place}<br>${p.metrics[0][0]}: <b>${p.metrics[0][1]}</b></span><span class="thumb" aria-hidden="true">${pic(p, '')}</span></a>`).join('')}</div><p class="fine" id="pcount" style="margin-top:1.4rem"></p></div></main>`;
+  <div class="index" id="plist">${byNew().map((p) => `<a class="irow" data-id="${p.id}" href="#/projects/${p.id}"><span class="n" aria-hidden="true">${sinceOf(p.id)}</span><h3>${p.title}</h3><span class="meta m">${p.place}<br>${p.metrics[0][0]}: <b>${p.metrics[0][1]}</b></span><span class="thumb" aria-hidden="true">${pic(p, '')}</span></a>`).join('')}</div><p class="fine" id="pcount" style="margin-top:1.4rem"></p></div></main>`;
 }
 function project(id) {
   const p = byId(id); if (!p) return nf();
@@ -1999,15 +2758,16 @@
   if (p.id === 'portfolio-platform') secs.push(['how', tr('How I work', 'Cách tôi làm việc'), howBlock()]);
   if (p.id === 'smart-cabinet') secs.push(['loan', tr('One loan, step by step', 'Một lượt mượn, từng bước'), loanBlock()]);
   else if (FLOWS[p.id]) secs.push(['flow', tr(...FLOWS[p.id].t), flowBlock(p.id)]);
-  if (p.decisions && p.decisions.length) secs.push(['decisions', tr('Key decisions', 'Quyết định chính'), `<ul>${p.decisions.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ul>`]);
+  if (p.decisions && p.decisions.length) secs.push(['decisions', tr('Key decisions', 'Quyết định chính'), `<ul class="dc">${p.decisions.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ul>`]);
   if (p.did && p.did.length) secs.push(['did', tr('What I did', 'Phần tôi làm'), `<ul class="plain">${p.did.map((x) => `<li>${x}</li>`).join('')}</ul>`]);
   if (p.results && p.results.length) secs.push(['results', tr('Results', 'Kết quả'), `<ul class="plain res">${p.results.map((x) => `<li>${x}</li>`).join('')}</ul>`]);
   if (!secs.length) secs.push(['summary', 'Summary', `<p>${p.summary}</p><p class="fine" style="margin-top:1rem">Prototype: the full case study is written in the admin.</p>`]);
-  return `<main id="main" tabindex="-1"><div class="wrap"><header class="pd"><div><span class="eyebrow">${p.place}</span><h1>${p.title}</h1><p class="lead">${p.summary}</p></div>
-    <figure class="shot pd-cover"><div class="pic">${p.img ? `<img class="pd-fill" src="${p.img}" alt="" aria-hidden="true" />` : ''}${pic(p, p.title)}</div><figcaption><span>${p.place}</span>${(() => { const d = p.metrics.find((m) => /Duration|Thời gian/.test(m[0])); return d ? `<span class="m">${d[1]}</span>` : ''; })()}</figcaption></figure></header>
-    <ul class="spec rv" style="margin-top:3rem;display:grid;grid-template-columns:repeat(auto-fit,minmax(15rem,1fr));column-gap:3rem">${p.metrics.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('')}</ul>
-    <ul class="chips" aria-label="${tr('Technology', 'Công nghệ')}">${p.tags.map((x) => `<li>${x}</li>`).join('')}</ul>
-    <div class="pbody"><nav class="toc" aria-label="${tr('On this page', 'Trong trang này')}">${secs.map(([k, n]) => `<a href="#sec-${k}" data-sec="${k}">${n}</a>`).join('')}</nav><div class="doc">${secs.map(([k, n, h]) => `<section id="sec-${k}"><h2>${n}</h2>${h}</section>`).join('')}
+  const sim = secs.find(([k]) => k === 'loan' || k === 'flow');
+  return `<main id="main" tabindex="-1"><div class="pb dk"><div class="wrap"><header class="pd"><div><span class="eyebrow">${p.place}</span><h1${p.title.length > 55 ? ' class="lg"' : ''}>${p.title}</h1><p class="lead">${p.summary}</p>${sim ? `<p class="pb-go"><a class="btn primary" href="#sec-${sim[0]}" data-sim>${tr('Run the simulation', 'Chạy mô phỏng')}</a></p>` : ''}</div>
+    <figure class="shot pd-cover"><div class="pic${p.img ? ' im' : ''}">${p.img ? `<img class="pd-fill" src="${p.img}" alt="" aria-hidden="true" />` : ''}${pic(p, p.title)}</div><figcaption><span>${p.place}</span>${(() => { const d = p.metrics.find((m) => /Duration|Thời gian/.test(m[0])); return d ? `<span class="m">${d[1]}</span>` : ''; })()}</figcaption></figure></header>
+    <dl class="pb-m">${p.metrics.map(([k, v]) => `<div><dt>${k}</dt><dd${v.length > 9 ? ' class="s"' : ''}>${v}</dd></div>`).join('')}</dl>
+    <ul class="chips" aria-label="${tr('Technology', 'Công nghệ')}">${p.tags.map((x) => `<li>${x}</li>`).join('')}</ul></div></div>
+    <div class="wrap"><div class="pbody"><nav class="toc" aria-label="${tr('On this page', 'Trong trang này')}">${secs.map(([k, n]) => `<a href="#sec-${k}" data-sec="${k}">${n}</a>`).join('')}</nav><div class="doc">${secs.map(([k, n, h]) => `<section id="sec-${k}"><h2>${n}</h2>${h}</section>`).join('')}
     ${p.id === 'portfolio-platform' ? '<p><a class="btn" href="https://github.com/tienanhcapuchino/portfolio-platform" target="_blank" rel="noopener">github.com/tienanhcapuchino/portfolio-platform ↗</a></p>' : ''}
     <nav class="pn" aria-label="${tr('Other projects', 'Dự án khác')}"><a href="#/projects/${prev.id}"><small>${tr('Previous', 'Trước')}</small>${prev.title}</a><a href="#/projects/${next.id}"><small>${tr('Next', 'Tiếp')}</small>${next.title}</a></nav></div></div></div></main>`;
 }
@@ -2017,8 +2777,8 @@
   <div class="cta" style="margin:2.5rem 0 0"><a class="btn primary" href="#/contact">${svg('mail')}${t('contactMe')}</a></div></div></main>`;
 }
 function contact() {
-  return `<main id="main" tabindex="-1"><div class="wrap"><header class="head"><span class="eyebrow">${tr('Contact', 'Liên hệ')}</span><h1>${t('borrow')}<br>${t('borrow2')}</h1><p>${tr('Send me a message and I will answer by email.', 'Gửi tôi một tin nhắn, tôi sẽ trả lời qua email.')}</p></header>
-  <div class="ct-g"><div class="slip" id="slip"><header><span>${tr('Lending slip', 'Phiếu mượn')}</span><span>No. <span id="slipno">0001</span></span></header><form id="form" novalidate>
+  return `<main id="main" tabindex="-1"><div class="wrap ct-g"><header class="head"><span class="eyebrow">${tr('Contact', 'Liên hệ')}</span><h1>${t('borrow')}<br>${t('borrow2')}</h1><p>${tr('Send me a message and I will answer by email.', 'Gửi tôi một tin nhắn, tôi sẽ trả lời qua email.')}</p></header>
+  <div class="slip" id="slip"><header><span>${tr('Lending slip', 'Phiếu mượn')}</span><span>No. <span id="slipno">0001</span></span></header><form id="form" novalidate>
     <div class="field"><label for="f-n">${tr('Your name', 'Tên của bạn')} <span class="req">(${tr('required', 'bắt buộc')})</span></label><input id="f-n" name="name" autocomplete="name" /><div class="err" id="e-n" aria-live="polite"></div></div>
     <div class="field"><label for="f-e">${tr('Email to reply to', 'Email để tôi trả lời')} <span class="req">(${tr('required', 'bắt buộc')})</span></label><input id="f-e" name="email" type="email" autocomplete="email" /><div class="err" id="e-e" aria-live="polite"></div></div>
     <div class="field"><label for="f-m">${tr('What do you need?', 'Bạn cần gì?')} <span class="req">(${tr('required', 'bắt buộc')})</span></label><textarea id="f-m" name="message" maxlength="5000"></textarea><div class="err" id="e-m" aria-live="polite"></div><span class="fine" id="cnt">0/5000</span></div>
@@ -2056,8 +2816,8 @@
   const app = $('#app'); app.style.animation = 'none'; void app.offsetWidth; app.style.animation = '';
   app.innerHTML = { home, projects, project: () => project(arg), cv, contact, privacy, 404: nf }[r]();
   document.title = r === 'home' ? `Nguyễn Hữu Tiến Anh · ${tr('Back-end engineer', 'Kỹ sư back-end')}` : `${r === 'project' ? ((byId(route()[1]) || {}).title || TITLES[r]) : TITLES[r]} · Nguyễn Hữu Tiến Anh`; $('#live').textContent = tr(`${TITLES[r]} page`, `Trang ${TITLES[r]}`);
-  chrome(r); if (scroll) { scrollTo({ top: 0, behavior: 'auto' }); const m = $('#main'); m && m.focus({ preventScroll: true }); }
-  $$('img', app).forEach((i) => i.addEventListener('error', () => { if (i.dataset.kind) i.outerHTML = art(i.dataset.kind); else if (i.dataset.ph) i.outerHTML = `<div class="ph" role="img" aria-label="${i.alt}">${i.dataset.ph}</div>`; else i.remove(); }));
+  chrome(r); if (scroll) { scrollTo({ top: 0, behavior: 'instant' }); const m = $('#main'); m && m.focus({ preventScroll: true }); }
+  $$('img', app).forEach((i) => i.addEventListener('error', () => { if (i.dataset.kind) i.outerHTML = sysPic(i.dataset.kind); else if (i.dataset.ph) i.outerHTML = `<div class="ph" role="img" aria-label="${i.alt}">${i.dataset.ph}</div>`; else i.remove(); }));
   $$('[data-ext]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); toast('Mock link: opens the real profile on the live site'); }));
   $$('[data-dl]').forEach((a) => a.addEventListener('click', (e) => { if (route()[0] === 'cv') { e.preventDefault(); window.print(); } }));
   $$('.role-row > button', app).forEach((b) => b.addEventListener('click', () => { const row = b.parentElement, o = row.classList.toggle('open'); b.setAttribute('aria-expanded', o); }));
@@ -2073,20 +2833,23 @@
 }
 function goSection(id) { const el = document.getElementById(id); if (!el) return; el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); el.focus({ preventScroll: true }); history.replaceState(null, '', '#' + id); }
 /* ---- the console: an illustration of the Smart Cabinet message flow ---- */
-let clockMs = 0, logQ = Promise.resolve();
+let clockMs = 0, logQ = Promise.resolve(), logMax = 99, logGen = 0, logKeep = 0;
+/* forget the lines of this step and later ones, also those still waiting to be written */
+function logRewind(step) { logGen++; logKeep = step; $$('#log li').forEach((li) => { if (+li.dataset.step >= step) li.remove(); }); }
 /* simulated clock: each batch starts at the real time, then advances only by the message latencies */
 const stamp = () => { const d = new Date(clockMs); return d.toLocaleTimeString('en-GB') + '.' + String(d.getMilliseconds()).padStart(3, '0'); };
-function logLine(who, msg, cls = '') {
-  const ol = $('#log'); if (!ol) return;
-  const li = document.createElement('li'); if (cls) li.className = cls;
+function logLine(who, msg, cls = '', step = -1, at = null) {
+  const ol = $('#log'); if (!ol || step > logMax || (at && at !== ol)) return; /* a page left behind stops writing */
+  const li = document.createElement('li'); if (cls) li.className = cls; li.dataset.step = step;
   li.innerHTML = `<span class="t"></span><span class="who"></span><span class="msg"></span>`;
   li.children[0].textContent = stamp(); li.children[1].textContent = who; li.children[2].textContent = msg;
   ol.appendChild(li); while (ol.children.length > 60) ol.firstChild.remove(); ol.scrollTop = ol.scrollHeight;
 }
-function play(lines) {
+function play(lines, step = -1) {
+  const at = $('#log'), gen = logGen;
   logQ = logQ.then(() => new Promise((done) => {
     let i = 0; clockMs = Math.max(clockMs, Date.now());
-    const next = () => { if (i >= lines.length) return done(); const [who, msg, cls, ms] = lines[i++]; clockMs += ms || 0; logLine(who, msg, cls); setTimeout(next, reduce ? 0 : 170); };
+    const next = () => { if (i >= lines.length || (gen !== logGen && step >= logKeep)) return done(); const [who, msg, cls, ms] = lines[i++]; clockMs += ms || 0; logLine(who, msg, cls, step, at); setTimeout(next, reduce ? 0 : 170); };
     next();
   }));
   return logQ;
@@ -2219,14 +2982,14 @@
   } else kVisible = true;
 }
 function initProjects() {
-  const apply = (tag) => { let n = 0; $$('#plist .irow').forEach((el, i) => { const ok = !tag || P[i].tags.includes(tag); el.style.display = ok ? '' : 'none'; n += ok; }); $('#pcount').textContent = `${n} of ${P.length} systems shown`; };
+  const apply = (tag) => { let n = 0; $$('#plist .irow').forEach((el) => { const ok = !tag || byId(el.dataset.id).tags.includes(tag); el.style.display = ok ? '' : 'none'; n += ok; }); $('#pcount').textContent = tr(`${n} of ${P.length} systems shown`, `Đang hiện ${n} trên ${P.length} hệ thống`); };
   $$('#filters button').forEach((a) => { a.onclick = () => { $$('#filters button').forEach((x) => x.setAttribute('aria-pressed', x === a)); apply(a.dataset.tag); }; }); apply('');
 }
-function initToc() { const links = $$('.toc a'); const obs = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((l) => l.classList.toggle('on', l.dataset.sec === e.target.id.replace('sec-', ''))); }), { rootMargin: '-30% 0px -60% 0px' }); $$('.doc section').forEach((s) => obs.observe(s)); }
+function initToc() { const links = $$('.toc a'); [...links, ...$$('[data-sim]')].forEach((l) => l.addEventListener('click', (e) => { e.preventDefault(); const h = $(l.getAttribute('href') + ' h2'); if (!h) return; h.tabIndex = -1; h.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth', block: 'start' }); h.focus({ preventScroll: true }); if ('sim' in l.dataset) setTimeout(runSim, reduce ? 0 : 700); })); const obs = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((l) => l.classList.toggle('on', l.dataset.sec === e.target.id.replace('sec-', ''))); }), { rootMargin: '-30% 0px -60% 0px' }); $$('.doc section').forEach((s) => obs.observe(s)); }
 function initForm() {
   const f = $('#form'), m = $('#f-m'); const no = String(1000 + Math.floor(Math.random() * 8999)); $('#slipno').textContent = no; m.addEventListener('input', () => ($('#cnt').textContent = m.value.length + '/5000'));
   f.addEventListener('submit', (e) => { e.preventDefault(); let bad = 0; const chk = (id, eid, ok, msg) => { $('#' + eid).textContent = ok ? '' : msg; $('#' + id).setAttribute('aria-invalid', !ok); if (!ok) bad++; };
-    chk('f-n', 'e-n', $('#f-n').value.trim(), 'Please tell me your name.'); chk('f-e', 'e-e', /^\S+@\S+\.\S+$/.test($('#f-e').value), 'This email address does not look right.'); chk('f-m', 'e-m', m.value.trim(), 'Write a few words, even just “hello”.');
+    chk('f-n', 'e-n', $('#f-n').value.trim(), tr('Please tell me your name.', 'Cho tôi biết tên của bạn.')); chk('f-e', 'e-e', /^\S+@\S+\.\S+$/.test($('#f-e').value), tr('This email address does not look right.', 'Email này có vẻ chưa đúng.')); chk('f-m', 'e-m', m.value.trim(), tr('Write a few words, even just “hello”.', 'Viết vài chữ thôi cũng được, kể cả “xin chào”.'));
     if (bad) { const first = $$('[aria-invalid="true"]', f)[0]; first && first.focus(); return; }
     $('#slip').style.display = 'none'; $('#done').innerHTML = `<div class="stamp" role="status">${tr('Not sent', 'Chưa gửi')}<small>${tr('This prototype has no mail server, so your message was not sent. Write to', 'Bản thử này chưa nối máy chủ mail, nên tin nhắn chưa được gửi. Hãy viết thẳng tới')} <a href="mailto:tienanh27092001@gmail.com">tienanh27092001@gmail.com</a>.</small></div><p style="margin-top:2rem"><a class="btn" href="#/">${svg('home')}${t('back')}</a></p>`; });
 }
~~~~~~
