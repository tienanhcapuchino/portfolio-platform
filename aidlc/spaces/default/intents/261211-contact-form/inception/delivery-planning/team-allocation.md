# Team Allocation – U8 Liên hệ

Đầu vào: `bolt-plan.md` (cùng thư mục) và `team.md`. **Bolt** là một lượt xây một Unit of Work, kết thúc bằng thứ chạy được; **mob** là nhóm cùng làm một Bolt.

Dự án có một chủ dự án và AI; Team Formation bị bỏ qua nên không có nhiều đội và không cần bảng điều phối (Program Board).

| Bolt | Unit | Mob | Vai trò |
|---|---|---|---|
| 1 | u1-contact-api | aidlc-developer-agent (AI) cộng chủ dự án | AI viết code và test; chủ dự án duyệt checkpoint skeleton, tự commit và tạo nhánh `unit/u8-contact` |
| 2 | u3-contact-page | aidlc-developer-agent (AI) cộng chủ dự án | AI viết code và test; chủ dự án duyệt checkpoint |
| 3 | u2-admin-inbox | aidlc-developer-agent (AI) cộng chủ dự án | AI viết code và test; chủ dự án duyệt checkpoint |

- Chủ dự án tạo nhánh, commit sau mỗi checkpoint (kèm thư mục `aidlc/`), mở Pull Request vào `main` bằng merge commit và chạy `test.yml` trước khi merge; AI không bao giờ tự commit hoặc push.
- Xây tuần tự: không có Bolt chạy song song nên không có xung đột file giữa các Bolt.
