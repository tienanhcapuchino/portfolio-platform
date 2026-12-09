# Observability Requirements – u1-password-login

Đầu vào: `functional-spec.md` và `rules.md` (U1), `requirements.md` (NFR2), `technology-stack.md` (Serilog, Seq).

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR2.2 | Log có cấu trúc (Serilog, Seq) cho `/api/admin/auth/*` chỉ gồm phương thức, đường dẫn, mã trạng thái và thời gian xử lý; không có thân, cookie, header `Cookie` hay `Set-Cookie`, mã phiên, mật khẩu (BR8.1). | Test log (xem NFR2.1) |
| NFR2.3 | Mỗi lần đăng nhập thất bại ghi một dòng cấp thông tin với mã `invalid_credentials` nhưng không ghi email hay mật khẩu đã gửi; đăng nhập thành công, đăng xuất, và phiên hết hạn cũng ghi một dòng có mã sự kiện. Việc đếm lần sai và SecurityEvent thuộc U3. | Test log |
| NFR2.4 | Lỗi hệ thống (hash hỏng, CSDL không kết nối, dọn phiên thất bại) ghi ở cấp cảnh báo hoặc lỗi kèm loại lỗi và không kèm giá trị bí mật. | Test log với lỗi tiêm |
| NFR2.5 | Lệnh seed in ra chuẩn ra một dòng kết quả (`Admin account created`, `Admin password changed`) hoặc lỗi rõ ràng và không in bí mật; mã thoát 0, 1, 2 hoặc 3 (BR1.1–BR1.5). | Test lệnh |
| NFR2.6 | Có một chỉ số sức khỏe: các endpoint trả `/health/ready` của API đã có; thêm đếm số `login` thành công và thất bại theo mã (nhật ký là đủ ở U1, không thêm công cụ giám sát mới). | Review |

Không thêm cảnh báo hay bảng điều khiển ở U1; ngưỡng cảnh báo khi bị tấn công (nhiều `invalid_credentials`) đi cùng khóa tài khoản ở U3.

## Assumptions & Open Questions

### Assumptions

- Seq đã có và đủ cho việc xem log đăng nhập ở quy mô một người dùng. [assumption]

### Open questions

None.

## Sources

- `construction/u1-password-login/functional-design/functional-spec.md`
- `construction/u1-password-login/functional-design/rules.md`
- `inception/requirements-analysis/requirements.md`
- `aidlc/spaces/default/codekb/portfolio-platform/technology-stack.md`
