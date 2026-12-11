# Entities – u1-contact-api

Đầu vào: `unit-of-work.md` (U1), `requirements.md` (FR2.5, FR3.1, NFR7), `contract-summary.md` C3, component `Contact` ở `docs/inception/domain-design/components.md` và câu trả lời [Q1]–[Q4] trong `functional-design-questions.md`. Mô tả ở mức logic, không gắn với ngôn ngữ hay framework.

```yaml
entities:
  - name: ContactMessage
    description: Một tin nhắn liên hệ đã được nhận và lưu. Chủ site đọc, đánh dấu và xóa tin ở Unit u2; Unit này chỉ tạo tin và xóa tin quá hạn.
    attributes:
      - { name: id, type: identifier, required: true, unique: true, default: "định danh sắp xếp được theo thời gian (Guid v7)" }
      - { name: name, type: text, required: true, min: 1, max: 100, constraints: "sau khi cắt khoảng trắng hai đầu" }
      - { name: email, type: text, required: true, max: 254, constraints: "theo quy tắc email của BR4.2" }
      - { name: body, type: text, required: true, min: 10, max: 5000, constraints: "sau khi cắt khoảng trắng hai đầu; chuỗi thuần, không diễn giải" }
      - { name: ip_hash, type: text, required: true, constraints: "SHA-256 của IP kèm salt riêng của tin; không bao giờ là IP thô" }
      - { name: ip_salt, type: bytes, required: true, constraints: "ngẫu nhiên, riêng cho từng tin" }
      - { name: received_at, type: timestamp, required: true, default: "thời điểm API nhận (UTC)" }
      - { name: read_at, type: timestamp, required: false, default: "rỗng (chưa đọc); do Unit u2 đặt" }
      - { name: created_at, type: timestamp, required: true, default: "do hạ tầng lưu trữ đặt" }
      - { name: updated_at, type: timestamp, required: true, default: "do hạ tầng lưu trữ đặt" }
    constraints:
      - "Không có thuộc tính nào chứa IP thô."
      - "Xóa là xóa vật lý; không có xóa mềm."
      - "Thay đổi schema phải tương thích ngược để image của SHA trước vẫn chạy trên schema mới."
    relationships: []

  - name: RateLimitWindow
    description: Bộ đếm theo IP trong cửa sổ cố định 1 giờ; chỉ tồn tại trong bộ nhớ của tiến trình API, không lưu xuống cơ sở dữ liệu ([Q2]).
    attributes:
      - { name: partition_key, type: text, required: true, unique: true, constraints: "IP tin cậy; chỉ giữ trong bộ nhớ, không ghi log" }
      - { name: count, type: integer, required: true, default: 0, max: "hạn mức cấu hình (mặc định 3)" }
      - { name: window_started_at, type: timestamp, required: true }
    constraints:
      - "Mất khi API khởi động lại; chấp nhận vì chỉ có một bản API."
    relationships: []
```

## Tóm tắt

Chỉ một thực thể được lưu bền: `ContactMessage`, khớp C3 và component `Contact` đã duyệt, thêm `ip_salt` theo câu trả lời Q3 của Requirements Analysis (salt riêng cho từng tin). `RateLimitWindow` là trạng thái tạm trong bộ nhớ nên không thuộc schema. Không có quan hệ giữa các thực thể.

## Sources

- `requirements.md`, `contract-summary.md` C3, `docs/inception/domain-design/components.md`, `functional-design-questions.md` Q1–Q4.

## Assumptions & Open Questions

### Assumptions

- Kiểu logic của `id` (Guid v7) lấy theo quy ước chung của dự án (`team.md`), không phải câu trả lời Q1–Q4.

### Open questions

None.
