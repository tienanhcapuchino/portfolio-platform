# Entities – u1-skeleton

Đầu vào: `unit-of-work.md`, `unit-of-work-story-map.md`, `requirements.md`, `components.md`, `contract-summary.md`, `stories.md` và câu trả lời trong `functional-design-questions.md` ([Q1]–[Q6]).

U1 không sở hữu component hay thực thể nghiệp vụ nào trong `components.md`; thực thể nội dung, tài khoản, ảnh, tin nhắn thuộc các Unit sau. Các mục dưới đây là cấu trúc nền mà mọi Unit sau dùng chung. Không mục nào là bảng nghiệp vụ.

## Entity model (source of truth)

```yaml
entities:
  - name: ProblemDetails
    description: Hình dạng lỗi chuẩn duy nhất của API (hợp đồng C10).
    persisted: false
    attributes:
      - { name: type, type: uri, required: true, constraints: "urn:portfolio:error:<code>" }
      - { name: title, type: string, required: true, constraints: không dùng để hiển thị trực tiếp }
      - { name: status, type: integer, required: true, min: 400, max: 599 }
      - { name: code, type: enum, required: true, allowed: [validation_failed, invalid_credentials, account_locked, invalid_code, session_expired, slug_taken, version_conflict, media_in_use, unsupported_media_type, file_too_large, turnstile_failed, rate_limited, cv_unavailable, checklist_incomplete, not_found, internal_error, bad_request, unauthenticated, forbidden, method_not_allowed, request_too_large] }
      - { name: traceId, type: string, required: true, constraints: trùng mã tương quan trong log }
      - { name: errors, type: list of FieldError, required: false }
    constraints:
      - Thêm mã mới là thay đổi cộng thêm; client xử lý mã lạ như lỗi chung.
    relationships:
      - { to: FieldError, cardinality: "1 to 0..*", direction: ProblemDetails chứa FieldError }
      - { to: LogEvent, cardinality: "1 to 1..*", direction: liên kết bằng traceId }

  - name: FieldError
    description: Lỗi hợp lệ của một trường.
    persisted: false
    attributes:
      - { name: field, type: string, required: true }
      - { name: code, type: string, required: true }

  - name: LogEvent
    description: Bản ghi log có cấu trúc, gửi về Seq và ra console.
    persisted: external (Seq)
    attributes:
      - { name: timestamp, type: datetime UTC, required: true }
      - { name: level, type: enum, required: true, allowed: [debug, information, warning, error, fatal] }
      - { name: service, type: string, required: true }
      - { name: traceId, type: string, required: false, constraints: bắt buộc với log gắn với một request }
      - { name: message, type: string, required: true }
      - { name: properties, type: key-value map, required: false, constraints: không chứa secret, cookie, thân request hay IP thô }

  - name: HealthReport
    description: Kết quả kiểm tra sức khỏe của một dịch vụ.
    persisted: false
    attributes:
      - { name: kind, type: enum, required: true, allowed: [liveness, readiness] }
      - { name: status, type: enum, required: true, allowed: [healthy, unhealthy] }
      - { name: checks, type: list of (name, status), required: false, constraints: chỉ có ở readiness; không lộ chuỗi kết nối hay chi tiết lỗi }
    relationships:
      - { to: SchemaMigration, cardinality: "0..* to 0..*", direction: readiness đọc lịch sử migration }

  - name: RateLimitPolicy
    description: Một chính sách giới hạn tần suất có tên, Unit sau gắn vào endpoint của mình.
    persisted: false (cấu hình)
    attributes:
      - { name: name, type: string, required: true, unique: true }
      - { name: permitLimit, type: integer, required: true, min: 1 }
      - { name: window, type: duration, required: true, constraints: lớn hơn 0 }
    relationships:
      - { to: RateLimitCounter, cardinality: "1 to 0..*", direction: mỗi bộ đếm thuộc một chính sách }

  - name: RateLimitCounter
    description: Bộ đếm trong bộ nhớ cho một bộ (chính sách, endpoint, địa chỉ client); loại bỏ sau khi hết cửa sổ.
    persisted: false (trong bộ nhớ, mất khi khởi động lại)
    attributes:
      - { name: policyName, type: string, required: true, references: RateLimitPolicy.name }
      - { name: endpoint, type: string, required: true }
      - { name: clientKey, type: string, required: true }
      - { name: used, type: integer, required: true, default: 0, min: 0 }
      - { name: windowEndsAt, type: datetime, required: true }
    constraints:
      - Duy nhất theo (policyName, endpoint, clientKey).

  - name: SchemaMigration
    description: Lịch sử phiên bản schema trong database của portfolio.
    persisted: true
    attributes:
      - { name: migrationId, type: string, required: true, unique: true }
      - { name: toolVersion, type: string, required: true }
    constraints:
      - Chỉ migrator ghi. U1 có một migration nền rỗng, chưa tạo bảng nghiệp vụ.

  - name: RevalidationRequest
    description: Yêu cầu làm mới trang public, đi qua giao diện IRevalidationNotifier do U1 sở hữu (hợp đồng C8).
    persisted: false
    attributes:
      - { name: tags, type: list of string, required: false }
      - { name: paths, type: list of string, required: false }
    constraints:
      - Có ít nhất một tag hoặc một path.

  - name: DesignToken
    description: Giá trị thiết kế dùng chung cho web và admin.
    persisted: true (mã nguồn)
    attributes:
      - { name: group, type: enum, required: true, allowed: [breakpoint, color, typography, spacing, radius, shadow] }
      - { name: name, type: string, required: true, constraints: duy nhất trong group }
      - { name: lightValue, type: string, required: true }
      - { name: darkValue, type: string, required: false, constraints: bắt buộc với group color }
```

## Quy ước cho thực thể được lưu của các Unit sau

U1 đặt khung để các Unit sau tuân theo (team practices – Code Style): khóa chính Guid v7; tên bảng và cột snake_case; `created_at` và `updated_at` do tầng lưu trữ tự gán; soft delete cho bài viết và dự án.

## Tóm tắt

| Thực thể | Vai trò | Được lưu |
|---|---|---|
| ProblemDetails, FieldError | Lỗi API chuẩn | Không |
| LogEvent | Log có cấu trúc | Ở Seq |
| HealthReport | Sức khỏe dịch vụ | Không |
| RateLimitPolicy, RateLimitCounter | Khung giới hạn tần suất | Không (bộ nhớ) |
| SchemaMigration | Phiên bản schema | Có |
| RevalidationRequest | Điểm mở rộng làm mới cache | Không |
| DesignToken | Token thiết kế dùng chung | Mã nguồn |
