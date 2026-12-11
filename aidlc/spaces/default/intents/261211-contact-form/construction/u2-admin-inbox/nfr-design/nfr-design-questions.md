# NFR Design – Câu hỏi (u2-admin-inbox)

Căn cứ: `nfr-requirements/` và `functional-spec.md` của u2, `contract-summary.md` C3, mã hiện có. Chỉ có một quyết định chạm tới hợp đồng đã chốt.

## Q1. [Nhà phát triển] Chỉ mục cho số tin chưa đọc

Hợp đồng đã chốt nói Unit này không đổi cấu trúc bảng tin. Bảng hiện chỉ có chỉ mục theo thời điểm nhận, nên đếm tin chưa đọc phải quét cả bảng.

- A. Cho Unit này thêm một chỉ mục nhỏ chỉ gồm các tin chưa đọc (migration chỉ cộng thêm, bản cũ vẫn chạy)
- B. Không đổi gì; chấp nhận quét bảng (10 000 dòng vẫn nhanh) và sửa yêu cầu về chỉ mục
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Unit này thêm một chỉ mục cho các tin chưa đọc bằng migration chỉ cộng thêm.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
