# Components – Portfolio cá nhân

Đầu vào: `requirements.md` (FR1–FR13, NFR1–NFR12), `stories.md` (US1.1–US4.10), `team-practices.md`, wireframe và mockup đã duyệt, và 11 câu trả lời [Q1]–[Q11] trong `domain-design-questions.md`. Tài liệu này chỉ xác định các khối xây dựng (code bạn viết) và quyền sở hữu thực thể ở mức "sở hữu và hình dạng"; kiểu dữ liệu, ràng buộc và quan hệ chi tiết thuộc Functional Design, cách gom thành Unit thuộc Units Generation, và stack, mẫu NFR thuộc các stage sau.

## Component Catalogue

```yaml
components:
  - name: PublicSite
    summary: Ứng dụng web công khai (Next.js) hiển thị trang chủ, case study, blog, CV, liên hệ, chính sách riêng tư bằng tiếng Anh ở `/` và tiếng Việt ở `/vi`.
    behaviour: >
      Dựng mọi trang public từ dữ liệu của Content qua API, với ISR/làm mới để nội dung mới hiện trong ≤ 10 giây sau khi lưu (FR8.1, NFR2).
      Một slug chung cho hai ngôn ngữ; nút `[EN|VI]` giữ nguyên trang, bản thiếu hiện thông báo thay vì 404 (FR1.2, AC1.2.2).
      Chế độ sáng/tối theo hệ điều hành và có nút chuyển thủ công, lựa chọn được nhớ ở trình duyệt (FR1.3, [Q5] của Refined Mockups).
      Form liên hệ kiểm tra hợp lệ ở trình duyệt, giữ nguyên nội dung đã nhập khi bị chặn tần suất hoặc xác minh bot lỗi (FR4.1, FR4.3).
      Nút tải CV luôn tải bản đúng ngôn ngữ đang xem và hiện thông báo song ngữ trong trang khi bị chặn tần suất (FR3.1, FR3.3).
      Hiển thị đúng khi người xem chặn analytics (FR2.6). Dựng RSS theo ngôn ngữ, `sitemap.xml` có hreflang và `robots.txt` từ nội dung đã xuất bản (FR2.4).
      Không bao giờ dựng nội dung nháp hoặc chưa tới lịch (FR8.2).
    responsibilities:
      - Dựng trang public song ngữ, điều hướng, chuyển ngôn ngữ, sáng/tối, responsive
      - Dựng RSS, sitemap, robots
      - Giao diện form liên hệ và nút tải CV
      - Nhúng script đo lượt xem và widget xác minh bot
    depends_on:
      - component: Content
        interaction: Đọc nội dung đã xuất bản, trang chính sách riêng tư và tải CV PDF
        style: sync
      - component: Contact
        interaction: Gửi tin nhắn liên hệ
        style: sync
    dependents: []
    external_dependencies:
      - name: Umami
        kind: third-party-api
        purpose: Script đo lượt xem ẩn danh (không cookie); người chặn analytics không bị ảnh hưởng hiển thị
      - name: Cloudflare Turnstile
        kind: third-party-api
        purpose: Widget xác minh bot trên form liên hệ
    entities: []

  - name: AdminApp
    summary: Ứng dụng quản trị (Vite + React) bằng tiếng Việt, responsive từ 360 px, để chủ site quản lý toàn bộ nội dung và vận hành.
    behaviour: >
      Toàn bộ giao diện bằng tiếng Việt; nội dung soạn có hai tab ngôn ngữ trong cùng màn hình (FR6.2, [Q6] của Refined Mockups).
      Editor Markdown/MDX có xem trước; xóa luôn có hộp xác nhận ([Q8] của Refined Mockups).
      Giữ nội dung chưa lưu ở trình duyệt khi phiên hết hạn và khôi phục sau khi đăng nhập lại (FR5.5).
      Khi lưu bị từ chối vì xung đột phiên bản (Content), hiện thông báo cho tải lại hoặc ghi đè và không làm mất nội dung đang gõ (Q5).
      Hiển thị cảnh báo thiếu bản ngôn ngữ lúc xuất bản (Q6) và danh sách nội dung đang dùng ảnh khi bị chặn xóa (Q8).
      Màn hình kiểm tra ra mắt có nút chạy kiểm tra và nút xác nhận của người duyệt.
    responsibilities:
      - Màn hình đăng nhập, thiết lập 2FA, hiển thị mã khôi phục
      - Màn hình CRUD Profile, Kinh nghiệm, Kỹ năng (kéo thả), Dự án, Blog, Media, Inbox
      - Dashboard thống kê và màn hình kiểm tra ra mắt
      - Giữ bản nháp chưa lưu ở trình duyệt
    depends_on:
      - component: Identity
        interaction: Đăng nhập, 2FA, phiên
        style: sync
      - component: Content
        interaction: CRUD nội dung, xuất bản, lịch, thùng rác
        style: sync
      - component: Media
        interaction: Tải ảnh, quản lý và xóa media
        style: sync
      - component: Contact
        interaction: Inbox tin nhắn liên hệ
        style: sync
      - component: Analytics
        interaction: Dữ liệu dashboard
        style: sync
      - component: LaunchReadiness
        interaction: Chạy kiểm tra ra mắt và ghi xác nhận người duyệt
        style: sync
    dependents: []
    external_dependencies:
      - name: Cloudflare Access
        kind: other
        purpose: Lớp bảo vệ thứ nhất trước ứng dụng admin (FR5.1)
    entities: []

  - name: Content
    summary: Sở hữu mọi nội dung song ngữ của site (profile, kinh nghiệm, kỹ năng, dự án, bài viết, trang chính sách) và việc xuất bản.
    behaviour: >
      Mỗi mục nội dung có bản tiếng Việt và tiếng Anh, trạng thái nháp / đã xuất bản (FR6.2). Dự án và bài viết xóa mềm và khôi phục về đúng trạng thái trước khi xóa (FR6.4).
      Nội dung nháp hoặc chưa tới giờ đặt lịch không bao giờ có trong dữ liệu trả cho public, RSS hay sitemap (FR8.2). Bài tới giờ đặt lịch tự được coi là đã xuất bản mà không cần thao tác (FR2.5).
      Lưu thành công thì làm mới cache trang public trong ≤ 10 giây; lưu thất bại giữ nguyên nội dung cũ (US3.12).
      Slug duy nhất trong từng loại nội dung (dự án, bài viết), tính cả mục đang trong thùng rác; trùng thì từ chối và gợi ý slug khác (Q7).
      Cho xuất bản khi có ít nhất một ngôn ngữ và trả cảnh báo thiếu bản; bản thiếu hiện thông báo ở public (Q6).
      Mỗi bản ghi có số phiên bản; lưu với phiên bản cũ bị từ chối kèm thông tin để client cho chọn tải lại hoặc ghi đè (Q5).
      Khi lưu, trích danh sách ảnh đang dùng trong nội dung và đăng ký với Media; khi nội dung bị xóa hoặc đổi, hủy đăng ký tương ứng.
      Sinh CV PDF tiếng Việt và tiếng Anh từ dữ liệu Profile, Experience, Skill (cùng nguồn với trang CV), và phát sự kiện "đã tải CV" sang Analytics khi tải thành công; PDF bị chặn tần suất không phát sự kiện (US2.2).
      Cung cấp cho LaunchReadiness số lượng case study và bài đã xuất bản theo từng ngôn ngữ, tình trạng sinh CV hai ngôn ngữ và trạng thái trang chính sách.
      Các endpoint quản trị yêu cầu phiên hợp lệ của Identity.
    responsibilities:
      - CRUD, trạng thái, lịch xuất bản, xóa mềm và khôi phục cho Project, Post, SitePage, Profile, Experience, Skill
      - Quy tắc slug, phiên bản, xuất bản một ngôn ngữ
      - API đọc cho public (chỉ dữ liệu đã xuất bản) và API quản trị
      - Sinh CV PDF hai ngôn ngữ
      - Làm mới cache public sau khi lưu
    depends_on:
      - component: Media
        interaction: Đăng ký và hủy đăng ký ảnh đang dùng; kiểm tra ảnh tồn tại
        style: sync
      - component: Analytics
        interaction: Phát sự kiện "đã tải CV" để ghi bản ghi lượt tải
        style: event
      - component: Identity
        interaction: Xác thực phiên admin cho endpoint quản trị
        style: sync
    dependents:
      - component: PublicSite
        interaction: Đọc nội dung đã xuất bản và CV PDF
      - component: AdminApp
        interaction: CRUD và xuất bản
      - component: LaunchReadiness
        interaction: Đọc số lượng nội dung đã xuất bản, tình trạng CV và trang chính sách
    external_dependencies:
      - name: PostgreSQL 17 (host)
        kind: database
        purpose: Lưu nội dung, phiên bản, trạng thái, lịch
      - name: QuestPDF
        kind: other
        purpose: Thư viện sinh CV PDF
    entities:
      - name: Profile
        identifier: id
        attributes: [fullName, headline, summary, links, avatar]
        references:
          - entity: MediaAsset
            owned_by: Media
            relationship: mỗi Profile có thể dùng một ảnh đại diện
      - name: Experience
        identifier: id
        attributes: [kind, organization, role, period, description, achievements, displayOrder]
      - name: Skill
        identifier: id
        attributes: [name, group, displayOrder]
      - name: Project
        identifier: id
        attributes: [slug, status, publishedAt, title, summary, body, metrics, productionSystemBlock, tags, cover, deletedAt, version]
        references:
          - entity: MediaAsset
            owned_by: Media
            relationship: mỗi Project có thể có ảnh bìa và dùng nhiều ảnh trong nội dung
      - name: Post
        identifier: id
        attributes: [slug, status, scheduledAt, publishedAt, title, excerpt, body, tags, cover, deletedAt, version]
        references:
          - entity: MediaAsset
            owned_by: Media
            relationship: mỗi Post có thể có ảnh bìa và dùng nhiều ảnh trong nội dung
      - name: SitePage
        identifier: slug
        attributes: [status, title, body, version]

  - name: Identity
    summary: Sở hữu tài khoản admin duy nhất, đăng nhập, 2FA, mã khôi phục, phiên và nhật ký bảo mật.
    behaviour: >
      Tài khoản admin duy nhất được tạo bằng lệnh seed chạy một lần với mật khẩu qua biến môi trường; chạy lại không tạo tài khoản thứ hai và không ghi đè (FR5.2, US3.2).
      Lần đăng nhập đầu bắt buộc thiết lập 2FA và cấp đúng 10 mã khôi phục dùng một lần (FR5.3).
      Lỗi đăng nhập luôn là lỗi chung, không lộ tài khoản có tồn tại hay không (AC3.1.3).
      Khóa đăng nhập: sau 5 lần sai liên tiếp khóa 15 phút; mỗi lần bị khóa liên tiếp tiếp theo gấp đôi thời gian, tối đa 24 giờ; đăng nhập đúng thì đặt lại bộ đếm; mỗi lần khóa ghi vào nhật ký bảo mật (Q3).
      Phiên hết hạn sau 8 giờ không hoạt động và tối đa 7 ngày từ lúc đăng nhập; cookie `HttpOnly`, `Secure`, `SameSite` (FR5.4, NFR6).
      Mất cả thiết bị 2FA và hết mã khôi phục: một lệnh trên VPS (cần quyền SSH của user `deploy`) đặt lại 2FA, buộc thiết lập lại và cấp 10 mã mới, ghi nhật ký bảo mật; không có đường nào qua web (Q4).
      Cung cấp việc kiểm tra phiên admin cho mọi endpoint quản trị của các component khác.
    responsibilities:
      - Seed tài khoản, đăng nhập, khóa đăng nhập, 2FA, mã khôi phục, phiên
      - Lệnh đặt lại 2FA trên VPS
      - Kiểm tra phiên cho endpoint quản trị
      - Ghi nhật ký sự kiện bảo mật
    depends_on: []
    dependents:
      - component: AdminApp
        interaction: Đăng nhập, thiết lập 2FA, hiển thị mã khôi phục, kết thúc phiên
      - component: Content
        interaction: Xác thực phiên cho endpoint quản trị
      - component: Media
        interaction: Xác thực phiên cho endpoint quản trị
      - component: Contact
        interaction: Xác thực phiên cho inbox
      - component: Analytics
        interaction: Xác thực phiên cho dashboard
      - component: LaunchReadiness
        interaction: Xác thực phiên cho kiểm tra ra mắt
    external_dependencies:
      - name: PostgreSQL 17 (host)
        kind: database
        purpose: Lưu tài khoản, mã khôi phục, phiên, nhật ký bảo mật
      - name: Cloudflare Access
        kind: other
        purpose: Lớp bảo vệ thứ nhất, đứng trước đăng nhập của ứng dụng
    entities:
      - name: AdminAccount
        identifier: id
        attributes: [username, passwordHash, twoFactorSecret, twoFactorEnabled, failedAttempts, lockedUntil, lockLevel]
      - name: RecoveryCode
        identifier: id
        attributes: [codeHash, usedAt]
        references:
          - entity: AdminAccount
            owned_by: Identity
            relationship: mỗi mã khôi phục thuộc về một tài khoản admin
      - name: AdminSession
        identifier: id
        attributes: [tokenHash, issuedAt, lastActiveAt, expiresAt]
        references:
          - entity: AdminAccount
            owned_by: Identity
            relationship: mỗi phiên thuộc về một tài khoản admin
      - name: SecurityEvent
        identifier: id
        attributes: [kind, occurredAt, detail]

  - name: Media
    summary: Sở hữu ảnh đã tải lên, việc xử lý ảnh, đường dẫn công khai ổn định và việc theo dõi ảnh đang được dùng ở đâu.
    behaviour: >
      Chỉ nhận ảnh JPEG, PNG, WebP, GIF; từ chối mọi loại khác, trong đó có SVG, và file lớn hơn 5 MB trước khi lưu (FR7.1, FR7.2).
      Ảnh được nén và chuyển sang WebP; file gốc không phục vụ ra public (FR7.3).
      Lưu vào RustFS và phục vụ qua đường dẫn công khai ổn định không đổi sau deploy (FR7.4, AC3.16.1).
      Mỗi ảnh có chú thích thay thế (alt) song ngữ, bắt buộc nhập trước khi đưa vào bài.
      Theo dõi nơi ảnh đang được dùng từ các đăng ký của Content. Xóa ảnh đang được dùng bị chặn: trả danh sách nội dung đang dùng, chỉ cho xóa sau khi gỡ ảnh khỏi các nội dung đó (Q8).
      Media không gọi ngược Content: tham chiếu từ MediaUsage tới nội dung chỉ là định danh lưu sẵn.
      Endpoint quản trị yêu cầu phiên hợp lệ của Identity.
    responsibilities:
      - Kiểm tra loại và kích thước, nén, chuyển WebP, lưu trữ
      - Đường dẫn công khai ổn định
      - Theo dõi chỗ dùng và chặn xóa ảnh đang dùng
    depends_on:
      - component: Identity
        interaction: Xác thực phiên admin cho endpoint quản trị
        style: sync
    dependents:
      - component: AdminApp
        interaction: Tải ảnh, xem và xóa media
      - component: Content
        interaction: Đăng ký, hủy đăng ký ảnh đang dùng; kiểm tra ảnh tồn tại
    external_dependencies:
      - name: PostgreSQL 17 (host)
        kind: database
        purpose: Lưu metadata ảnh và bảng ảnh đang dùng
      - name: RustFS
        kind: object-store
        purpose: Lưu file ảnh đã xử lý
      - name: Thư viện xử lý ảnh
        kind: other
        purpose: Nén và chuyển sang WebP
    entities:
      - name: MediaAsset
        identifier: id
        attributes: [storageKey, publicPath, contentType, sizeBytes, altText, uploadedAt]
      - name: MediaUsage
        identifier: id
        attributes: [usedByKind, usedById, registeredAt]
        references:
          - entity: MediaAsset
            owned_by: Media
            relationship: mỗi bản ghi đang dùng trỏ tới một ảnh
          - entity: Project
            owned_by: Content
            relationship: một bản ghi đang dùng có thể do một Project đăng ký (chỉ giữ định danh)
          - entity: Post
            owned_by: Content
            relationship: một bản ghi đang dùng có thể do một Post đăng ký (chỉ giữ định danh)
          - entity: Profile
            owned_by: Content
            relationship: một bản ghi đang dùng có thể do Profile đăng ký (chỉ giữ định danh)

  - name: Contact
    summary: Sở hữu tin nhắn liên hệ, việc chống lạm dụng ở form và việc tự xóa sau 6 tháng.
    behaviour: >
      Kiểm tra hợp lệ tên, email, nội dung ở API, xác minh Turnstile ở máy chủ, và giới hạn tần suất ở tầng API làm lớp thứ hai độc lập với Cloudflare (FR4.1, FR10.3).
      Vượt giới hạn hoặc xác minh thất bại thì trả lỗi để PublicSite hiện thông báo song ngữ và giữ nội dung (FR4.3).
      Lưu hash IP, không lưu IP thô (FR4.2, AC1.11.3).
      Inbox: xem, đánh dấu đã đọc, xóa tay bất kỳ lúc nào (FR6.5, US3.17).
      Tác vụ định kỳ xóa tin nhận quá 6 tháng; tin chưa quá hạn được giữ (FR4.4, US3.18). Tin đã xóa còn trong backup tối đa 7 ngày theo vòng xoay backup (Q9).
      Endpoint quản trị yêu cầu phiên hợp lệ của Identity.
    responsibilities:
      - Nhận, kiểm tra, lưu tin nhắn
      - Inbox cho admin
      - Tác vụ xóa sau 6 tháng
    depends_on:
      - component: Identity
        interaction: Xác thực phiên admin cho inbox
        style: sync
    dependents:
      - component: PublicSite
        interaction: Gửi tin nhắn từ form liên hệ
      - component: AdminApp
        interaction: Xem, đánh dấu đã đọc, xóa tin nhắn
    external_dependencies:
      - name: PostgreSQL 17 (host)
        kind: database
        purpose: Lưu tin nhắn
      - name: Cloudflare Turnstile
        kind: third-party-api
        purpose: Xác minh token bot ở máy chủ
    entities:
      - name: ContactMessage
        identifier: id
        attributes: [name, email, body, ipHash, receivedAt, readAt]

  - name: Analytics
    summary: Sở hữu bản ghi lượt tải CV và tổng hợp số liệu cho dashboard từ hai nguồn.
    behaviour: >
      Ghi một bản ghi cho mỗi lượt tải CV thành công kèm ngôn ngữ và `utm_campaign` đã chuẩn hóa (chữ thường, gạch nối); giá trị sai quy ước được chuẩn hóa hoặc đưa vào nhóm "không rõ"; lượt tải bị chặn tần suất không có bản ghi (FR3.2, US2.1, US2.2).
      Dashboard cơ bản: lượt xem, trang/bài xem nhiều và lượt xem theo `utm_campaign` lấy từ Umami; lượt tải CV lấy từ bản ghi của chính component (Q2). Không có phân tích nâng cao (FR9.4).
      Người chặn analytics không được Umami đếm lượt xem (giới hạn đã chấp nhận, FR9.3), nhưng lượt tải CV vẫn được ghi vì do API ghi.
      Endpoint dashboard yêu cầu phiên hợp lệ của Identity.
    responsibilities:
      - Ghi lượt tải CV
      - Chuẩn hóa `utm_campaign`
      - Tổng hợp dữ liệu Umami và lượt tải CV cho dashboard
    depends_on:
      - component: Identity
        interaction: Xác thực phiên admin cho dashboard
        style: sync
    dependents:
      - component: AdminApp
        interaction: Hiển thị dashboard
      - component: Content
        interaction: Phát sự kiện đã tải CV
    external_dependencies:
      - name: PostgreSQL 17 (host)
        kind: database
        purpose: Lưu lượt tải CV
      - name: Umami
        kind: third-party-api
        purpose: Nguồn lượt xem, trang xem nhiều, UTM
    entities:
      - name: CvDownload
        identifier: id
        attributes: [language, utmCampaign, downloadedAt]

  - name: LaunchReadiness
    summary: Chạy danh sách kiểm tra ra mắt và giữ xác nhận của người duyệt trước khi chuyển apex.
    behaviour: >
      Kiểm tra theo yêu cầu: có ít nhất 3 case study và 2 bài blog đã xuất bản, mỗi bài đủ hai ngôn ngữ; CV PDF hai ngôn ngữ sinh được; trang chính sách riêng tư đã xuất bản (FR13.1, US3.20).
      Mỗi mục báo Đạt hoặc Thiếu kèm số hiện có; thiếu bất kỳ mục nào thì không cho xác nhận chuyển apex (FR13.2, US4.6).
      Khi mọi mục đạt, người duyệt xác nhận và hệ thống lưu xác nhận kèm kết quả kiểm tra tại thời điểm đó.
      Việc bản thân kiểm tra chạy bằng script hay thủ công do Delivery Planning chốt (R-06); component này chỉ cung cấp kết quả kiểm tra và xác nhận cho admin.
      Endpoint yêu cầu phiên hợp lệ của Identity.
    responsibilities:
      - Tính kết quả từng mục kiểm tra ra mắt
      - Lưu xác nhận của người duyệt
    depends_on:
      - component: Content
        interaction: Đọc số lượng nội dung đã xuất bản theo ngôn ngữ, tình trạng CV và trang chính sách
        style: sync
      - component: Identity
        interaction: Xác thực phiên admin
        style: sync
    dependents:
      - component: AdminApp
        interaction: Chạy kiểm tra và ghi xác nhận
    external_dependencies:
      - name: PostgreSQL 17 (host)
        kind: database
        purpose: Lưu xác nhận của người duyệt
    entities:
      - name: LaunchApproval
        identifier: id
        attributes: [confirmedAt, checkResults]
```

## Component Diagram

```mermaid
graph LR
    PublicSite -->|đọc nội dung, CV| Content
    PublicSite -->|gửi tin nhắn| Contact
    AdminApp -->|đăng nhập, phiên| Identity
    AdminApp -->|CRUD, xuất bản| Content
    AdminApp -->|tải và xóa ảnh| Media
    AdminApp -->|inbox| Contact
    AdminApp -->|dashboard| Analytics
    AdminApp -->|kiểm tra ra mắt| LaunchReadiness
    Content -->|đăng ký ảnh đang dùng| Media
    Content -.->|sự kiện đã tải CV| Analytics
    Content -->|xác thực phiên| Identity
    Media -->|xác thực phiên| Identity
    Contact -->|xác thực phiên| Identity
    Analytics -->|xác thực phiên| Identity
    LaunchReadiness -->|đọc kết quả nội dung| Content
    LaunchReadiness -->|xác thực phiên| Identity
```

<!-- Text fallback: PublicSite gọi Content và Contact. AdminApp gọi Identity, Content, Media, Contact, Analytics, LaunchReadiness. Content gọi Media, Identity và phát sự kiện sang Analytics. Media, Contact, Analytics gọi Identity. LaunchReadiness gọi Content và Identity. Identity không gọi component nào. Đồ thị không có vòng. -->

## Component Summary

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| PublicSite | Web public song ngữ (Next.js) | Content, Contact | – | – |
| AdminApp | Quản trị bằng tiếng Việt (Vite + React) | Identity, Content, Media, Contact, Analytics, LaunchReadiness | – | – |
| Content | Nội dung song ngữ, xuất bản, CV PDF | Media, Analytics (sự kiện), Identity | PublicSite, AdminApp, LaunchReadiness | Profile, Experience, Skill, Project, Post, SitePage |
| Identity | Tài khoản admin, 2FA, phiên | – | AdminApp, Content, Media, Contact, Analytics, LaunchReadiness | AdminAccount, RecoveryCode, AdminSession, SecurityEvent |
| Media | Ảnh, xử lý, chỗ đang dùng | Identity | AdminApp, Content | MediaAsset, MediaUsage |
| Contact | Tin nhắn liên hệ, tự xóa 6 tháng | Identity | PublicSite, AdminApp | ContactMessage |
| Analytics | Lượt tải CV, tổng hợp dashboard | Identity | AdminApp, Content (sự kiện) | CvDownload |
| LaunchReadiness | Kiểm tra ra mắt, xác nhận | Content, Identity | AdminApp | LaunchApproval |

## Entity Ownership

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| Profile | Content | id | fullName, headline, summary, links, avatar | MediaAsset (Media) |
| Experience | Content | id | kind, organization, role, period, description, achievements, displayOrder | – |
| Skill | Content | id | name, group, displayOrder | – |
| Project | Content | id | slug, status, publishedAt, title, summary, body, metrics, productionSystemBlock, tags, cover, deletedAt, version | MediaAsset (Media) |
| Post | Content | id | slug, status, scheduledAt, publishedAt, title, excerpt, body, tags, cover, deletedAt, version | MediaAsset (Media) |
| SitePage | Content | slug | status, title, body, version | – |
| AdminAccount | Identity | id | username, passwordHash, twoFactorSecret, twoFactorEnabled, failedAttempts, lockedUntil, lockLevel | – |
| RecoveryCode | Identity | id | codeHash, usedAt | AdminAccount (Identity) |
| AdminSession | Identity | id | tokenHash, issuedAt, lastActiveAt, expiresAt | AdminAccount (Identity) |
| SecurityEvent | Identity | id | kind, occurredAt, detail | – |
| MediaAsset | Media | id | storageKey, publicPath, contentType, sizeBytes, altText, uploadedAt | – |
| MediaUsage | Media | id | usedByKind, usedById, registeredAt | MediaAsset (Media); Project, Post, Profile (Content, chỉ giữ định danh) |
| ContactMessage | Contact | id | name, email, body, ipHash, receivedAt, readAt | – |
| CvDownload | Analytics | id | language, utmCampaign, downloadedAt | – |
| LaunchApproval | LaunchReadiness | id | confirmedAt, checkResults | – |

Mỗi trường văn bản của Profile, Experience, Skill, Project, Post, SitePage có hai bản ngôn ngữ (tiếng Việt, tiếng Anh); chi tiết biểu diễn thuộc Functional Design.

## External Dependencies

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| PublicSite | Umami | third-party-api | Đo lượt xem ẩn danh bằng script |
| PublicSite | Cloudflare Turnstile | third-party-api | Widget xác minh bot |
| AdminApp | Cloudflare Access | other | Lớp bảo vệ thứ nhất |
| Content | PostgreSQL 17 (host) | database | Lưu nội dung |
| Content | QuestPDF | other | Sinh CV PDF |
| Identity | PostgreSQL 17 (host) | database | Lưu tài khoản, phiên, nhật ký bảo mật |
| Identity | Cloudflare Access | other | Lớp bảo vệ thứ nhất |
| Media | PostgreSQL 17 (host) | database | Lưu metadata và chỗ đang dùng |
| Media | RustFS | object-store | Lưu file ảnh |
| Media | Thư viện xử lý ảnh | other | Nén, chuyển WebP |
| Contact | PostgreSQL 17 (host) | database | Lưu tin nhắn |
| Contact | Cloudflare Turnstile | third-party-api | Xác minh token ở máy chủ |
| Analytics | PostgreSQL 17 (host) | database | Lưu lượt tải CV |
| Analytics | Umami | third-party-api | Nguồn lượt xem và UTM |
| LaunchReadiness | PostgreSQL 17 (host) | database | Lưu xác nhận |

Backup và khôi phục (FR11), deploy (FR12), uptime, log và Cloudflare ở biên (US1.16) là hạ tầng và quy trình, không phải component; chúng thuộc Infrastructure Design và các stage vận hành. Heartbeat báo lỗi backup ([Q10]) là một lệnh gọi từ tác vụ backup tới dịch vụ giám sát bên ngoài, cũng nằm ở đó.

## Rationale

| Component | Vì sao là một khối riêng |
|---|---|
| PublicSite | Ứng dụng riêng, chạy trên Next.js với yêu cầu hiệu năng Lighthouse ≥ 95 (NFR1); đổi theo thiết kế public. |
| AdminApp | Ứng dụng riêng (Vite + React), đối tượng dùng khác (chủ site), phụ thuộc cả sáu backend, đổi theo nhu cầu vận hành. |
| Content | Vòng đời chung: soạn, xuất bản, lịch, xóa mềm; cùng quy tắc slug, phiên bản, song ngữ. Tốc độ đổi cao nhất (U2, U3, U6, U7). |
| Identity | Mối quan tâm bảo mật riêng, dữ liệu nhạy cảm (mật khẩu, 2FA), đổi chậm và cần cô lập khỏi nội dung. |
| Media | Vòng đời file và xử lý ảnh khác nội dung; có theo dõi chỗ dùng; liên quan RustFS và backup media. |
| Contact | Dữ liệu cá nhân của người ngoài, có vòng đời tự xóa 6 tháng và chống lạm dụng riêng (NFR7). |
| Analytics | Hai nguồn dữ liệu (Umami và bản ghi tải CV), chỉ đọc là chính, có thể làm sau các khối khác (U9). |
| LaunchReadiness | Đọc chéo nhiều khối và giữ một sự thật riêng (xác nhận của người duyệt); đổi theo điều kiện ra mắt, không theo nội dung. |

**Phương án đã cân nhắc ([Q1]).** Chọn phương án A (tám component), chi tiết ở ADR-001. Alternatives Rejected: phương án B (năm component, gộp Content với Media và Contact, gộp Analytics với LaunchReadiness) bị loại vì Content phình to và gộp thứ có vòng đời khác nhau (ảnh, tin nhắn tự xóa); phương án C (một backend "Core") bị loại vì không có ranh giới nội bộ nên các Unit U2–U9 sửa chung một khối và dễ phụ thuộc lẫn nhau. Đồ thị gọi giữa các component không có vòng: tham chiếu từ MediaUsage tới nội dung chỉ là định danh lưu sẵn, Media không gọi ngược Content.

**Tương tác không đồng bộ.** Chỉ có một cạnh kiểu sự kiện: Content phát "đã tải CV" sang Analytics để lỗi ghi số liệu không làm hỏng việc tải CV của khách; các cạnh còn lại là gọi đồng bộ.

## Assumptions & Open Questions

### Assumptions

- Trang chính sách riêng tư là một thực thể SitePage thuộc Content (có trạng thái xuất bản, hai ngôn ngữ) để LaunchReadiness kiểm tra được; màn hình admin để sửa trang này chưa có trong mockup. [assumption]
- Việc làm mới cache trang public sau khi lưu là trách nhiệm của Content (kích hoạt làm mới), còn cơ chế cụ thể (ISR theo yêu cầu, thời gian sống cache) do NFR Design và Functional Design chốt. [assumption]
- Các con số khóa đăng nhập (5 lần, 15 phút, gấp đôi, tối đa 24 giờ) và thời gian giữ backup 7 ngày là đề xuất của bước này mà bạn đã chọn ở [Q3] và [Q9]. [assumption]

### Open questions

- **OQ-DD1** Trang chính sách riêng tư được soạn ở đâu (admin hay chỉ là file trong mã nguồn) chưa chốt; ảnh hưởng tới có cần màn hình admin cho SitePage hay không. Chốt ở Functional Design hoặc Units Generation.
- **OQ-DD2** Việc đổi slug sau khi đã xuất bản (có chuyển hướng từ slug cũ hay không) chưa được quyết định; liên quan link CV đã gửi. Chốt ở Functional Design.
- **OQ-DD3** Kênh báo lỗi cho các tác vụ định kỳ khác ngoài backup (xóa tin nhắn sau 6 tháng, xuất bản theo lịch) chưa chốt. Chốt ở NFR Design.
- **OQ-DD4** Cách lệnh đặt lại 2FA ([Q4]) được đóng gói và triển khai (lệnh trong image `migrator` hay công cụ riêng) chốt ở Units Generation và Infrastructure Design.

## Sources

- `inception/requirements-analysis/requirements.md` (FR1–FR13, NFR1–NFR12, OQ4)
- `inception/user-stories/stories.md` (US1.1–US4.10)
- `inception/practices-discovery/team-practices.md`
- `inception/domain-design/domain-design-questions.md` ([Q1]–[Q11])
- `inception/refined-mockups/mockups.md`
- `docs/ideation/scope-definition/intent-backlog.md`
- `docs/01-guideline-ky-thuat.md`
