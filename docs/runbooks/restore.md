# Khôi phục từ backup (FR11.3, ADR-0049)

Mục tiêu: site chạy lại trên máy chủ mới trong ≤ 8 giờ (NFR4), mất tối đa 24 giờ dữ liệu. Chi tiết riêng của VPS (tên máy, route tunnel, `pg_hba` thật) nằm ở repo private `portfolio-runbook`.

## Cần có trước khi bắt đầu

| Thứ | Lấy ở đâu |
| --- | --- |
| Bản `shared/.env` và `.env.cloudflared` | Trình quản lý mật khẩu. Không có trong backup |
| `RESTIC_PASSWORD` | Trình quản lý mật khẩu. Mất là không đọc được backup |
| `ADMIN_ENCRYPTION_KEY` đúng của bản cũ | Cùng `.env`. Khác khóa thì mọi mã TOTP và mã khôi phục hỏng |
| Tài khoản Cloudflare (tunnel, R2) và GitHub | Của chủ dự án |

## Trường hợp 1: chỉ hỏng dữ liệu, máy chủ còn

Trên máy chủ, user `deploy`:

1. `release.sh backup-list`, chọn id của snapshot trước lúc hỏng (tag `db`, tag `media`).
2. Nếu bản cần lấy đã gần 7 ngày: **không chạy `backup-now`** (nó dọn bản quá hạn) và dừng container backup trước cron đêm (`docker stop portfolio-backup-1`), rồi sang bước 4. `release.sh up <sha>` bật lại nó.
3. `release.sh backup-now` để giữ trạng thái hiện tại.
4. `release.sh restore-db <id>` rồi `release.sh restore-media <id>`.
5. Làm mục "Sau khi khôi phục".

## Trường hợp 2: mất máy chủ

| # | Bước | Thời gian dự kiến | Thời gian thật |
| --- | --- | --- | --- |
| 1 | Tạo VPS mới; cài Docker và PostgreSQL 17; tạo user `deploy` và thư mục `/opt/portfolio` theo `portfolio-runbook` | 2 giờ | |
| 2 | Tạo role và database theo `deploy/README.md` 1.3, dùng lại mật khẩu trong `.env`; thêm dòng `pg_hba` (cả 172.30.0.15 nếu cho từng địa chỉ) | 30 phút | |
| 3 | Đặt `shared/.env` (quyền 600) và `.env.cloudflared`. **`COMPOSE_PROFILES=edge`, chưa có `backup`** | 15 phút | |
| 4 | Cập nhật secret SSH của GitHub Environment `production` (host, khóa host); chạy `deploy.yml` với SHA đang dùng (lịch sử `deploy.yml`, hoặc dòng `release` trong `manifest.json`; không cũ hơn bản đã tạo dump) | 1 giờ | |
| 5 | `release.sh restore-db latest` | 15 phút | |
| 6 | `release.sh restore-media latest` | 30 phút | |
| 7 | Kiểm trang chủ, một trang dự án, một ảnh, đăng nhập admin | 30 phút | |
| 8 | Thêm `backup` vào `COMPOSE_PROFILES`; `release.sh up <sha>`; `release.sh backup-now` | 15 phút | |

**Không chạy `backup-init`**: repo đã có trong bucket. Không bật `backup` trước bước 6: máy còn trống (backup vẫn từ chối đẩy bản rỗng, nhưng không nên dựa vào đó).

Nếu `restore-media` cảnh báo khác phiên bản RustFS, deploy SHA ghi trong `manifest.json` (dòng `release`) rồi khôi phục lại.

## Sau khi khôi phục

- Phiên đăng nhập đã bị xóa. Mật khẩu và mã khôi phục **của thời điểm backup** dùng lại được: đổi mật khẩu bằng `release.sh seed-admin`; nếu đã dùng mã khôi phục sau lúc backup thì `release.sh reset-admin-2fa` rồi thiết lập lại.
- Tin liên hệ đã xóa sau lúc backup sẽ xuất hiện lại; xóa lại.
- Xem `/opt/portfolio/restore.log` nếu lệnh restore từng bị ngắt.

## Diễn tập trên máy dev

Docker Desktop đang chạy, token R2 **chỉ đọc**. Script hỏi các giá trị còn thiếu, không ghi ra đĩa, dựng stack riêng (không đụng stack dev, không publish port), khôi phục, mở trang chủ, một dự án, một ảnh, in thời gian rồi xóa hết:

```powershell
pwsh -File scripts/restore-drill.ps1
```

Production đặt `MEDIA_BUCKET` khác `portfolio-media` thì đặt cùng giá trị trong shell trước khi chạy. `-Keep` giữ stack lại để xem; xóa bằng `pwsh -File scripts/restore-drill.ps1 -Remove`.

Diễn tập **không** kiểm hai việc sau; làm tay một lần sau khi bật backup, trước khi xóa các bản sao cũ:

1. Gọi `<địa chỉ heartbeat>/fail` và thấy Better Stack gửi mail.
2. Trên máy chủ: `release.sh backup-now` rồi `release.sh restore-db latest` và `release.sh restore-media latest`, vì các lệnh này chưa được chạy với Compose thật.

| Ngày | Snapshot (db / media) | Thời gian | Kết quả | Ghi chú |
| --- | --- | --- | --- | --- |
| | | | | |
