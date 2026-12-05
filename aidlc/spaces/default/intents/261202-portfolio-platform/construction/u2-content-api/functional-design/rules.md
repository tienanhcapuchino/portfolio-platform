# Quy tắc nghiệp vụ – u2-content-api

Đầu vào: `requirements.md`, `stories.md`, `unit-of-work.md`, `unit-of-work-story-map.md`, `components.md`, `contract-summary.md`, `entities.md`, và [Q1]–[Q6].

## Quy tắc (nguồn chuẩn)

```yaml
rules:
  - id: BR1.1
    statement: Chỉ nội dung công khai mới xuất hiện trong API public.
    category: policy
    applies_to: [Project, Post, SitePage]
    trigger: Mọi yêu cầu đọc public, cả danh sách và chi tiết.
    logic: NẾU không trong thùng rác VÀ có ít nhất một bản ngôn ngữ (BR2.1) VÀ (status = published, HOẶC status = scheduled và scheduledAt <= thời điểm hiện tại) THÌ công khai; ngược lại thì không.
    violation: Mục không công khai không có trong danh sách và được xử lý theo BR1.2.
    source: FR8.2
  - id: BR1.2
    statement: Mục không công khai trả lời giống hệt mục không tồn tại.
    category: authorization
    applies_to: [Project, Post, SitePage]
    trigger: Đọc chi tiết theo slug.
    logic: NẾU slug không khớp mục công khai nào (nháp, chưa tới lịch, trong thùng rác, sai định dạng, không tồn tại) THÌ trả HTTP 404 theo C10 với code not_found, không kèm dấu hiệu phân biệt.
    violation: Lộ sự tồn tại của nội dung chưa công khai là lỗi.
    source: FR8.2
  - id: BR1.3
    statement: Mục tới giờ đặt lịch công khai ngay, với một công thức duy nhất cho ngày xuất bản.
    category: calculation
    applies_to: [Project, Post, SitePage]
    trigger: Đọc public tại thời điểm T.
    logic: NẾU status = scheduled VÀ scheduledAt <= T THÌ coi là đã xuất bản mà không chờ tác vụ nền. Ngày xuất bản hiệu lực bằng publishedAt nếu đã có, ngược lại bằng scheduledAt; trường publishedAt trong phản hồi và thứ tự BR4.1 đều dùng giá trị này. Thời gian lấy từ đồng hồ máy chủ, so sánh theo thời điểm tuyệt đối.
    violation: Mục tới giờ mà chưa hiện, hiện trước giờ, hoặc đổi ngày chỉ vì tác vụ nền đã chạy là lỗi.
    source: FR2.5
  - id: BR2.1
    statement: Một bản ngôn ngữ được coi là có khi đủ tiêu đề và thân bài.
    category: validation
    applies_to: [Project, Post, SitePage]
    trigger: Tính tính công khai và dựng phản hồi.
    logic: NẾU title và body của ngôn ngữ L đều có giá trị (không rỗng, không chỉ khoảng trắng) THÌ bản L có; tóm tắt và các trường khác không quyết định.
    violation: Bản không đủ được coi là thiếu.
    source: FR1.2
  - id: BR2.2
    statement: Phản hồi để null mọi trường văn bản của bản ngôn ngữ còn thiếu.
    category: policy
    applies_to: [Project, Post, SitePage]
    trigger: Dựng phản hồi danh sách hoặc chi tiết.
    logic: NẾU bản L thiếu (BR2.1) THÌ mọi trường song ngữ của mục đó ở ngôn ngữ L trả null (kể cả tóm tắt, khối hệ thống đang chạy, nhãn số liệu); bản còn lại trả đúng giá trị đang lưu. API không thay bằng ngôn ngữ khác.
    violation: Trộn ngôn ngữ hoặc trả bản dở dang là lỗi.
    source: FR1.2
  - id: BR2.3
    statement: Bản ghi công khai được liệt kê dù chỉ có một ngôn ngữ.
    category: policy
    applies_to: [Project, Post]
    trigger: Đọc danh sách.
    logic: Danh sách dự án nhận tham số lang theo C1, chỉ vi hoặc en; giá trị khác trả HTTP 422 theo C10 với code validation_failed và errors [{ field lang }]. Ở U2 tham số không lọc bớt bản ghi và không đổi hình dạng phản hồi. Danh sách bài không khai tham số lang.
    violation: Làm mất mục khỏi danh sách vì thiếu một ngôn ngữ là lỗi.
    source: FR1.2
  - id: BR2.4
    statement: Profile, Experience, Skill trả từng trường theo đúng giá trị đang lưu.
    category: policy
    applies_to: [Profile, Experience, Skill]
    trigger: Đọc profile.
    logic: Trường song ngữ không có giá trị ở ngôn ngữ nào thì ngôn ngữ đó trả null; ba thực thể này không có trạng thái nháp (C5).
    violation: Thay giá trị bằng ngôn ngữ khác là lỗi.
    source: FR1.1
  - id: BR2.5
    statement: Mục trống của khối hệ thống đang chạy trả null.
    category: policy
    applies_to: [Project]
    trigger: Dựng chi tiết dự án.
    logic: Khối luôn có mặt với đủ bốn khóa (scale, architecture, tradeOffs, measuredResults), mỗi khóa là { vi, en }; mục không có giá trị là null ở ngôn ngữ đó để web không hiện tiêu đề.
    violation: Trả chuỗi giữ chỗ cho mục trống là lỗi.
    source: FR2.2
  - id: BR3.1
    statement: Slug đúng định dạng và duy nhất trong từng loại.
    category: constraint
    applies_to: [Project, Post, SitePage]
    trigger: Tạo hoặc nạp dữ liệu.
    logic: Slug gồm chữ thường a-z, chữ số và dấu gạch nối đơn, không bắt đầu hoặc kết thúc bằng gạch nối, dài 1 đến 100 ký tự; duy nhất trong cùng loại kể cả thùng rác. Một slug dùng chung cho hai ngôn ngữ.
    violation: Từ chối lưu; trùng slug dùng code slug_taken (C10).
    source: FR1.2
  - id: BR3.2
    statement: Slug và ngày xuất bản được cố định từ lần công khai đầu.
    category: constraint
    applies_to: [Project, Post, SitePage]
    trigger: Đổi slug, hoặc bất kỳ thao tác ghi nào lên một mục.
    logic: Một mục đã từng công khai khi có publishedAt, hoặc đang đặt lịch đã tới giờ và không trong thùng rác. Trước mọi thao tác ghi lên mục đặt lịch đã tới giờ mà chưa có publishedAt, ghi publishedAt = scheduledAt. Đã từng công khai thì không được đổi slug, kể cả sau khi đưa về nháp, đặt lịch lại, xóa mềm hay khôi phục; publishedAt không bị xóa hay ghi lại. Slug của SitePage không bao giờ đổi. U2 định nghĩa; U6 và U7 áp dụng khi ghi.
    violation: Từ chối thay đổi và nói rõ slug đã khóa.
    source: FR1.2
  - id: BR4.1
    statement: Mọi danh sách có thứ tự xác định.
    category: policy
    applies_to: [Project, Post]
    trigger: Đọc danh sách và dựng danh sách con.
    logic: Dự án và bài xếp theo ngày xuất bản hiệu lực (BR1.3) mới nhất trước, trùng thì theo slug tăng dần. tags, metrics, links xếp theo displayOrder (không trùng trong một mục); achievements giữ thứ tự đã lưu. U2 trả toàn bộ, chưa phân trang. Không có mục nào thì trả mảng rỗng, thành công.
    violation: Thứ tự thay đổi giữa hai lần đọc cùng dữ liệu là lỗi.
    source: FR2.1
  - id: BR4.2
    statement: Phản hồi dự án mang cờ nổi bật, số liệu và hai liên kết tùy chọn.
    category: policy
    applies_to: [Project]
    trigger: Dựng phản hồi dự án.
    logic: Danh sách trả featured và metrics; chi tiết trả thêm repositoryUrl và demoUrl (null khi không có). Trang chủ (U3) lấy tối đa ba mục featured đầu tiên theo thứ tự BR4.1.
    violation: Thiếu cờ làm trang chủ không chọn được dự án nổi bật.
    source: FR2.1
  - id: BR4.3
    statement: Profile, kinh nghiệm và kỹ năng đọc trong một phản hồi, theo thứ tự chủ site đặt.
    category: policy
    applies_to: [Profile, Experience, Skill]
    trigger: Đọc profile.
    logic: Kinh nghiệm xếp theo displayOrder tăng, trùng thì startMonth mới trước rồi định danh. Kỹ năng xếp theo displayOrder tăng trên toàn bộ, trùng thì định danh; web gom nhóm theo thứ tự xuất hiện. Chưa có Profile thì vẫn trả thành công với profile = null và các mảng đang có.
    violation: Lỗi máy chủ khi chưa có dữ liệu là lỗi.
    source: FR2.1
  - id: BR4.4
    statement: Phản hồi public chỉ chứa dữ liệu cần hiển thị, theo hình dạng trong functional-spec.md.
    category: authorization
    applies_to: [Profile, Experience, Skill, Project, Post, SitePage]
    trigger: Dựng phản hồi public.
    logic: Không trả định danh nội bộ, version, createdAt, deletedAt, status, scheduledAt. Mọi khóa đã khai luôn có mặt; giá trị thiếu là null, danh sách trống là mảng rỗng. cover và avatar là null cho tới khi Media cung cấp được đường dẫn công khai.
    violation: Lộ trường quản trị hoặc bỏ khóa đã khai là lỗi.
    source: FR8.2
  - id: BR4.5
    statement: Phản hồi thành công có dấu nhận dạng nội dung để kiểm tra thay đổi.
    category: policy
    applies_to: [Profile, Project, Post, SitePage]
    trigger: Mọi phản hồi đọc public thành công.
    logic: Dấu nhận dạng (ETag) đổi khi và chỉ khi nội dung phản hồi đổi, kể cả khi một mục vừa tới lịch; yêu cầu kèm đúng dấu hiện tại được trả HTTP 304 không kèm nội dung.
    violation: Trả "không đổi" khi nội dung đã đổi là lỗi.
    source: FR8.1
  - id: BR5.1
    statement: Dữ liệu nội dung đúng giới hạn của mô hình.
    category: validation
    applies_to: [Profile, Experience, Skill, Project, Post, SitePage]
    trigger: Tạo hoặc nạp dữ liệu.
    logic: Độ dài, giá trị cho phép và ràng buộc theo entities.md; đường dẫn ngoài chỉ nhận http, https, riêng liên kết email nhận mailto; endMonth không trước startMonth.
    violation: Từ chối cả mục, nêu trường sai.
    source: FR6.1
  - id: BR6.1
    statement: Dữ liệu mẫu chỉ nạp bằng lệnh chạy tay ở môi trường Development, Testing hoặc E2E.
    category: policy
    applies_to: [Profile, Experience, Skill, Project, Post, SitePage]
    trigger: Chạy lệnh nạp dữ liệu mẫu.
    logic: NẾU môi trường được khai rõ là Development, Testing hoặc E2E THÌ nạp; mọi trường hợp khác, kể cả không khai, thì từ chối và không ghi gì. Ứng dụng khi khởi động, migrator và bước deploy không bao giờ tự nạp. Mọi văn bản mẫu đánh dấu rõ là mẫu.
    violation: Dừng với thông báo lỗi.
    source: FR13.1
  - id: BR6.2
    statement: Nạp dữ liệu mẫu lặp lại được và không ghi đè.
    category: constraint
    applies_to: [Profile, Experience, Skill, Project, Post, SitePage]
    trigger: Chạy nạp dữ liệu mẫu.
    logic: Khóa nhận biết là slug với Project, Post, SitePage (slug mẫu bắt đầu bằng sample-, trừ privacy) và định danh cố định với Experience, Skill. Khóa đã tồn tại, kể cả do người dùng tạo hoặc đang trong thùng rác, thì bỏ qua. Đã có bất kỳ Profile nào thì không tạo Profile mẫu. Cả lần nạp thành công hoặc không đổi gì.
    violation: Tạo bản trùng, ghi đè hoặc để dữ liệu nạp dở là lỗi.
    source: FR1.1
  - id: BR6.3
    statement: Bộ dữ liệu mẫu bao phủ các trường hợp hiển thị.
    category: policy
    applies_to: [Profile, Experience, Skill, Project, Post, SitePage]
    trigger: Định nghĩa dữ liệu mẫu.
    logic: "Một profile có link. Kinh nghiệm: công việc đang làm, công việc đã nghỉ, học vấn. Kỹ năng ở ít nhất hai nhóm. Dự án: đủ hai ngôn ngữ, nổi bật, có số liệu, tag, link repo và demo; chỉ tiếng Anh; chỉ tiếng Việt; có mục trống trong khối hệ thống đang chạy; đặt lịch đã qua; đặt lịch tương lai xa; nháp; trong thùng rác. Bài: đủ hai ngôn ngữ, chỉ tiếng Anh, đặt lịch đã qua, đặt lịch tương lai xa, nháp, trong thùng rác. Trang: privacy đã xuất bản đủ hai ngôn ngữ và một trang nháp."
    violation: Thiếu trường hợp làm U3 và kiểm thử không kiểm được.
    source: FR1.1
```

## Bảng tóm tắt

| ID | Loại | Quy tắc |
|---|---|---|
| BR1.1 | policy | Chỉ nội dung công khai xuất hiện ở public |
| BR1.2 | authorization | Không công khai = 404 như không tồn tại |
| BR1.3 | calculation | Mục tới lịch hiện ngay; công thức ngày xuất bản |
| BR2.1 | validation | Bản ngôn ngữ cần tiêu đề và thân bài |
| BR2.2 | policy | Bản thiếu trả null toàn bộ |
| BR2.3 | policy | Danh sách không bỏ mục một ngôn ngữ |
| BR2.4 | policy | Profile, kinh nghiệm, kỹ năng trả theo từng trường |
| BR2.5 | policy | Mục trống của khối hệ thống đang chạy trả null |
| BR3.1 | constraint | Định dạng và tính duy nhất của slug |
| BR3.2 | constraint | Slug và ngày xuất bản cố định từ lần công khai đầu |
| BR4.1 | policy | Thứ tự mọi danh sách |
| BR4.2 | policy | Cờ nổi bật, số liệu, hai liên kết |
| BR4.3 | policy | Phản hồi profile |
| BR4.4 | authorization | Hình dạng phản hồi, không lộ trường quản trị |
| BR4.5 | policy | ETag |
| BR5.1 | validation | Giới hạn dữ liệu |
| BR6.1 | policy | Dữ liệu mẫu nạp tay, chỉ Development, Testing và E2E |
| BR6.2 | constraint | Nạp lặp lại được, không ghi đè |
| BR6.3 | policy | Dữ liệu mẫu bao phủ trường hợp hiển thị |
