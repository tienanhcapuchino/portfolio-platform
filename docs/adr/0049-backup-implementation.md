# ADR-0049: Cách làm backup và giám sát từ ngoài

Trạng thái: đã chấp nhận (02/01/2027). Thực hiện ADR-0010 và ADR-0011. Kế hoạch: [docs/work/270102-backup-monitoring.md](../work/270102-backup-monitoring.md).

## Bối cảnh

ADR-0010 (giữ 7 ngày) và ADR-0011 (heartbeat ngoài) đã chấp nhận nhưng chưa có code. VPS dùng chung với Odoo, PostgreSQL 17 chạy trên host, ảnh nằm trong volume của RustFS. Ràng buộc: không AWS, không publish port, chi phí gần 0, RPO ≤ 24 giờ, RTO ≤ 8 giờ.

## Quyết định

1. **restic** mã hóa trên VPS rồi đẩy lên **Cloudflare R2**.
2. Một container `backup` thường trực trong Compose (profile `backup`) với **supercronic**: backup 02:30 giờ VN, kiểm đĩa mỗi giờ. Trần RAM của stack tăng từ 2560 lên 2816 MB.
3. Giữ mọi bản trong 7 ngày (`restic forget --keep-within 7d`), không dùng `--keep-daily 7` vì bản chạy tay sẽ làm mất bản đêm cùng ngày. Database: `pg_dump -Fc` bằng role `portfolio`, kèm manifest số dòng lấy cùng snapshot. Ảnh: chụp cấp file volume RustFS, khôi phục với đúng phiên bản RustFS ghi trong manifest.
4. Giám sát: **Better Stack** (uptime và heartbeat), báo email. Script chỉ gọi `URL` khi xong và `URL/fail` khi lỗi.
5. Kiểm backup hằng tuần trên GitHub Actions bằng token chỉ đọc, Chủ nhật 05:00 giờ VN (bản của đêm trước đã quá 26 giờ, nên đêm backup hỏng không đạt nhờ bản cũ). Log Actions công khai: về database chỉ in tên bảng và đúng hay lệch, không in số dòng; PostgreSQL tạm không ghi log (lỗi COPY chứa nội dung dòng).
6. `.env` không đi cùng backup: khóa và dữ liệu ở hai nơi.

## Phương án đã loại

| Phương án                           | Lý do loại                                                                                   |
| ----------------------------------- | -------------------------------------------------------------------------------------------- |
| `pg_dump` + `gpg` + `rclone`        | Phải tự ghép mã hóa, xoay vòng và kiểm tra                                                   |
| GitHub Actions hẹn giờ, SSH vào VPS | Thêm một khóa SSH và một Environment không người duyệt; lịch có thể trễ; đĩa chỉ đo mỗi ngày |
| Backblaze B2                        | Tách được khỏi Cloudflare nhưng thêm một tài khoản                                           |
| Đồng bộ ảnh qua S3 API của RustFS   | Container backup phải giữ khóa của kho ảnh                                                   |

## Hệ quả

- Thêm một image phải build, quét và ghim; thêm tối đa 256 MB trên VPS dùng chung.
- Phụ thuộc Cloudflare cho cả đường vào và backup: mất tài khoản Cloudflare là mất cả hai.
- Ai chiếm được VPS thì xóa được backup (token có quyền ghi). Chấp nhận ở lượt này.
- Mất `RESTIC_PASSWORD` là không đọc lại được backup.
- Địa chỉ heartbeat nằm trong tham số của `wget` trong lúc gọi, user khác trên VPS đọc được qua `/proc`. Lộ nó chỉ giả được heartbeat, không đọc được backup; chấp nhận để image không phải cài thêm `curl`.
