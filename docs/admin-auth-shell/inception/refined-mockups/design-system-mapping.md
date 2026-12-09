# Design System Mapping – đăng nhập admin và khung admin (U4)

Đầu vào: `mockups.md`, `interaction-spec.md`, `stories.md`, `requirements.md`, `wireframes.md`, `team-practices.md`, [Q1]–[Q3], và hệ thiết kế đã chốt ở `docs/inception/refined-mockups/design-system-mapping.md` (lần làm trước).

## Quyết định

- **Dùng lại hệ đã chốt** [Q1]: shadcn/ui + Tailwind CSS trong `apps/admin`, token từ gói `@portfolio/design-tokens` (tiền tố `--pf-*`, ví dụ `--pf-background`, `--pf-foreground`, `--pf-danger`, `--pf-space-*`). Thành phần được sao vào `apps/admin`, không có package UI dùng chung. Admin là bản fork của shadcn-admin: chỉ lấy các thành phần cần cho đăng nhập và khung, không mang cả template.
- **Điểm thay đổi so với lần trước:** admin song ngữ Việt/Anh với `[VI|EN]` (Rough Mockups Q2 của intent này), thay quyết định "chỉ tiếng Việt". Nội dung soạn và slug thuộc Unit sau, không đổi ở U4.
- **Tuân token:** không dùng màu, khoảng cách, cỡ chữ ngoài token; thêm token mới phải đi qua gói `design-tokens` và qua kiểm tra tương phản.

## Ánh xạ thành phần

| Nhu cầu trong mockup | Thành phần shadcn/ui | Tùy biến cần làm |
|---|---|---|
| Nút Tiếp tục, Đăng nhập, Thử lại, Sao chép | `Button` | Chiều cao tối thiểu 44 px; trạng thái đang gửi có chỉ báo và `aria-busy` |
| Email, Mật khẩu, mã khôi phục | `Input`, `Label`, `Form` (react-hook-form + zod) | Lỗi bằng chữ dưới ô; `aria-invalid`, `aria-describedby` |
| Ô mã 6 số (L2, E1 bước 2) | `InputOTP` | Một trường logic, `inputmode="numeric"`, `autocomplete="one-time-code"` |
| Thẻ đăng nhập, thẻ thiết lập | `Card` | Rộng tối đa 400 px; thiết lập rộng hơn (tối đa 640 px) |
| Lỗi, khóa, cảnh báo mã, thông tin | `Alert` | Ba biến thể (lỗi, cảnh báo, thông tin) có biểu tượng và chữ; `role` theo `interaction-spec.md` |
| Hết phiên, đăng xuất | `Sonner` (toast) | 6 giây, dừng khi hover/focus [Q3] |
| Nút `[VI|EN]`, nút sáng/tối | `ToggleGroup` / `Button` | `aria-pressed`, nhãn nêu chế độ sẽ đổi tới |
| Chọn "Tôi đã lưu các mã này" | `Checkbox` + `Label` | Nhãn hiển thị |
| Chỉ báo bước E1 | `Progress` + chữ | Đọc được bằng chữ "Bước N trong 3" |
| Khối 10 mã | `Card` + khối mono | Chọn được, tương phản đạt |
| Header, menu tài khoản | `DropdownMenu`, `Avatar` | Menu có Đăng xuất |
| Sidebar, mục mờ | `Sidebar` (shadcn-admin) | Mục mờ `aria-disabled`, không vào thứ tự Tab; dưới 1024 px là `Sheet` |
| Khung chờ | `Skeleton` | Cho vùng chào khi tải thông tin tài khoản |

## Token và tương phản

- Dùng token vai trò đã có: `background`, `foreground`, `muted`, `primary`, `danger`, `ring`…; cặp sáng và tối đều được đo. Chữ thường ≥ 4.5:1, chữ lớn và thành phần giao diện ≥ 3:1, vòng focus ≥ 3:1 (NFR7).
- Alert không dùng màu làm tín hiệu duy nhất: luôn có biểu tượng và chữ.
- Vùng chạm ≥ 44 px cho nút, liên kết "Dùng mã khôi phục"/"Quay lại" và ô chọn.

## Responsive

| Vùng | Hành vi |
|---|---|
| < 480 px | Chỉ cam kết cho đăng nhập và thiết lập 2FA: thẻ chiếm hết chiều rộng trừ lề 16 px, không cuộn ngang |
| 480–1023 px | Đăng nhập và thiết lập như trên; khung admin: sidebar là ngăn kéo, không cam kết kiểm thử [Q2] |
| ≥ 1024 px | Khung admin đầy đủ: header, sidebar cố định, vùng chính |

## Assumptions & Open Questions

### Assumptions

- `InputOTP` và `Sonner` của shadcn/ui đáp ứng được yêu cầu trợ năng đã nêu; nếu không, tùy biến ở Code Generation. [assumption]

### Open questions

- Tailwind đã có trong `apps/admin` chưa (hiện chỉ thấy `styles.css` dùng token trực tiếp): kiểm tra và thêm ở Code Generation.

## Sources

- `inception/refined-mockups/mockups.md`
- `inception/refined-mockups/interaction-spec.md`
- `inception/user-stories/stories.md`
- `inception/requirements-analysis/requirements.md`
- `ideation/rough-mockups/wireframes.md`
- `inception/practices-discovery/team-practices.md`
- `docs/inception/refined-mockups/design-system-mapping.md`
- `inception/refined-mockups/refined-mockups-questions.md` ([Q1]–[Q3])
