# Tech Stack Decisions – u1-skeleton

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md`, `docs/technical-environment.md` và [Q1]–[Q5] trong `nfr-requirements-questions.md`. Stack đã chốt trước; bảng này ghi phần U1 dùng và lý do.

## Quyết định

| ID | Lựa chọn | Lý do | Phương án không chọn |
|---|---|---|---|
| NFR12.3 | Backend .NET 10 Minimal API, Clean Architecture rút gọn (Api, Application, Domain, Infrastructure) | Stack đã chốt | Controller MVC, kiến trúc một project: lệch stack đã chốt |
| NFR12.4 | EF Core 10 + Npgsql, migration bundle chạy bằng migrator | Đáp ứng BR5.2, BR5.3 | api tự migrate khi khởi động: khó rollback |
| NFR9.8 | PostgreSQL 17: host VPS ở production, PostgreSQL cài trên Windows ở máy dev, PostgreSQL của runner ở E2E; Testcontainers cho test tích hợp | ADR-002 và quyết định ở Functional Design | Container postgres riêng trong stack cục bộ: chủ site không chọn |
| NFR10.7 | Serilog ra console và Seq | Stack đã chốt | OpenTelemetry + Grafana: ngoài phạm vi |
| NFR1.5 | web: Next.js fork `dillionverma/portfolio`, output standalone, Tailwind, shadcn/ui | Stack đã chốt, phục vụ Lighthouse | – |
| NFR12.5 | admin ở U1: Vite + React trang giữ chỗ, phục vụ bằng nginx-unprivileged cổng 8080 trong mạng Compose, cấu hình lúc chạy | U4 fork `satnaing/shadcn-admin` | Fork đầy đủ ngay ở U1: ngoài phạm vi Unit |
| NFR12.6 | OpenAPI sinh lúc build, client TypeScript sinh từ đó trong một gói dùng chung; pnpm workspace | BR7.4 | Viết client tay: lệch hợp đồng |
| NFR5.1 | xUnit + Testcontainers; Vitest + RTL + MSW; Playwright + `@axe-core/playwright`; Lighthouse CI | Team practices | – |
| NFR5.2 | Line coverage ≥ 80% tính riêng cho backend, web và admin; `verify.ps1` đo và thất bại khi thiếu, và phải xanh trước mỗi lần đề nghị duyệt (BR7.1, BR7.2) | NFR5 | Một con số gộp: che phần thiếu test |
| NFR5.3 | `ci.yml` xanh là điều kiện merge vào `main` (BR7.3) | NFR5 | Chỉ kiểm tra trên máy dev |
| NFR8.1 | Gói design token dùng chung, test tương phản cho mọi cặp màu ở sáng và tối (BR9.2) | NFR8 | Đo tay: không chặn được hồi quy |
| NFR8.2 | Trang chủ U1 (sáng và tối) và trang giữ chỗ của admin không có vi phạm axe mức serious hoặc critical, đo bằng Playwright với `@axe-core/playwright` | NFR8 | Chỉ test tương phản: bỏ sót nhãn, vai trò, thứ tự focus |
| NFR8.3 | Lighthouse Accessibility ≥ 95 cho trang chủ U1, đo cùng NFR1.1 | NFR8 | – |
| NFR10.8 | Giới hạn tần suất bằng Rate Limiting của ASP.NET Core; tài liệu API xem bằng Scalar, tắt ở production (NFR6.11) | Stack đã chốt | Thư viện ngoài |
| NFR12.8 | Docker Compose, GitHub Actions và GHCR | Stack đã chốt | – |
| NFR11.1 | Chỉ dùng thành phần tự host hoặc miễn phí; không AWS | NFR11, ràng buộc dự án | Dịch vụ trả phí |
| NFR12.7 | Script dùng chung bằng PowerShell 7; `.sh` và Dockerfile dùng LF | Máy dev Windows, runner Ubuntu | Script bash: không chạy thẳng trên máy dev |

## Chưa chốt

| Mục | Chốt ở |
|---|---|
| Công cụ quét secret, công cụ đo coverage UI, công cụ sinh client | Code Generation |
| Phiên bản Node, pnpm, image nền cụ thể | Code Generation (dùng bản LTS hoặc bản ổn định tại thời điểm đó, pin trong repo) |
| `cloudflared` trên host hay container | Infrastructure Design |

## Assumptions & Open Questions

### Assumptions

- Bảng này không đổi lựa chọn nào của `docs/technical-environment.md`. [assumption]

### Open questions

- Các mục ở bảng "Chưa chốt".
