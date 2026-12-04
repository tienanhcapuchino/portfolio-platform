# Intent Capture – Câu hỏi làm rõ

## Sources

- [desc] Initial description: "Xây dựng portfolio cá nhân cho Senior Backend Dev theo docs/vision.md và docs/technical-environment.md. Đọc thêm docs/01-guideline-ky-thuat.md và docs/02-runbook-cloudflare-vps.md: đây là các quyết định đã chốt, hãy dùng chúng thay vì đề xuất lại từ đầu."
- [scope] Workflow-selected scope: `feature`.

## Q1. What your documents already answer

Các điểm dưới đây đã có trong tài liệu của bạn. Xác nhận để chúng trở thành câu trả lời chính thức của bước này (tài liệu gốc không bị sửa).

- **Vấn đề cần giải quyết** – CV dạng PDF/LinkedIn không thể hiện được năng lực thiết kế và vận hành hệ thống; nhà tuyển dụng và tech lead cần thấy case study có số liệu, cách ra quyết định kỹ thuật và một hệ thống thật đang chạy. (vision.md: "CV dạng PDF/LinkedIn không thể hiện được năng lực thiết kế và vận hành hệ thống của một Senior Backend Dev.")
- **Mục tiêu** – (1) website gồm CV, blog kỹ thuật, case study; (2) bản thân website là một case study (API, admin, CI/CD, hạ tầng bảo mật, quan sát được); (3) chủ site tự cập nhật nội dung qua admin, không sửa code hay deploy. (vision.md, mục "Mục tiêu")
- **Người dùng / khách hàng** – Recruiter/HR (xem nhanh CV, tải PDF trong 1 click); Tech lead/CTO (đọc case study: quy mô, kiến trúc, trade-off, kết quả đo được; đọc blog); Chủ site (sửa nội dung; xem thống kê truy cập, lượt tải CV, công ty nào đã xem). (vision.md, mục "Người dùng")
- **Tiêu chí thành công** – Lighthouse ≥ 95 cho Performance, Accessibility, Best Practices, SEO trên trang public; nội dung sửa ở admin hiển thị trên public trong "vài giây" không cần deploy; biết công ty nào đã mở portfolio qua link UTM kèm CV; tối thiểu 3 case study và 2 bài blog khi ra mắt; uptime ≥ 99.5%; backup hằng ngày có kiểm tra restore. (vision.md, mục "Tiêu chí thành công")
- **Phạm vi bản đầu** – Public site (trang chủ, dự án, blog, CV, liên hệ), .NET API, admin (CRUD nội dung, media, inbox), media trên RustFS, deploy lên VPS qua Cloudflare Tunnel. (vision.md, mục "Phạm vi bản đầu")
- **Để sau** – Dashboard analytics nâng cao, song ngữ Việt/Anh, OpenTelemetry + Grafana. (vision.md, mục "Để sau")
- **Ngoài phạm vi** – Đa người dùng, đăng ký tài khoản, bình luận blog, thương mại điện tử, ứng dụng di động. (vision.md, mục "Ngoài phạm vi")
- **Ràng buộc** – Một người phát triển (máy Windows) với Claude Code + AI-DLC; một VPS Ubuntu 2 vCPU / 4 GB; chi phí hạ tầng gần 0 ngoài VPS và domain; không dùng dịch vụ AWS. (vision.md, mục "Ràng buộc"; technical-environment.md: "KHÔNG dùng AWS")
- **Người quyết định** – Chủ site (Nguyễn Hữu Tiến Anh) là người duy nhất quyết định phạm vi và ưu tiên; AI đề xuất, bạn duyệt ở mỗi gate. (03-quy-trinh-ai-dlc.md: "AI lập kế hoạch, đặt câu hỏi và sinh artifact; bạn trả lời, duyệt ở mỗi gate, giữ mọi quyết định quan trọng.")
- **Thương hiệu và domain** – Nguyễn Hữu Tiến Anh – Senior Software Developer; domain public `tienanh2709.id.vn`; admin `portfolio-admin.tienanh2709.id.vn`; email liên hệ `tienanh27092001@gmail.com`; các hostname khác chốt ở Inception, dạng `portfolio-<tên>.tienanh2709.id.vn`. Tên `yourname.dev` trong technical-environment.md và guideline chỉ là placeholder. (vision.md, mục "Thông tin đã chốt")
- **Hệ thống dùng chung trên VPS** – VPS đang chạy Odoo (`odoo-school`) và site cũ qua Nginx host; mọi thay đổi không được làm ảnh hưởng chúng. (technical-environment.md: "Trên VPS đã có Odoo (`odoo-school`) và site cũ qua Nginx host — không được làm ảnh hưởng.")

A. All correct
B. Some need changing (say which and how)
C. Not yet defined (chưa muốn chốt các điểm này ở bước này)
X. Other (please specify)

[Answer]: A. All correct

## Q2. [Chủ sản phẩm] Lý do làm ngay bây giờ

Tài liệu nói rõ vấn đề nhưng không nói vì sao làm lúc này. Lý do này quyết định mức ưu tiên giữa "ra mắt sớm" và "làm kỹ để khoe năng lực".

A. Đang hoặc sắp tìm việc mới, cần portfolio để gửi kèm CV
B. Xây thương hiệu cá nhân dài hạn, không gắn với một đợt tìm việc cụ thể
C. Chủ yếu để học và thử công nghệ mới (.NET 10, RustFS, AI-DLC) và viết blog về nó
D. Not yet defined
X. Other (please specify)

[Answer]: A, B, C (cả ba: đang/sắp tìm việc, xây thương hiệu dài hạn, học và thử công nghệ mới)

## Q3. [Chủ sản phẩm] Mốc ra mắt mong muốn

Tiêu chí "3 case study + 2 bài blog khi ra mắt" cần một mốc thời gian để lập kế hoạch bolt.

A. Trong vòng 1 tháng
B. Trong 2–3 tháng
C. Không có hạn cứng, ra mắt khi đạt đủ tiêu chí thành công
D. Not yet defined
X. Other (please specify)

[Answer]: C. Không có hạn cứng, ra mắt khi đạt đủ tiêu chí thành công

## Q4. [Chủ sản phẩm] Định lượng "hiển thị trong vài giây"

Tiêu chí "nội dung sửa ở admin hiển thị trên trang public trong vài giây" cần một con số để kiểm thử được.

A. ≤ 10 giây sau khi bấm lưu
B. ≤ 30 giây sau khi bấm lưu
C. ≤ 60 giây sau khi bấm lưu
D. Not yet defined
X. Other (please specify)

[Answer]: A. ≤ 10 giây sau khi bấm lưu

## Q5. [Chủ sản phẩm] Ngôn ngữ nội dung khi ra mắt

Song ngữ Việt/Anh đã được để sau, nên bản đầu chỉ có một ngôn ngữ. Ngôn ngữ này ảnh hưởng tới nhóm nhà tuyển dụng tiếp cận được.

A. Tiếng Anh (hướng tới nhà tuyển dụng quốc tế và công ty nước ngoài)
B. Tiếng Việt (hướng tới nhà tuyển dụng trong nước)
C. Giao diện tiếng Anh, một số bài blog tiếng Việt (không có chuyển đổi ngôn ngữ)
D. Not yet defined
X. Other (please specify)

[Answer]: X. làm song ngữ luôn

## Q6. [Chủ sản phẩm] Số phận site cũ trên domain chính

vision.md ghi: apex `tienanh2709.id.vn` đang phục vụ site cũ; trước khi chuyển apex sang portfolio phải quyết định số phận site cũ, tới lúc đó dùng subdomain tạm. Quyết định này thuộc phạm vi bản đầu.

A. Chuyển site cũ sang một subdomain khác, portfolio lấy apex khi ra mắt
B. Portfolio thay thế hẳn site cũ (gỡ site cũ khi ra mắt)
C. Portfolio ở lâu dài trên một subdomain, site cũ giữ apex
D. Not yet defined – dùng subdomain tạm cho các bolt đầu, quyết định sau
X. Other (please specify)

[Answer]: X. chưa sử dụng site này, nên không sao

## Q7. [Các bên liên quan] Người dùng Odoo `odoo-school` trên cùng VPS

Portfolio chạy chung VPS với Odoo `odoo-school`. Cần biết có ai khác ngoài bạn chịu ảnh hưởng khi VPS bảo trì, khởi động lại Docker hay hết RAM.

A. Chỉ mình tôi dùng/quản lý, không cần báo ai
B. Có bên khác (trường học, khách hàng, người dùng Odoo) cần được báo trước khi bảo trì VPS
C. Not identified
X. Other (please specify)

[Answer]: A. Chỉ mình tôi dùng/quản lý, không cần báo ai

## Q8. [Các bên liên quan] Yêu cầu giao tiếp và báo cáo

Dự án một người, nhưng có thể bạn muốn một nhịp tổng kết (ví dụ để viết blog "xây portfolio như hệ thống production").

A. Không cần báo cáo định kỳ; các gate duyệt của AI-DLC là đủ
B. Ghi chú tiến độ ngắn sau mỗi bolt (dùng làm tư liệu blog)
C. Not applicable
X. Other (please specify)

[Answer]: B. Ghi chú tiến độ ngắn sau mỗi bolt (dùng làm tư liệu blog)

## Q9. [Chủ sản phẩm] Song ngữ ở bản đầu – mức độ

Ở Q1 bạn xác nhận "song ngữ Việt/Anh để sau", còn ở Q5 bạn chọn "làm song ngữ luôn". Câu trả lời mới nhất (Q5) sẽ đưa song ngữ vào bản đầu; cần chốt mức độ vì nó ảnh hưởng khối lượng nội dung khi ra mắt (tiêu chí 3 case study + 2 bài blog).

A. Song ngữ đầy đủ: giao diện + toàn bộ case study, blog, CV đều có bản Việt và Anh khi ra mắt (3 case study + 2 blog ở mỗi ngôn ngữ)
B. Giao diện + CV + profile song ngữ ngay; case study/blog có thể chỉ một ngôn ngữ, dịch dần (tiêu chí 3 + 2 tính theo bài, không theo bản dịch)
C. Hệ thống hỗ trợ song ngữ (cấu trúc dữ liệu, chuyển ngôn ngữ) từ đầu, nhưng ra mắt với một ngôn ngữ, ngôn ngữ thứ hai thêm sau
D. Not yet defined
X. Other (please specify)

[Answer]: A. Song ngữ đầy đủ: giao diện + toàn bộ case study, blog, CV đều có bản Việt và Anh khi ra mắt (3 case study + 2 blog ở mỗi ngôn ngữ)

## Q10. [Chủ sản phẩm] Portfolio lấy domain chính từ khi nào

Bạn cho biết site cũ trên `tienanh2709.id.vn` chưa được sử dụng. Cần chốt portfolio dùng domain chính ngay hay qua subdomain tạm trước.

A. Portfolio thay thế site cũ và dùng `tienanh2709.id.vn` ngay từ bolt đầu tiên
B. Dùng subdomain tạm trong các bolt đầu, chuyển sang `tienanh2709.id.vn` khi ra mắt
C. Not yet defined
X. Other (please specify)

[Answer]: A. Portfolio thay thế site cũ và dùng `tienanh2709.id.vn` ngay từ bolt đầu tiên

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct

## Assumption Confirmation

Các giả định dưới đây đang nằm trong `intent-statement.md` (mục Assumptions & Open Questions):

- Uptime ≥ 99.5% được đo trên cửa sổ trượt 30 ngày bằng dịch vụ giám sát bên ngoài VPS. [assumption]
- Độ trễ ≤ 10 giây được đo từ lúc API trả về lưu thành công tới khi lần tải trang public kế tiếp (bỏ qua cache trình duyệt) hiện nội dung mới. [assumption]

A. Accept assumptions
B. Convert to follow-up questions

[Answer]: A. Accept assumptions
