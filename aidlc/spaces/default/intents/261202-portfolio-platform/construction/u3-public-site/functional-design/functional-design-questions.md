# Câu hỏi Functional Design – u3-public-site

Phạm vi: các trang public song ngữ (P1 Trang chủ, P2 Danh sách dự án, P3 Chi tiết dự án, P6 CV, P8 Chính sách riêng tư, P9 Chưa có bản ngôn ngữ và 404), điều khiển header, nút tải CV, làm mới cache, sinh CV PDF trong API (hợp đồng C3, C8, C11). Story: US1.1–US1.7, US1.9, US1.10, US1.13, US1.15, US1.17 và các phần US1.14, US2.2 thuộc Unit này. Chỉ hỏi những điểm tài liệu đã duyệt chưa chốt.

## Q1. [Chủ sản phẩm] Mức hỗ trợ Markdown/MDX khi hiển thị thân bài

API trả Markdown/MDX nguyên văn (U2); web dựng và làm sạch. Thân dự án (P3) và trang chính sách (P8) cần hiển thị; blog (U7) cần thêm khối mã và sơ đồ.

A. Markdown mở rộng (GFM: bảng, danh sách, khối mã có nhãn ngôn ngữ, ảnh, liên kết); không chạy biểu thức hay import MDX; sơ đồ kiến trúc là ảnh của Media (U5). MDX thành phần riêng nếu cần do U7 bổ sung (đề xuất)
B. Như A, thêm một danh sách thành phần MDX cố định (Callout, Metric, Diagram) ngay ở U3
C. MDX đầy đủ, biên dịch lúc chạy
X. Other (please specify)

[Answer]: A

## Q2. [Chủ sản phẩm] Nguồn của khối "Số liệu thật" và "Site này là hệ thống production" ở trang chủ

U2 chưa có trường cho hai khối này; số liệu của dự án (`metrics`) và cờ `featured` đã có. Uptime 30 ngày lấy từ dịch vụ ngoài VPS chưa có (chốt ở Infrastructure/Operation).

A. "Số liệu thật" lấy `metrics` của các dự án nổi bật (tối đa ba số, kèm liên kết tới case study chứa nó); khối "hệ thống production" là chữ cố định song ngữ trong web, liên kết tới case study cấu hình bằng slug; uptime hiện "Đang cập nhật" cho tới khi có nguồn (đề xuất)
B. Thêm trang tĩnh `home` trong SitePage để chủ site sửa hai khối này trong admin (cần U6)
C. Bỏ khối uptime khỏi trang chủ cho tới khi có nguồn
X. Other (please specify)

[Answer]: A

## Q3. [Kiến trúc] Thời gian làm mới cache của web

Lệnh làm mới theo yêu cầu (C8) là đường chính để nội dung đổi hiện trong ≤ 10 giây (NFR2). Nếu web không nhận được lệnh, cần thời gian sống an toàn của cache (câu hỏi mở C8).

A. Cache theo thẻ, làm mới theo yêu cầu; thời gian sống an toàn 60 giây; nội dung đổi hiện trong ≤ 10 giây khi lệnh làm mới thành công, trễ tối đa 60 giây khi không (đề xuất)
B. Thời gian sống 10 giây cho mọi trang, không dựa vào lệnh làm mới: luôn đúng ≤ 10 giây nhưng API bị gọi nhiều hơn
C. Thời gian sống an toàn 5 phút
X. Other (please specify)

[Answer]: A

## Q4. [Kiến trúc] Khi API không phản hồi

C1 quy định web phục vụ bản cache cuối của trang; trang chưa có cache thì trả lỗi theo C10.

A. Phục vụ bản cache cuối không giới hạn thời gian; trang chưa có cache hiện trang "tạm thời không tải được" song ngữ với mã 503, không phải 404 (đề xuất)
B. Bản cache cuối chỉ giữ tối đa 24 giờ rồi hiện trang lỗi
C. Không giữ bản cũ; luôn hiện trang lỗi khi API lỗi
X. Other (please specify)

[Answer]: A

## Q5. [Thiết kế] Cách nút tải CV hiện thông báo khi bị giới hạn tần suất

US1.10 đòi thông báo ngay trong trang khi API trả 429; liên kết tải trực tiếp sẽ đưa người xem sang trang JSON lỗi.

A. Nút gọi API bằng JavaScript rồi lưu file; 429 hoặc lỗi thì hiện thông báo tại chỗ (có thời gian chờ từ `Retry-After`); khi tắt JavaScript nút là liên kết tải trực tiếp (đề xuất)
B. Luôn là liên kết tải trực tiếp; vượt giới hạn thì người xem thấy phản hồi lỗi của API
X. Other (please specify)

[Answer]: A

## Q6. [Chủ sản phẩm] Khi nào một ngôn ngữ của CV được coi là "sinh được"

AC1.9.3: thiếu bản PDF của ngôn ngữ đang xem thì ẩn nút và báo rõ; API trả 404 `cv_unavailable` khi thiếu dữ liệu. Cần một quy tắc chung cho trang CV và việc sinh PDF.

A. Profile có tên, tóm tắt và ít nhất một mục kinh nghiệm có chức danh và tổ chức bằng ngôn ngữ đó; mục thiếu ngôn ngữ bị bỏ khỏi bản CV của ngôn ngữ đó (đề xuất)
B. Chỉ cần tên và tiêu đề (headline) bằng ngôn ngữ đó; mục thiếu ngôn ngữ bị bỏ
C. Mọi mục hiển thị trên trang CV đều phải có đủ ngôn ngữ đó, thiếu một mục là không sinh
X. Other (please specify)

[Answer]: A

## Q7. [Thiết kế] Mục menu và footer của tính năng chưa xây

P4 Blog, P7 Liên hệ và RSS thuộc U7, U8; menu phải ẩn hoặc báo đúng cho tới khi các Unit đó xong.

A. Cấu hình bật/tắt theo tính năng trong web (blog, liên hệ, RSS mặc định tắt); mục tắt không hiện ở menu, footer, sitemap và đường dẫn trả 404; Unit tương ứng bật khi xong (đề xuất)
B. Hiện mọi mục; trang chưa xây có thông báo "sắp ra mắt"
X. Other (please specify)

[Answer]: A

## Q8. [Chủ sản phẩm] Chọn ngôn ngữ khi người xem vào lần đầu

FR1.1: tiếng Anh ở `/`, tiếng Việt ở `/vi`.

A. Ngôn ngữ chỉ theo đường dẫn, không tự chuyển theo trình duyệt hay lựa chọn đã lưu; liên kết đã gửi luôn mở đúng bản (đề xuất)
B. Lần đầu vào `/` thì gợi ý (không tự chuyển) sang tiếng Việt khi trình duyệt dùng tiếng Việt
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

Câu trả lời của bạn:

- Thân bài hiển thị Markdown mở rộng (GFM), không chạy biểu thức hay import MDX; sơ đồ là ảnh từ Media
- Trang chủ: "Số liệu thật" lấy từ `metrics` dự án nổi bật; khối "hệ thống production" là chữ cố định song ngữ; uptime hiện "Đang cập nhật" cho tới khi có nguồn
- Cache theo thẻ, làm mới theo yêu cầu, thời gian sống an toàn 60 giây
- API không phản hồi: phục vụ bản cache cuối không giới hạn; chưa có cache thì trang 503 song ngữ
- Nút tải CV gọi API bằng JavaScript và báo giới hạn tần suất tại chỗ; tắt JavaScript thì là liên kết trực tiếp
- CV sinh được khi có tên, tóm tắt và ít nhất một kinh nghiệm đủ chức danh và tổ chức trong ngôn ngữ đó; mục thiếu ngôn ngữ bị bỏ
- Blog, Liên hệ, RSS bật/tắt theo tính năng, mặc định tắt (ẩn ở menu, footer, sitemap; đường dẫn 404)
- Ngôn ngữ chỉ theo đường dẫn, không tự chuyển

[Answer]: Looks correct
