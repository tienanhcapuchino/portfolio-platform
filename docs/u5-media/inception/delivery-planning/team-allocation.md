# Team Allocation – U5 Media

Đầu vào: `bolt-plan.md` (cùng thư mục), `inception/units-generation/unit-of-work.md` và `delivery-planning-questions.md`. Mỗi **Bolt** là một lượt xây một phần công việc, kết thúc bằng thứ chạy được; **mob** là nhóm người hoặc agent cùng làm một Bolt.

Không có Team Formation trong intent này vì chỉ một người làm (chủ site), nên không có Program Board.

| Bolt | Unit | Người xây | Người duyệt |
|---|---|---|---|
| 1 | U5 u5-media | `aidlc-developer-agent` (AI) làm việc cùng chủ site | Chủ site duyệt từng cổng và checkpoint |

- Chủ site tự tạo nhánh `unit/u5-media`, tự commit và mở Pull Request sau mỗi checkpoint; AI không commit hay push (team.md).
- Việc cần tay chủ site: tạo route hostname media ở Cloudflare Tunnel khi deploy, giữ bản gốc ảnh ở máy cá nhân.

## Assumptions & Open Questions

None.
