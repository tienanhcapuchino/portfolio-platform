# Scalability Requirements – u2-content-api

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` và [Q1]–[Q2] trong `nfr-requirements-questions.md`. Tải thiết kế của U1 (NFR9.3–NFR9.6) vẫn áp dụng.

## Tải và dung lượng

| ID | Yêu cầu | Cách đo |
|---|---|---|
| NFR9.10 | API đọc đạt NFR1.6 với tới 50 dự án và 200 bài viết, mọi mục đã xuất bản, đủ hai ngôn ngữ [Q2] | Bộ dữ liệu quy mô sinh riêng cho phép đo, thân bài khoảng 10.000 ký tự mỗi ngôn ngữ |
| NFR9.11 | U2 chưa phân trang; ở quy mô NFR9.10 phản hồi danh sách lớn nhất không quá 1 MB trước khi nén | Đo kích thước phản hồi với bộ dữ liệu quy mô |
| NFR9.12 | API đọc dùng chung trần kết nối database của U1 (NFR9.5) và giới hạn RAM đã khai cho api; U2 không thêm service | `docker stats` sau phép đo; kiểm cấu hình |
| NFR9.13 | Bộ đếm của giới hạn tần suất mới (NFR6.20) được loại bỏ khi hết cửa sổ, theo khung của U1 (NFR9.6) | Test dọn bộ đếm |

## Tăng trưởng về sau

Vượt quy mô NFR9.10 thì cần phân trang; phân trang danh sách bài do U7 quyết định (`functional-spec.md`).

## Assumptions & Open Questions

### Assumptions

- Phép đo dùng thêm tối đa 50 mục kinh nghiệm và 200 kỹ năng cho phản hồi profile. [assumption]
- Độ dài thân bài của bộ dữ liệu quy mô và trần 1 MB (NFR9.11) là đề xuất của bước này. [assumption]

### Open questions

None.
