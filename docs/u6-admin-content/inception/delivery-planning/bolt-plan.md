# Bolt Plan – U6 Admin Content

Đầu vào: `inception/units-generation/unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`, `inception/contract-design/contract-summary.md`, `inception/user-stories/stories.md`, `inception/domain-design/components.md`, `inception/refined-mockups/mockups.md`, `inception/requirements-analysis/requirements.md` và [Q1]–[Q3] trong `delivery-planning-questions.md`. Kế hoạch chung của chương trình (`docs/inception/delivery-planning/bolt-plan.md`) được dùng lại.

**Bolt** là một lượt xây một phần của công việc, kết thúc bằng thứ chạy được và kiểm chứng được; ở đây mỗi Bolt đúng bằng một Unit of Work (nhánh `unit/<tên>`, một Pull Request, một checkpoint). **Walking skeleton** là lát cắt mỏng đầu tiên chạy xuyên suốt toàn stack; skeleton của chương trình đã xong ở U1, nên intent này không có skeleton riêng.

## Thứ tự

Chỉ có một Bolt, ứng với Unit duy nhất của intent. Đây là thứ tự topo hợp lệ vì Unit không phụ thuộc Unit nào trong đồ thị của intent (`unit-of-work-dependency.md`).

| Bolt | Unit | Directory | Phụ thuộc | Độ phức tạp |
|---|---|---|---|---|
| 1 | U6 | u6-admin-content | không (U2, U4, U5 đã xong) | L |

## Bolt 1 – U6 u6-admin-content

- **Walking skeleton:** không.
- **Thứ tự lát cắt bên trong (rủi ro trước, [Q2]):**
  1. Lõi Content cho Dự án: khóa phiên bản `If-Match`, slug, xuất bản theo ngôn ngữ, xóa mềm, thùng rác; bộ dựng, làm sạch và kiểm tra Markdown phía máy chủ cùng endpoint xem trước; **bộ mẫu Markdown dùng chung với PublicSite và kiểm thử hai bộ dựng cho cùng kết quả** (OQ-U6-6, điều lo nhất [Q3]).
  2. Đăng ký ảnh đang dùng trong cùng giao dịch, làm mới cache có thẻ, giới hạn thân 1 MiB ở API, nginx admin và Cloudflare.
  3. Hồ sơ, Kinh nghiệm (kèm đổi thứ tự), Kỹ năng và trang chính sách.
  4. Màn hình admin (A7 đến A13, A3b-U6), hộp xung đột, bản giữ ở trình duyệt.
  5. Phần trang công khai: dựng Markdown, `availableLanguages`, thông báo thiếu ngôn ngữ.
- **Definition of Done:**
  - Chạy được trên Docker Compose cục bộ: soạn và lưu cả năm loại nội dung, xuất bản và gỡ từng ngôn ngữ, xóa mềm, khôi phục và xóa hẳn dự án, xung đột phiên bản và khôi phục bản giữ, ảnh trong nội dung được đăng ký và chặn xóa, trang công khai hiện nội dung mới trong ≤ 10 giây và thông báo thiếu ngôn ngữ; US1.1 đến US12.4 đạt các tiêu chí Given/When/Then.
  - `pwsh -File scripts/verify.ps1` xanh, coverage ≥ 80%; E2E Playwright cho luồng soạn, xuất bản, xung đột phiên bản và khôi phục bản giữ; test bảo mật ở mức API; Lighthouse ≥ 95 và axe không lỗi nghiêm trọng (NFR18 đến NFR20); PR vào `main` qua `ci.yml` xanh và `test.yml` xanh trước khi merge.
  - Bộ mẫu Markdown chung cho cùng kết quả chấp nhận hoặc từ chối và cùng cấu trúc HTML ở Content (.NET) và PublicSite (Next.js).
  - Đã deploy lên production (qua các stage Operation của intent này) và một nội dung thật đã soạn thử và hiển thị được ở đó. [Q1]
- **Confidence hypothesis:** một component Content duy nhất giữ đúng khóa phiên bản, đăng ký ảnh và làm mới cache cho cả năm loại nội dung, và hai bộ dựng Markdown (.NET, Next.js) cho cùng kết quả trên một bộ mẫu chung.
- **Demo dự kiến:** soạn một Dự án song ngữ có ảnh và thành phần có sẵn, xem trước, xuất bản một ngôn ngữ và thấy bản kia hiện thông báo trên site, mở hai tab để gây xung đột phiên bản, xóa mềm rồi khôi phục, thử xóa ảnh đang dùng và bị chặn.
- **Điểm dừng của người duyệt:** checkpoint Construction (chạy cục bộ, `verify.ps1` xanh), sau đó checkpoint deploy ở Operation.

## Cách kiểm chứng

Lệnh kiểm chứng ở cấp intent là `pwsh -File scripts/verify.ps1` (kiểm tra Compose, quét secret, build `-warnaserror`, kiểm tra hợp đồng API, test backend, test script, lint, format, typecheck, test UI có coverage, sàn coverage, giới hạn bundle). Test backend dùng Testcontainers nên cần Docker đang chạy.

## Sau Bolt (ngoài Construction)

- Deploy lên production và soạn thử nội dung thật làm ở Operation.
- Lịch xuất bản và Blog thuộc U7, không thuộc Bolt này.

## Assumptions & Open Questions

- Thời gian thực tế của Bolt chưa ước lượng; không có hạn cứng. [assumption]
