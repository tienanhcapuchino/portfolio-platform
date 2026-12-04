# Feasibility & Constraints – Câu hỏi làm rõ

Đầu vào: `ideation/intent-capture/intent-statement.md`, `ideation/market-research/competitive-analysis.md`, `ideation/market-research/market-trends.md`, `ideation/market-research/build-vs-buy.md`, và các tài liệu đã chốt trong `docs/`.

## Q1. What your documents already answer

- **Hệ thống phải sống chung** – VPS Ubuntu 26.04 (`vpssieutoc`) đang chạy Odoo `odoo-school` (Docker `--network host`, 127.0.0.1:8069), site cũ qua Nginx host (127.0.0.1:80/443), PostgreSQL host (localhost:5432), `cloudflared` dạng systemd service với tunnel `vps-portfolio`. (02-runbook-cloudflare-vps.md, "Trạng thái hiện tại")
- **Mạng** – UFW chỉ mở SSH (LIMIT); không container nào được publish port vì Docker bỏ qua UFW; SSH từ CI không dùng `ssh-keyscan`, dùng `SSH_KNOWN_HOSTS` + ControlMaster. (02-runbook-cloudflare-vps.md, Bước 7 và mục GitLab CI)
- **Ràng buộc nền tảng** – Không AWS; hạ tầng = Docker Compose + Cloudflare (Tunnel, Access, WAF, Turnstile, R2) + GitHub Actions; máy dev Windows, script dùng chung viết `pwsh`, file shell/Dockerfile luôn LF. (technical-environment.md)
- **Stack đã chốt** – Next.js (fork Magic UI), Vite + React admin (fork shadcn-admin), .NET 10 Minimal API, EF Core 10, PostgreSQL 17, RustFS 1.0, Umami, Serilog → Seq, test xUnit + Testcontainers, Vitest, Playwright, Lighthouse CI. (technical-environment.md, "Stack đã chốt")
- **Đội và ngân sách** – Một người phát triển với Claude Code + AI-DLC; VPS 2 vCPU / 4 GB; chi phí hạ tầng gần 0 ngoài VPS và domain; không có hạn ra mắt cứng. (vision.md "Ràng buộc"; intent-statement.md)
- **Kiểm chứng** – Mọi thay đổi qua `pwsh -File scripts/verify.ps1`; người dùng tự commit sau mỗi checkpoint, AI không tự commit/push. (CLAUDE.md của dự án)

A. All correct
B. Some need changing (say which and how)
C. Not yet defined
X. Other (please specify)

[Answer]: A. All correct

## Q2. [Hạ tầng] Nếu VPS 4 GB không đủ RAM

Portfolio thêm khoảng 8 container (web, admin, api, PostgreSQL, Umami, Seq, RustFS, có thể cloudflared) bên cạnh Odoo và PostgreSQL host trên cùng VPS 4 GB. build-vs-buy.md đã ghi đây là rủi ro trung bình. Nếu đo thực tế thấy thiếu RAM, bạn chọn hướng nào?

A. Nâng cấp VPS (chấp nhận thêm chi phí hằng tháng)
B. Giữ VPS, cắt bớt dịch vụ phụ (ví dụ tạm bỏ Seq hoặc Umami) cho tới khi cần
C. Giữ VPS, giới hạn RAM từng container và thêm swap, chấp nhận chậm hơn
D. Not yet defined
X. Other (please specify)

[Answer]: X. VPS thực tế đang là 8GB ram và 4CPU

## Q3. [Hạ tầng] PostgreSQL cho portfolio

Guideline dùng container `postgres:17` riêng, trong khi VPS đã có PostgreSQL host phục vụ Odoo. Dùng chung tiết kiệm RAM nhưng gắn portfolio với cấu hình host (runbook Bước 5–6 mô tả việc mở cho Docker bridge).

A. Container PostgreSQL 17 riêng như guideline (cách ly với Odoo)
B. Dùng PostgreSQL host hiện có, tạo database và user riêng
C. Not yet defined
X. Other (please specify)

[Answer]: B. Dùng PostgreSQL host hiện có, tạo database và user riêng

## Q4. [Tuân thủ] Dữ liệu cá nhân và chính sách riêng tư

Site thu tên, email, nội dung tin nhắn qua form liên hệ, hash IP và số liệu truy cập; người xem có thể ở EU (nhà tuyển dụng nước ngoài, Q6 market research).

A. Có trang chính sách riêng tư song ngữ, nêu dữ liệu thu, thời gian lưu và cách yêu cầu xóa
B. Chỉ một dòng thông báo ngắn dưới form liên hệ
C. Not applicable (không cần)
D. Not yet defined
X. Other (please specify)

[Answer]: A. Có trang chính sách riêng tư song ngữ, nêu dữ liệu thu, thời gian lưu và cách yêu cầu xóa

## Q5. [Nội dung] Ràng buộc bảo mật thông tin của công ty cũ trong case study

Case study cần số liệu (quy mô, RPS, kết quả). Số liệu và kiến trúc thuộc công ty cũ có thể bị ràng buộc NDA.

A. Có ràng buộc: phải ẩn tên khách hàng/công ty và làm tròn số liệu
B. Không có ràng buộc đáng kể với các dự án sẽ đưa lên
C. Tùy từng dự án, sẽ xét khi viết
D. Not yet defined
X. Other (please specify)

[Answer]: C. Tùy từng dự án, sẽ xét khi viết

## Q6. [Đội] Mức thành thạo phần frontend

Backend .NET là thế mạnh; hai ứng dụng frontend (Next.js, Vite + React) là phần có rủi ro kỹ năng cao hơn.

A. Thành thạo React/Next.js, không lo
B. Biết cơ bản, cần AI hỗ trợ nhiều ở frontend
C. Chưa quen, frontend là rủi ro lớn
D. Not yet defined
X. Other (please specify)

[Answer]: A. Thành thạo React/Next.js, không lo

## Q7. [Đội] Thời gian dành cho dự án

Không có hạn cứng, nhưng cần một con số để lập kế hoạch bolt thực tế.

A. Dưới 5 giờ/tuần
B. 5–10 giờ/tuần
C. Trên 10 giờ/tuần
D. Not yet defined
X. Other (please specify)

[Answer]: A. Dưới 5 giờ/tuần

## Q8. [Nội dung] Ai tạo bản dịch

Song ngữ đầy đủ nghĩa là ít nhất 6 case study và 4 bài blog khi ra mắt (3 + 2 mỗi ngôn ngữ). Cách dịch ảnh hưởng khối lượng công việc.

A. Tự viết cả hai ngôn ngữ
B. Viết một ngôn ngữ, dùng AI dịch rồi tự duyệt lại
C. Not yet defined
X. Other (please specify)

[Answer]: A. Tự viết cả hai ngôn ngữ

## Q9. [Hạ tầng] Phiên bản PostgreSQL host

Ở Q3 bạn chọn dùng PostgreSQL host đang phục vụ Odoo, trong khi stack đã chốt ghi PostgreSQL 17 và test tích hợp dùng Testcontainers. Phiên bản host quyết định có giữ được "PostgreSQL 17" không và test phải chạy image phiên bản nào. Lệnh kiểm tra trên VPS: `psql --version` hoặc `pg_lsclusters`.

A. Host đang là PostgreSQL 17
B. Host là phiên bản khác (ghi rõ ở Other), sẽ dùng phiên bản đó cho portfolio và test
C. Host là phiên bản khác, sẽ nâng cấp host lên 17 (có ảnh hưởng Odoo)
D. Not yet defined – sẽ kiểm tra và chốt ở Infrastructure Design
X. Other (please specify)

[Answer]: A. Host đang là PostgreSQL 17

## Q10. [Chủ sản phẩm] Khối lượng việc so với thời gian

Dưới 5 giờ/tuần (Q7), một người làm cả nền tảng (public, admin, API, hạ tầng) và tự viết song ngữ ít nhất 6 case study + 4 bài blog (Q8). Ước tính sơ bộ: khoảng 150–250 giờ, tức khoảng 8–12 tháng trở lên ở nhịp này. Điều này mâu thuẫn một phần với lý do "đang hoặc sắp tìm việc" ở Intent Capture.

A. Chấp nhận thời gian dài, giữ nguyên tiêu chí ra mắt
B. Chia hai mốc: đưa nền tảng lên sớm với ít nội dung hơn (ví dụ 1 case study song ngữ) để gửi kèm CV, đạt đủ 3 + 2 mỗi ngôn ngữ ở mốc "ra mắt đầy đủ"
C. Giảm phạm vi bản đầu để rút ngắn thời gian (sẽ chốt cụ thể ở Scope Definition)
D. Not yet defined
X. Other (please specify)

[Answer]: A. Chấp nhận thời gian dài, giữ nguyên tiêu chí ra mắt

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
