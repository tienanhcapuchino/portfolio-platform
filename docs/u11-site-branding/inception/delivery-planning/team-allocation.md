# Team Allocation – U11 Site Branding

Đầu vào: `bolt-plan.md` (cùng thư mục), `inception/units-generation/unit-of-work.md` và `delivery-planning-questions.md`. Mỗi **Bolt** là một lượt xây một phần công việc, kết thúc bằng thứ chạy được; **mob** là nhóm người hoặc agent cùng làm một Bolt.

Không có Team Formation trong intent này vì chỉ một người làm (chủ site), nên không có Program Board.

| Bolt | Unit | Người xây | Người duyệt |
|---|---|---|---|
| 1 | U11 u11-site-branding | `aidlc-developer-agent` (AI) làm việc cùng chủ site | Chủ site duyệt từng cổng và checkpoint |

- Chủ site tự tạo nhánh `unit/u11-site-branding` (đã có), tự commit và mở Pull Request sau mỗi checkpoint; AI không commit hay push (team.md).
- Việc cần tay chủ site: duyệt lệnh kiểm chứng, mở rộng route 4 của Cloudflare Tunnel thành `^/api/(admin|public/(media|branding))/` (hợp đồng C11), deploy production qua `deploy.yml` (chạy tay) và đặt thử logo, theme thật ở Operation.

## Assumptions & Open Questions

None.
