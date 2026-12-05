# Mô hình thực thể – u2-content-api

Đầu vào: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md`, và [Q1]–[Q6] trong `functional-design-questions.md`. Mọi thực thể thuộc component Content. U2 chỉ đọc và nạp dữ liệu mẫu; các thao tác ghi thuộc U6 và U7.

## Mô hình (nguồn chuẩn)

```yaml
value_objects:
  LocalizedText:
    description: Một trường văn bản có hai bản ngôn ngữ.
    attributes:
      - { name: vi, type: text, required: false }
      - { name: en, type: text, required: false }
    constraints:
      - Chuỗi rỗng hoặc chỉ có khoảng trắng được coi là không có giá trị.
      - max_length của trường song ngữ tính riêng cho từng ngôn ngữ; với danh sách, tính cho từng phần tử.
      - "required: true trên trường song ngữ nghĩa là ít nhất một ngôn ngữ có giá trị."
  Tag:
    description: Nhãn không phụ thuộc ngôn ngữ.
    attributes:
      - { name: name, type: text, required: true, max_length: 40 }
      - { name: displayOrder, type: integer, required: true, min: 0 }
    constraints:
      - Trong cùng một mục, name không trùng (không phân biệt hoa thường) và displayOrder không trùng.
  ProfileLink:
    attributes:
      - { name: kind, type: enum, required: true, allowed: [email, github, linkedin, website, other] }
      - { name: label, type: text, required: false, max_length: 60 }
      - { name: url, type: url, required: true, max_length: 500 }
      - { name: displayOrder, type: integer, required: true, min: 0 }
    constraints:
      - displayOrder không trùng trong cùng Profile.
  ProjectMetric:
    description: Một số liệu trên thẻ và trang dự án.
    attributes:
      - { name: label, type: LocalizedText, required: true, max_length: 80 }
      - { name: value, type: text, required: true, max_length: 40 }
      - { name: displayOrder, type: integer, required: true, min: 0 }
    constraints:
      - displayOrder không trùng trong cùng Project.
  ProductionSystemBlock:
    description: Khối "hệ thống đang chạy" của case study (FR2.2).
    attributes:
      - { name: scale, type: LocalizedText (markdown), required: false, max_length: 20000 }
      - { name: architecture, type: LocalizedText (markdown), required: false, max_length: 20000 }
      - { name: tradeOffs, type: LocalizedText (markdown), required: false, max_length: 20000 }
      - { name: measuredResults, type: LocalizedText (markdown), required: false, max_length: 20000 }

entities:
  - name: Profile
    description: Thông tin chủ site. Có nhiều nhất một bản ghi.
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
      - { name: fullName, type: LocalizedText, required: true, max_length: 120 }
      - { name: headline, type: LocalizedText, required: false, max_length: 200 }
      - { name: summary, type: LocalizedText (markdown), required: false, max_length: 5000 }
      - { name: links, type: list of ProfileLink, required: false }
      - { name: avatar, type: reference MediaAsset, required: false }
      - { name: version, type: integer, required: true, default: 1, min: 1 }
      - { name: createdAt, type: instant, required: true }
      - { name: updatedAt, type: instant, required: true }
    constraints:
      - Tối đa một Profile trong hệ thống.
    relationships:
      - { target: MediaAsset (Media), cardinality: "0..1", direction: Profile -> MediaAsset }

  - name: Experience
    description: Một mục kinh nghiệm làm việc hoặc học vấn.
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
      - { name: kind, type: enum, required: true, allowed: [work, education] }
      - { name: organization, type: LocalizedText, required: true, max_length: 160 }
      - { name: role, type: LocalizedText, required: true, max_length: 160 }
      - { name: startMonth, type: year-month, required: true }
      - { name: endMonth, type: year-month, required: false }
      - { name: description, type: LocalizedText (markdown), required: false, max_length: 5000 }
      - { name: achievements, type: ordered list of LocalizedText, required: false, max_length: 500 }
      - { name: displayOrder, type: integer, required: true, min: 0 }
      - { name: version, type: integer, required: true, default: 1, min: 1 }
      - { name: createdAt, type: instant, required: true }
      - { name: updatedAt, type: instant, required: true }
    constraints:
      - endMonth, nếu có, không trước startMonth. Không có endMonth nghĩa là đến nay.
    relationships: []

  - name: Skill
    description: Một kỹ năng, thuộc một nhóm.
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
      - { name: name, type: LocalizedText, required: true, max_length: 80 }
      - { name: group, type: LocalizedText, required: true, max_length: 80 }
      - { name: displayOrder, type: integer, required: true, min: 0 }
      - { name: version, type: integer, required: true, default: 1, min: 1 }
      - { name: createdAt, type: instant, required: true }
      - { name: updatedAt, type: instant, required: true }
    constraints:
      - displayOrder tính trên toàn bộ kỹ năng, không theo từng nhóm.
    relationships: []

  - name: Project
    description: Một case study.
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
      - { name: slug, type: slug, required: true, unique: true, max_length: 100 }
      - { name: status, type: enum, required: true, allowed: [draft, scheduled, published], default: draft }
      - { name: scheduledAt, type: instant, required: false }
      - { name: publishedAt, type: instant, required: false }
      - { name: title, type: LocalizedText, required: false, max_length: 200 }
      - { name: summary, type: LocalizedText, required: false, max_length: 500 }
      - { name: body, type: LocalizedText (markdown), required: false, max_length: 100000 }
      - { name: productionSystemBlock, type: ProductionSystemBlock, required: false }
      - { name: metrics, type: list of ProjectMetric, required: false }
      - { name: tags, type: list of Tag, required: false }
      - { name: featured, type: boolean, required: true, default: false }
      - { name: repositoryUrl, type: url, required: false, max_length: 500 }
      - { name: demoUrl, type: url, required: false, max_length: 500 }
      - { name: cover, type: reference MediaAsset, required: false }
      - { name: deletedAt, type: instant, required: false }
      - { name: version, type: integer, required: true, default: 1, min: 1 }
      - { name: createdAt, type: instant, required: true }
      - { name: updatedAt, type: instant, required: true }
    constraints:
      - slug duy nhất trong các Project, tính cả mục trong thùng rác.
      - status = scheduled thì scheduledAt phải có.
      - status = published thì publishedAt phải có.
    relationships:
      - { target: MediaAsset (Media), cardinality: "0..1", direction: Project -> MediaAsset }

  - name: Post
    description: Một bài blog. U2 định nghĩa dữ liệu và API đọc; ghi và tác vụ lịch thuộc U7.
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
      - { name: slug, type: slug, required: true, unique: true, max_length: 100 }
      - { name: status, type: enum, required: true, allowed: [draft, scheduled, published], default: draft }
      - { name: scheduledAt, type: instant, required: false }
      - { name: publishedAt, type: instant, required: false }
      - { name: title, type: LocalizedText, required: false, max_length: 200 }
      - { name: excerpt, type: LocalizedText, required: false, max_length: 500 }
      - { name: body, type: LocalizedText (markdown), required: false, max_length: 100000 }
      - { name: tags, type: list of Tag, required: false }
      - { name: cover, type: reference MediaAsset, required: false }
      - { name: deletedAt, type: instant, required: false }
      - { name: version, type: integer, required: true, default: 1, min: 1 }
      - { name: createdAt, type: instant, required: true }
      - { name: updatedAt, type: instant, required: true }
    constraints:
      - slug duy nhất trong các Post, tính cả mục trong thùng rác.
      - status = scheduled thì scheduledAt phải có.
      - status = published thì publishedAt phải có.
    relationships:
      - { target: MediaAsset (Media), cardinality: "0..1", direction: Post -> MediaAsset }

  - name: SitePage
    description: Trang tĩnh sửa được, trước mắt là trang chính sách riêng tư (slug privacy).
    attributes:
      - { name: slug, type: slug, required: true, unique: true, max_length: 100 }
      - { name: status, type: enum, required: true, allowed: [draft, scheduled, published], default: draft }
      - { name: scheduledAt, type: instant, required: false }
      - { name: publishedAt, type: instant, required: false }
      - { name: title, type: LocalizedText, required: false, max_length: 200 }
      - { name: body, type: LocalizedText (markdown), required: false, max_length: 100000 }
      - { name: version, type: integer, required: true, default: 1, min: 1 }
      - { name: createdAt, type: instant, required: true }
      - { name: updatedAt, type: instant, required: true }
    constraints:
      - slug là định danh và không đổi.
      - status = scheduled thì scheduledAt phải có.
      - status = published thì publishedAt phải có.
    relationships: []
```

## Tóm tắt

| Thực thể | Trạng thái | Xóa mềm | Ghi chú |
|---|---|---|---|
| Profile | không có | không | tối đa một bản ghi |
| Experience | không có | không | công việc hoặc học vấn, xếp theo `displayOrder` |
| Skill | không có | không | nhóm song ngữ |
| Project | draft, scheduled, published | có | case study, cờ nổi bật, hai link, khối hệ thống đang chạy |
| Post | draft, scheduled, published | có | ghi và tác vụ lịch ở U7 |
| SitePage | draft, scheduled, published | không | định danh bằng slug |

Thuộc tính bổ sung hoặc cụ thể hóa so với `components.md`: `featured`, `repositoryUrl`, `demoUrl` ([Q4]); `scheduledAt` cho Project và SitePage theo C5, C15 ([Q6]); `publishedAt` cho SitePage; `startMonth`, `endMonth` thay cho `period`; `version` cho Profile, Experience, Skill theo C5; `createdAt`, `updatedAt` theo team-practices. `MediaAsset` thuộc Media (U5); ở U2 chỉ là định danh tham chiếu tùy chọn.
