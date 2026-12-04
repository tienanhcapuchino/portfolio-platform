# Câu hỏi Functional Design – u1-skeleton

Đầu vào: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md` và `bolt-plan.md`. Chỉ hỏi những chỗ các tài liệu này còn để hở.

## Q1. [Developer] Mở stack cục bộ khi Docker Compose không publish port

Checkpoint của U1 cần mở được trang chủ và gọi `/health` thấy 200 trên máy Windows, trong khi quy tắc dự án là không publish port trong Docker Compose.

A. Thêm file `docker-compose.local.yml` chỉ dùng trên máy dev, bind cổng vào `127.0.0.1`; file compose dùng để deploy không có `ports` (ngoại lệ cục bộ cho quy tắc trên)
B. Không có `ports` ở bất kỳ file nào; kiểm chứng bằng container smoke chạy trong mạng Compose, còn xem giao diện bằng `pnpm dev` ngoài Docker
X. Other (please specify)

[Answer]: B

## Q2. [Developer] PostgreSQL dùng cho stack cục bộ

Production dùng PostgreSQL 17 của host VPS (ADR-002); stack trên máy dev và E2E cũng cần một database.

A. Container `postgres:17` chỉ khai báo trong file compose cục bộ và E2E; production vẫn dùng PostgreSQL của host
B. Dùng PostgreSQL 17 cài trực tiếp trên Windows, container nối qua `host.docker.internal`
X. Other (please specify)

[Answer]: B

## Q3. [Developer] Khung song ngữ của web ở U1

Tiếng Anh ở `/` và tiếng Việt ở `/vi` (FR1.1); các trang public đầy đủ thuộc U3.

A. Dựng sẵn khung `/` và `/vi` ngay ở U1 với vài chuỗi mẫu, U3 chỉ thêm trang
B. U1 chỉ có `/` của template; U3 thêm song ngữ
X. Other (please specify)

[Answer]: B

## Q4. [Product] Trang chủ của U1 cho thấy web nối được với API thế nào

Bolt 1 cần chứng minh web gọi được API.

A. Trang chủ hiện một dòng trạng thái nhỏ (API hoạt động hoặc không phản hồi), lấy ở phía máy chủ; U3 sẽ thay phần này
B. Trang chủ giữ nguyên như template; việc nối API chỉ kiểm chứng qua endpoint health của web
X. Other (please specify)

[Answer]: A

## Q5. [Thiết kế] Màu và font của gói design token dùng chung

U1 tạo gói token; giá trị màu và họ chữ cụ thể còn mở (OQ-DS1), mọi cặp màu phải đạt tương phản ở cả sáng và tối.

A. Lấy bảng màu trung tính và font của template, đo tương phản và chỉnh nếu không đạt
B. Giữ nền trung tính và font của template, thêm một màu nhấn xanh dương
X. Other (please specify)

[Answer]: B

## Q6. [Developer] Database cho E2E trên GitHub Actions

Q2 chọn PostgreSQL cài trên Windows, nhưng E2E trong `test.yml` chạy trên runner Ubuntu, nơi không có database đó.

A. Container `postgres:17` chỉ khai báo trong `docker-compose.e2e.yml`; máy dev vẫn dùng PostgreSQL trên Windows
B. Bật PostgreSQL cài sẵn trên runner Ubuntu, container nối qua `host-gateway`, giống cách production nối tới host
X. Other (please specify)

[Answer]: B

## Consolidated Summary Confirmation

- Mở stack cục bộ: không publish port ở bất kỳ file compose nào; kiểm chứng bằng container smoke trong mạng Compose (`/health` trả 200, trang chủ trả nội dung); xem giao diện khi phát triển bằng `pnpm dev` (API chạy ngoài Docker nếu cần thấy trạng thái hoạt động).
- Database máy dev: PostgreSQL 17 cài trên Windows, container nối qua `host.docker.internal`, database và user riêng.
- Database E2E: PostgreSQL cài sẵn trên runner Ubuntu, container nối qua `host-gateway`.
- Song ngữ: U1 chỉ có `/` (tiếng Anh) của template; khung `/vi` làm ở U3, nên FR1.1 chưa được đáp ứng sau U1.
- Trang chủ: có một dòng trạng thái nhỏ cho biết API hoạt động hay không phản hồi, lấy ở phía máy chủ; U3 sẽ thay phần này.
- Design token: giữ nền trung tính và font của template, thêm một màu nhấn xanh dương; mọi cặp màu đạt tương phản ở cả sáng và tối.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
