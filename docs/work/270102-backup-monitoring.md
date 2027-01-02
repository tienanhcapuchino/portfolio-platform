# Backup ra ngoài VPS và giám sát từ ngoài (cỡ L, 02/01/2027)

Nhánh: `feat/ops-backup-monitoring` · Unit: – · Trạng thái: đã merge (PR #106, 02/01), chờ cấu hình ngoài repo và deploy

ADR: [0049](../adr/0049-backup-implementation.md). Thực hiện ADR-0010 và ADR-0011.

## Mục tiêu

**Vấn đề.** Chưa có backup tự động và chưa có giám sát ngoài VPS (`docs/01-guideline-ky-thuat.md` §13, `docs/adr/README.md` Known gaps). Mất VPS là mất nội dung, ảnh và tài khoản admin.

**Xong khi:**

- Mỗi đêm 02:30 giờ VN, dump DB và ảnh được mã hóa, đẩy lên R2, giữ 7 ngày (FR11.1, NFR4, ADR-0010).
- Job lỗi, VPS chết, đĩa đầy, site hoặc API chết thì chủ dự án nhận email (FR12.4, ADR-0011).
- Hằng tuần bản mới nhất được restore thử và so số dòng (FR11.2).
- Có runbook khôi phục và script diễn tập (FR11.3).

**Ngoài phạm vi:** backup `.env`; bucket lock của R2; uptime check cho admin; metrics và trace; backup log Seq.

## Hiện trạng

| Chỗ               | Code hiện tại (file:dòng)                                                                                            | Cần đổi                                                 |
| ----------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Service backup    | Không có (`deploy/docker-compose.yml:16-340`)                                                                        | Thêm service `backup`, profile `backup`, IP 172.30.0.15 |
| Trần RAM          | `scripts/lib/compose-rules.ps1:22-23`: 128 dự phòng, trần 2560, đã dùng hết                                          | Trần 2816                                               |
| Test giữ trần     | `scripts/tests/u1-repo-rules.tests.ps1:431` khẳng định 2560; dòng 51 chờ chữ `over 2560 MB`                          | Đổi thành 2816 (đã duyệt 02/01)                         |
| Đường tới host DB | `compose-rules.ps1:4`: chỉ api, migrator, db-isolation-check                                                         | Thêm `backup`                                           |
| Phân loại biến    | `compose-rules.ps1:7-19`: biến chưa phân loại là lỗi                                                                 | Phân loại biến mới; bí mật chỉ tới `backup`             |
| Danh sách image   | `release.sh:36`, `scripts/deploy/lib/release.ps1:5`, `prune-ghcr.ps1:17`, `test.yml` (matrix build, scan, vòng push) | Thêm `backup`                                           |
| `up`              | `release.sh:218` liệt kê service cố định                                                                             | Thêm `backup` chỉ khi profile bật                       |
| Rollback          | `rollback.yml` dùng `release.sh` của `main` cho release cũ; `release.sh:125-133` chết nếu thiếu digest của một image | Image `backup` phải là tùy chọn                         |
| Chuỗi kết nối     | Dạng .NET `Host=…;Password=…` (`deploy/.env.example`)                                                                | `backup.sh` tự tách cho `pg_dump`                       |
| Volume ảnh        | `portfolio_mediadata`, RustFS chạy uid 10001 (`deploy/README.md:227`)                                                | `backup` chạy uid 10001, gắn read-only                  |
| Readiness         | api `/health/ready` (`HealthEndpoints.cs:30-43`); web chỉ có liveness (`apps/web/src/app/api/health/route.ts`)       | Thêm `/api/health/ready` ở web                          |
| Test script       | `verify.ps1:71-75` chạy; `quick.ps1` không chạy                                                                      | Claude chạy riêng từng file test đã đổi (tầng 2)        |

## Tiêu chí chấp nhận

- [x] AC1 Profile `backup` bật: cron 19:30 UTC dump DB, ghi manifest, đẩy hai snapshot (`db`, `media`), dọn bản quá 7 ngày, `restic check`, ping; bất kỳ bước lỗi thì gọi URL `/fail` và thoát khác 0.
- [x] AC2 Log và ping không chứa mật khẩu, chuỗi kết nối, khóa hay dữ liệu.
- [x] AC3 Đĩa được kiểm mỗi giờ; quá `BACKUP_DISK_MAX_PERCENT` (85) thì `/fail`.
- [x] AC4 Profile tắt: deploy chạy như hôm nay. Profile bật mà thiếu biến: preflight dừng trước migrate, nêu tên biến, không in giá trị.
- [x] AC5 Rollback về SHA trước khi có backup vẫn chạy được.
- [x] AC6 `release.sh backup-init | backup-now | backup-list | restore-db <id> | restore-media <id>` chỉ đụng database portfolio và volume `portfolio_mediadata`.
- [x] AC7 `backup-check.yml` đỏ khi snapshot `db` cũ hơn 26 giờ, số dòng lệch manifest, `restic check` media lỗi hoặc snapshot media rỗng.
- [x] AC8 `/api/health/ready` trả 200 khi api sẵn sàng, 503 khi không (kể cả quá 3 giây), chỉ tên check và kết quả, `no-store`.
- [x] AC9 `external-probe.yml` đỏ khi domain còn dưới 30 ngày hoặc chứng chỉ của một trong hai host còn dưới 14 ngày.
- [x] AC10 Có runbook khôi phục lên VPS mới (ô ghi thời gian) và `restore-drill.ps1` không đụng volume của stack dev.

## Thiết kế

### Đã chốt (theo bạn)

R2 · container thường trực + supercronic, `mem_limit` 256m · Better Stack, email · giữ 7 ngày · `/api/health/ready` ở web, không đổi route tunnel · quy ước ping `URL` và `URL/fail`.

### Bổ sung sau khi đối chiếu code (kế hoạch gửi kèm chưa có)

1. **Số ADR là 0049.** 0048 đã là bố cục CV.
2. **Rollback.** `release.sh` coi `backup` là tùy chọn: chỉ pull, prune-check, `up` khi compose của release đó có service `backup`. Không làm thì mọi rollback về bản cũ đều chết ở bước `pull`.
3. **Package GHCR mới mặc định private.** Lần đầu: chạy `deploy.yml` mode `prepare`, đổi package `portfolio-platform-backup` sang public, rồi mới `deploy`.
4. **Số dòng phải cùng thời điểm với dump.** Mở transaction `REPEATABLE READ`, `pg_export_snapshot()`, dump bằng `--snapshot`. Nếu không, một tin liên hệ đến lúc 02:30 làm backup-check đỏ giả.
5. **Nhóm snapshot của restic** theo host và đường dẫn: cố định `--host portfolio` và đường dẫn dump, nếu không container tạo lại thì bản cũ không bao giờ bị dọn.
6. **Khởi tạo repo restic** là lệnh tay `backup-init`. Không tự `init`, để URL sai không âm thầm tạo repo rỗng.
7. **`backup-now` dùng `docker exec`** vào container đang chạy (`run` sẽ đụng IP `.15`), có `flock` chống chạy chồng cron.
8. **Restore media phải dừng cả `rustfs`**, không chỉ web, admin, api. Volume gắn rw chỉ trong lượt `run` restore, sau khi dừng container `backup`.
9. **Manifest** lấy SHA từ `TAG` và image rustfs từ một biến literal; test giữ biến đó bằng `image` của service `rustfs`.
10. **Bộ nhớ:** dump và cache restic nằm trong tmpfs, tính vào 256m; tmpfs giới hạn 64m.
11. **Diễn tập** dùng project, network và volume riêng: tên volume trong compose là cố định, chạy thẳng sẽ ghi đè ảnh của stack dev.
12. Biến `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY` bên trong container là tên chuẩn của giao thức S3 mà restic đọc; không dùng dịch vụ AWS.

### Biến mới

| Biến                                           | Bí mật | Ghi chú                                                  |
| ---------------------------------------------- | ------ | -------------------------------------------------------- |
| `BACKUP_REPOSITORY`                            | không  | `s3:https://<account>.r2.cloudflarestorage.com/<bucket>` |
| `BACKUP_S3_ACCESS_KEY`, `BACKUP_S3_SECRET_KEY` | có     | Token ghi cho VPS                                        |
| `RESTIC_PASSWORD`                              | có     | Mất là mất backup                                        |
| `BACKUP_PING_URL`                              | có     | Heartbeat 1 ngày, ân hạn 2 giờ                           |
| `DISK_PING_URL`                                | có     | Heartbeat 1 giờ; trống thì bỏ qua ping                   |
| `BACKUP_DISK_MAX_PERCENT`                      | không  | Mặc định 85                                              |

## Task

Mỗi bước đụng hạ tầng hoặc secret chạy `/review` trước khi giao.

- [x] **B0** Duyệt file này và ADR-0049; thêm dòng 0049 vào `docs/adr/README.md`.
- [x] **B1** Image, script, service (AC1–AC4) · `deploy/backup.Dockerfile`, `deploy/backup/{backup.sh,disk.sh,crontab}`, `docker-compose.yml`, `compose-rules.ps1`, `.env.example`, `deploy/README.md`, `test.yml`, `release.ps1`, `prune-ghcr.ps1` · test: `scripts/tests/backup.tests.ps1` (mới; `pg_dump`, `psql`, `restic`, `curl` giả; thêm vào `verify.ps1`), sửa `u1-repo-rules.tests.ps1`.
- [x] **B2** `release.sh` (AC4, AC6; AC5 đã làm trong B1; preflight kiểm cả dạng chuỗi kết nối: `Host=…;Port=…;Database=…;Username=…;Password=…`, không ngoặc) · test trong `deployment-pipeline.tests.ps1`: rollback với release không có `backup`, preflight thiếu biến, lệnh restore chỉ đụng đúng project.
- [x] **B3** `.github/workflows/backup-check.yml`, `scripts/backup/check-restore.ps1` (AC7) · test: hàm so manifest. Environment `backup-check` chỉ cho nhánh `main`, lịch `0 22 * * 6` (CN 05:00 VN; chủ dự án đổi từ 04:00 ngày 02/01), log chỉ in tên bảng và đúng/lệch, không in số dòng (chủ dự án quyết ngày 02/01).
- [x] **B4** `apps/web/src/app/api/health/ready/route.ts` (AC8) và `.github/workflows/external-probe.yml` + script (AC9) · test: vitest cho 200, 503, timeout, không lộ thêm trường.
- [x] **B5** (AC10) `docs/runbooks/restore.md`, `scripts/restore-drill.ps1`, `deploy/docker-compose.drill.yml`; cập nhật `docs/operation/README.md`, guideline §13, `roadmap.md`, `technical-environment.md`, Known gaps, trạng thái ADR-0010/0011, CHANGELOG.

Gộp một lô deploy: B1, B2, B4. B3 và B5 không chạy trên VPS nên có thể sau.

## Quyết định

- 02/01: R2, container thường trực, Better Stack, email, 7 ngày, web `/api/health/ready` (chủ dự án).
- 02/01: duyệt file việc và ADR-0049. Dọn bản cũ bằng `restic forget --keep-within 7d` (thay `--keep-daily 7`); đổi test trần RAM 2560 → 2816 MB; web nhớ kết quả `/api/health/ready` 5 giây và gộp lượt gọi đồng thời, header vẫn `no-store` (chủ dự án).

## Review (bắt buộc: Dockerfile, Compose, workflow, secret)

**B1, 02/01, agent reviewer** (chỉ đọc). Không thấy đường báo thành công giả, không thấy tác động tới Odoo.

| Phát hiện | Xử lý |
| --- | --- |
| Phải sửa: deploy lại SHA trước khi có backup sẽ hỏng ở bước build | `test.yml` lấy danh sách image theo Dockerfile có ở commit đó |
| Phải sửa: `backup` tạo trước `rustfs` trên máy mới làm volume ảnh thuộc root (đã xác nhận image có `/media/{cdrom,floppy,usb}`) | mount `nocopy` |
| Phải sửa: tmpfs 64 MB không đủ khi upload chậm (đã tái hiện: OOM kill, đỉnh trên 100 MB) | `s3.connections=2`, `RESTIC_PACK_SIZE=8`; đo lại đỉnh 35 MB với 500 MB ảnh |
| Bản rỗng trên máy mới đẩy bản tốt ra sau 7 ngày | từ chối khi không có file ảnh hoặc không có tài khoản admin |
| Lock cũ của restic | `restic unlock` trước khi đẩy |
| Rollback để lại container backup | gỡ khi profile tắt, giữ khi bật (`deploy/README.md` 1.15) |
| Backup hỏng làm đỏ deploy và restore | `up` riêng sau site, chỉ cảnh báo |
| Thiếu ca lỗi trong test | thêm psql chết khi đếm, `COMMIT` lỗi, lượt `media` lỗi |
| URL ping nằm trong tham số `wget` | chấp nhận, ghi ở ADR-0049 |

Chưa kiểm được: upload lên R2 thật, và quét Trivy của image (CI làm).

**B2, 02/01, agent reviewer** (chỉ đọc). Transaction restore, id và secret không có vấn đề.

| Phát hiện | Xử lý |
| --- | --- |
| Phải sửa: lệnh restore bị ngắt hoặc `stop` lỗi thì site nằm dừng | `trap` gỡ container restore rồi bật lại site, ghi `restore.log` |
| Phải sửa: `deploy/README.md` bị chèn trùng ba mục, mục backup trùng số 1.14 | gỡ phần trùng, chuyển thành 1.15 trước mục 2 |
| Không có khóa chống chạy chồng | `flock` trên `restore.lock`; `migrate` và `up` bị từ chối khi đang restore |
| Mất thông báo kết quả khi `up` lỗi | in kết quả restore trước, báo riêng lỗi `up` và `smoke` |
| Snapshot hỏng vẫn `up` cả stack | chỉ bật lại container backup |
| Không chốt chặn nhầm database trước `DROP` | dừng nếu có bảng mà không có `__EFMigrationsHistory` (đã thử thật) |
| Ghi chú: phiên bản RustFS, lock restic, chú thích sau `COMPOSE_PROFILES` | cảnh báo khi lệch bản; `restic unlock` trước khi kiểm; bỏ chú thích |
| Ghi chú: mật khẩu và mã khôi phục cũ sống lại sau restore database | đưa vào runbook B5 |

Chưa kiểm được: `release.sh` với Docker Compose thật (`run --name --volume` trên volume đang gắn ro, `up` chạy lại migrator). Drill không gọi `release.sh`, nên kiểm tay trên máy chủ sau deploy (`docs/runbooks/restore.md`).

**B4, 02/01, agent reviewer.** Không có lỗi phải sửa (endpoint không lộ gì, không gây tải quá mức, probe không có đường xanh giả). Đã sửa: timeout cho TLS handshake; in nguồn của ngày hết hạn domain; cache tính bằng đồng hồ đơn điệu; test giữ bước chạy probe.

**B3, 02/01, agent reviewer.** Không có lỗi phải sửa.

| Phát hiện | Xử lý |
| --- | --- |
| Đếm cả thư mục là file ảnh | `restic ls --json`, chỉ đếm file trong bucket |
| Lỗi restic có thể in account id và bucket ra log công khai | che host và bucket trước khi in |
| Job quá giờ không ping `/fail` | `failure() \|\| cancelled()` |
| Thiếu ca lỗi | thêm không có snapshot, media cũ, manifest thiếu `rows` |
| Đêm backup hỏng vẫn đạt nếu check chạy đúng giờ (bản đêm trước mới 25,5 giờ) | chủ dự án đồng ý 02/01: dời sang CN 05:00 VN; có test giữ |
| Log công khai in số dòng mọi bảng | chủ dự án quyết 02/01: chỉ tên bảng và đúng/lệch; có test giữ |

**B5, 02/01, agent reviewer.**

| Phát hiện | Xử lý |
| --- | --- |
| Drill tạo role superuser, migrator từ chối: drill chắc chắn đỏ | dùng `init-loaddb.sql` như stack đo tải |
| Lệnh dọn in ra khi `-Keep` có thể xóa volume của stack dev | thêm `-Remove`, in đúng lệnh đó |
| Runbook nói drill kiểm `/fail` và `release.sh` | tách thành hai bước tay |
| `rustfs` không healthcheck; Compose đọc `deploy/.env`; `down` lỗi vẫn báo đạt; runbook thiếu cảnh báo bản sắp hết hạn và nơi tìm SHA | đã sửa |

Chạy thật trên Docker Desktop, 02/01 (dữ liệu mẫu, repo restic cục bộ, không dùng R2): `seed-design-mock` + `seed-admin`, `backup.sh`, rồi `restore-drill.ps1 -LocalRepository` đạt (trang chủ, một dự án, một ảnh đều 200; RustFS khóa khác vẫn đọc được ảnh; không còn container hay volume). Lần chạy này lộ thêm `migrator` khởi động trước database, đã sửa. Chưa kiểm: R2 thật, Better Stack, `release.sh` trên máy chủ, `backup-check.yml` trên runner.

**Review thay đổi log và lịch, 02/01.** Phải sửa: lỗi khôi phục làm PostgreSQL ghi nội dung dòng vào log container, runner có thể in ra công khai. Đã tái hiện bằng Docker (2 dòng lộ), sửa bằng `log_min_messages` và `log_min_error_statement` = `PANIC` trước khi restore (0 dòng), có test giữ. Thêm assert bảng lệch không in `ok`. Log còn in id, tuổi snapshot và số file media (không phải số dòng).

**Verify lần 1 của B3–B5, 02/01:** đỏ một bước, `compose rules` chưa biết `docker-compose.drill.yml`. Sửa file diễn tập theo đúng luật Compose (không thêm ngoại lệ), đăng ký vào `checks/compose-rules.ps1`, phân loại biến `DRILL_REPOSITORY_DIR`; service khôi phục đổi tên `backup` và dùng giới hạn của production. Drill thật chạy lại đạt.

**Verify lần 2, 02/01 14:39:** chủ dự án chạy `verify.ps1 -Only 'compose rules'`: xanh. Các bước khác đã xanh ở lần 1.

**CI PR #106, 02/01:** `guard` đỏ vì Compose trên Linux không đọc được mount dạng ngắn quanh `${DRILL_REPOSITORY_DIR:?...}` khi `--no-interpolate`. Đổi sang dạng dài (vẫn bind chỉ đọc), thêm test. Review: không có lỗi phải sửa hay nên sửa; phần Linux chờ CI xác nhận. GitGuardian báo `backup.tests.ps1:182` (commit `ec372a5`): đó là biểu thức kiểm tra `PGPASSWORD=set`, không phải bí mật; chủ dự án đánh dấu false positive.

## Việc của bạn (ngoài repo)

Thêm khối biến backup vào `deploy/.env.example` (Claude bị chặn sửa file `.env*`; tên biến ở `deploy/README.md` 1.15). Trước deploy: bucket R2 và 2 token; Better Stack (2 monitor, heartbeat `backup`, `backup-check`, `disk`); `RESTIC_PASSWORD` vào trình quản lý mật khẩu; biến trong `.env` VPS và `COMPOSE_PROFILES=edge,backup`; dòng `pg_hba` `/32` cho 172.30.0.15 nếu đang cho theo từng IP (`deploy/README.md` 1.3); Environment `backup-check` và biến repo `DOMAIN_EXPIRES_ON`; Cloudflare Notification "Tunnel health".

Sau deploy: `backup-init`, `backup-now`, chạy `backup-check.yml`, `restore-drill.ps1`, thử tay `<heartbeat>/fail`, thử tay `release.sh restore-db` và `restore-media` trên máy chủ, `STATUS_PAGE_URL`, sửa trang Privacy cả hai ngôn ngữ, xóa hai bản sao tay cũ trên VPS khi diễn tập xanh.

## Cần bạn chạy

Sau `/build`:

```powershell
$env:Path = "C:\Program Files\Git\bin;$env:Path"
```

```powershell
pwsh -File scripts/verify.ps1
```

- e2e: chưa cần (không đổi giao diện hay hành vi trang).
- Test preflight cần `chmod` nên bỏ qua trên Windows; đọc kết quả ở CI sau khi push.

## Kết quả bạn gửi

| Ngày | Lệnh | Kết quả |
| ---- | ---- | ------- |
| 02/01 | `verify.ps1` (B1, B2) | xanh, 13/13 bước, 14,7 phút |

## Ship

PR: [#106](https://github.com/tienanhcapuchino/portfolio-platform/pull/106), merge 02/01 · Deploy: chưa · Smoke:
