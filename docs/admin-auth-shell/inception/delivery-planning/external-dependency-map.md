# External Dependency Map – đăng nhập admin và khung admin

Đầu vào: `bolt-plan.md` (cùng thư mục), `contract-summary.md`, `components.md`, `requirements.md`, [Q1]–[Q2].

Các mục dưới đây là những thứ ngoài mã của intent này mà một Bolt cần. Không có đội ngoài, API bên thứ ba hay hạn duyệt nào chặn công việc.

| Mục | Chủ | Thời gian | Bolt dùng | Nếu trễ |
|---|---|---|---|---|
| Cloudflare Access trước `portfolio-admin.tienanh2709.id.vn` | Chủ dự án (đã chạy) | Đã có | Mọi Bolt (lớp ngoài) | Không áp dụng; test không đi qua Cloudflare Access |
| VPS dùng chung với Odoo, user `deploy` qua SSH | Chủ dự án (đã chạy) | Đã có | Lệnh seed (Bolt 1), đặt lại 2FA (Bolt 2), deploy | Chạy lệnh cục bộ và test bằng Docker; không ảnh hưởng Odoo |
| Khóa mã hóa 256-bit trong `.env` quyền 600 hoặc GitHub Environment | Chủ dự án | Vài phút | Bolt 2 trở đi (cục bộ và production) | API không khởi động khi thiếu khóa; dùng khóa test ở môi trường E2E |
| Email và mật khẩu seed cấp qua biến môi trường | Chủ dự án | Vài phút | Bolt 1 | Lệnh seed dừng với mã thoát 2 |
| GitHub Actions `ci.yml`, `test.yml`, GitHub Environment `production` | Chủ dự án (đã chạy) | Đã có | Mọi PR; deploy sau Bolt 3 | Không merge được cho tới khi xanh |
| Docker chạy trên máy dev (Testcontainers cho test tích hợp, E2E) | Chủ dự án | Đã có | Mọi Bolt | Test tích hợp và E2E không chạy cục bộ; chạy qua `test.yml` |

## Assumptions & Open Questions

### Assumptions

- Hạ tầng đã chạy production từ 08/12/2026 nên các mục "Đã có" không cần chuẩn bị thêm. [assumption]

### Open questions

None.

## Sources

- `inception/delivery-planning/bolt-plan.md`
- `inception/contract-design/contract-summary.md`
- `inception/domain-design/components.md`
- `inception/requirements-analysis/requirements.md`
- `inception/delivery-planning/delivery-planning-questions.md` ([Q1]–[Q2])
