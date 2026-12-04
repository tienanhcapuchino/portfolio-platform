# Intent Backlog – Portfolio cá nhân

Đầu vào: `ideation/intent-capture/intent-statement.md`, `ideation/feasibility/feasibility-assessment.md`, `ideation/feasibility/constraint-register.md`, `scope-definition-questions.md`, và 9 Unit / 5 bolt trong `docs/03-quy-trinh-ai-dlc.md` (Q1). Đây là proto-Unit; Units Generation (2.7) sẽ chốt Unit chính thức.

## Quy ước chung

- Mọi proto-Unit làm song ngữ ngay khi xây (Q3).
- Ưu tiên MoSCoW theo phạm vi bản đầu (scope-document.md).

## Backlog

| ID | Proto-Unit | Kết quả nhìn thấy được | MoSCoW | Phụ thuộc | Bolt |
| --- | --- | --- | --- | --- | --- |
| U1 | Walking skeleton | Site chạy trên `tienanh2709.id.vn` qua Tunnel, API trả health 200, PR có kiểm tra tự động; chưa ảnh hưởng Odoo | Must | — | 1 |
| U2 | Content API | Nội dung (profile, kinh nghiệm, kỹ năng, dự án, bài viết) song ngữ đọc được qua API, có dữ liệu mẫu | Must | U1 | 2 |
| U3 | Public site + dữ liệu | Trang public song ngữ lấy dữ liệu từ API; sửa dữ liệu thì trang cập nhật ≤ 10 giây; tải CV PDF; trang chính sách riêng tư | Must | U2 | 2 |
| U4 | Đăng nhập + khung admin | Admin sau Cloudflare Access và đăng nhập hai bước | Must | U2 | 3 |
| U5 | Media | Upload ảnh, hiển thị qua domain media; backup media ra ngoài VPS | Must | U2 | 3 |
| U6 | Admin quản lý nội dung | Sửa profile, kinh nghiệm/học vấn (kéo thả), kỹ năng, dự án trong admin | Must | U4, U5 | 4 |
| U7 | Blog | Viết bài song ngữ có preview, lịch xuất bản, RSS, sitemap | Must | U3, U6 | 4 |
| U8 | Liên hệ | Form chống spam, inbox trong admin | Must | U3, U4 | 5 |
| U9 | Analytics | Dashboard cơ bản: lượt xem, top trang/bài, lượt tải CV, UTM theo công ty | Must | U3, U4 | 5 |

## Sau ra mắt

| ID | Hạng mục | MoSCoW | Nguồn |
| --- | --- | --- | --- |
| L1 | Email báo tin nhắn liên hệ mới | Should | Q5 |
| L2 | Tìm kiếm toàn văn trong blog | Could | Q4 |
| L3 | Ảnh OG tự sinh, trang Cài đặt trong admin | Could | Q4 |
| L4 | Dashboard analytics nâng cao | Could | Q1, Q2 |
| L5 | OpenTelemetry + Grafana | Could | Q1 |
| L6 | Đăng lại blog lên nền tảng khác | Quyết định sau | competitive-analysis.md |

## Ngoài phạm vi (Won't)

Đa người dùng, đăng ký tài khoản, bình luận blog, thương mại điện tử, ứng dụng di động. (intent-statement)

## Phụ thuộc

```mermaid
flowchart TB
    U1["U1 Walking skeleton"] --> U2["U2 Content API"]
    U2 --> U3["U3 Public site"]
    U2 --> U4["U4 Auth + admin shell"]
    U2 --> U5["U5 Media"]
    U4 --> U6["U6 Admin CRUD"]
    U5 --> U6
    U3 --> U7["U7 Blog"]
    U6 --> U7
    U3 --> U8["U8 Liên hệ"]
    U4 --> U8
    U3 --> U9["U9 Analytics"]
    U4 --> U9
```

<!-- Text fallback: U1 dẫn tới U2; U2 dẫn tới U3, U4, U5; U4 và U5 dẫn tới U6; U3 và U6 dẫn tới U7; U3 và U4 dẫn tới U8 và U9. -->

## Song song với các bolt

Viết nội dung (≥ 3 case study + 2 blog mỗi ngôn ngữ) chạy song song với các bolt kỹ thuật, vì đây là nút thắt ra mắt (feasibility-assessment; raid-log R4).

## Assumptions & Open Questions

None.
