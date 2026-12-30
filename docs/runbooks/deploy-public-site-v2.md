# Deploy public site v2 (U15): các lần deploy sau, và đường quay lại

> **Từ 25/12/2026 nội dung prod sửa trong admin; không chạy seed design mock lên prod nữa.** `seed-design-mock` thay toàn bộ hồ sơ, kinh nghiệm, kỹ năng và dự án.

**Trạng thái (29/12/2026):** prod chạy `552c000`, bản trước đó là `50ccef867aabe6efb766b23e273faca00c25cc0f`.

| Ngày       | Bản                    | Migration                                               | Ghi chú                                                                                                                         |
| ---------- | ---------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 25/12/2026 | `70673f5` (U15)        | `20261222142258_AddPublicSiteV2`                        | Dừng site và nạp mock; không làm lại. Các bước nằm trong lịch sử git                                                            |
| 26/12/2026 | `096f206` (PR #49)     | `20261225134529_ShortNameByLanguage`, không tương thích | `deploy.yml` run `51919653171` xanh: test, migrate, smoke test, promote, prune                                                  |
| 27/12/2026 | `cc723c5` (PR #50–#52) | Không có                                                | Run `52046000261` xanh sau khoảng 31 phút. Lượt đầu đỏ ở e2e vì so ảnh phụ thuộc ngày chạy (PR #52)                             |
| 27/12/2026 | `0bf1545` (PR #54)     | Không có                                                | Run `52075849550` xanh sau khoảng 30 phút: smoke test, promote, prune. Lỗi giao diện còn sót của lô 14 và câu footer tiếng Việt |
| 28/12/2026 | `50ccef8` (PR #58) | Không có | Run `52204003056` xanh sau khoảng 31 phút. Lô 17: phần kết trang chủ theo Branding, CV một trạng thái, Privacy và sitemap theo ngôn ngữ, ảnh chân dung qua `/_next/image` |
| 29/12/2026 | `552c000` (PR #79, #80–#85, #89, #91) | Không có | Lô 18 và 18b; nâng dependency và image, trong đó RustFS 1.0.7 → 1.1.0 và `cloudflared` 2026.12.2 |

Quay từ bản đang chạy về `50ccef8`, `0bf1545`, `cc723c5` hoặc `096f206` không cần đụng database, chỉ cần `rollback.yml`. Lưu ý: bản cũ dùng Compose cũ, nên RustFS cũng lùi về 1.0.7 trên volume ảnh đã chạy 1.1.0; việc lùi này chưa thử. Quay lại xong thì kiểm ảnh mở được và tải ảnh mới được.

Cách vào máy chủ, tài khoản dùng cho từng lệnh và tên database nằm ở repo private `portfolio-runbook`; ở đây dùng `<db>`.

## Luật an toàn

- PostgreSQL và Docker trên máy chủ dùng chung với `odoo-school` và service khác. Chỉ đụng database `<db>`, ba container `portfolio-web-1`, `portfolio-admin-1`, `portfolio-api-1` (thêm `portfolio-rustfs-1` khi sao lưu ảnh) và volume `portfolio_mediadata`.
- Không khởi động lại PostgreSQL, không `docker compose down`, không `prune`.
- `psql`, `pg_dump`, `pg_restore` chạy bằng `sudo -u postgres` qua kết nối cục bộ, nên cần tài khoản quản trị có `sudo`. Không dùng role của ứng dụng: `pg_hba.conf` chỉ cho role đó vào từ container. Không gõ mật khẩu vào lệnh.

## 1. Deploy thường

`deploy.yml` với `ref` là SHA trên `main`, `mode` = `deploy`, `skip_tests` = false, rồi duyệt Environment `production`. Không dừng site, không xóa dữ liệu, không seed. Workflow tự chạy `test.yml` trước (ngày 26 và 27/12 mất khoảng 30 phút tới lúc bản mới chạy). Bước Lighthouse trong `test.yml` **đang tắt tạm** từ 25/12/2026, nên xanh không nói gì về điểm Lighthouse. `test.yml` đỏ ở `web-visual` mà giao diện không đổi: tìm chữ đổi theo thời gian, không chụp lại ảnh.

Trước khi duyệt, xem đợt đó có migration không tương thích ngược không. Có thì sao lưu database và chuẩn bị sẵn đường quay lại:

```bash
umask 077
sudo -u postgres pg_dump -d <db> -Fc > before-<tên-đợt>.dump
pg_restore --list before-<tên-đợt>.dump | grep -c 'TABLE DATA'
```

| Kết quả                  | Trạng thái                                                              | Làm gì                                       |
| ------------------------ | ----------------------------------------------------------------------- | -------------------------------------------- |
| Xanh                     | Bản mới chạy                                                            | Kiểm ở dưới                                  |
| Đỏ ở `pull`, `preflight` | Schema cũ, bản cũ vẫn chạy                                              | Sửa nguyên nhân, chạy lại                    |
| Đỏ ở `migrate`           | Migration nằm trong giao dịch nên dữ liệu còn cũ                        | Kiểm site mở được, sửa nguyên nhân, chạy lại |
| Đỏ từ `up` trở đi        | Bản cũ được bật lại trên **schema và dữ liệu mới**; database giữ nguyên | Xem đợt đó có cần mục 2, hoặc deploy bản sửa |

Kiểm sau deploy:

- [ ] Đợi khoảng một phút (web giữ dữ liệu cũ tối đa 60 giây), rồi mở trang chủ, Dự án, một dự án có mô phỏng, CV, Liên hệ, ở `/` và `/vi`.
- [ ] Gửi thử một thư từ trang Liên hệ, thấy thư trong admin.
- [ ] Tải CV PDF hai ngôn ngữ, bấm thử một link.
- [ ] `odoo-school` vẫn mở bình thường.

Nội dung dự án camera trong admin (tiêu đề kể bằng bài toán và hai câu dẫn) đã sửa; thấy trên prod ngày 27/12.

## 2. Quay lại image cũ qua `ShortNameByLanguage`

Áp dụng khi quay từ bản đang chạy về `70673f5` (cũ hơn `096f206`). Image API cũ đọc `showcase.shortName` dạng `{vi, en}` sẽ trả 500 ở mọi trang dự án, và `rollback.yml` không đụng database.

Chạy `rollback.yml` với `70673f5f244b9e619caf4e79aab102348bd4f8e0` và để nó **chờ duyệt**. Chạy khối SQL dưới đây, rồi duyệt ngay. Khối này làm đúng việc của `Down` và xóa dòng lịch sử, để lần deploy sau chạy `Up` lại. Đừng chạy riêng câu `UPDATE`.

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

Rồi chạy `rollback.yml` với SHA chạy trước ngày 25/12/2026 (`<sha-trước-u15>`). Máy chủ chỉ giữ image của bản đang chạy; thư mục của 3 bản gần nhất còn lại để `rollback.yml` kéo lại image từ GHCR. Nếu thư mục của bản đó đã bị dọn, chạy `deploy.yml` với SHA đó và `skip_tests`.

Kiểm: trang chủ mở được, đăng nhập admin và lưu Branding không lỗi.

Giữ `before-v2.dump` và `media-before-v2.tgz` ngoài máy chủ tới khi chắc không cần quay lại; bản sao lưu có dữ liệu tài khoản admin, không đưa vào repo.
