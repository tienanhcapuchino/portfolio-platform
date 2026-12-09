# Accessibility Checklist – đăng nhập admin và khung admin (U4)

Đầu vào: `mockups.md`, `interaction-spec.md`, `design-system-mapping.md`, `stories.md`, `requirements.md` (NFR7), `wireframes.md`, `team-practices.md`.

Mức cam kết: không có lỗi a11y nghiêm trọng theo axe (`@axe-core/playwright`) và Lighthouse Accessibility ≥ 95 cho trang đăng nhập (NFR7; team-practices). Tuân thủ WCAG chính thức để sau. Mỗi mục có cách kiểm.

| # | Hạng mục | Áp dụng cho | Cách kiểm |
|---|---|---|---|
| A1 | Mỗi màn có đúng một `h1` và thứ tự heading hợp lệ (E1: h2 cho từng bước) | L1–L3, E1, H1 | axe + Lighthouse |
| A2 | Landmark `header`, `main`; khung admin có thêm `nav` | tất cả | axe, test RTL |
| A3 | Mọi ô nhập có nhãn hiển thị, không chỉ placeholder; `autocomplete` đúng (`username`, `current-password`, `one-time-code`) | L1, L2, E1 | test RTL, axe |
| A4 | Lỗi ô là chữ dưới ô, `aria-invalid` và `aria-describedby`; lỗi chung là `role="alert"` | L1, L2, E1 | test RTL |
| A5 | Thông báo, toast, xác nhận sao chép là `role="status"`, không cướp focus | L1, E1, H1 | test RTL |
| A6 | Khi Alert lỗi hoặc khóa hiện, focus chuyển vào Alert; khi đổi bước/chế độ, focus vào ô đầu của nội dung mới | L1–L3, E1 | E2E Playwright |
| A7 | Toàn bộ thao tác dùng được bằng bàn phím; thứ tự Tab theo thứ tự trực quan; không bẫy focus | tất cả | E2E Playwright |
| A8 | Vòng focus nhìn thấy, tương phản ≥ 3:1 trên cả nền sáng và tối | tất cả | kiểm tương phản token |
| A9 | Chữ thường ≥ 4.5:1, chữ lớn và thành phần giao diện ≥ 3:1, cả sáng và tối | tất cả | kiểm tương phản token, axe |
| A10 | Không dùng màu làm tín hiệu duy nhất: Alert có biểu tượng và chữ; chỉ báo bước đọc được bằng chữ | L1–L3, E1 | rà soát thủ công |
| A11 | Vùng chạm ≥ 44 px cho nút, liên kết, ô chọn | tất cả | test RTL (kích thước), rà soát |
| A12 | QR có văn bản thay thế; khóa nhập tay là phương án không cần quét | E1 | test RTL |
| A13 | Mục sidebar mờ: `aria-disabled="true"`, có chữ "Sắp có", không vào thứ tự Tab; mục Đăng xuất bấm được | H1 | test RTL |
| A14 | Liên kết "Bỏ qua tới nội dung" là mục Tab đầu tiên của khung admin | H1 | test RTL |
| A15 | `lang` của `html` đổi theo `[VI|EN]`; nút ngôn ngữ và sáng/tối có `aria-pressed` và nhãn nêu chế độ sẽ đổi tới | L1, H1 | test RTL |
| A16 | Chuyển động ≤ 150 ms và về 0 khi `prefers-reduced-motion`; toast dừng đếm khi hover/focus | tất cả | test RTL, rà soát |
| A17 | Hiển thị đúng đủ dấu tiếng Việt ở mọi cỡ chữ; zoom tới 200% không mất nội dung hay thao tác | tất cả | rà soát thủ công |
| A19 | Khung admin ở 1024 px không cuộn ngang và không mất thao tác (AC5.1.6) | H1 | E2E Playwright (viewport 1024 px) |
| A20 | Lighthouse Accessibility ≥ 95 cho trang đăng nhập | L1 | Lighthouse CI trong `test.yml` |
| A18 | Không cuộn ngang ở 360 px cho L1–L3, E1 | L1–L3, E1 | E2E Playwright (viewport 360 px) |

## Assumptions & Open Questions

### Assumptions

- Chỉ kiểm bằng axe, Lighthouse và test tự động ở U4; không có thử nghiệm với trình đọc màn hình thật. [assumption]

### Open questions

- Có thêm một lượt kiểm thủ công với trình đọc màn hình trước khi ra mắt hay không: để Build and Test quyết.

## Sources

- `inception/refined-mockups/mockups.md`
- `inception/refined-mockups/interaction-spec.md`
- `inception/refined-mockups/design-system-mapping.md`
- `inception/user-stories/stories.md`
- `inception/requirements-analysis/requirements.md`
- `ideation/rough-mockups/wireframes.md`
- `inception/practices-discovery/team-practices.md`
