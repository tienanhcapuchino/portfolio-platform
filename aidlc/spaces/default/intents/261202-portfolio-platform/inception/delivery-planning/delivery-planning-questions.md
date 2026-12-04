# Delivery Planning – Câu hỏi làm rõ

Đầu vào: `unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`, `contract-summary.md`, `components.md`, `requirements.md` và `team-practices.md`. Stage này lập kế hoạch các **Bolt**: mỗi Bolt là một lượt xây một phần của công việc, kết thúc bằng thứ chạy được và kiểm chứng được. Các điều đã chốt không hỏi lại: Construction chạy tuần tự từng Unit (trunk-based, một nhánh `unit/<tên>` mỗi Unit); U1 là **walking skeleton** (lát cắt mỏng chạy xuyên suốt đầu tiên, kiểm chứng bằng `verify.ps1` xanh và stack chạy được bằng `docker compose` cục bộ); chưa deploy lên VPS trước giai đoạn Operation; chỉ có một người (chủ dự án) cộng AI, nên không có phân công theo đội. Đồ thị phụ thuộc cho phép nhiều thứ tự xây; các câu hỏi dưới đây chọn thứ tự kinh tế, không phải thứ tự kỹ thuật.

Ràng buộc thứ tự từ đồ thị: U1 → U2 → {U3, U4}; U5 sau U2 và U4; U6 sau U4 và U5; U7 sau U3 và U6; U8, U9 sau U3 và U4; U10 sau U6 và U7.

## Q1. [Thứ tự] Sau U1 và U2, nên xây phần nào trước
Sau khi có khung chạy được (U1) và dữ liệu nội dung song ngữ có API đọc (U2), có hai hướng hợp lệ.

- A. Giá trị nhìn thấy trước: U3 (trang public) ngay sau U2, rồi U4 (đăng nhập), U5, U6, U7, rồi U8, U9, U10. Sau U3 bạn đã có một site chạy cục bộ để xem, giảm rủi ro mất động lực của dự án kéo dài 8–12 tháng (R1). Rủi ro bảo mật của admin được xử lý ở giữa chừng.
- B. Rủi ro trước: U4 (đăng nhập, 2FA, khóa tài khoản) và U5 (media, RustFS còn mới, R3) ngay sau U2, rồi U3. Phần khó và dễ sai nhất lộ ra sớm, nhưng phải đợi lâu hơn mới có trang public.
- X. Other (please specify)

[Answer]: A

## Q2. [Thứ tự] Có chấm điểm các Bolt bằng một mô hình chính thức không
WSJF (Weighted Shortest Job First) chấm mỗi Bolt bằng (giá trị người dùng + độ gấp + giá trị giảm rủi ro) chia cho kích cỡ; điểm cao xây trước. Với 10 Unit và đồ thị phụ thuộc chặt, số thứ tự hợp lệ ít.

- A. Không dùng mô hình chính thức: chọn thứ tự theo lập luận (khung trước, giá trị nhìn thấy trước, nội dung blog và ra mắt sau), ghi rõ lý do ở `risk-and-sequencing-rationale.md`. Ít giấy tờ, đủ cho một người xây.
- B. Chấm WSJF cho từng Bolt với trọng số bằng nhau và đối chiếu với đồ thị. Có con số để tranh luận, nhưng điểm là ước lượng chủ quan và đồ thị đã quyết phần lớn thứ tự.
- X. Other (please specify)

[Answer]: B

## Q3. [Phạm vi] Một Bolt lớn bao nhiêu
Mỗi Unit có nhánh `unit/<tên>`, một Pull Request và một checkpoint; độ phức tạp từ S đến L.

- A. Một Bolt bằng một Unit: 10 Bolt (U1 đến U10), mỗi Bolt có Definition of Done và demo riêng, khớp với nhánh, PR và checkpoint của team practices. Bolt nhỏ cho phản hồi sớm.
- B. Gộp các Unit nhỏ liên quan (ví dụ U8 với U9, U10 với U7) thành Bolt chung. Ít checkpoint hơn nhưng mỗi PR lớn hơn và lệch với quy tắc một Unit một nhánh.
- X. Other (please specify)

[Answer]: A

## Q4. [Phụ thuộc ngoài] Khi nào chuẩn bị những thứ nằm ngoài code
Một số thứ cần có trước khi Bolt dùng chúng chạy được: khóa Cloudflare Turnstile cho form liên hệ (U8), instance Umami và khóa API đọc số liệu (U3, U9), database và user riêng trên PostgreSQL host của VPS dùng chung với Odoo (R2), bucket R2 cho bản sao lưu, dịch vụ uptime ngoài VPS (D5), Docker Desktop cho Testcontainers (D6). Mỗi thứ sẽ có chủ, thời gian dự kiến, Bolt bị chặn và việc làm nếu chậm trong `external-dependency-map.md`.

- A. Chuẩn bị đúng lúc: mỗi thứ được xếp trước Bolt cần nó, trừ Docker Desktop và test key của Turnstile (cần ngay từ U1 và U8 cục bộ). Không động vào VPS dùng chung sớm hơn cần thiết (bảo vệ Odoo); mọi thao tác trên VPS dồn vào Operation.
- B. Chuẩn bị tất cả trước khi vào Construction. Không bị chặn giữa chừng, nhưng đụng PostgreSQL host và Cloudflare sớm mà chưa có code dùng tới, và cấu hình có thể phải làm lại.
- X. Other (please specify)

[Answer]: A

## Q5. [Rủi ro] Điều gì đáng lo nhất để xử lý sớm
Từ RAID log: thời gian kéo dài làm mất động lực (R1, cao), khối lượng nội dung song ngữ tự viết (R4, cao), thay đổi PostgreSQL host ảnh hưởng Odoo (R2), RustFS còn mới (R3).

- A. Thời gian và động lực (R1): mỗi Bolt phải có demo nhìn thấy được, và có điểm dừng tạm chấp nhận được (U1–U3 đã là một site xem được). Đây là cơ sở cho Q1 = A.
- B. Nội dung song ngữ (R4): kế hoạch ghi rõ lúc nào nội dung case study và bài blog cần sẵn sàng để đồng thời với các Bolt kỹ thuật, kể cả viết bản nháp từ sớm.
- C. Hạ tầng dùng chung (R2, R3): đưa kiểm tra PostgreSQL host và RustFS lên sớm, trước khi xây trên chúng.
- X. Other (please specify)

[Answer]: A

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

- Thời gian thực tế của từng Bolt (giả định A3, 150–250 giờ, chưa kiểm chứng) được hiệu chỉnh sau Bolt đầu tiên, không ở stage này.
- Lệnh kiểm tra mỗi Unit (`verification command`) sẽ hỏi riêng sau khi artifact xong; `scripts/verify.ps1` chưa tồn tại cho tới khi U1 xây xong.

## Sources

- `inception/units-generation/unit-of-work.md`
- `inception/units-generation/unit-of-work-dependency.md`
- `inception/units-generation/unit-of-work-story-map.md`
- `inception/contract-design/contract-summary.md`
- `inception/domain-design/components.md`
- `inception/requirements-analysis/requirements.md`
- `inception/practices-discovery/team-practices.md`
- `docs/ideation/feasibility/raid-log.md`

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
