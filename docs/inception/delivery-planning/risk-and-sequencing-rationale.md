# Risk and Sequencing Rationale – Portfolio cá nhân

Đầu vào: `bolt-plan.md` (cùng thư mục), `unit-of-work-dependency.md`, `raid-log.md` (Ideation), `contract-summary.md`, `requirements.md`, `team-practices.md` và [Q1]–[Q5] trong `delivery-planning-questions.md`. Tài liệu đứng một mình: **Bolt** là một lượt xây một Unit of Work, kết thúc bằng thứ chạy được; **walking skeleton** là lát cắt mỏng đầu tiên chạy xuyên suốt toàn stack; **WSJF** (Weighted Shortest Job First, Reinertsen và SAFe) chấm mỗi Bolt bằng (giá trị người dùng + độ gấp + giá trị giảm rủi ro) chia cho kích cỡ, điểm cao xây trước.

## Phương pháp

Kết hợp ba lập luận, theo [Q1] = A, [Q2] = B và [Q5] = A:

1. **Walking-skeleton-first:** U1 đi đầu và hoàn tất (kể cả Code Generation) trước mọi Unit khác, theo team-practices; U2 đi ngay sau vì mọi Unit khác cần dữ liệu và API đọc.
2. **Giá trị nhìn thấy trước:** sau U2, U3 (trang public) đi trước U4 để có một site xem được sớm, giảm rủi ro mất động lực của dự án 8–12 tháng (R1).
3. **WSJF trong phạm vi đồ thị cho phép:** ở mỗi bước chỉ chọn trong các Bolt có đủ phụ thuộc, lấy Bolt điểm cao nhất.

## Chấm điểm WSJF

Thang 1–10 cho ba thành phần; kích cỡ theo độ phức tạp (S = 1, M = 3, L = 5). Chủ dự án có thể sửa các con số; điểm là ước lượng chủ quan.

| Unit | Giá trị | Độ gấp | Giảm rủi ro | Kích cỡ | WSJF | Lý do chính |
|---|---|---|---|---|---|---|
| U1 | 5 | 9 | 9 | 3 | 7,7 | Mọi thứ phụ thuộc vào nó; chứng minh stack nối được |
| U2 | 6 | 8 | 6 | 3 | 6,7 | Mọi trang cần dữ liệu và API đọc |
| U3 | 9 | 6 | 5 | 5 | 4,0 | Thứ nhà tuyển dụng thấy; điểm dừng tạm đầu tiên |
| U4 | 5 | 5 | 8 | 5 | 3,6 | Rủi ro bảo mật cao nhất; cần cho mọi màn hình admin |
| U5 | 4 | 4 | 6 | 3 | 4,7 | Giảm rủi ro RustFS (R3); cần cho U6 |
| U6 | 8 | 5 | 4 | 5 | 3,4 | Chủ site tự viết nội dung |
| U7 | 7 | 4 | 3 | 5 | 2,8 | Blog là giá trị lâu dài, không chặn ra mắt sớm |
| U8 | 7 | 5 | 4 | 3 | 5,3 | Kênh liên hệ trực tiếp, không cần Media |
| U9 | 4 | 2 | 2 | 3 | 2,7 | Đo lường, không chặn ra mắt |
| U10 | 5 | 6 | 3 | 1 | 14,0 | Cổng ra mắt; nhỏ nhưng chặn việc công bố |

## Dựng thứ tự bằng WSJF trong phạm vi đồ thị

| Bước | Các Bolt đủ điều kiện | Chọn | Lý do |
|---|---|---|---|
| 1 | U1 | U1 | Duy nhất |
| 2 | U2 | U2 | Duy nhất |
| 3 | U3 (4,0), U4 (3,6) | U3 | Điểm cao hơn và theo [Q1] = A |
| 4 | U4 | U4 | Duy nhất (U5, U8, U9 cần U4) |
| 5 | U5 (4,7), U8 (5,3), U9 (2,7) | U8 | Điểm cao nhất |
| 6 | U5 (4,7), U9 (2,7) | U5 | Điểm cao hơn |
| 7 | U6 (3,4), U9 (2,7) | U6 | Điểm cao hơn |
| 8 | U7 (2,8), U9 (2,7) | U7 | Điểm cao hơn, và U10 cần U7 |
| 9 | U9 (2,7), U10 (14,0) | U10 | Điểm cao nhất |
| 10 | U9 | U9 | Còn lại |

Kết quả: U1, U2, U3, U4, U8, U5, U6, U7, U10, U9.

## Chỗ lệch so với thứ tự theo số Unit

Lựa chọn [Q1] = A mô tả thứ tự "U3, rồi U4, U5, U6, U7, rồi U8, U9, U10". Kế hoạch này theo [Q2] = B và lệch ở hai chỗ, đều hợp lệ về đồ thị:

- **U8 trước U5 và U6:** form liên hệ chỉ cần U3 và U4, có điểm 5,3 cao hơn U5 (4,7) và U6 (3,4), và là kênh nhà tuyển dụng dùng ngay. Đổi lại, U5 và U6 lùi hai nhịp; chủ site chưa tự đăng nội dung từ admin cho tới Bolt 7, nên nội dung thật vẫn chỉ có dữ liệu mẫu từ U2 ở các Bolt 3 đến 6.
- **U10 trước U9:** U10 điểm 14,0 và chặn việc ra mắt, U9 chỉ là dashboard. Nếu bạn muốn U9 sớm hơn để có số liệu ngay từ lần deploy thật đầu tiên, đổi vị trí hai Bolt không phá đồ thị.

Hai chỗ này đổi được ở cổng duyệt mà không phải làm lại kế hoạch.

## Rủi ro và cách xử lý trong thứ tự

| Rủi ro (RAID) | Xử lý trong kế hoạch | Bolt |
|---|---|---|
| R1 Thời gian và động lực | Mỗi Bolt có demo nhìn thấy được; U1–U3 là site xem được (điểm dừng tạm chấp nhận được) | 1–3 |
| R2 PostgreSQL host ảnh hưởng Odoo | Không chạm host cho tới Operation; Construction dùng PostgreSQL trong Testcontainers và Compose cục bộ | 1–10 |
| R3 RustFS còn mới | U5 đưa RustFS vào sớm sau khi khung admin có; bản sao R2 là việc hạ tầng | 6 |
| R4 Khối lượng nội dung song ngữ | Chủ dự án viết nháp song song; nội dung thật cần sẵn trước Bolt 12; kế hoạch này không kéo nội dung lên thành ưu tiên ([Q5] = A) | 12 |
| R7 Test không chạy mỗi PR | Chủ dự án chạy `test.yml` trước khi merge PR của mỗi Unit (team-practices) | 1–10 |

## Walking skeleton

- U1 là Unit đầu tiên theo đồ thị và là lát cắt mỏng nhỏ nhất chạy xuyên suốt: demo là `docker compose up` với trang chủ hiển thị và `/health` trả 200.
- Lệnh kiểm chứng thật của U1 là `pwsh -File scripts/verify.ps1` cộng chạy `docker compose` cục bộ; cả hai phải xanh trước checkpoint skeleton do chủ dự án duyệt.
- Điều kiện tiên quyết rõ ràng: Docker Desktop đang chạy (Testcontainers), repo đã khởi tạo cùng `.gitattributes`, và PostgreSQL chạy trong Compose cục bộ.
- Thứ tự kế hoạch không thay đổi Unit mà engine dựng đầu tiên; quyết định của chủ dự án về thứ tự các Unit sau U1 được áp dụng khi bắt đầu từng Unit.

## Các chỗ phụ thuộc chéo giữa hợp đồng và thứ tự

- `IRevalidationNotifier` (C8) mặc định no-op ở U1, nên U6 (Bolt 7) gọi được dù U3 (Bolt 3) đã gắn bản thật: không có vấn đề thứ tự.
- Tác vụ xuất bản theo lịch (C15) thuộc U7 (Bolt 11); Bolt 7 xuất bản ngay, không đặt lịch.

## Assumptions & Open Questions

### Assumptions

- Điểm WSJF và ước lượng kích cỡ là chủ quan, do bước này đề xuất và chủ dự án xác nhận ở cổng duyệt. [assumption]

### Open questions

- Có giữ hai chỗ lệch (U8 trước U5, U10 trước U9) hay trở về thứ tự theo số Unit; quyết ở cổng duyệt.

## Sources

- `inception/delivery-planning/bolt-plan.md`
- `inception/delivery-planning/delivery-planning-questions.md` ([Q1]–[Q5])
- `inception/units-generation/unit-of-work-dependency.md`
- `inception/units-generation/unit-of-work.md`
- `inception/units-generation/unit-of-work-story-map.md`
- `inception/contract-design/contract-summary.md`
- `inception/domain-design/components.md`
- `inception/requirements-analysis/requirements.md`
- `inception/practices-discovery/team-practices.md`
- `docs/ideation/feasibility/raid-log.md`
