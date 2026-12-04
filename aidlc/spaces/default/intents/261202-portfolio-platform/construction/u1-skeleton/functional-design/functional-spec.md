# Functional Specification – u1-skeleton (walking skeleton)

Đầu vào: `unit-of-work.md`, `unit-of-work-story-map.md`, `requirements.md`, `components.md`, `contract-summary.md`, `stories.md` và câu trả lời trong `functional-design-questions.md` ([Q1]–[Q6]). Dữ liệu ở `entities.md`, luật ở `rules.md`; tài liệu này là nguồn sự thật cho luồng và trạng thái.

## Phạm vi và story

U1 cài đặt nền cho US4.5 (chạy chung VPS), US4.8 (log, health, lỗi), US4.9 (cổng chất lượng), US4.10 (bảo mật nền), và phần nền của US1.4 (token, bố cục) và US1.10 (khung giới hạn tần suất). U1 không sở hữu component nghiệp vụ.

| Thành phần | U1 giao gì |
|---|---|
| web | Trang chủ tiếng Anh ở `/` từ template, dòng trạng thái API, `/api/health`; chưa có `/vi` [Q3] |
| admin | Trang giữ chỗ và `/healthz`, cấu hình lúc chạy; khung admin thật thuộc U4 |
| api | `/health`, `/health/ready`, lỗi chuẩn, log có cấu trúc, khung giới hạn tần suất, OpenAPI, `IRevalidationNotifier` no-op |
| migrator | Migration nền rỗng |
| gói design token | Token dùng chung cho web và admin |
| gói client API | Tài liệu OpenAPI và client TypeScript sinh ra, đã commit, web và admin dùng chung |
| repo | `verify.ps1`, smoke test, `ci.yml`, Dependabot, khung test backend, UI, E2E |

## Luồng 1 – Khởi động stack cục bộ và smoke test

1. Chủ dự án chuẩn bị một lần trên Windows: PostgreSQL 17, database và user riêng cho portfolio, cho phép kết nối từ container (BR5.1, BR5.4).
2. Tạo `.env` cục bộ từ file mẫu (BR6.2).
3. Khởi động Compose: seq, rồi migrator chạy một lần.
4. Nếu migrator thoát khác 0, dừng; api không khởi động (BR5.2).
5. api khởi động, kiểm tra cấu hình (BR4.3, BR5.4); web và admin khởi động. Không service nào publish port (BR6.1).
6. Container smoke trong mạng Compose chờ readiness rồi kiểm tra theo BR7.5.
7. Kết quả: đạt thì thoát 0; không đạt thì thoát khác 0 và nêu bước hỏng.

Trình duyệt trên máy Windows không mở được stack Compose, kể cả giao diện Seq. Khi phát triển giao diện, chủ dự án chạy web bằng `pnpm dev` và, nếu muốn thấy "operational", chạy api bằng `dotnet run` ngoài Docker với cùng database [Q1].

## Luồng 2 – Xử lý một request tới API

1. Gán traceId cho request.
2. Xác định địa chỉ client (BR4.2).
3. Nếu endpoint có chính sách giới hạn và đã hết lượt, trả 429 (BR4.1, BR2.3) và sang bước 6.
4. Chạy xử lý; route không khớp trả 404 (BR2.3).
5. Lỗi hợp lệ trả 422; lỗi do khung sinh ra dùng bảng ánh xạ trong `rules.md`; ngoại lệ trả 500 `internal_error` (BR2.1, BR2.2).
6. Ghi log có cấu trúc, gửi Seq và console (BR3.1–BR3.3); thêm header bảo mật (BR10.1).

## Luồng 3 – Kiểm tra readiness

1. Nhận GET `/health/ready`.
2. Thử kết nối database bằng user portfolio; thất bại thì 503.
3. So migration bản build biết với migration đã áp; còn thiếu thì 503 (BR1.2).
4. Ngược lại trả 200.

## Luồng 4 – Trang chủ và dòng trạng thái

1. Người xem yêu cầu `/`.
2. web gọi `/health/ready` ở phía máy chủ, có thời gian chờ ngắn.
3. Dựng trang template kèm "operational" hoặc "unavailable" (BR8.1, BR8.2).
4. Trả 200 trong cả hai trường hợp.

## Luồng 5 – Kiểm tra chất lượng

1. `verify.ps1`: kiểm tra không có `ports`, quét secret trên working tree, build `-warnaserror`, kiểm tra hợp đồng (sinh OpenAPI từ bản build, sinh lại client TypeScript, so với bản đã commit), test backend, lint, typecheck, test UI, đo coverage; dừng ở lỗi đầu tiên (BR6.1, BR6.2, BR7.1, BR7.2, BR7.4).
2. PR vào `main`: `ci.yml` chạy kiểm tra `ports`, quét secret trên lịch sử commit của PR, build, kiểm tra hợp đồng, lint, định dạng, typecheck (BR7.3).

## Trạng thái

### Bộ đếm giới hạn tần suất

| Từ | Sự kiện | Điều kiện | Sang |
|---|---|---|---|
| còn lượt | request | used + 1 nhỏ hơn permitLimit | còn lượt |
| còn lượt | request | used + 1 bằng permitLimit | hết lượt |
| hết lượt | request | cửa sổ chưa hết | hết lượt (429) |
| hết lượt hoặc còn lượt | hết cửa sổ | – | còn lượt, used = 0 |

### Sẵn sàng của API

| Từ | Sự kiện | Sang |
|---|---|---|
| đang khởi động | cấu hình sai | dừng |
| đang khởi động | tiến trình phục vụ được | sống, chưa sẵn sàng hoặc sẵn sàng theo luồng 3 |
| sẵn sàng | mất database hoặc thiếu migration | sống, chưa sẵn sàng |
| sống, chưa sẵn sàng | các check đạt lại | sẵn sàng |

## Kịch bản lỗi

| Tình huống | Hành vi |
|---|---|
| PostgreSQL trên máy tắt | migrator thất bại, stack không lên; thông báo nêu bước database |
| Database mất khi đang chạy | `/health` 200, `/health/ready` 503, trang chủ "unavailable" |
| Seq tắt | Request bình thường, log ra console; smoke test báo lỗi ở bước tìm log |
| API tắt | Trang chủ vẫn 200 với "unavailable" |
| Rollback về image cũ trên schema mới | readiness vẫn đạt (BR1.2, BR5.3) |

## E2E trên runner

E2E chạy trên image sẽ deploy trong `docker-compose.e2e.yml`, không publish port; trình duyệt kiểm thử chạy trong mạng Compose; database là PostgreSQL của runner Ubuntu [Q6]. Production dùng PostgreSQL 17, nên runner phải chạy đúng bản 17: nếu bản cài sẵn khác, workflow cài PostgreSQL 17 lên runner trước khi chạy. U1 cung cấp file compose và khung Playwright; `test.yml` đầy đủ thuộc CI Pipeline. Test tích hợp backend vẫn dùng Testcontainers riêng (ADR-002).

## Sơ đồ thực thể (dẫn xuất từ entities.md)

```mermaid
erDiagram
    ProblemDetails ||--o{ FieldError : contains
    ProblemDetails ||--|{ LogEvent : "traceId"
    RateLimitPolicy ||--o{ RateLimitCounter : tracks
    HealthReport }o--o{ SchemaMigration : checks
    RevalidationRequest {
        string tags
        string paths
    }
    DesignToken {
        string group
        string name
    }
```

<!-- Text fallback: ProblemDetails chứa nhiều FieldError và liên kết với LogEvent qua traceId. RateLimitPolicy có nhiều RateLimitCounter. HealthReport (readiness) kiểm tra SchemaMigration. RevalidationRequest và DesignToken đứng riêng. -->

## Tóm tắt luật (dẫn xuất từ rules.md)

Sức khỏe BR1.1–BR1.3; lỗi chuẩn BR2.1–BR2.3; log BR3.1–BR3.3; giới hạn tần suất BR4.1–BR4.3; database BR5.1–BR5.4; repo và Compose BR6.1–BR6.3; chất lượng BR7.1–BR7.5; trang chủ BR8.1–BR8.2; token và bố cục BR9.1–BR9.3; header BR10.1; làm mới cache BR11.1.

## Assumptions & Open Questions

### Assumptions

- admin ở U1 chỉ là trang giữ chỗ; việc fork template admin làm ở U4. [assumption]
- Dòng trạng thái dựa trên readiness (gồm database), không chỉ liveness. [assumption]
- Smoke test kiểm cả log trong Seq qua mạng Compose. [assumption]
- Hai header bảo mật ở BR10.1 là mức tối thiểu trước khi NFR Design chốt danh sách. [assumption]

### Open questions

- Q3 chọn để U3 làm song ngữ, nên yêu cầu "song ngữ từ bolt đầu" (FR1.1) chưa được đáp ứng sau U1; U3 đáp ứng.
- Lệnh kiểm chứng của checkpoint skeleton cần bao cả bước Compose và smoke (OQ1 của `requirements.md`); chốt khi chọn lệnh kiểm chứng ở Code Generation.
- PostgreSQL 17 trên máy Windows và cấu hình cho phép container kết nối là điều kiện trước Code Generation; chưa kiểm tra máy.
- Phiên bản PostgreSQL cài sẵn trên runner và cách cấu hình cho `host-gateway` cần kiểm chứng ở CI Pipeline.
- Công cụ đo coverage UI (OQ2), công cụ quét secret và công cụ sinh client chốt ở Code Generation; ngưỡng giới hạn tần suất và danh sách header chốt ở NFR.
- Danh sách proxy tin cậy của production và cấu hình xác thực của PostgreSQL trên host chốt ở Infrastructure Design.
- Hostname công khai tới `/health/ready` cho smoke khi deploy chốt ở Infrastructure Design.
