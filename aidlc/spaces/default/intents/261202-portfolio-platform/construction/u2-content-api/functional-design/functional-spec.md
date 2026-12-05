# Đặc tả hành vi – u2-content-api

Đầu vào: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md`, `entities.md`, `rules.md`, và [Q1]–[Q6] trong `functional-design-questions.md`.

Story của Unit: **US1.6** Xem case study (phần dữ liệu và API; màn hình thuộc U3) và **US3.13** Nháp và chưa tới lịch không lộ ra (API đọc; RSS và sitemap thuộc U7).

## Phạm vi

U2 gồm mô hình dữ liệu Content, migration, dữ liệu mẫu và API chỉ đọc theo hợp đồng C1. Không có endpoint ghi, không có màn hình, không đăng ký ảnh với Media, không sinh CV, không có tác vụ đặt lịch (U7).

## Các thao tác đọc

| Thao tác | Đường dẫn (C1) | Thân phản hồi 200 |
|---|---|---|
| Profile | `/api/public/profile` | object `{ profile, experiences, skills }` |
| Danh sách dự án | `/api/public/projects` | mảng `ProjectSummary` |
| Chi tiết dự án | `/api/public/projects/{slug}` | `ProjectDetail` |
| Danh sách bài | `/api/public/posts` | mảng `PostSummary` |
| Chi tiết bài | `/api/public/posts/{slug}` | `PostDetail` |
| Trang tĩnh | `/api/public/pages/{slug}` | `SitePage` |

## Hình dạng phản hồi

Quy ước chung (BR4.4): mọi khóa dưới đây luôn có mặt; giá trị thiếu là `null`; danh sách trống là mảng rỗng. `L` là object `{ vi, en }`, luôn là object, mỗi ngôn ngữ là chuỗi hoặc `null`. Thời điểm theo ISO 8601 có múi giờ; tháng theo `YYYY-MM`. Markdown/MDX trả nguyên văn; dựng và làm sạch khi hiển thị thuộc web (U3, U7).

| Hình dạng | Khóa |
|---|---|
| `profile` (hoặc `null`) | `fullName` L, `headline` L, `summary` L, `links` mảng `Link`, `avatar` Image hoặc null |
| `Link` | `kind` chuỗi, `label` chuỗi hoặc null, `url` chuỗi |
| phần tử `experiences` | `kind` (`work`, `education`), `organization` L, `role` L, `startMonth`, `endMonth` hoặc null, `description` L, `achievements` mảng L |
| phần tử `skills` | `name` L, `group` L |
| `ProjectSummary` | `slug`, `publishedAt`, `title` L, `summary` L, `tags` mảng chuỗi, `metrics` mảng `Metric`, `featured` boolean, `cover` Image hoặc null |
| `Metric` | `label` L, `value` chuỗi |
| `ProjectDetail` | mọi khóa của `ProjectSummary`, thêm `body` L, `productionSystemBlock` { `scale` L, `architecture` L, `tradeOffs` L, `measuredResults` L }, `repositoryUrl` hoặc null, `demoUrl` hoặc null |
| `PostSummary` | `slug`, `publishedAt`, `title` L, `excerpt` L, `tags` mảng chuỗi, `cover` Image hoặc null |
| `PostDetail` | mọi khóa của `PostSummary`, thêm `body` L |
| `SitePage` | `slug`, `publishedAt`, `updatedAt`, `title` L, `body` L |
| `Image` | `publicPath` chuỗi, `alt` L; ở U2 luôn không có nên khóa chứa nó là null |

## Luồng W1 – Đọc danh sách dự án hoặc bài

1. Với dự án, kiểm tra tham số `lang` nếu có (BR2.3); sai thì trả 422.
2. Lấy thời điểm hiện tại một lần cho cả yêu cầu.
3. Chọn các mục công khai (BR1.1, BR1.3).
4. Xếp thứ tự (BR4.1).
5. Dựng từng mục: để null bản ngôn ngữ thiếu (BR2.2), bỏ trường quản trị (BR4.4), kèm cờ và số liệu cho dự án (BR4.2).
6. Tính dấu nhận dạng nội dung (BR4.5); khớp thì trả 304, ngược lại trả 200.

## Luồng W2 – Đọc chi tiết dự án, bài hoặc trang

1. Tìm theo slug, khớp chính xác.
2. Lấy thời điểm hiện tại và kiểm tra tính công khai (BR1.1, BR1.3); không đạt thì trả 404 giống nhau cho mọi lý do (BR1.2).
3. Dựng phản hồi theo BR2.2, BR2.5, BR4.2, BR4.4.
4. Áp dụng BR4.5.

## Luồng W3 – Đọc profile

1. Đọc Profile (nếu có), toàn bộ Experience và Skill.
2. Xếp thứ tự (BR4.3), trả từng trường theo giá trị đang lưu (BR2.4), bỏ trường quản trị (BR4.4).
3. Chưa có dữ liệu vẫn trả 200; áp dụng BR4.5.

## Luồng W4 – Nạp dữ liệu mẫu

1. Người phát triển hoặc bộ kiểm thử chạy lệnh nạp.
2. Môi trường không được khai là Development, Testing hoặc E2E thì dừng, không ghi gì (BR6.1).
3. Kiểm tra dữ liệu mẫu theo BR3.1 và BR5.1.
4. Trong một giao dịch: tạo các bản ghi mẫu chưa có khóa, bỏ qua bản đã có (BR6.2). Bộ mẫu theo BR6.3.
5. Lỗi ở bất kỳ bước nào thì không đổi gì và báo lỗi.

## Vòng đời trạng thái

Các chuyển trạng thái do U6 (Project, SitePage) và U7 (Post, tác vụ đặt lịch cho cả ba) thực hiện; U2 định nghĩa để mô hình và API đọc nhất quán. Trước mọi chuyển trạng thái từ một mục đặt lịch đã tới giờ, áp dụng BR3.2.

| Từ | Sang | Điều kiện | Hiện ở public |
|---|---|---|---|
| draft | published | có ít nhất một bản ngôn ngữ (BR2.1) | có |
| draft | scheduled | có bản ngôn ngữ và scheduledAt | khi tới giờ |
| scheduled | scheduled | đổi giờ đặt lịch | khi tới giờ mới |
| scheduled | published | chủ site xuất bản ngay trước giờ | có ngay |
| scheduled | published | tới giờ, tác vụ nền ghi lại trạng thái | đã hiện từ scheduledAt |
| scheduled | draft | đưa về nháp | không |
| published | draft | gỡ xuống | không; slug vẫn khóa |
| bất kỳ (Project, Post) | trong thùng rác | đặt deletedAt | không |
| trong thùng rác | trạng thái trước khi xóa | bỏ deletedAt | theo trạng thái |

- Khi một mục chuyển sang published, `publishedAt` được giữ nếu đã có; chưa có thì lấy `scheduledAt` nếu đã tới giờ, ngược lại lấy thời điểm xuất bản.
- Mục đặt lịch bị đưa vào thùng rác trước giờ không tính là đã công khai, kể cả khi giờ trôi qua; tác vụ nền bỏ qua mục trong thùng rác. Khôi phục sau giờ đó thì mục công khai ngay, ngày xuất bản hiệu lực theo BR1.3, và slug khóa từ lúc đó.

## Lỗi và tình huống biên

| Tình huống | Phản hồi (C10) |
|---|---|
| Không có mục công khai khớp slug | 404 `not_found` |
| `lang` không phải `vi` hoặc `en` (danh sách dự án) | 422 `validation_failed` |
| Lỗi máy chủ, kể cả cơ sở dữ liệu không dùng được | 500 `internal_error`, không lộ chi tiết, không trả danh sách rỗng giả |

Web giữ bản cache cuối khi API không phản hồi (C1), thuộc U3.

Giới hạn tần suất: C1 được web gọi phía máy chủ nên mọi khách xem đến từ một địa chỉ. NFR của U2 phải đặt hạn mức để lời gọi nội bộ từ web không bị chặn nhầm (miễn giới hạn hoặc hạn mức riêng); nếu C1 có thể trả 429 `rate_limited` thì phải khai trong hợp đồng.

## Sơ đồ quan hệ (suy ra từ `entities.md`)

```mermaid
erDiagram
  Profile }o--o| MediaAsset : "avatar"
  Project }o--o| MediaAsset : "cover"
  Post }o--o| MediaAsset : "cover"
  Profile {
    identifier id
    localized fullName
  }
  Experience {
    identifier id
    string kind
  }
  Skill {
    identifier id
    localized name
  }
  Project {
    identifier id
    string slug
    string status
    boolean featured
  }
  Post {
    identifier id
    string slug
    string status
  }
  SitePage {
    string slug
    string status
  }
```

<!-- Text fallback: Profile, Project và Post mỗi thực thể tham chiếu tối đa một MediaAsset của Media. Experience, Skill và SitePage không tham chiếu thực thể nào. -->

## Tóm tắt quy tắc (suy ra từ `rules.md`)

- Hiển thị và đặt lịch: BR1.1–BR1.3.
- Song ngữ: BR2.1–BR2.5.
- Slug và ngày xuất bản: BR3.1–BR3.2.
- Phản hồi: BR4.1–BR4.5.
- Dữ liệu và dữ liệu mẫu: BR5.1, BR6.1–BR6.3.

## Tương thích hợp đồng

- C1: thiết kế bổ sung `featured`, `repositoryUrl`, `demoUrl`, hình dạng `metrics` và `productionSystemBlock`, và chốt các hình dạng `contract-summary.md` để lại cho Functional Design.
- C1, câu chữ cần sửa: phần mô tả nói mỗi bản ghi trả `translations.vi` và `translations.en`; thiết kế theo schema `Localized` `{ vi, en }` trên từng trường.
- C1, phản hồi lỗi: hai danh sách có thể trả 422 hoặc 500 như bảng trên, C1 chưa khai.
- C5, C15: dự án, bài và trang đều đặt lịch được ([Q6]). `components.md` chỉ ghi `scheduledAt` cho Post nên cần cập nhật khi thiết kế U6.
- Migration chỉ thêm bảng mới nên bản ứng dụng cũ vẫn chạy được.

## Assumptions & Open Questions

### Assumptions

- Profile, Experience, Skill không có trạng thái nháp, theo C5 ("lưu là có hiệu lực ngay") và AC3.7.1; FR6.2 được hiểu là áp cho nội dung có xuất bản. [assumption]
- Giới hạn độ dài trong `entities.md` do bước này đặt. [assumption]
- Trang chính sách được sửa trong admin ở U6 (trả lời OQ-DD1 theo `unit-of-work.md`). [assumption]

### Open questions

- Ảnh bìa và ảnh đại diện: C9 chưa có thao tác lấy `publicPath` và `alt`. Functional Design của U5 cần thêm thao tác đọc vào hợp đồng trong tiến trình và nối vào API đọc; ở U2 hai khóa này luôn null.
- Tham số `lang` của danh sách dự án chưa có tác dụng ở U2; U3 quyết định có cần lọc hay bỏ khỏi hợp đồng.
- Phân trang danh sách bài do U7 quyết định.
