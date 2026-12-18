# Intent Capture – Câu hỏi làm rõ (U11 u11-site-branding)

## Sources

- [desc] Initial description: "Bắt đầu Unit U11 `u11-site-branding` (scope feature): admin cấu hình logo, theme (giao diện) và dòng bản quyền song ngữ cho cả Public site và trang Admin từ màn hình Cài đặt trong admin (A7). Chi tiết ở docs/inception/units-generation/unit-of-work.md (mục U11) và docs/inception/delivery-planning/bolt-plan.md (Bolt 8). Phụ thuộc U3, U5, U6."
- [scope] Workflow-selected scope: `feature`.
- [memory:M1] `aidlc/spaces/default/memory/team.md#Testing Posture`: "Ngưỡng chất lượng khác: Lighthouse ≥ 95 (gồm Accessibility ≥ 95); không có lỗi a11y nghiêm trọng (axe)."
- [memory:M2] `aidlc/spaces/default/memory/project.md#Mandated`: "ALWAYS chạy `pwsh -File scripts/verify.ps1` và để nó xanh trước khi đề nghị duyệt bất kỳ thay đổi nào. (affirmed 2026-12-02)"

Ghi chú: mỗi câu hỏi có lựa chọn "chưa xác định" hoặc "không có" để bạn không bị buộc chọn chi tiết chưa nghĩ tới.

## Q1. [Chủ sản phẩm] Vì sao cần làm U11 lúc này?

Hiện logo, giao diện và dòng bản quyền của Public site và trang Admin nằm cứng trong code, nên mỗi lần đổi phải sửa code và deploy lại. Câu này xác định lý do chính để sau này ưu tiên đúng.

- A. Muốn tự đổi logo, theme, bản quyền ngay trong trang Admin mà không cần sửa code hay deploy lại
- B. Cần bộ nhận diện (logo, màu) riêng cho một đợt xin việc hoặc ra mắt site sắp tới
- C. Cả A và B
- D. Chưa xác định
- X. Other (please specify)

[Answer]: C. Cả A và B

## Q2. [Chủ sản phẩm] Ai sẽ dùng màn hình Cài đặt và bao lâu đổi một lần?

Site hiện chỉ có một tài khoản admin (chủ site). Tần suất đổi quyết định mức độ cần xem trước và hoàn tác.

- A. Chỉ chủ site; đổi hiếm (vài lần mỗi năm)
- B. Chỉ chủ site; đổi thường xuyên (thử nhiều bộ màu, logo theo mùa hoặc theo đợt)
- C. Có thêm người khác cần đổi (ví dụ người thiết kế) trong tương lai
- D. Chưa xác định
- X. Other (please specify)

[Answer]: A. Chỉ chủ site; đổi hiếm (vài lần mỗi năm)

## Q3. [Chủ sản phẩm] Logo cần cấu hình những gì? (select all that apply)

Logo sẽ chọn từ thư viện ảnh đã có (Media, U5). Chọn mọi mục áp dụng.

- A. Một logo dùng chung cho Public site và trang Admin
- B. Logo riêng cho từng site (Public site khác Admin)
- C. Thêm bản logo dành cho giao diện tối (dark mode)
- D. Thêm favicon (biểu tượng trên tab trình duyệt)
- E. Không cần logo ảnh, chỉ dùng tên văn bản
- X. Other (please specify)

[Answer]: A, B, C, D

## Q4. [Thiết kế] Mức tùy chỉnh theme mong muốn là gì?

Theme là màu sắc và giao diện chung của site. Hiện site có chế độ sáng/tối và một bộ màu cố định lấy từ gói design token.

- A. Chọn trong vài bộ theme dựng sẵn (ví dụ 3 đến 5 bảng màu) bằng một lần bấm
- B. Chọn một màu nhấn (accent) tùy ý; phần còn lại giữ nguyên
- C. Tùy chỉnh nhiều hơn (bảng màu đầy đủ, có thể cả phông chữ)
- D. Chưa xác định
- X. Other (please specify)

[Answer]: A. Chọn trong vài bộ theme dựng sẵn (ví dụ 3 đến 5 bảng màu) bằng một lần bấm

## Q5. [Thiết kế] Theme của Public site và Admin liên quan với nhau thế nào?

- A. Dùng chung một theme cho cả hai
- B. Mỗi bên chọn theme độc lập
- C. Public site tùy chỉnh đầy đủ; Admin chỉ nhận logo và bản quyền, giữ giao diện hiện tại
- D. Chưa xác định
- X. Other (please specify)

[Answer]: B. Mỗi bên chọn theme độc lập

## Q6. [Chủ sản phẩm] Dòng bản quyền cần cấu hình thế nào?

Hiện footer của Public site dựng dòng bản quyền từ mẫu có năm hiện tại và tên site; Admin chưa có dòng này.

- A. Một chuỗi duy nhất dùng cho cả hai ngôn ngữ
- B. Hai chuỗi riêng cho tiếng Việt và tiếng Anh
- C. Giữ mẫu có biến (năm tự cập nhật, tên site) và cho sửa phần chữ còn lại, vẫn song ngữ
- D. Chưa xác định
- X. Other (please specify)

[Answer]: A. Một chuỗi duy nhất dùng cho cả hai ngôn ngữ

## Q7. [Chủ sản phẩm] Thế nào là thành công? (select all that apply)

Chọn mọi mục bạn coi là tiêu chí đạt của Unit này.

- A. Đổi logo, theme hoặc bản quyền trong Admin thì Public site hiện thay đổi trong vòng 10 giây, không cần deploy
- B. Giữ nguyên điểm Lighthouse ≥ 95 (gồm Accessibility ≥ 95) và không có lỗi a11y nghiêm trọng với theme mặc định và các theme chọn được [memory:M1]
- C. Khi chưa cấu hình gì, giao diện giống hệt hiện tại (không đổi gì sau khi deploy)
- D. Chưa xác định
- X. Other (please specify)

[Answer]: A, B, C

## Q8. [Chủ sản phẩm] Bản đầu tiên của Unit này KHÔNG làm gì? (select all that apply)

Chọn mọi mục bạn muốn để ngoài phạm vi bản đầu. Bỏ trống mục nào nghĩa là chưa quyết định loại trừ mục đó.

- A. Nhiều theme đổi tự động theo lịch hoặc theo ngày
- B. Nhập CSS tùy ý hoặc tải phông chữ riêng
- C. Branding khác nhau theo từng trang hoặc từng ngôn ngữ
- D. Chỉnh bố cục trang chủ
- E. Không loại trừ mục nào
- X. Other (please specify)

[Answer]: A, B, C

## Q9. [Chủ sản phẩm] Ai quyết định phạm vi và duyệt kết quả?

Theo quy trình nhóm, chủ dự án tự mở Pull Request và merge sau khi `ci.yml` xanh, và mọi thay đổi phải qua `verify.ps1` trước khi đề nghị duyệt [memory:M2].

- A. Chỉ chủ dự án quyết định và duyệt
- B. Chủ dự án quyết định; có người khác góp ý (ví dụ về thiết kế)
- C. Không có thêm bên liên quan nào
- D. Chưa xác định
- X. Other (please specify)

[Answer]: A. Chỉ chủ dự án quyết định và duyệt

## Q10. [Thiết kế] Làm rõ logo: "một logo dùng chung" hay "logo riêng từng site"?

Ở câu hỏi về logo (Q3) bạn chọn cả "một logo dùng chung cho Public site và trang Admin" lẫn "logo riêng cho từng site". Hai lựa chọn này cần được hiểu thống nhất trước khi viết yêu cầu.

- A. Mặc định dùng chung một logo, nhưng cho phép đặt logo riêng cho từng site khi cần
- B. Luôn tách hai logo riêng cho Public site và Admin, không có logo chung
- C. Chỉ một logo chung, bỏ logo riêng
- D. Chưa xác định
- X. Other (please specify)

[Answer]: A. Mặc định dùng chung một logo, nhưng cho phép đặt logo riêng cho từng site khi cần

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
