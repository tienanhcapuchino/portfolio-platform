# Tiến độ phiên chạy đêm (23/12/2026)

NHÁNH LÀM VIỆC: `feat/u15-public-site-v2` (không tạo nhánh mới, không đổi nhánh, không `git add .claude/settings.json`).

| # | Màn | Trạng thái | Lỗi parity còn lại |
|---|-----|-----------|--------------------|
| 1 | home | đạt (34/34 ở lần chạy cuối trước phiên đêm) | 0 (ngoại lệ Theme colour đã duyệt) |
| 2 | projects | đạt (24/24) | 0 |
| 3-9 | 7 trang dự án | chưa làm | |
| 10 | cv | đạt (24/24) | 0 |
| 11 | contact | đạt (24/24) | 0 |
| 12 | privacy | đạt (24/24) | 0 |
| 13 | 404 (notfound) | đạt trước đó (ngoại lệ đã duyệt) | |
| + | command palette Ctrl K | đã dựng, chưa có spec e2e/parity riêng | |

## Nhật ký
- 23/12 đêm: home, projects, privacy, contact, cv đạt parity. Một tờ CSS sinh từ prototype cho mọi trang (`site-v7.css`). Seeder viết lại trang privacy theo prototype. Reviewer lượt 1 (projects/privacy/contact): sửa bỏ `maxLength` ở textarea, `aria-describedby` cố định, whitelist `kind` của hình; còn lại ghi vào "Cần xem": test vitest cũ import ProjectCard/TagFilter đã xóa và test form liên hệ mong autofocus (sẽ sửa ở bước test), `headingOffset=0` ở Privacy (body trong DB phải dùng `##`), lọc Projects không còn `?tag=` trên URL (prototype lọc bằng nút, không đổi URL).
