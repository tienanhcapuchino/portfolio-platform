# Bolt Plan – U5 Media

Đầu vào: `inception/units-generation/unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`, `inception/contract-design/contract-summary.md`, `inception/user-stories/stories.md`, `inception/domain-design/components.md`, `inception/refined-mockups/mockups.md`, `inception/requirements-analysis/requirements.md` và [Q1]–[Q2] trong `delivery-planning-questions.md`. Kế hoạch chung của chương trình (`docs/inception/delivery-planning/bolt-plan.md`, Bolt 6) được dùng lại.

**Bolt** là một lượt xây một phần của công việc, kết thúc bằng thứ chạy được và kiểm chứng được; ở đây mỗi Bolt đúng bằng một Unit of Work (nhánh `unit/<tên>`, một Pull Request, một checkpoint). **Walking skeleton** là lát cắt mỏng đầu tiên chạy xuyên suốt toàn stack; skeleton của chương trình đã xong ở U1, nên intent này không có skeleton riêng.

## Thứ tự

Chỉ có một Bolt, ứng với Unit duy nhất của intent. Đây là thứ tự topo hợp lệ vì Unit không phụ thuộc Unit nào trong đồ thị của intent (`unit-of-work-dependency.md`).

| Bolt | Unit | Directory | Phụ thuộc | Độ phức tạp |
|---|---|---|---|---|
| 1 | U5 | u5-media | không (U2 và U4 đã xong) | L |

## Bolt 1 – U5 u5-media

- **Walking skeleton:** không.
- **Thứ tự lát cắt bên trong (rủi ro trước):** (1) kho ảnh: tải một ảnh, kiểm tra, nén WebP, lưu RustFS, mở được qua đường dẫn công khai; (2) theo dõi chỗ dùng và chặn xóa (ADR-002, ADR-003); (3) màn hình Media trong admin; (4) đặt và gỡ ảnh bìa và ảnh bìa ở web; (5) alt hai ngôn ngữ (Could, US7.7).
- **Definition of Done:**
  - Chạy được trên Docker Compose cục bộ: tải ảnh, ảnh phục vụ qua đường dẫn công khai, đặt và gỡ ảnh bìa và thấy ảnh ở thẻ và trang chi tiết dự án, xóa ảnh đang dùng bị chặn, gỡ ảnh bìa rồi xóa được; US7.1 đến US7.6 đạt các tiêu chí Given/When/Then.
  - `pwsh -File scripts/verify.ps1` xanh, coverage ≥ 80%; test E2E và a11y của màn hình Media; PR vào `main` qua `ci.yml` xanh và `test.yml` xanh trước khi merge.
  - Đã đo RAM của RustFS cục bộ và ghi kết quả trong ngân sách 448 MB (NFR9).
  - Đã deploy lên production (qua các stage Operation của intent này) và một ảnh thật đã tải lên và hiển thị được ở đó; RAM đo lại trên VPS trước khi mở cho dùng. [Q1, Q2]
- **Confidence hypothesis:** RustFS (bản 1.0 còn mới) lưu và phục vụ ảnh ổn định qua S3 API chuẩn trong ngân sách 448 MB, và cách chặn xóa bằng giao dịch và khóa dòng giữ nhất quán.
- **Demo dự kiến:** tải một ảnh, mở đường dẫn công khai, đặt làm ảnh bìa cho một dự án và thấy ảnh ở thẻ và trang chi tiết, thử xóa ảnh khi đang dùng và bị chặn, gỡ ảnh bìa rồi xóa được.
- **Điểm dừng của người duyệt:** checkpoint Construction (chạy cục bộ, `verify.ps1` xanh), sau đó checkpoint deploy ở Operation.

## Cách kiểm chứng

Lệnh kiểm chứng ở cấp intent là `pwsh -File scripts/verify.ps1` (kiểm tra Compose, quét secret, build `-warnaserror`, kiểm tra hợp đồng API, test backend, test script, lint, format, typecheck, test UI có coverage, sàn coverage, giới hạn bundle). Test backend dùng Testcontainers nên cần Docker đang chạy.

## Sau Bolt (ngoài Construction)

- Sao lưu ảnh lên R2 và phục hồi (rủi ro đã chấp nhận, làm ở Operation, ngoài phạm vi Unit).
- Chủ site tạo route hostname media khi deploy (external-dependency-map.md).

## Assumptions & Open Questions

- Thời gian thực tế của Bolt chưa ước lượng; không có hạn cứng. [assumption]
