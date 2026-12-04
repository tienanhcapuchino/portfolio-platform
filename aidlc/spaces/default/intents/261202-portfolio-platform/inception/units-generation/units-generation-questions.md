# Units Generation – Câu hỏi làm rõ

Đầu vào: `components.md` và `decisions.md` (Domain Design đã duyệt), `requirements.md`, `stories.md`, `mockups.md`, `interaction-spec.md`, `team-practices.md` và `docs/ideation/scope-definition/intent-backlog.md` (9 proto-Unit U1–U9 trong 5 bolt). Các điều đã chốt không hỏi lại: Construction chạy từng Unit một, tuần tự, U1 là walking skeleton (monorepo, Docker Compose, web tĩnh, API `/health`, `ci.yml`), mỗi Unit làm trên nhánh `unit/<tên>`, và bốn image triển khai là web, admin, api, migrator (nên backend là một API duy nhất chia theo thư mục component, không phải nhiều service). Workflow CI/CD, backup, uptime và tài liệu khôi phục thuộc các stage pipeline và Operation, không phải Unit mã nguồn.

Ba điểm bước này cần bạn quyết định vì backlog được viết trước khi có danh mục component: component LaunchReadiness chưa thuộc Unit nào (Q1), trang chính sách riêng tư chưa rõ soạn ở đâu (Q2, mở từ OQ-DD1), và mỗi Unit làm cả giao diện admin của riêng nó hay không (Q3), cộng với việc trang blog public nằm ở Unit nào (Q4).

## Q1. [Kiến trúc] Component LaunchReadiness (kiểm tra ra mắt) thuộc Unit nào
Màn hình A6 "Kiểm tra ra mắt" và US3.20 chưa có Unit trong 9 proto-Unit. Component này đọc kết quả từ Content và lưu xác nhận của người duyệt; nó cần Content đã có dữ liệu thật để kiểm tra, nên không thể xây sớm.

- A. Tạo Unit riêng U10 (`u10-launch-readiness`, kind service, phụ thuộc U6 và U7), làm cuối cùng; gồm API và màn hình A6. Ranh giới rõ, nhưng thêm một Unit.
- B. Gộp vào U9 Analytics, vì cả hai là màn hình chỉ-đọc tổng hợp trong admin và cùng phụ thuộc U3, U4. Không thêm Unit nhưng U9 phải chờ thêm U6 và U7.
- C. Gộp vào U6 Admin quản lý nội dung. Ít Unit nhất nhưng U6 vốn đã lớn và phải kiểm tra blog trong khi blog thuộc U7 làm sau.
- X. Other (please specify)

[Answer]: A

## Q2. [Nội dung] Trang chính sách riêng tư được soạn ở đâu (OQ-DD1)
Trang này là điều kiện ra mắt (FR13.1), `components.md` giả định nó là thực thể SitePage của Content, nhưng mockup admin chưa có màn hình sửa nó. Lựa chọn quyết định có cần Unit build thêm một màn hình admin hay không.

- A. Soạn trong admin: SitePage có màn hình sửa hai ngôn ngữ trong U6, dùng chung editor Markdown/MDX. Chủ site sửa chính sách không cần deploy, nhưng thêm một màn hình vào U6.
- B. File Markdown trong mã nguồn của PublicSite (U3), sửa bằng commit và deploy. Không cần màn hình admin; thực thể SitePage bị bỏ khỏi Content và LaunchReadiness kiểm tra bằng cách gọi trang public. Đúng tinh thần "chính sách ít đổi" nhưng sửa chính sách phải deploy.
- C. Tạo sẵn bằng seed song ngữ trong U3 để ra mắt được ngay, và để màn hình sửa trong admin làm sau ra mắt. Không chặn ra mắt, nhưng sau ra mắt phải thêm màn hình.
- X. Other (please specify)

[Answer]: A

## Q3. [Kiến trúc] Màn hình admin nằm cùng Unit với backend của nó hay thành Unit giao diện riêng
Proto-Unit hiện gắn mỗi mảng admin với Unit của mảng đó (U4 đăng nhập và khung admin, U5 tải ảnh, U6 CRUD nội dung, U7 editor blog, U8 inbox, U9 dashboard). Đây là cắt dọc: mỗi Unit làm API và màn hình của chính nó.

- A. Cắt dọc như backlog: mỗi Unit làm cả API của component lẫn màn hình admin tương ứng; U4 dựng khung AdminApp (đăng nhập, điều hướng, sidebar), các Unit sau thêm màn hình vào khung đó. Mỗi Unit demo được từ đầu đến cuối; Unit lớn hơn một chút.
- B. Tách AdminApp thành các Unit kind `ui` riêng (một Unit khung và một Unit cho từng nhóm màn hình) phụ thuộc vào các Unit backend. Unit backend nhỏ và thuần, nhưng gần như gấp đôi số Unit và không Unit backend nào demo được qua giao diện.
- X. Other (please specify)

[Answer]: A

## Q4. [Nội dung] Trang blog public (danh sách, chi tiết, RSS, sitemap) nằm ở Unit nào
Backlog ghi U3 là "trang public song ngữ lấy dữ liệu từ API" và U7 là "Blog: viết bài có preview, lịch xuất bản, RSS, sitemap". Chưa rõ trang đọc blog thuộc Unit nào, trong khi bài chỉ tồn tại sau khi U7 có chỗ để viết.

- A. Toàn bộ blog (API Post, tác vụ xuất bản theo lịch, editor, trang public, RSS, sitemap) ở U7. U3 chỉ làm trang chủ, case study, CV, liên hệ (chỉ giao diện), chính sách và các mục điều hướng; menu Blog xuất hiện khi U7 xong. Ranh giới sạch: blog là một lát cắt dọc.
- B. Trang đọc blog public ở U3 (đọc dữ liệu mẫu), U7 chỉ làm phần viết, lịch và RSS. U3 lớn hơn và demo được sớm hơn, nhưng blog được xây ở hai nơi.
- X. Other (please specify)

[Answer]: A

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

- Thứ tự xây và ranh giới MVP thuộc Delivery Planning; stage này chỉ mô tả cấu trúc phụ thuộc.
- Hai điểm Major của review Domain Design được xử lý ở Functional Design và Contract Design theo từng Unit: khóa lạc quan cho Profile, Experience, Skill, và tác vụ xuất bản theo lịch kèm làm mới cache của Content.

## Sources

- `inception/domain-design/components.md`
- `inception/domain-design/decisions.md`
- `inception/requirements-analysis/requirements.md`
- `inception/user-stories/stories.md`
- `inception/refined-mockups/mockups.md`
- `inception/refined-mockups/interaction-spec.md`
- `inception/practices-discovery/team-practices.md`
- `docs/ideation/scope-definition/intent-backlog.md`

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
