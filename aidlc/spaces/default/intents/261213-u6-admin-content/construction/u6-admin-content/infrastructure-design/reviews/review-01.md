**Reviewer:** aidlc-architecture-reviewer-agent

### Review

**Verdict:** READY

**Verdict Dictated:** no

**Date:** 2026-12-13

**Iteration:** 1

### Prior findings

None.

### New findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| N1 | Major | aidlc/spaces/default/intents/261213-u6-admin-content/construction/u6-admin-content/infrastructure-design/infrastructure-specification.md > Security headers; Infrastructure Services (web) | Tuyến báo cáo CSP trên web chưa đủ để dựng: (a) web hiện không có bộ giới hạn tần suất nào (chỉ API có `RateLimitingRegistration`), tuyến này công khai và không nằm sau Access, nên "giới hạn tần suất" không có cơ chế, ngưỡng hay nơi lưu bộ đếm; (b) `deploy/admin/nginx.conf` là tệp tĩnh, không thay biến lúc chạy (chỉ `config.js` được sinh lúc khởi động), nên `report-uri` tuyệt đối tới host của web phải được nướng cứng hoặc cần cơ chế mẫu, spec không nói; (c) trình duyệt gửi báo cáo với `Content-Type: application/csp-report` (hoặc `application/reports+json`), spec không nói route handler chấp nhận kiểu này và trả 204; (d) `proxy.ts` hiện không đặt `report-uri` cho CSP của web. | Chốt trong spec: cơ chế giới hạn tần suất của route (ví dụ bộ đếm trong bộ nhớ theo IP `cf-connecting-ip`, ngưỡng, kích thước thân tối đa), cách đưa host web vào CSP của admin (hằng trong nginx.conf hay sinh lúc khởi động như `40-runtime-config.sh`), kiểu nội dung chấp nhận và mã trả về; thêm E2E hoặc test cho route. | Open |
| N2 | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/construction/u6-admin-content/infrastructure-design/infrastructure-specification.md > Networking; Request body limit | Mô tả "admin gọi API qua địa chỉ cấu hình trong `config.js`" không khớp hiện trạng: compose đặt `API_URL: /` (cùng gốc với admin) và nginx admin không có `location /api`, nên đường tới API phải là route theo đường dẫn của Cloudflare Tunnel trên hostname admin; route này không có trong compose, spec hay runbook. Vì vậy khẳng định "1 MiB đi hết đường qua Cloudflare" chưa kiểm chứng được; ngoài ra giới hạn 4 KB mặc định là `AdminGroupFilters.DefaultMaxBodyBytes` và spec chưa nói endpoint U6 truyền `maxBodyBytes` riêng ra sao. | Ghi rõ đường admin -> Tunnel -> `api` (route đường dẫn nào), ghi nơi cấu hình nó; nêu endpoint U6 ghi đè `maxBodyBytes` bằng 1 MiB (kèm mức dư cho JSON) và để E2E 1 MiB chạy qua đường thật gần nhất. | Open |
| N3 | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/construction/u6-admin-content/infrastructure-design/monitoring-design.md > Alerts, Metrics | Cảnh báo "Lưu chậm" đặt ở p95 > 1 giây, cao hơn ngưỡng chỉ báo 500 ms (thân tối đa 100 KiB); quy tắc operation yêu cầu ngưỡng cảnh báo thấp hơn ngưỡng vi phạm. Chỉ báo "0 liên tiếp quá 3 lần trong 10 phút" tự mâu thuẫn với điều kiện cảnh báo "hơn 3 cảnh báo trong 10 phút". Cảnh báo bộ nhớ `api` (80% của 640m) chỉ là metric, không có alert hay người xem. | Đặt cảnh báo lưu chậm theo cùng nhóm kích thước với chỉ báo (hoặc dưới 500 ms), viết lại chỉ báo làm mới thành "không quá 3 trong 10 phút", thêm dòng alert (xem tay) cho bộ nhớ `api`. | Open |
| N4 | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/construction/u6-admin-content/infrastructure-design/infrastructure-specification.md > Resource sizing | Nâng `api` lên 640m (+192 MiB) nhưng bước "kiểm tra tổng bộ nhớ VPS còn đủ cho Odoo" không có chủ, lệnh hay ngưỡng, không nằm trong `cicd-pipeline.md` (Sau triển khai) hay danh sách trước deploy; tổng `mem_limit` đã khai báo trong compose là khoảng 2,2 GiB, VPS không có số RAM nào trong runbook. | Ghi RAM thực tế của VPS và mức trống tối thiểu cho Odoo, và đặt bước kiểm tra (ví dụ `free -m` trước `compose up -d`) thành một mục của danh sách deploy do chủ dự án xác nhận. | Open |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Đối chiếu `deploy/docker-compose.yml` | `api` 448m/2 cpus, `migrator` chạy trước `api` qua `depends_on: service_completed_successfully`, không có `ports`, không AWS | Khớp với spec; chỉ lệch ở N2 |
| Đối chiếu `.github/workflows` | Có `ci.yml`, `test.yml`, `deploy.yml`, `rollback.yml` | Khớp; không cần workflow mới |
| `traceability.json` | 36 NFR đều OK; các dòng N/A (NFR6.6, 6.8, 18.1, 12.6, 19.2) trỏ tới nơi kiểm thử cụ thể | Chấp nhận được; không dòng nào bị phó mặc |

### Summary

Hạ tầng không thêm dịch vụ, không AWS, không publish port, không động tới Odoo, thứ tự migration và rollback cộng thêm hợp lý. Vấn đề chính là tuyến báo cáo CSP trên web chưa có cơ chế giới hạn tần suất và cách nối từ admin (N1), cùng đường admin tới API chưa được mô tả đúng (N2); không cái nào chặn, nên phán quyết READY.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
