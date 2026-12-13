# Entities – u6-admin-content

Đầu vào: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` (U6-ADR-001 đến U6-ADR-005), `contract-summary.md` và [Q1]–[Q6] trong `functional-design-questions.md`; mã hiện có `src/Portfolio.Domain/Content/*` và `src/Portfolio.Domain/Media/*` được dùng làm điểm xuất phát. Kiểu dữ liệu ở mức logic; kiểu cột, tên bảng và chi tiết migration thuộc Code Generation.

```yaml
entities:
  - name: Profile
    description: Chủ site, chỉ có một bản ghi; luôn công khai, không có nháp. Đã có trong mã; U6 thêm việc sửa và ảnh đại diện đăng ký chỗ dùng.
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
      - { name: fullName, type: localized-text, required: true, max: 120, constraints: "Cần cả hai ngôn ngữ (Q4 = B)" }
      - { name: headline, type: localized-text, required: false, max: 200 }
      - { name: summary, type: localized-text, required: false, max: 5000 }
      - { name: links, type: list-of-ProfileLink, required: false, constraints: "Thứ tự hiển thị không trùng; email dùng mailto, loại khác dùng http hoặc https" }
      - { name: avatarMediaId, type: reference, required: false, references: MediaAsset.id }
      - { name: version, type: integer, required: true, min: 1, default: 1, constraints: "Tăng đúng một ở mỗi lần ghi thành công (BR9.1)" }
    constraints:
      - Không có thao tác tạo hay xóa; bản ghi đã được seed.
  - name: ProfileLink
    description: Một liên kết liên hệ của Hồ sơ (giá trị, không có định danh riêng).
    attributes:
      - { name: kind, type: text, required: true, allowed: [Email, Github, Linkedin, Website, Other] }
      - { name: label, type: text, required: false, max: 60 }
      - { name: url, type: text, required: true, max: 500, constraints: "Email: mailto; loại khác: http hoặc https tuyệt đối, không khoảng trắng" }
      - { name: displayOrder, type: integer, required: true, min: 0 }
  - name: Experience
    description: Một mục kinh nghiệm làm việc hoặc học vấn; không có nháp, lưu là hiển thị ngay. Xóa hẳn.
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
      - { name: kind, type: text, required: true, allowed: [Work, Education] }
      - { name: organization, type: localized-text, required: true, max: 160, constraints: "Cần cả hai ngôn ngữ" }
      - { name: role, type: localized-text, required: true, max: 160, constraints: "Cần cả hai ngôn ngữ" }
      - { name: startMonth, type: month, required: true }
      - { name: endMonth, type: month, required: false, constraints: "Rỗng nghĩa là đến nay; không trước startMonth" }
      - { name: description, type: localized-text, required: false, max: 5000 }
      - { name: achievements, type: list-of-localized-text, required: false, max: 500, constraints: "Mỗi mục cần cả hai ngôn ngữ; thứ tự lưu là thứ tự hiển thị" }
      - { name: displayOrder, type: integer, required: true, min: 0, constraints: "Thứ tự trên site; mục mới đặt cuối danh sách trong giao dịch có khóa (BR6.1); không có ràng buộc duy nhất ở cơ sở dữ liệu, đổi thứ tự ghi mọi vị trí trong một giao dịch (BR6.4)" }
      - { name: version, type: integer, required: true, min: 1, default: 1 }
  - name: Skill
    description: Một kỹ năng thuộc một nhóm; không có nháp. Xóa hẳn. Thứ tự hiển thị chạy trên mọi kỹ năng, không theo nhóm.
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
      - { name: name, type: localized-text, required: true, max: 80, constraints: "Cần cả hai ngôn ngữ" }
      - { name: group, type: localized-text, required: true, max: 80, constraints: "Cần cả hai ngôn ngữ" }
      - { name: displayOrder, type: integer, required: true, min: 0, constraints: "Mục mới đặt cuối danh sách; U6 không có thao tác đổi thứ tự Kỹ năng (FR6A.5 chỉ áp cho Kinh nghiệm)" }
      - { name: version, type: integer, required: true, min: 1, default: 1 }
  - name: Project
    description: Một case study có slug, nội dung song ngữ, xuất bản theo từng ngôn ngữ, xóa mềm vào thùng rác. Đã có trong mã; U6 thêm trạng thái theo ngôn ngữ và các thao tác ghi.
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
      - { name: slug, type: text, required: true, unique: true, max: 100, constraints: "Chữ thường, số, gạch ngang đơn; duy nhất cả với dự án trong thùng rác; khóa sau lần xuất bản đầu (BR1.4)" }
      - { name: title, type: localized-text, required: false, max: 120 }
      - { name: summary, type: localized-text, required: false, max: 300 }
      - { name: body, type: localized-text, required: false, max: 100000, constraints: "Markdown; kiểm tra thành phần khi lưu (BR4.6)" }
      - { name: publication, type: PublicationByLanguage, required: true, constraints: "Trạng thái riêng cho vi và en (Q3 = A)" }
      - { name: coverMediaId, type: reference, required: false, references: MediaAsset.id }
      - { name: deletedAt, type: instant, required: false, constraints: "Có giá trị nghĩa là đang ở thùng rác" }
      - { name: preservedFields, type: group, required: false, constraints: "tags, metrics, productionSystem, featured, repositoryUrl, demoUrl: U6 không có ô sửa (mockups A9); mọi lần lưu giữ nguyên các giá trị này" }
      - { name: version, type: integer, required: true, min: 1, default: 1 }
    constraints:
      - Một ngôn ngữ chỉ xuất bản được khi có đủ tiêu đề, tóm tắt và nội dung ở ngôn ngữ đó (BR2.1).
      - Dự án trong thùng rác không bao giờ hiện công khai và vẫn giữ slug và chỗ dùng ảnh (BR3.1).
  - name: SitePage
    description: Trang chính sách có sẵn (tập cố định), slug đặt sẵn và bất biến; chỉ sửa, không tạo hay xóa. Đã có trong mã.
    attributes:
      - { name: id, type: identifier, required: true, unique: true, constraints: "Định danh bất biến; MediaUsage tham chiếu bằng id (U6-ADR-003)" }
      - { name: slug, type: text, required: true, unique: true, max: 100, constraints: "Đặt sẵn, không đổi" }
      - { name: title, type: localized-text, required: false, max: 120 }
      - { name: body, type: localized-text, required: false, max: 100000, constraints: "Markdown; trang chính sách không có tóm tắt" }
      - { name: publication, type: PublicationByLanguage, required: true }
      - { name: version, type: integer, required: true, min: 1, default: 1 }
  - name: PublicationByLanguage
    description: Giá trị gắn vào Project và SitePage: trạng thái xuất bản riêng cho từng ngôn ngữ (Q3 = A). Trạng thái chung cũ (Draft, Scheduled, Published) vẫn tồn tại cho lịch xuất bản của U7 và không được U6 ghi.
    attributes:
      - { name: viVisible, type: text, required: true, allowed: [Draft, Published], default: Draft }
      - { name: enVisible, type: text, required: true, allowed: [Draft, Published], default: Draft }
      - { name: viFirstPublishedAt, type: instant, required: false, constraints: "Đặt một lần ở lần xuất bản đầu của ngôn ngữ vi, không xóa khi gỡ" }
      - { name: enFirstPublishedAt, type: instant, required: false, constraints: "Như viFirstPublishedAt cho en" }
    constraints:
      - U6 ghi kép trạng thái chung cũ để tương thích rollback: Status là Published khi có ngôn ngữ Published, PublishedAt là thời điểm xuất bản lần đầu sớm nhất (BR2.8). Trạng thái theo ngôn ngữ là nguồn quyết định hiển thị.
      - Ngày hiển thị và khóa sắp xếp của một ngôn ngữ là thời điểm xuất bản lần đầu của ngôn ngữ đó (BR2.9).
      - Slug bị khóa khi viFirstPublishedAt hoặc enFirstPublishedAt có giá trị.
      - Dữ liệu cũ chuyển: mục đang Published thì ngôn ngữ nào đủ điều kiện xuất bản được đặt Published với thời điểm xuất bản lần đầu là publishedAt hiện có.
  - name: MediaUsage
    description: Một chỗ đang dùng ảnh (đã có ở U5; U6 mở rộng loại và thêm vai trò, Q5 = B).
    attributes:
      - { name: mediaId, type: reference, required: true, references: MediaAsset.id }
      - { name: usedByKind, type: text, required: true, allowed: [project, sitepage, profile], constraints: "U5 chỉ có project; U7 sẽ thêm post" }
      - { name: usedById, type: identifier, required: true }
      - { name: role, type: text, required: true, allowed: [cover, body, avatar], constraints: "cover: ảnh bìa Dự án; body: ảnh trong nội dung Dự án hoặc trang chính sách; avatar: ảnh đại diện Hồ sơ" }
    constraints:
      - Duy nhất theo (mediaId, usedByKind, usedById, role).
      - Mỗi Dự án có tối đa một dòng role cover; số dòng role body không giới hạn.
      - Xóa MediaAsset bị chặn khi còn bất kỳ dòng nào (ON DELETE RESTRICT, giữ như U5).
      - Dòng cũ của U5 (kind project, một ảnh bìa) chuyển thành role cover khi migration; cột role có giá trị mặc định cover để code bản trước vẫn ghi được.
      - Chỉ mục duy nhất từng phần: một dòng role cover cho mỗi (usedByKind, usedById).
      - Mỗi thao tác chỉ thay dòng thuộc role của nó, không bao giờ xóa dòng của role khác (BR10.1).
  - name: MediaAsset
    description: Ảnh trong thư viện (thuộc Media, đã có ở U5); U6 chỉ tham chiếu.
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
relationships:
  - { from: Profile, to: MediaAsset, cardinality: "N-0..1", note: "ảnh đại diện; ghi MediaUsage role avatar" }
  - { from: Project, to: MediaAsset, cardinality: "N-0..1", note: "ảnh bìa qua coverMediaId; ghi MediaUsage role cover" }
  - { from: Project, to: MediaAsset, cardinality: "N-M", note: "ảnh chèn trong body; ghi MediaUsage role body" }
  - { from: SitePage, to: MediaAsset, cardinality: "N-M", note: "ảnh chèn trong body; ghi MediaUsage role body" }
  - { from: MediaUsage, to: MediaAsset, cardinality: "N-1", note: "xóa MediaAsset bị chặn khi còn MediaUsage" }
  - { from: MediaUsage, to: Project, cardinality: "N-1", note: "chỉ giữ định danh, không có khóa ngoại tới Content" }
```

Tóm tắt: U6 làm việc trên năm thực thể của Content (`Profile`, `Experience`, `Skill`, `Project`, `SitePage`), thêm giá trị `PublicationByLanguage` cho `Project` và `SitePage`, và mở rộng `MediaUsage` (loại `sitepage`, `profile`, cột `role`). Cột `Version` đã có từ trước và dùng làm khóa phiên bản cho cả năm loại. Mọi thay đổi bảng là cộng thêm để rollback được (BR14.6).

## Sources

- `inception/domain-design/components.md` (U6-ADR-001 đến U6-ADR-005, `SitePage.id`)
- `inception/requirements-analysis/requirements.md` (FR6A đến FR6H, NFR17, NFR18)
- `functional-design-questions.md` ([Q3] trạng thái theo ngôn ngữ, [Q4] điều kiện lưu, [Q5] chỗ dùng ảnh, [Q6] giới hạn)
- Mã hiện có: `src/Portfolio.Domain/Content/*.cs`, `src/Portfolio.Domain/Media/MediaUsage.cs`

## Assumptions & Open Questions

None.
