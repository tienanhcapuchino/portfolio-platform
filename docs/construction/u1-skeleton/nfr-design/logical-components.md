# Logical Components – u1-skeleton

Đầu vào: `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md`.

## Thành phần

| Thành phần | Vai trò | Miền lỗi | Hỏng thì |
|---|---|---|---|
| web | Trang chủ, header, health | Riêng | Site không xem được |
| api | Health, lỗi chuẩn, log, giới hạn tần suất | Riêng | web vẫn chạy, hiện "unavailable" |
| admin | Trang giữ chỗ | Riêng | Chỉ admin bị ảnh hưởng |
| migrator | Áp migration một lần | Chạy trước api | api mới không khởi động |
| seq | Lưu log | Riêng | Mất log tập trung; request không bị ảnh hưởng |
| khởi tạo Seq | Đặt retention | Chạy sau seq | Kiểm chứng thất bại; request không bị ảnh hưởng |
| PostgreSQL của host | Database portfolio | **Dùng chung với Odoo** | api không ready |
| smoke, Lighthouse, phép thử cách ly | Kiểm chứng | Chỉ khi chạy kiểm chứng | Kiểm chứng thất bại |

## Sơ đồ

```mermaid
flowchart LR
    CF["cloudflared"] --> WEB["web"]
    CF --> ADM["admin"]
    CF --> API["api"]
    WEB --> API
    API --> DB[("PostgreSQL host")]
    MIG["migrator"] --> DB
    API --> SEQ["seq"]
    MIG --> SEQ
    INIT["khoi tao Seq"] --> SEQ
```

<!-- Text fallback: cloudflared dẫn tới web, admin, api. web gọi api. api và migrator kết nối PostgreSQL của host và gửi log tới seq. Bước khởi tạo cấu hình seq. -->

Trên máy dev và E2E không có cloudflared.

## Tài nguyên dùng chung và phạm vi ảnh hưởng

PostgreSQL, CPU, RAM và đĩa của VPS dùng chung với Odoo. Giới hạn: pool 20 kết nối, cache readiness, trần RAM và CPU mỗi service, retention log, phép thử cách ly database, không `ports`, không mạng host.

## Chuyển cho Infrastructure Design

- Mạng từ container tới PostgreSQL của host, chỉ mở cổng database; dòng cấu hình xác thực cho user portfolio.
- Cách chạy cloudflared và route, gồm route tới Seq đặt sau Cloudflare Access; danh sách proxy tin cậy.
- Checklist trước lần deploy đầu: tạo khóa ghi và khóa đọc của Seq, chạy phép thử cách ly database.
- Thực thi trần đĩa của Seq.

## Assumptions & Open Questions

### Assumptions

- Bước khởi tạo Seq là một container chạy một lần trong cùng stack. [assumption]

### Open questions

- Các mục ở "Chuyển cho Infrastructure Design".
