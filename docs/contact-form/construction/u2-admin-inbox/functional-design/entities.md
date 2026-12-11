# Entities – u2-admin-inbox

Đầu vào: `unit-of-work.md` (U2), `requirements.md` (FR4), `contract-summary.md` C2 và C3, `functional-design-questions.md` Q1–Q3, `entities.md` của `u1-contact-api`. Mô tả ở mức logic.

```yaml
entities:
  - name: ContactMessage
    description: Tin nhắn do u1-contact-api sở hữu và tạo. Unit này chỉ đọc, đổi read_at và xóa vật lý; không đổi schema.
    owner: u1-contact-api
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
      - { name: name, type: text, required: true, min: 1, max: 100 }
      - { name: email, type: text, required: true, max: 254 }
      - { name: body, type: text, required: true, min: 10, max: 5000, constraints: "chuỗi thuần" }
      - { name: received_at, type: timestamp, required: true }
      - { name: read_at, type: timestamp, required: false, default: "rỗng (chưa đọc)" }
      - { name: ip_hash, type: text, required: true, constraints: "không bao giờ trả ra ngoài" }
      - { name: ip_salt, type: bytes, required: true, constraints: "không bao giờ trả ra ngoài" }
      - { name: updated_at, type: timestamp, required: true, default: "do hạ tầng lưu trữ đặt khi bản ghi đổi" }
    constraints:
      - "Xóa là xóa vật lý."
    relationships: []

  - name: MessageSummary
    description: Một dòng trong danh sách; được tính khi đọc, không lưu.
    attributes:
      - { name: id, type: identifier, required: true }
      - { name: name, type: text, required: true }
      - { name: excerpt, type: text, required: true, max: 120, constraints: "cắt từ body theo BR2.3" }
      - { name: received_at, type: timestamp, required: true }
      - { name: read, type: boolean, required: true, constraints: "đúng khi read_at có giá trị" }
    relationships:
      - { target: ContactMessage, cardinality: "1:1", direction: "đọc từ" }

  - name: MessagePage
    description: Một trang của danh sách; không lưu.
    attributes:
      - { name: items, type: "list of MessageSummary", required: true, max: 20 }
      - { name: page, type: integer, required: true, min: 1 }
      - { name: page_size, type: integer, required: true, default: 20 }
      - { name: total, type: integer, required: true, min: 0 }
    relationships:
      - { target: MessageSummary, cardinality: "1:0..20", direction: "chứa" }

  - name: MessageDetail
    description: Nội dung đầy đủ của một tin; không lưu.
    attributes:
      - { name: id, type: identifier, required: true }
      - { name: name, type: text, required: true }
      - { name: email, type: text, required: true }
      - { name: body, type: text, required: true }
      - { name: received_at, type: timestamp, required: true }
      - { name: read, type: boolean, required: true }
    relationships:
      - { target: ContactMessage, cardinality: "1:1", direction: "đọc từ" }

  - name: UnreadCount
    description: Số tin chưa đọc cho huy hiệu; không lưu.
    attributes:
      - { name: count, type: integer, required: true, min: 0 }
    relationships: []
```

## Tóm tắt

Chỉ `ContactMessage` được lưu bền (do u1 sở hữu). Bốn đối tượng còn lại là khung nhìn đọc của hợp đồng C2; không có cái nào chứa hash IP hay salt.

## Assumptions & Open Questions

None.
