# Risk and Sequencing Rationale – đăng nhập admin và khung admin

Đầu vào: `bolt-plan.md` (cùng thư mục), `unit-of-work-dependency.md`, `unit-of-work-story-map.md`, `contract-summary.md`, `requirements.md`, [Q1]–[Q2].

## Vì sao thứ tự U1 → U2 → U3 → U4

- **Đồ thị phụ thuộc cố định thứ tự.** Bốn Unit nối thành một chuỗi (U2 dùng phiên và tài khoản của U1; U3 đếm lỗi của mọi bước xác minh gồm cả bước 2 của U2; U4 hoàn thiện khung dựa trên mọi luồng trước). Chỉ có một thứ tự topo hợp lệ nên không dùng WSJF (Weighted Shortest Job First: chấm điểm giá trị và độ gấp trên kích thước để chọn việc làm trước): không có lựa chọn nào để chấm. Mọi mục đều là Must theo backlog.
- **Walking skeleton trước.** U1 là lát cắt mỏng chạy xuyên suốt từ lệnh seed tới trang chủ admin; nó chứng minh sớm các điểm tích hợp có rủi ro hạ tầng (nginx `/api/` cùng origin, IP thật sau Cloudflare, cookie `SameSite=Strict`, phiên trong PostgreSQL) trước khi dựng các lớp bảo mật lên trên (Cockburn).
- **Bảo mật làm kỹ trước giao diện.** Theo [Q2], điều chủ dự án lo nhất là đúng đắn của khóa, phiên và TOTP, nên U2 và U3 đứng trước U4 (vốn chủ yếu là giao diện) và mỗi Unit đó có E2E Playwright và coverage ≥ 90% cho module đăng nhập.

## Rủi ro chính và nơi xử lý

| Rủi ro | Mức | Xử lý ở |
|---|---|---|
| Đoán mã TOTP 6 số nếu chưa có khóa và giới hạn | Cao | Cổng deploy: không deploy production trước Bolt 3 |
| Mất khóa mã hóa TOTP hoặc cấu hình sai khóa | Cao | U2: API không khởi động khi thiếu khóa; lệnh đặt lại 2FA là đường khôi phục |
| Bộ đếm lỗi vượt 5 lần khi request song song | Trung bình | U3: cập nhật nguyên tử (khóa hàng), test song song |
| Thiết lập 2FA dở dang hoặc hết hạn khi đã lưu mã | Trung bình | U2: hạn 15 phút, thông báo riêng, bắt đầu lại với khóa mới |
| IP thật không tới API nên mọi người dùng chung một xô giới hạn | Trung bình | U1: nginx admin vào danh sách proxy tin cậy, kiểm bằng test tích hợp |
| Đường chỉ-mật-khẩu của U1 còn sót trong production | Trung bình | U2: xoá đường này; production từ chối khởi động khi cờ tắt |
| Đo coverage 90% riêng cho module đăng nhập chưa có công cụ | Thấp | U1: mở rộng `scripts/checks/coverage.ps1` |

## Lệch khỏi thứ tự topo

Không có.

## Assumptions & Open Questions

### Assumptions

- Mức rủi ro là đánh giá của bước này. [assumption]

### Open questions

None.

## Sources

- `inception/delivery-planning/bolt-plan.md`
- `inception/units-generation/unit-of-work-dependency.md`
- `inception/units-generation/unit-of-work-story-map.md`
- `inception/contract-design/contract-summary.md`
- `inception/requirements-analysis/requirements.md`
- `inception/delivery-planning/delivery-planning-questions.md` ([Q1]–[Q2])
