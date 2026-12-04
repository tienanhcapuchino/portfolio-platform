# Câu hỏi NFR Requirements – u1-skeleton

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` và `docs/technical-environment.md`. Chỉ hỏi những mục tiêu định lượng các tài liệu này chưa chốt.

## Q1. [Developer] Ngân sách RAM cho cả stack portfolio trên VPS

VPS 4 vCPU / 8 GB dùng chung với Odoo (NFR9) nhưng chưa có con số cho portfolio.

A. Tối đa 1,5 GB cho toàn bộ container portfolio
B. Tối đa 2,5 GB cho toàn bộ container portfolio
C. Chưa đặt số ở đây; Infrastructure Design đo VPS rồi chốt
X. Other (please specify)

[Answer]: B

## Q2. [Product] Mục tiêu độ trễ của API

Đã có Lighthouse ≥ 95 (NFR1) và độ trễ xuất bản ≤ 10 giây (NFR2), chưa có mục tiêu cho từng request API.

A. p95 ≤ 300 ms đo tại máy chủ cho request đọc, ở tải dự kiến
B. p95 ≤ 800 ms đo tại máy chủ cho request đọc, ở tải dự kiến
C. Không đặt số cho API; chỉ dựa vào Lighthouse
X. Other (please specify)

[Answer]: A

## Q3. [Developer] Tải dự kiến để thiết kế và kiểm thử

A. Thấp: dưới 1.000 lượt xem trang mỗi ngày, đỉnh khoảng 10 request mỗi giây
B. Dự phòng cao hơn: khoảng 10.000 lượt xem trang mỗi ngày, đỉnh khoảng 50 request mỗi giây
X. Other (please specify)

[Answer]: B

## Q4. [Developer] Thời gian giữ log trong Seq

Log không chứa IP thô hay dữ liệu form (BR3.2).

A. 7 ngày
B. 30 ngày
C. 90 ngày
X. Other (please specify)

[Answer]: A

## Q5. [Developer] Xác thực của Seq trên máy dev và E2E

Smoke test đọc log qua API của Seq trong mạng Compose (BR7.5).

A. Máy dev và E2E tắt xác thực Seq (không port nào được publish); production bật xác thực, sau Cloudflare Access
B. Bật xác thực ở mọi môi trường; script khởi tạo tạo khóa đọc và ghi vào `.env`
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- RAM: toàn bộ container portfolio dùng tối đa 2,5 GB trên VPS dùng chung.
- Độ trễ API: p95 ≤ 300 ms tại máy chủ cho request đọc, ở tải dự kiến.
- Tải dự kiến: khoảng 10.000 lượt xem trang mỗi ngày, đỉnh khoảng 50 request mỗi giây.
- Log: giữ 7 ngày trong Seq.
- Seq: máy dev và E2E tắt xác thực (không port nào được publish); production bật xác thực, sau Cloudflare Access.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
