# Entities – u5-media

Đầu vào: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` (ADR-001 đến ADR-005), `contract-summary.md` và [Q1]–[Q2] trong `functional-design-questions.md`. Kiểu dữ liệu ở mức logic, không gắn với ngôn ngữ hay cơ sở dữ liệu.

```yaml
entities:
  - name: MediaAsset
    description: Một ảnh đã tải lên và xử lý. Mỗi lần tải là một ảnh mới, không khử trùng lặp (ADR-004).
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
      - { name: fileName, type: text, required: true, constraints: "Tên gốc đã làm sạch, tối đa 200 ký tự" }
      - { name: storageKey, type: text, required: true, unique: true, constraints: "Khóa của tệp WebP đã xử lý trong kho; không bao giờ lộ ra giao diện" }
      - { name: publicPath, type: text, required: true, unique: true, constraints: "Dẫn xuất từ id, không đổi sau khi tạo" }
      - { name: contentType, type: text, required: true, allowed: ["image/webp"], constraints: "Luôn là WebP sau xử lý" }
      - { name: sizeBytes, type: integer, required: true, min: 1, constraints: "Kích thước của tệp WebP đã xử lý" }
      - { name: width, type: integer, required: true, min: 1, max: 2000, constraints: "Trả trong MediaAsset để giao diện giữ tỷ lệ; bổ sung vào schema MediaAsset của C6 khi sinh OpenAPI" }
      - { name: height, type: integer, required: true, min: 1, max: 2000, constraints: "Như width" }
      - { name: altVi, type: text, required: false, max: 300, default: "" }
      - { name: altEn, type: text, required: false, max: 300, default: "" }
      - { name: uploadedAt, type: instant, required: true }
    constraints:
      - Tệp gốc không bao giờ được lưu hay phục vụ.
      - id và publicPath không đổi suốt vòng đời.
  - name: MediaUsage
    description: Một chỗ đang dùng ảnh (ADR-002, ADR-003). U5 chỉ có kind "project".
    attributes:
      - { name: mediaId, type: reference, required: true, references: MediaAsset.id }
      - { name: usedByKind, type: text, required: true, allowed: ["project"], constraints: "U6 và U7 thêm post và profile" }
      - { name: usedById, type: identifier, required: true }
    constraints:
      - Duy nhất theo (usedByKind, usedById, mediaId).
      - Riêng kind "project": một dự án chỉ có một ảnh bìa nên có tối đa một MediaUsage cho mỗi usedById (ràng buộc của kind project, không áp cho post hay profile ở U6, U7).
      - Khi dự án bị xóa hẳn (U6), Content phải gọi Unregister trong cùng giao dịch; chuyển "Đang dùng" sang "Không dùng" dựa vào điều đó.
      - Dự án xóa mềm vẫn giữ bản ghi MediaUsage (ADR-003).
  - name: Project
    description: Thực thể của Content (đã có). U5 chỉ đọc và ghi trường ảnh bìa.
    attributes:
      - { name: coverMediaId, type: reference, required: false, references: MediaAsset.id, constraints: "Rỗng nghĩa là chưa có ảnh bìa; luôn khớp MediaUsage tương ứng" }
relationships:
  - { from: MediaUsage, to: MediaAsset, cardinality: "N-1", note: "Xóa MediaAsset bị chặn khi còn MediaUsage" }
  - { from: Project, to: MediaAsset, cardinality: "N-0..1", note: "Nhiều dự án có thể dùng chung một ảnh làm ảnh bìa" }
```

Tóm tắt: hai thực thể mới thuộc Media (`MediaAsset`, `MediaUsage`) và một trường của `Project` thuộc Content. `MediaUsage` là nguồn sự thật cho "ảnh đang dùng ở đâu"; `Project.coverMediaId` và `MediaUsage` luôn được cập nhật trong cùng một giao dịch.

## Sources

- `inception/domain-design/components.md` (ADR-001 đến ADR-005)
- `inception/requirements-analysis/requirements.md` (FR7.3, FR7.4, FR7.7, FR7.10, FR7.12)
- `functional-design-questions.md` ([Q1]: tối đa 2000 điểm ảnh)

## Assumptions & Open Questions

None.
