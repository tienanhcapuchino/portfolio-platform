# Tech Stack Decisions – u2-admin-inbox

Đầu vào: `technology-stack.md` (codekb), `requirements.md` (NFR4, NFR6, NFR8).

| ID | Quyết định | Lý do |
|---|---|---|
| NFR8.1 | Dùng stack hiện có: ASP.NET Core Minimal API, EF Core, React 19, react-router, client sinh từ OpenAPI; không thêm thư viện quản lý state hay dữ liệu | Quy mô nhỏ, admin đã dùng context và hook |
| NFR8.2 | `verify.ps1` xanh, build không warning, hợp đồng khớp mã | NFR8 |
| NFR4.1 | Hộp xác nhận xóa cần một thành phần hộp thoại có giữ focus; ưu tiên dựng trên phần tử hộp thoại của trình duyệt, không thêm thư viện | Chưa có `AlertDialog` trong admin |
| NFR4.2 | Không có lỗi axe nghiêm trọng ở màn Tin nhắn; thao tác trọn vẹn bằng bàn phím ở cả hai bố cục | NFR4 |
| NFR6.1 | Độ phủ dòng code mới ≥ 80%; E2E Playwright cho đọc, đánh dấu, xóa tin | NFR6 |

## Sources

- `technology-stack.md`; `requirements.md`.

## Assumptions & Open Questions

None.
