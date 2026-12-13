# Architecture Decision Records – U6 Admin Content

Nguồn: `components.md` (cùng thư mục), `inception/requirements-analysis/requirements.md`, `domain-design-questions.md` ([Q1]–[Q5]) và các ADR của chương trình (`docs/inception/domain-design/decisions.md`: ADR-001, ADR-006 đến ADR-009 của chương trình) cùng ADR của U5 (`docs/u5-media/inception/domain-design/decisions.md`), được giữ nguyên hiệu lực. Để không trùng số với ADR của chương trình và của U5, các ADR dưới đây dùng tiền tố `U6-`; mọi tham chiếu tới ADR khác luôn ghi tiền tố nguồn ("của chương trình", "của U5"). Chúng được ghi sau khi chủ site xác nhận tóm tắt quyết định.

## U6-ADR-001: Content dựng, làm sạch và kiểm tra Markdown phía máy chủ; PublicSite dựng riêng

## Status: Accepted

- **Context** — AC2.1.3 đòi xem trước ở admin và trang công khai cho cùng cấu trúc HTML đầu ra; NFR6 đòi làm sạch nội dung; FR6E.3 đòi từ chối khi lưu thành phần ngoài danh sách kèm vị trí. Content là mã .NET còn web và admin là TypeScript, nên một thư viện dựng dùng chung không dùng được ở cả ba nơi. [Q1]
- **Decision** — Content dựng, làm sạch và kiểm tra Markdown phía máy chủ, và cung cấp endpoint xem trước cho AdminApp; bước kiểm tra khi lưu và xem trước dùng cùng một bộ dựng. PublicSite dựng riêng bằng mã Next.js. Phần dùng chung giữa Content và PublicSite chỉ là dữ liệu danh sách thành phần được phép. Không có khối `ContentRendering` dùng chung.
- **Consequences** — Tích cực: xem trước và kiểm tra lúc lưu không thể lệch nhau (cùng một bộ dựng); AdminApp không cần mang bộ dựng Markdown. Tiêu cực: xem trước cần gọi API khi người dùng gõ (ngưỡng độ trễ, giới hạn tần suất và dùng chung giới hạn kích thước với endpoint lưu chốt ở NFR Design, OQ-U6-8); trang công khai và xem trước vẫn do hai bộ dựng khác nhau xử lý nên có thể lệch cấu trúc HTML (AC2.1.3). Vì vậy OQ-U6-6 là điều kiện chặn của Functional Design: phải chốt cách dùng chung danh sách thành phần và một ràng buộc kiểm thử dùng chung bộ mẫu cho cả hai phía.
- **Alternatives Rejected** — Khối `ContentRendering` dùng chung bằng TypeScript: gọn cho web và admin nhưng Content (.NET) không dùng được bộ dựng nên kiểm tra khi lưu vẫn cần bộ phân tích riêng và có thể lệch với xem trước (phương án ban đầu, bị loại sau review). Hai thư viện riêng với kiểm thử so sánh: không cần gọi API khi xem trước nhưng dễ lệch dần.

## U6-ADR-002: CacheRefresh là component riêng, đường làm mới của site web là phụ thuộc ngoài

## Status: Accepted

- **Context** — Sau khi lưu, Content phải làm mới trang công khai trong ≤ 10 giây (NFR2, FR6H.1). PublicSite đã gọi Content để đọc nội dung, nên nếu CacheRefresh gọi PublicSite thì Content, CacheRefresh và PublicSite tạo thành một vòng. U7 (lịch xuất bản) cũng cần làm mới cache mà không có lần lưu nào kích hoạt. [Q2] [Q5]
- **Decision** — `CacheRefresh` là một component nhận tín hiệu từ Content (kiểu sự kiện, trong tiến trình). Đường làm mới có ký của site web được khai là phụ thuộc ngoài của CacheRefresh, không phải cạnh gọi tới PublicSite, nên đồ thị component không có vòng. Thất bại sau tối đa 3 lần thử chỉ ghi cảnh báo, không hoàn tác bản lưu. Chấp nhận rủi ro mất tín hiệu khi tiến trình dừng giữa lúc lưu xong và lúc làm mới (không có hàng đợi bền); cách bù chốt ở NFR Design (OQ-U6-7).
- **Consequences** — Tích cực: tách mối quan tâm làm mới khỏi quy tắc nội dung, U7 gọi lại từ job hẹn giờ; đồ thị không có vòng. Tiêu cực: thêm một component và một ranh giới; liên hệ giữa CacheRefresh và PublicSite chỉ là hợp đồng HTTP có ký (contract C8 của chương trình, PublicSite là bên cung cấp, U6 dùng lại không đổi), không hiện trong đồ thị; tín hiệu mất khi tiến trình dừng làm trang công khai giữ nội dung cũ cho tới khi cache tự hết hạn.
- **Alternatives Rejected** — Chỉ là phụ thuộc ngoài của Content (không có component): ít khối hơn nhưng Content tự lo dựng tag, gửi, thử lại, ghi cảnh báo. CacheRefresh gọi PublicSite như một component và ghi vòng cố ý: đúng về mặt dòng gọi nhưng thêm một ngoại lệ vào quy tắc không vòng.

## U6-ADR-003: Giữ một component Content cho cả năm loại nội dung

## Status: Accepted

- **Context** — Dự án và trang chính sách có slug, nháp, xuất bản theo ngôn ngữ và (Dự án) thùng rác; Hồ sơ, Kinh nghiệm, Kỹ năng chỉ lưu và xóa hẳn. Cả năm chung khóa phiên bản (FR6B.1), chung nguồn dữ liệu của CV PDF và chung đường làm mới. [Q3]
- **Decision** — Content sở hữu cả năm loại như ADR-001 của chương trình; hai nhóm quy tắc là hai nhóm hành vi bên trong component. Trang chính sách là tập cố định có slug đặt sẵn và bất biến; định danh của `SitePage` là `id` bất biến, slug chỉ là thuộc tính, để `MediaUsage` tham chiếu không gãy khi slug của Dự án đổi (slug của trang chính sách không đổi).
- **Consequences** — Tích cực: một chỗ cho khóa phiên bản, đăng ký ảnh và làm mới; không thêm ranh giới. Tiêu cực: Content lớn hơn; nếu hai nhóm lệch nhau nhiều sau này có thể tách (đảo ngược được vì chỉ là ranh giới trong mã).
- **Alternatives Rejected** — Tách `PublishedContent` và `ProfileContent`: ranh giới sạch theo vòng đời nhưng nhân đôi khóa phiên bản và đường làm mới, và CV PDF phải đọc qua hai component mà chưa có thay đổi độc lập nào đòi hỏi.

## U6-ADR-004: Các phần dùng chung của màn hình soạn là module nội bộ của AdminApp

## Status: Accepted

- **Context** — Tab ngôn ngữ, ô slug, hộp xung đột, banner bản chưa lưu, hộp chọn ảnh, xác nhận xóa dùng cho cả năm màn hình soạn của U6 và Blog của U7; chương trình đã chốt không có package `ui` dùng chung giữa web và admin. [Q4]
- **Decision** — Một module nội bộ trong AdminApp (không phải component riêng); mỗi loại nội dung là một feature gọi module đó.
- **Consequences** — Tích cực: không thêm package hay ranh giới phát hành; tái dùng được ở U7. Tiêu cực: phải giữ module này độc lập với từng feature để không import chéo (hiện `ModalDialog` và `pageOf` đang import chéo giữa feature).
- **Alternatives Rejected** — Package dùng chung trong monorepo: tách bạch hơn nhưng thêm chi phí phát hành khi chỉ có AdminApp dùng.

## U6-ADR-005: Content đăng ký mọi chỗ dùng ảnh, Media không gọi ngược Content

## Status: Accepted

- **Context** — U6 thêm ba nơi dùng ảnh ngoài ảnh bìa Dự án: ảnh trong nội dung Dự án, ảnh trong trang chính sách, ảnh đại diện Hồ sơ (FR6F.1). ADR-009 của chương trình và ADR-001 của U5 đã chốt Media sở hữu việc theo dõi chỗ dùng và không gọi ngược Content; chặn xóa ảnh (FR7.4) cần mọi chỗ dùng có dòng đăng ký.
- **Decision** — Content là nơi gọi đăng ký và hủy đăng ký chỗ dùng với Media, trong cùng giao dịch với lần ghi nội dung (FR6F.2); `MediaUsage` tham chiếu Dự án, trang chính sách và Hồ sơ chỉ bằng định danh. Cách mở rộng loại chỗ dùng ở DB và mã chốt ở Functional Design (OQ-U6-2).
- **Consequences** — Tích cực: đồ thị gọi không vòng; xóa ảnh luôn thấy mọi chỗ dùng. Tiêu cực: thêm loại chỗ dùng cần migration tương thích ngược và nới ràng buộc một chỗ dùng cho mỗi dự án hiện có.
- **Alternatives Rejected** — Để Media tự quét nội dung tìm ảnh: tập trung nhưng Media phải đọc dữ liệu của Content, phá ranh giới sở hữu. Chỉ chặn bằng khóa ngoại ở DB: không liệt kê được nơi dùng cho người dùng.

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

- **OQ-U6-1** đến **OQ-U6-5** như ở `components.md`, chốt ở Functional Design.
- **OQ-U6-6** Cách dùng chung danh sách thành phần được phép giữa Content và PublicSite, và ràng buộc kiểm thử bảo đảm cùng kết quả ở cả hai phía (U6-ADR-001); chốt ở Functional Design hoặc NFR Design.
- **OQ-U6-7** Cách bù khi tín hiệu làm mới cache bị mất lúc tiến trình dừng (U6-ADR-002); chốt ở NFR Design.
- **OQ-U6-8** Ngưỡng độ trễ, giới hạn tần suất và giới hạn kích thước của endpoint xem trước Markdown (U6-ADR-001); chốt ở NFR Design.
