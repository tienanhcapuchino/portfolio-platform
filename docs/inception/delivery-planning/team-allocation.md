# Team Allocation – Portfolio cá nhân

Đầu vào: `bolt-plan.md` (cùng thư mục), `team-practices.md`, `delivery-planning-questions.md` và `unit-of-work.md`. Tài liệu đứng một mình: mỗi **Bolt** là một lượt xây một Unit of Work, kết thúc bằng thứ chạy được; **mob** là nhóm cùng làm một Bolt; **Program Board** là bảng phân công nhiều đội cho nhiều Bolt, ở đây không cần vì chỉ có một đội.

## Đội

Dự án chỉ có một người, chủ dự án, cộng AI. Stage Team Formation ở Ideation đã được bỏ qua và không để lại bản ghi đội, nên mọi Bolt dùng cùng một mob.

| Vai trò | Ai | Việc |
|---|---|---|
| Chủ dự án (người duyệt) | Chủ dự án | Tạo nhánh `unit/<tên>`, duyệt checkpoint, commit và push, mở Pull Request, chạy `test.yml`, viết nội dung song ngữ, thao tác Cloudflare và VPS |
| Người xây | `aidlc-developer-agent` (AI) | Cài đặt từng tầng và viết test cho Unit trong working tree của nhánh |

AI không bao giờ tự commit hoặc push (team-practices, quy tắc dự án).

## Phân công theo Bolt

| Bolt | Unit | Mob | Người duyệt checkpoint | Ghi chú |
|---|---|---|---|---|
| 1 | U1 | Chủ dự án + AI | Chủ dự án | Chủ dự án khởi tạo repo, `.gitattributes` và commit đầu tiên trước khi vào U1 |
| 2 | U2 | Chủ dự án + AI | Chủ dự án | |
| 3 | U3 | Chủ dự án + AI | Chủ dự án | Chủ dự án cung cấp nội dung mẫu cho vài trang |
| 4 | U4 | Chủ dự án + AI | Chủ dự án | Chủ dự án chọn cách đóng gói lệnh đặt lại 2FA (OQ-UG3) |
| 5 | U8 | Chủ dự án + AI | Chủ dự án | Cần test key Turnstile (cục bộ) |
| 6 | U5 | Chủ dự án + AI | Chủ dự án | Cần RustFS chạy cục bộ trong Compose |
| 7 | U6 | Chủ dự án + AI | Chủ dự án | |
| 8 | U7 | Chủ dự án + AI | Chủ dự án | |
| 9 | U10 | Chủ dự án + AI | Chủ dự án | Cần nội dung thật để mục checklist đạt |
| 10 | U9 | Chủ dự án + AI | Chủ dự án | |

## Chạy song song

Không có Bolt nào chạy song song: Construction chạy tuần tự từng Unit (team-practices) và chỉ có một người duyệt. Cơ hội song song về mặt cấu trúc trong `unit-of-work-dependency.md` không được dùng.

## Việc của chủ dự án nằm ngoài các Bolt

- **Viết nội dung song ngữ** (3 case study, 2 bài blog, trang chính sách, hồ sơ và CV): cần sẵn trước khi Bolt 12 (U10) chạy kiểm tra ra mắt; chủ dự án có thể viết nháp bất cứ lúc nào.
- **Hạ tầng và VPS:** Environment Provisioning, Deployment Pipeline và Operation do chủ dự án thao tác theo các stage tương ứng; không ảnh hưởng Odoo `odoo-school`.

## Assumptions & Open Questions

### Assumptions

- Stage Team Formation không để lại bản ghi, nên kế hoạch dùng "chủ dự án cộng `aidlc-developer-agent`" cho mọi Bolt. [assumption]

### Open questions

- Không có.

## Sources

- `inception/delivery-planning/bolt-plan.md`
- `inception/delivery-planning/delivery-planning-questions.md`
- `inception/units-generation/unit-of-work.md`
- `inception/units-generation/unit-of-work-dependency.md`
- `inception/practices-discovery/team-practices.md`
- `inception/requirements-analysis/requirements.md`
- `inception/domain-design/components.md`
- `inception/contract-design/contract-summary.md`
