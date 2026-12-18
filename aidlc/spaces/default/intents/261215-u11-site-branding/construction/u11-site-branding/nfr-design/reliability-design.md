# Reliability Design – u11-site-branding

Đầu vào: `nfr-requirements/reliability-requirements.md`, `functional-design/rules.md`, `contract-summary.md` (C8b, C9b), `nfr-design-questions.md` ([Q1], [Q2]). Một môi trường production trên VPS dùng chung; không có SLA ngoài.

## Quyết định thiết kế

| ID | Giải pháp | Đáp ứng | Lý do |
|---|---|---|---|
| D-R1 | Mọi lỗi đọc cài đặt ở web (kết nối, hạn chờ, 4xx và 5xx, không phải JSON, JSON sai lược đồ) đều rơi về giá trị mặc định qua hàm đọc riêng của D-P3 (không dùng `apiFetch`, không bộ ngắt mạch, không thử lại, không bản `lastGood`); trang vẫn dựng và trả 200 | NFR22.9 | Cài đặt chỉ là trang trí, không được làm hỏng site |
| D-R2 | Việc rơi về mặc định làm ở lớp ngoài của lời gọi `fetch`, nên đối tượng mặc định không bao giờ được lưu dưới thẻ `branding`. Lỗi kết nối, hạn chờ và 5xx không bị bộ nhớ dữ liệu của Next.js lưu. Giới hạn đã biết: một phản hồi 200 không phải JSON hoặc sai lược đồ bị lưu dưới thẻ tối đa 60 giây (`SAFE_REVALIDATE_SECONDS`) vì Next.js lưu mọi 2xx trước khi phân tích; chấp nhận được vì tự hết hạn và `revalidateTag` ở lần lưu kế tiếp thay được; test: lỗi rồi thành công thì trang kế tiếp trả đúng theme cấu hình | NFR22.10 | Lần đọc thành công kế tiếp thay được ngay với mọi lỗi mạng và 5xx |
| D-R3 | Trang đăng nhập Admin kiểm tra mã trạng thái, kiểu nội dung `application/json` và lược đồ trước khi áp; sai thì giữ mặc định, không báo lỗi, không chặn đăng nhập | NFR22.11 | Bắt cả trường hợp route Tunnel chưa mở rộng (trả `index.html`) |
| D-R4 | Làm mới site thử tối đa 3 lần với giãn cách ngắn, sau commit; thất bại thì ghi cảnh báo, không đổi kết quả lưu | NFR2.9, NFR2.3 | Như U6 |
| D-R5 | Mất tín hiệu làm mới: dữ liệu web hết hạn sau 60 giây (`SAFE_REVALIDATE_SECONDS`), không có hàng đợi bền | NFR2.10, NFR2.4 | Đáp ứng mục tiêu 5 phút với dư địa |
| D-R6 | Migration chỉ cộng thêm: bảng `site_settings` (khóa chính cố định, ràng buộc một bản ghi); migration nới hai ràng buộc kiểm tra có thật ở `MediaModelConfiguration`: `ck_media_usages_kind` (hiện project, sitepage, profile) thêm `sitesettings`, và `ck_media_usages_role` (hiện cover, body, avatar) thêm `logo` và `favicon`; giá trị mới nằm trong giới hạn cột (kind ≤ 20 ký tự, role ≤ 10 ký tự); `Down` của migration chỉ được trả ràng buộc cũ khi không còn dòng dùng giá trị mới, nên rollback bằng image bản trước (không chạy `Down`) là đường chính | NFR25.1 | Image bản trước chạy đúng trên schema mới; dòng mới nằm yên không làm hỏng bản trước (bản trước chỉ đọc kind của mình) |
| D-R7 | Rollback: image bản trước không biết `site_settings` nên giao diện về mặc định; các dòng đăng ký ảnh vẫn nằm trong bảng và vẫn chặn xóa ảnh bằng ràng buộc hiện có | NFR25.2 | Ảnh đang dùng không bị mất khi quay lại |
| D-R8 | Client TypeScript sinh lại từ OpenAPI trong `verify.ps1`; khác biệt ngoài ý muốn làm bước hợp đồng đỏ | NFR25.3 | Hợp đồng không trôi |
| D-R9 | Lưu và đăng ký ảnh trong một giao dịch; thứ tự khóa: bản ghi cài đặt trước, rồi các dòng đăng ký ảnh, giống thứ tự của Content ở U6 | NFR22.12 | Không bế tắc với thao tác của Media |
| D-R10 | Triển khai: web và API cùng một lần deploy; thẻ `branding` có trong `STATIC_TAGS` và trong API, kiểm thử hợp đồng so khớp tập thẻ; danh sách kiểm tra deploy gồm mở rộng route 4 của Tunnel | NFR22.13 | Tránh thẻ bị bỏ qua âm thầm |

## Sao lưu

U11 không thêm kho dữ liệu mới: cài đặt nằm trong PostgreSQL và ảnh trong RustFS đã có sao lưu; không có yêu cầu sao lưu riêng.

## Sources

- `nfr-requirements/reliability-requirements.md`; `functional-design/rules.md` (BR21.6, BR22.5, BR27.2); `contract-summary.md` (C8b, C9b)
- `nfr-design-questions.md` ([Q1], [Q2])

## Assumptions & Open Questions

None.
