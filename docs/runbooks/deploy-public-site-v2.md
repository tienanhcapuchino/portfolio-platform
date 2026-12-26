# Deploy public site v2 (U15): các lần deploy sau, và đường quay lại

> **Từ 25/12/2026 nội dung prod sửa trong admin; không chạy seed design mock lên prod nữa.** `seed-design-mock` thay toàn bộ hồ sơ, kinh nghiệm, kỹ năng và dự án.

**Trạng thái (26/12/2026):** lần deploy đầu có U15 (migration `20261222142258_AddPublicSiteV2`, dừng site và nạp mock) **đã làm ngày 25/12/2026**, không làm lại. Các bước của lần đó nằm trong lịch sử git của file này.

Cách vào máy chủ, tài khoản dùng cho từng lệnh và tên database nằm ở repo private `portfolio-runbook`; ở đây dùng `<db>`.

## Luật an toàn

- PostgreSQL và Docker trên máy chủ dùng chung với `odoo-school` và service khác. Chỉ đụng database `<db>`, ba container `portfolio-web-1`, `portfolio-admin-1`, `portfolio-api-1` (thêm `portfolio-rustfs-1` khi sao lưu ảnh) và volume `portfolio_mediadata`.
- Không khởi động lại PostgreSQL, không `docker compose down`, không `prune`.
- `psql`, `pg_dump`, `pg_restore` chạy bằng `sudo -u postgres` qua kết nối cục bộ, nên cần tài khoản quản trị có `sudo`. Không dùng role của ứng dụng: `pg_hba.conf` chỉ cho role đó vào từ container. Không gõ mật khẩu vào lệnh.

## 1. Deploy đợt sửa sau U15 (PR #49)

Deploy thường bằng `deploy.yml`: không dừng site trước, không xóa dữ liệu, không seed. Khác thường ngày ở một điểm: migration `20261225134529_ShortNameByLanguage` **không tương thích ngược**. Nó đổi `showcase.shortName` của dự án từ một chuỗi thành `{vi, en}`, hai bên cùng lấy tên cũ. Image API cũ đọc dữ liệu mới sẽ trả 500 ở mọi trang dự án, và cả `rollback.yml` lẫn bước tự `restore` của `deploy.yml` đều không đụng database.

Đợt này không đổi Compose, `.env`, Cloudflare hay `deploy.yml`.

### Trước khi duyệt

- [ ] PR #49 đã merge vào `main`, CI xanh, ghi lại SHA sẽ deploy: `<sha-mới>`.
- [ ] `test.yml` xanh trên SHA đó. Bước Lighthouse trong workflow này **đang tắt tạm** (từ 25/12/2026), nên workflow xanh không nói gì về điểm Lighthouse.
- [ ] Ghi SHA đang chạy: `release.sh status` → `<sha-cũ>`.
- [ ] Sao lưu database (nên làm; đường quay lại ở mục 2 không cần tới):

```bash
umask 077
sudo -u postgres pg_dump -d <db> -Fc > before-shortname.dump
pg_restore --list before-shortname.dump | grep -c 'TABLE DATA'
```

- [ ] Mở sẵn một phiên `psql` chưa mở giao dịch nào, và khối SQL ở mục 2.

### Deploy

Chạy `deploy.yml` với `ref` = `<sha-mới>`, `mode` = `deploy`, `skip_tests` = false, rồi duyệt Environment `production`. Trong vài phút giữa lúc migrate và lúc bật image mới, API cũ có thể trả lỗi ở trang dự án.

| Kết quả                  | Trạng thái                                                    | Làm gì                                              |
| ------------------------ | ------------------------------------------------------------- | --------------------------------------------------- |
| Xanh                     | Bản mới chạy                                                  | Kiểm ở dưới                                         |
| Đỏ ở `pull`, `preflight` | Schema cũ, bản cũ vẫn chạy                                    | Sửa nguyên nhân, chạy lại                           |
| Đỏ ở `migrate`           | Migration nằm trong giao dịch nên dữ liệu còn cũ              | Kiểm trang dự án mở được, sửa nguyên nhân, chạy lại |
| Đỏ từ `up` trở đi        | Bản cũ được bật lại trên **dữ liệu mới**: trang dự án lỗi 500 | Chạy ngay khối SQL ở mục 2, hoặc deploy lại bản mới |

### Kiểm và sửa nội dung

- [ ] Đợi khoảng một phút (web giữ dữ liệu cũ tối đa 60 giây), rồi mở trang chủ, Dự án, một dự án có mô phỏng, CV, Liên hệ, ở `/` và `/vi`.
- [ ] Gửi thử một thư từ trang Liên hệ, thấy thư trong admin.
- [ ] Tải CV PDF hai ngôn ngữ, bấm thử một link.
- [ ] `odoo-school` vẫn mở bình thường.
- [ ] Admin > Projects, phần "Home page and list": điền tên ngắn tiếng Việt nếu muốn khác tiếng Anh.
- [ ] Admin, mô phỏng NHG: sửa chữ và vị trí của bước 5. Kịch bản nằm trong database; chưa sửa thì khối cam vẫn quay về giữa ống.

## 2. Quay lại image cũ qua `ShortNameByLanguage`

Chạy `rollback.yml` với `<sha-cũ>` và để nó **chờ duyệt**. Chạy khối SQL dưới đây, rồi duyệt ngay. Khối này làm đúng việc của `Down` và xóa dòng lịch sử, để lần deploy sau chạy `Up` lại. Đừng chạy riêng câu `UPDATE`.

```bash
sudo -u postgres psql -d <db>
```

```sql
BEGIN;
UPDATE projects
SET showcase = jsonb_set(showcase, '{shortName}', to_jsonb(COALESCE(showcase#>>'{shortName,en}', showcase#>>'{shortName,vi}', '')))
WHERE jsonb_typeof(showcase->'shortName') = 'object';
DELETE FROM __ef_migrations_history WHERE migration_id = '20261225134529_ShortNameByLanguage';
COMMIT;
```

Tên ngắn tiếng Việt nhập riêng sau khi deploy sẽ mất: khối này giữ tên tiếng Anh. Kiểm: trang chủ và một trang dự án mở được.

## 3. Quay lại bản trước U15 (khôi phục database)

Chỉ dùng khi phải bỏ cả lần deploy 25/12/2026. Migration `AddPublicSiteV2` đổi mã theme và ràng buộc trong một bước, nên image trước U15 chạy trên schema mới thì lưu Branding trả 500: quay lại **phải kèm khôi phục database** từ bản sao lưu chụp trước lần deploy đó (`before-v2.dump`). **Mọi nội dung nhập từ lúc đó sẽ mất.** Khôi phục xong thì không cần khối SQL ở mục 2.

Đúng thứ tự này.

```bash
docker stop portfolio-web-1 portfolio-admin-1 portfolio-api-1
cd ~/deploy-v2
sudo -u postgres pg_restore -d <db> --clean --if-exists --single-transaction < before-v2.dump   # không dùng --no-owner: bảng phải vẫn thuộc role của ứng dụng
sudo -u postgres psql -d <db> -c "SELECT count(*) FROM __ef_migrations_history WHERE migration_id LIKE '%AddPublicSiteV2'"   # phải là 0
```

Lần dọn ảnh lúc 03:00 UTC đã chạy kể từ khi xóa dữ liệu, nên khôi phục cả file ảnh. Lệnh này xóa ảnh hiện có trong volume của portfolio:

```bash
docker stop portfolio-rustfs-1
docker run --rm --network none -v portfolio_mediadata:/to -v "$PWD":/from:ro alpine sh -c 'find /to -mindepth 1 -delete && tar -C /to -xzf /from/media-before-v2.tgz'
docker start portfolio-rustfs-1
```

Rồi chạy `rollback.yml` với SHA chạy trước ngày 25/12/2026 (`<sha-trước-u15>`). Máy chủ chỉ giữ 3 bản gần nhất: nếu bản đó đã bị dọn, chạy `deploy.yml` với SHA đó và `skip_tests`.

Kiểm: trang chủ mở được, đăng nhập admin và lưu Branding không lỗi.

Giữ `before-v2.dump` và `media-before-v2.tgz` ngoài máy chủ tới khi chắc không cần quay lại; bản sao lưu có dữ liệu tài khoản admin, không đưa vào repo.
