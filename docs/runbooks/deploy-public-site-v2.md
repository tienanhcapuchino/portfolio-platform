# Deploy public site v2 (U15): dừng site, một chiều, quay lại bằng backup

> **Từ 25/12/2026 nội dung prod sửa trong admin; không chạy seed design mock lên prod nữa.**

Áp dụng cho **một lần deploy duy nhất**: lần đầu đưa migration `20261222142258_AddPublicSiteV2` lên production. Các lần deploy sau đi theo quy trình thường ([deploy/README.md](../../deploy/README.md)).

Trạng thái: **chưa chạy thử trên máy nào**. Làm mục 1 (diễn tập) trước khi đụng production. Cách vào máy chủ, tài khoản dùng cho từng lệnh và tên database nằm ở repo private `portfolio-runbook`; ở đây dùng `<db>`.

## Vì sao lần này khác

- Migration đổi mã theme và ràng buộc trong một bước (chủ dự án chọn, 24/12/2026). Image cũ chạy trên schema mới vẫn đọc được trang, nhưng **mọi lần lưu Branding trong admin cũ trả 500**.
- Vì vậy quay lại bản cũ **phải kèm khôi phục database**. `rollback.yml` và bước tự `restore` của `deploy.yml` không đụng database, nên tự chúng là chưa đủ.
- Dữ liệu production hiện chỉ là dữ liệu test: xóa trước khi migrate, sau đó nạp design mock rồi sửa trong admin.
- `seed-design-mock` chỉ chạy khi `ASPNETCORE_ENVIRONMENT=Development`. Lần này chủ dự án cho phép vượt chốt đó, **chỉ cho một lệnh `docker exec`**. Không sửa `.env`, không để biến đó lại trên máy chủ.

## Luật an toàn

- PostgreSQL và Docker trên máy chủ dùng chung với `odoo-school` và service khác. Chỉ đụng database `<db>`, ba container `portfolio-web-1`, `portfolio-admin-1`, `portfolio-api-1` (thêm `portfolio-rustfs-1` khi sao lưu ảnh) và volume `portfolio_mediadata`.
- Không khởi động lại PostgreSQL, không `docker compose down`, không `prune`.
- `psql`, `pg_dump`, `pg_restore` chạy bằng `sudo -u postgres` qua kết nối cục bộ, nên cần tài khoản quản trị có `sudo`. Không dùng role của ứng dụng: `pg_hba.conf` chỉ cho role đó vào từ container. Không gõ mật khẩu vào lệnh.

## 0. Điều kiện trước

- [ ] PR #48 đã merge vào `main`, CI xanh, ghi lại SHA sẽ deploy: `<sha-mới>`.
- [ ] `test.yml` xanh trên SHA đó. Bước Lighthouse trong workflow này **đang tắt tạm** (25/12/2026) để deploy bản demo trước, nên workflow xanh không nói gì về điểm Lighthouse.
- [ ] `SITE_URL` trong `.env` trên máy chủ là địa chỉ thật của site (có `https://`, không có `/` ở cuối). Thiếu biến này, compose dùng `http://localhost:3000` và mọi địa chỉ chia sẻ đều sai.
- [ ] Ghi SHA đang chạy: `release.sh status` → `<sha-cũ>`.
- [ ] Đủ thời gian: site dừng từ mục 3 tới hết mục 5. Tránh 03:00 UTC (10:00 giờ Việt Nam): giờ đó api dọn file ảnh không còn dòng trong database.

## 1. Diễn tập trên máy dev

Trên một database **không cần giữ** (stack Compose local), làm lần lượt: sao lưu (3.2), xóa dữ liệu (4), chạy migrator, nạp mock (6), rồi khôi phục (mục "Quay lại"). Chỉ sang production khi cả vòng chạy trọn.

## 2. Chuẩn bị khi site còn chạy

**2.1. Tải ba ảnh của mock.** Nguồn là chính site đang chạy, nên phải tải **trước** khi dừng site. Trên máy dev, ở gốc repo, đúng `<sha-mới>`:

```powershell
$out = 'D:\deploy-v2'
New-Item -ItemType Directory -Force "$out\images" | Out-Null
Copy-Item docs/public-site-redesign/v2/mock/seed-v7.json $out
$seed = Get-Content "$out\seed-v7.json" -Raw -Encoding utf8 | ConvertFrom-Json
@($seed.profile.avatarUrlInPrototype) + @($seed.projects.coverUrlInPrototype) | Where-Object { $_ } | ForEach-Object {
    Invoke-WebRequest $_ -OutFile (Join-Path "$out\images" ([IO.Path]::GetFileName(([uri]$_).AbsolutePath)))
}
(Get-ChildItem "$out\images\*.webp").Count   # phải là 3
```

Mở thử ba ảnh. Chép `D:\deploy-v2` lên một thư mục tạm trên máy chủ (cách chép ở repo private), gọi là `~/deploy-v2`.

**2.2. Chạy workflow `deploy.yml`** với `ref` = `<sha-mới>`, `mode` = `deploy`, `skip_tests` = false. Workflow test, build, đẩy image, rồi **chờ duyệt** ở Environment `production`. **Chưa duyệt.** Từ đây mới sang mục 3.

## 3. Dừng site và sao lưu

**3.1. Dừng ba container** (khách thấy lỗi của Cloudflare từ lúc này):

```bash
docker stop portfolio-web-1 portfolio-admin-1 portfolio-api-1
```

**3.2. Sao lưu database.** Chỉ đi tiếp khi `pg_restore --list` đọc được file:

```bash
cd ~/deploy-v2 && umask 077
sudo -u postgres pg_dump -d <db> -Fc > before-v2.dump   # tệp thuộc tài khoản đang đăng nhập, quyền 600
pg_restore --list before-v2.dump | grep -c 'TABLE DATA'
ls -l before-v2.dump
```

**3.3. Sao lưu file ảnh.** Cần khi quay lại sau giờ dọn ảnh:

```bash
docker stop portfolio-rustfs-1
docker run --rm --network none -v portfolio_mediadata:/from:ro -v "$PWD":/to alpine tar -C /from -czf /to/media-before-v2.tgz .
docker start portfolio-rustfs-1
tar -tzf media-before-v2.tgz | head -3
```

**3.4.** Chép `before-v2.dump` và `media-before-v2.tgz` về máy dev. Bản sao lưu có dữ liệu tài khoản admin: không đưa vào repo.

## 4. Xóa dữ liệu test

Giữ lại: tài khoản admin, TOTP, mã khôi phục, nhật ký bảo mật, lịch sử migration, và **`site_pages`** (seeder chỉ sửa trang `privacy` đã có, không tạo mới; mất dòng này là mất trang).

```bash
sudo -u postgres psql -d <db>
```

```sql
SELECT current_database();                                   -- phải đúng <db>
SELECT slug FROM site_pages WHERE slug = 'privacy';          -- phải có 1 dòng, xem ghi chú dưới

BEGIN;
DELETE FROM media_usages;
DELETE FROM posts;
DELETE FROM projects;
DELETE FROM experiences;
DELETE FROM skills;
DELETE FROM profile;
DELETE FROM site_settings;      -- logo trỏ tới media; thiếu dòng này site dùng mặc định "workshop"
DELETE FROM media;
DELETE FROM contact_messages;
SELECT count(*) FROM admin_account;                          -- phải vẫn là 1
COMMIT;                                                      -- số lạ thì ROLLBACK
```

Không có dòng `privacy`: ở mục 6 chạy `docker exec portfolio-api-1 dotnet Portfolio.Api.dll seed-cv` **trước** `seed-design-mock` (không bao giờ chạy sau, vì nó thêm lại nội dung CV cũ), rồi xuất bản trang Privacy hai ngôn ngữ trong admin.

Đóng `psql` trước khi đi tiếp: một kết nối còn mở giao dịch sẽ làm migration chờ khóa.

## 5. Deploy

1. Duyệt Environment `production`. Workflow chạy `pull`, `preflight`, `migrate`, `up`, `smoke`, `promote`; `up` tự bật lại ba container.
2. Kiểm theo kết quả:

| Kết quả                  | Trạng thái                                                                                    | Làm gì                                        |
| ------------------------ | --------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Xanh                     | Bản mới chạy, chưa có nội dung                                                                | Sang mục 6                                    |
| Đỏ ở `pull`, `preflight` | Schema cũ, site đang dừng, dữ liệu đã xóa                                                     | Sửa nguyên nhân, chạy lại; hoặc "Quay lại"    |
| Đỏ ở `migrate`           | Migration nằm trong giao dịch nên schema còn cũ; site **không tự bật lại**                    | "Quay lại"                                    |
| Đỏ từ `up` trở đi        | Workflow tự bật bản cũ trên **schema mới**. Log nói bản cũ đã chạy, nhưng lưu Branding sẽ lỗi | "Quay lại" ngay, không để bản cũ chạy như vậy |

## 6. Nạp design mock

File vào `/tmp` của container qua stdin, vì container chỉ đọc. Phải có `--images`: thiếu nó, seeder ghi ba dòng ảnh không có file và trang sẽ vỡ ảnh.

```bash
cd ~/deploy-v2
docker exec portfolio-api-1 mkdir -p /tmp/seed/images
docker exec -i portfolio-api-1 sh -c 'cat > /tmp/seed/seed-v7.json' < seed-v7.json
for f in images/*.webp; do docker exec -i portfolio-api-1 sh -c "cat > /tmp/seed/$f" < "$f"; done
docker exec -e ASPNETCORE_ENVIRONMENT=Development portfolio-api-1 \
  dotnet Portfolio.Api.dll seed-design-mock /tmp/seed/seed-v7.json --images /tmp/seed/images
docker exec portfolio-api-1 rm -r /tmp/seed
```

Log phải có `3 images stored, 0 images not found`. Lệnh chạy trong một giao dịch: lỗi thì không ghi gì vào database, sửa rồi chạy lại được. **Không chạy lại sau khi đã sửa nội dung trong admin**: nó thay toàn bộ hồ sơ, kinh nghiệm, kỹ năng và dự án.

## 7. Kiểm và mở lại

- [ ] Đợi khoảng một phút (web giữ dữ liệu cũ tối đa 60 giây), rồi mở trang chủ, Dự án, một dự án có mô phỏng, CV, Liên hệ, Privacy, ở `/` và `/vi`.
- [ ] Không còn địa chỉ `localhost`: `for p in / /vi /projects /sitemap.xml /robots.txt; do curl -s "https://<tên miền>$p" | grep -c localhost; done` phải ra 0 ở mọi dòng (canonical, hreflang, og, sitemap, robots).
- [ ] Ảnh chân dung và hai ảnh bìa hiện đúng.
- [ ] Đăng nhập admin bằng tài khoản cũ, lưu Branding một lần: không lỗi, public đổi theo.
- [ ] `odoo-school` vẫn mở bình thường.
- [ ] Sửa nội dung thật trong admin.
- [ ] Sau vài ngày ổn định, xóa `~/deploy-v2` trên máy chủ; giữ bản sao lưu ngoài máy chủ tới khi không cần quay lại nữa.

## Quay lại bản cũ

Đúng thứ tự này. Mọi nội dung nhập sau khi deploy sẽ mất.

```bash
docker stop portfolio-web-1 portfolio-admin-1 portfolio-api-1
cd ~/deploy-v2
sudo -u postgres pg_restore -d <db> --clean --if-exists --single-transaction < before-v2.dump   # không dùng --no-owner: bảng phải vẫn thuộc role của ứng dụng
sudo -u postgres psql -d <db> -c "SELECT count(*) FROM \"__EFMigrationsHistory\" WHERE \"MigrationId\" LIKE '%AddPublicSiteV2'"   # phải là 0
```

Nếu đã qua 03:00 UTC kể từ lúc xóa dữ liệu, khôi phục cả file ảnh. Lệnh này xóa ảnh hiện có trong volume của portfolio:

```bash
docker stop portfolio-rustfs-1
docker run --rm --network none -v portfolio_mediadata:/to -v "$PWD":/from:ro alpine sh -c 'find /to -mindepth 1 -delete && tar -C /to -xzf /from/media-before-v2.tgz'
docker start portfolio-rustfs-1
```

Rồi bật bản cũ:

- Bản mới đã `promote`: chạy `rollback.yml` với `<sha-cũ>`.
- Chưa `promote` (deploy đỏ): `docker start portfolio-api-1 portfolio-web-1 portfolio-admin-1`. Ba container này đang là bản cũ khi `migrate` đỏ, hoặc khi bước tự `restore` đã chạy xong. Kiểm bằng `docker ps --format '{{.Names}} {{.Image}}'`: tag phải là `<sha-cũ>`; nếu không, chạy `rollback.yml`.

Kiểm: trang chủ mở được, đăng nhập admin và lưu Branding không lỗi.

## Migration `ShortNameByLanguage` (25/12/2026): quay lại bản cũ

Đây là một lần deploy thường, nhưng migration này **không tương thích ngược**: `showcase.shortName` đổi từ một chuỗi thành `{vi, en}`. Image API cũ đọc dữ liệu mới sẽ trả 500 ở mọi trang dự án, và `rollback.yml` không đụng database.

- **Deploy đỏ sau bước `migrate`:** `deploy.yml` tự `restore` image cũ trên dữ liệu mới, nên trang dự án trả 500. Chạy ngay khối SQL dưới đây, hoặc deploy lại bản mới.
- **Quay lại image cũ** (kể cả bằng `rollback.yml`): chạy khối SQL dưới đây **trước**, rồi mới bật image cũ. Nó làm đúng việc của `Down` và xóa dòng lịch sử, để lần deploy sau chạy `Up` lại. Đừng chạy riêng câu `UPDATE`.
- Trong vài phút giữa lúc migrate và lúc bật image mới, API cũ có thể trả lỗi ở trang dự án.

```sql
BEGIN;
UPDATE projects
SET showcase = jsonb_set(showcase, '{shortName}', to_jsonb(COALESCE(showcase#>>'{shortName,en}', showcase#>>'{shortName,vi}', '')))
WHERE jsonb_typeof(showcase->'shortName') = 'object';
DELETE FROM __ef_migrations_history WHERE migration_id = '20261225134529_ShortNameByLanguage';
COMMIT;
```
