# Business Overview

## Business Context

portfolio-platform là portfolio cá nhân của một lập trình viên backend cấp senior, chạy production tại `https://tienanh2709.id.vn` từ 2026-12-08 trên VPS dùng chung (Docker Compose sau Cloudflare Tunnel). Site tự trình bày như một case study "hệ thống đang chạy". Tầm nhìn và các quyết định nằm ở `docs/vision.md`, `docs/technical-environment.md`, `docs/01-guideline-ky-thuat.md` (chỉ để tham chiếu). Màn hình quản trị (host `portfolio-admin`, sau Cloudflare Access) đã có đăng nhập, khung shell (U1-U4), hộp thư tin nhắn liên hệ (U8) và thư viện ảnh (U5, đã chạy production).

## Business Transactions

- **Khách đọc portfolio**: site public (`apps/web`) hiển thị profile, kinh nghiệm, kỹ năng, dự án (case study) và trang tĩnh bằng tiếng Việt và tiếng Anh từ API public chỉ đọc. Ảnh `cover`/`avatar` trong response public: `cover` của dự án có giá trị khi dự án có ảnh (mapper ghép `publicPath` và alt từ bảng `media`); `avatar` và cover của bài viết vẫn là `null` (`PublicContentMapper.NoImage`).
- **Khách tải CV**: PDF sinh theo yêu cầu (QuestPDF), chọn ngôn ngữ; cờ khả dụng quyết định có hiện nút hay không.
- **Chủ site quản lý nội dung (U6, CHƯA xây, intent này)**: hiện chỉ có lệnh seed (`SeedSampleCommand`, `SeedCvCommand`) để đưa nội dung vào. Không có endpoint ghi nội dung (không có `/api/admin/projects`, `/api/admin/profile`, ...), không có phương thức sửa trong domain (mọi entity chỉ có `Create`), không có màn hình admin nội dung. Sidebar có các mục mờ `nav.profile`, `nav.experience`, `nav.skills`, `nav.projects` chưa có đường dẫn.
- **Chủ site đăng nhập admin** (đã xây): email + mật khẩu + Turnstile, TOTP hoặc mã khôi phục, khóa tài khoản khi sai nhiều lần, cookie phiên, đăng xuất, shell có trang chủ và sidebar.
- **Chủ site quản lý ảnh (U5, đã xây, đã deploy)**: tải ảnh lên, đổi sang WebP không metadata, lưu RustFS, danh sách ảnh có số lần dùng, sửa alt song ngữ, xóa ảnh (bị chặn khi còn dùng), đặt/bỏ cover của dự án. Đây là bên cung cấp điểm đăng ký ảnh mà U6 phải dùng (xem "Media đối với U6").
- **Thông báo thay đổi nội dung**: API gửi thông điệp có chữ ký tới web để làm mới cache theo tag (`RevalidationTags`), gọi sau khi lưu thành công và không bao giờ làm hỏng lần lưu.
- **Khách liên hệ, chủ site đọc hộp thư (U8, đã xây)**: `ContactEndpoints`, 6 endpoint `/api/admin/messages*`, trang admin `/messages`.

## Mô hình nội dung hiện có (nền cho U6)

- **Profile** (tối đa một dòng): `FullName` bắt buộc ít nhất một ngôn ngữ, `Headline`, `Summary`, danh sách `Links` (email dùng `mailto:`, loại khác dùng http/https), `AvatarMediaId`. Không có trạng thái xuất bản: luôn công khai.
- **Experience** (loại Work hoặc Education), **Skill**: không có trạng thái xuất bản và không có slug; thứ tự hiển thị bằng `DisplayOrder` (Skill: thứ tự chạy trên toàn bộ, không theo nhóm). Không xóa mềm; xóa là xóa thật.
- **Project**, **SitePage** (và **Post**, ngoài phạm vi U6): kế thừa `PublishableContent`: slug dùng chung hai ngôn ngữ, trạng thái Draft/Scheduled/Published, `ScheduledAt`, `PublishedAt`, `Title` và `Body` song ngữ. Một ngôn ngữ "tồn tại" chỉ khi có cả title và body (BR2.1); item công khai khi Published, hoặc Scheduled đã tới giờ, và có ít nhất một ngôn ngữ đầy đủ. Slug đổi được cho tới khi item từng công khai (BR3.2); slug của SitePage luôn cố định. Project có thêm Summary, khối "production system" 4 phần, Metrics, Tags, Featured, RepositoryUrl, DemoUrl, CoverMediaId và xóa mềm (`DeletedAt`).
- `Version` (bắt đầu 1) và `CreatedAt`/`UpdatedAt` có ở mọi entity nội dung; chưa có cơ chế khóa phiên bản.

## Media đối với U6

- `IMediaUsageRegistrar` (contract C9) là điểm Content báo cho Media nơi nào đang dùng ảnh; nó tham gia transaction của cùng `PortfolioDbContext`. Hiện chỉ loại sử dụng `project` tồn tại (ràng buộc CHECK ở DB), tối đa một ảnh (cover) cho mỗi dự án.
- Đã có endpoint đặt/bỏ cover tách riêng (`/api/admin/projects/{id}/cover`) và màn hình thư viện ảnh làm việc đó; U6 phải hòa hợp với chúng, không làm lại.
- Xóa ảnh bị chặn bởi bảng `media_usages` (kể cả dự án đã xóa mềm) và bởi khóa ngoại RESTRICT.

## Business Dictionary

- **Unit (U1..U8)**: đơn vị công việc AI-DLC: U1 skeleton, U2 content API/trang chủ, U3 trang public/CV, U4 auth + admin shell, U5 media (xong), U8 liên hệ (xong), U6 quản lý nội dung admin (intent này).
- **Nội dung public**: profile, experience, skill, project, post, site page đã xuất bản (theo trạng thái và lịch) và chưa xóa mềm.
- **Media asset**: ảnh WebP trong object storage, mô tả bằng một dòng `media`; được tham chiếu qua `CoverMediaId`/`AvatarMediaId` và bảng `media_usages`.
- **C1 / C5c / C6 / C9 / C10**: số hợp đồng: API content public, cover của dự án, thư viện ảnh, đăng ký sử dụng ảnh, định dạng lỗi.
- **BR / NFR / ADR / PS / SD**: mã yêu cầu và quyết định trong chú thích mã nguồn.
- **Turnstile**: kiểm tra bot của Cloudflare cho đăng nhập và form liên hệ.

## Component Level Business Descriptions

- **Portfolio.Api**: endpoint public chỉ đọc, endpoint liên hệ, endpoint admin (auth, inbox, media, cover dự án) khi admin bật, header bảo mật, giới hạn tốc độ, một định dạng lỗi, lệnh CLI seed/reset.
- **Portfolio.Application**: quy tắc, validate cấu hình, port (content, CV, health, revalidation, admin, Turnstile, contact, media); use case media; mapper public.
- **Portfolio.Domain**: mô hình nội dung có validate, mô hình media, admin, contact.
- **Portfolio.Infrastructure**: PostgreSQL, CV, logging, gọi revalidation, S3 store và xử lý ảnh, dịch vụ nền của media và contact, dịch vụ admin, Turnstile.
- **admin**: console của chủ site: login, shell, tin nhắn, thư viện ảnh; sẽ thêm màn hình quản lý nội dung (A1 danh sách, A2 trình sửa).
- **@portfolio/api-client**: client typed dùng chung cho web và admin.
- **web**, **Portfolio.DbTools**, hạ tầng triển khai: ngoài vùng quét lần này (xem phần còn lại của kho).

## Constraints that shape the business

Một môi trường production, deploy tay, không dùng AWS, VPS dùng chung với Odoo không được ảnh hưởng, không publish port, secret chỉ ở GitHub Environments hoặc `.env` quyền 600, không để secret/mật khẩu/mã/cookie/địa chỉ trong log. Cho U6: migration phải tương thích ngược (rollback về SHA cũ vẫn chạy), thay đổi lưu xong mới được báo web làm mới cache, và mọi endpoint ghi admin phải qua `MapAdminGroup()` (phiên, CSRF header + Origin, `no-store`).
