# Team Allocation – đăng nhập admin và khung admin

Đầu vào: `bolt-plan.md` (cùng thư mục), `unit-of-work.md`, `team-practices.md`, [Q1]–[Q2].

Một **Bolt** là một lượt xây một phần của công việc, kết thúc bằng thứ chạy được; một **mob** là nhóm tác tử cùng làm một Bolt. Team Formation bị bỏ qua ở intent này nên mọi Bolt dùng aidlc-developer-agent (AI) làm chính, dưới sự duyệt của chủ dự án.

| Bolt | Unit | Mob | Người duyệt checkpoint và PR |
|---|---|---|---|
| 1 | U1 u1-password-login | aidlc-developer-agent (AI) | Chủ dự án |
| 2 | U2 u2-two-factor | aidlc-developer-agent (AI) | Chủ dự án |
| 3 | U3 u3-lockout-limits | aidlc-developer-agent (AI) | Chủ dự án |
| 4 | U4 u4-admin-shell | aidlc-developer-agent (AI) | Chủ dự án |

- Một người phát triển (chủ dự án), dưới 5 giờ mỗi tuần: chỉ một Bolt chạy tại một thời điểm.
- AI không tự commit hay push; chủ dự án commit sau mỗi checkpoint, tạo nhánh `unit/<tên>`, mở PR, chạy `test.yml` và merge.
- Với các việc bảo mật (U2, U3), aidlc-devsecops-agent có thể được gọi hỗ trợ ở NFR Requirements và Build and Test khi cần. [assumption]

## Assumptions & Open Questions

### Assumptions

- Mọi Bolt do aidlc-developer-agent làm và chủ dự án duyệt. [assumption]

### Open questions

None.

## Sources

- `inception/delivery-planning/bolt-plan.md`
- `inception/units-generation/unit-of-work.md`
- `inception/practices-discovery/team-practices.md`
- `inception/delivery-planning/delivery-planning-questions.md` ([Q1]–[Q2])
