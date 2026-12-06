# Hướng dẫn kiểm thử đơn vị – u3-public-site

## Hợp đồng kiểm thử

Phương pháp test-after theo `team.md`: với mỗi tầng (Domain/Application/API của backend, logic và component của web) cài đặt tầng rồi viết và chạy test của chính tầng đó trước khi sang tầng kế. Chiến lược Standard (5–8 test mỗi thành phần cộng test tích hợp cho các ranh giới chính). Sàn 80% line coverage cho backend và cho web, không hạ.

## Công cụ và cách chạy từng phần của Unit

Test runner đã có sẵn từ U1 và U2 (xUnit, Testcontainers, Vitest + Testing Library + MSW, Playwright), nên không cần dựng mới; Bước 1 của kế hoạch chỉ thêm thư viện `QuestPDF`, `react-markdown`, `remark-gfm` và thư mục test U3.

Ba lệnh dưới chạy riêng test của Unit này, từ thư mục gốc của repo:

```powershell
dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --filter "FullyQualifiedName~Portfolio.UnitTests.PublicSite"
```

```powershell
dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "FullyQualifiedName~Portfolio.IntegrationTests.PublicSite"
```

```powershell
pnpm --filter web exec vitest run src/__tests__/u3
```

```powershell
pwsh -NoProfile -File scripts/tests/u3-public-site.tests.ps1
```

Mọi test mới của U3 nằm trong namespace `...PublicSite` (backend), thư mục `apps/web/src/__tests__/u3/` (web) và `scripts/tests/u3-public-site.tests.ps1` (script), để bốn lệnh trên bao đủ. Lệnh integration cần Docker đang chạy (Testcontainers).

## Phạm vi (chiến lược Standard)

| Thành phần | Số test dự kiến | Nội dung chính |
|---|---|---|
| Quy tắc CV và dấu nhận dạng (Application) | 10 | PS14 mọi nhánh, dấu đổi khi sửa/xóa/đổi thứ tự, chuẩn hóa `utm_campaign` (PS34) |
| Đọc dữ liệu CV (Infrastructure) | 5 | truy vấn thật trên PostgreSQL, chỉ cột cần, lọc theo ngôn ngữ |
| Sinh PDF | 8 | PDF hợp lệ có chữ tiếng Việt, single-flight, hai mục cache, đổi dữ liệu thì sinh lại, lỗi/treo không cache, hạn 10 giây |
| API CV | 16 | `cv.pdf` 200/404/422/429/500, header, sự kiện chỉ khi GET 200, hai IP độc lập, `availability` không sinh PDF |
| Thông báo làm mới (API) | 10 | chữ ký có dấu thời gian, thử lại 200/500 ms, lỗi không làm hỏng lưu, ánh xạ thẻ PS37, khởi động thiếu khóa |
| Nền tảng web (`proxy`, `apiFetch`, logger, i18n) | 24 | header theo trang, rewrite/308 và đường dẫn loại, chặn `/internal/*`, ngắt mạch, last-good, thử lại, logger không lộ dữ liệu, tập khóa `en`/`vi` khớp |
| `/internal/revalidate` | 10 | chữ ký sai/thiếu/quá hạn, thân lớn, đổi `X-Timestamp`, thẻ lạ, `paths` bị bỏ qua, dữ liệu mới sau làm mới |
| Thành phần dùng chung | 24 | menu và focus, sáng/tối, ngôn ngữ, Markdown XSS (dữ liệu tấn công thông dụng, MDX), `LanguageNotice`, `ErrorPage` |
| Trang | 40 | từng trang hai ngôn ngữ, P9, API lỗi/chậm/trống, Profile thiếu, CV không sinh được, lọc tag, nút CV các trạng thái, sitemap, robots, Umami có điều kiện |
| Script | 8 | `check-bundle-size`, luật Compose mới, tham số `measure-web` |
| E2E và trợ năng (ngoài bốn lệnh trên) | 14 | xem phần dưới |

## Độ phủ

Sàn 80% line coverage cho toàn bộ backend và toàn bộ web (không hạ). Build and Test đo trên bộ test đầy đủ của dự án; bốn lệnh trên không chấm sàn này.

## Giả lập và dữ liệu test

- Thời gian: `TimeProvider` giả cho backend; đồng hồ giả của Vitest cho thời gian chờ và ngắt mạch của web.
- Web gọi API: MSW dựng các phản hồi (thành công, lỗi 5xx, chậm, thiếu ngôn ngữ, Profile thiếu, danh sách rỗng, CV không sinh được); không gọi mạng thật.
- Database: PostgreSQL thật trong container cho test tích hợp; mỗi nhóm test dùng database riêng, dữ liệu dựng trong từng test, không dùng dữ liệu máy dev, không chứa secret.
- Bộ sinh PDF: test dùng QuestPDF thật với phông trong repo; riêng test lỗi/treo dùng bản giả của dịch vụ sinh.
- Proxy tin cậy (`cv-download`): giả địa chỉ kết nối và header `CF-Connecting-IP` bằng `ApiFactory` như U2.
- Giá trị `REVALIDATE_SECRET` trong test là hằng số thử, không phải bí mật thật.

## Ngoài bốn lệnh trên

`pwsh -File scripts/verify.ps1` phải xanh trước khi đề nghị duyệt. Các kiểm tra sau cần Docker và `deploy/.env` của máy dev, chạy ở checkpoint Unit và trước khi merge:

- `pwsh -File scripts/e2e.ps1`: Playwright trên stack E2E (trang U3 hai ngôn ngữ × hai chế độ, tải CV gồm 429 và tắt JavaScript, menu bàn phím, `/internal/revalidate` qua host công khai giả lập trả 404, không vi phạm CSP) và `@axe-core/playwright`;
- `pwsh -File scripts/lighthouse.ps1`: năm trang, ba lần, trung vị, bốn hạng mục ≥ 95;
- `pwsh -File scripts/measure-web.ps1`: 50 rps, p95 ≤ 200 ms, kèm `docker stats` (web ≤ 380 MB, api đỉnh thêm ≤ 64 MB, không khởi động lại).
