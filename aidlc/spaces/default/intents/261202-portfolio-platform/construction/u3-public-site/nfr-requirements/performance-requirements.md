# Performance Requirements – u3-public-site

Đầu vào: `functional-spec.md`, `frontend-components.md`, `requirements.md`, `contract-summary.md` và [Q1], [Q3], [Q5] trong `nfr-requirements-questions.md`. Các mục tiêu của U1 và U2 (NFR1.1–NFR1.10, NFR2.1, NFR3.1–NFR3.9, NFR9.1–NFR9.14) vẫn áp dụng; Unit này thêm các mục dưới đây.

## Mục tiêu

| ID | Yêu cầu | Cách đo |
|---|---|---|
| NFR1.11 | Trang chủ (tiếng Anh và tiếng Việt), danh sách dự án, một chi tiết dự án, CV và chính sách đạt Lighthouse ≥ 95 ở cả bốn hạng mục (Performance, Accessibility, Best Practices, SEO) với hồ sơ điện thoại mặc định; ba lần chạy mỗi trang, lấy trung vị [Q5] | Lighthouse CI trên image sẽ deploy, chạy trong mạng Compose bằng service `lighthouse` có sẵn; dữ liệu mẫu của U2 |
| NFR1.12 | Mã JavaScript phía trình duyệt chỉ gồm các thành phần tương tác của PS30 (chuyển sáng/tối, menu ngăn, nút tải CV, lọc tag, đoạn sáng/tối chạy sớm); mỗi trang U3 tải không quá 150 KB JavaScript đã nén | Bảng kích thước JavaScript theo trang trong kết quả `next build`, kiểm bằng script so với ngưỡng |
| NFR1.13 | Web trả trang dựng từ dữ liệu đã có (cache của Next.js hoặc bản tốt cuối) với p95 ≤ 200 ms ở tải đỉnh 50 yêu cầu mỗi giây của NFR9.3; trang được dựng động cho mỗi yêu cầu vì CSP dùng nonce (NFR Design Q1) | Script đo phía máy khách trong mạng Compose (`scripts/measure-web.ps1`), kèm `docker stats` cho CPU |
| NFR1.14 | CV PDF: p95 ≤ 500 ms khi đã có trong bộ nhớ của api, ≤ 3 giây khi phải sinh mới; tối đa một lần sinh đồng thời cho mỗi ngôn ngữ, yêu cầu đến sau chờ kết quả của lần đang sinh [Q1]. Đây là ngoại lệ có chủ đích và duy nhất của quy tắc "API không giữ cache nội dung" (NFR2.1, NFR1.10 của U2): chỉ PDF được giữ, mọi điểm đọc JSON vẫn đọc thẳng từ database | Test tích hợp với đồng hồ đo; test đồng thời hai yêu cầu cùng ngôn ngữ chỉ sinh một lần |
| NFR1.15 | CV PDF trong bộ nhớ gắn với dấu nhận dạng tính từ chính nội dung dữ liệu CV (băm của các trường Profile, Experience, Skill được dùng, kể cả số lượng và thứ tự), không dựa vào `updated_at`, nên xóa hoặc đổi thứ tự cũng làm đổi dấu; dữ liệu đổi thì yêu cầu kế tiếp không bao giờ nhận PDF cũ | Test tích hợp: sửa, xóa, đổi thứ tự rồi tải lại, nội dung đổi |
| NFR1.18 | Sinh PDF có thời gian chờ tối đa 10 giây; quá hạn hoặc lỗi thì trả 500 `internal_error` theo C10 không lộ chi tiết và không lưu kết quả lỗi vào bộ nhớ (yêu cầu kế tiếp thử sinh lại); yêu cầu đang chờ lần sinh bị lỗi nhận cùng lỗi, không treo | Test với trình sinh giả lỗi và treo |
| NFR1.16 | `GET /api/public/cv/availability` (PS36) p95 ≤ 300 ms (NFR1.2) và không sinh PDF; chỉ kiểm điều kiện PS14 trên dữ liệu | Test tích hợp: số lần sinh PDF bằng 0 |
| NFR1.17 | Phản hồi `cv.pdf` không được cache bởi trình duyệt hay trung gian (`Cache-Control: no-store`) để mỗi lượt tải đi qua giới hạn tần suất và sự kiện đếm | Test header |
| NFR2.2 | Ngân sách 10 giây của NFR2 được bảo đảm khi lệnh làm mới thành công ở lần thử đầu: tối đa 2 giây để lệnh tới web (NFR3.11), web xử lý với p95 ≤ 500 ms, rồi lần tải kế tiếp dựng lại trang bằng dữ liệu mới trong ≤ 3 giây (API đọc p95 ≤ 300 ms, NFR1.2, các lần lấy dữ liệu của một trang chạy song song). Khi lần thử đầu lỗi và phải thử lại (tối đa 6,7 giây cho lệnh tới), NFR2 không còn được bảo đảm; áp NFR2.3 | Test tích hợp web với API giả và đồng hồ giả |
| NFR2.3 | Khi lệnh làm mới không tới web, nội dung cũ chỉ tồn tại tối đa 60 giây (thời gian sống an toàn, D3); đây là giới hạn trên của NFR2 khi sự cố | Test với đồng hồ giả: không có lệnh, sau 60 giây trang dựng lại |

## Ngân sách thời gian và thử lại

| ID | Yêu cầu | Cách đo |
|---|---|---|
| NFR3.10 | Mỗi lần lấy dữ liệu của web chờ API tối đa 2 giây (NFR3.6) và thử lại một lần sau 200 ms cho yêu cầu đọc (`GET`) [Q3]; các lần lấy của một trang chạy song song và cả lần dựng có hạn tổng 4,5 giây, quá hạn là coi như lỗi. Khi lỗi: bản cache cuối nếu có (phục vụ ngay, việc dựng lại chạy nền), không thì trang 503 (PS20). Điều này thay NFR1.4 và NFR3.3 của U1 cho các trang U3: trang không còn trả 200 "unavailable" mà trả bản cache cuối hoặc 503 | Test với API giả bị treo và API giả lỗi lần đầu |
| NFR3.12 | Bộ ngắt mạch ở web: sau 5 lần gọi API lỗi liên tiếp, trong 10 giây kế tiếp các trang cần dữ liệu mới không gọi API mà đi thẳng sang cache cuối hoặc 503, rồi thử lại một lần; nhờ đó khi API ngừng, tải 50 yêu cầu mỗi giây không dồn hàng trăm yêu cầu treo | Test với API giả ngừng: số lời gọi tới API giả bị giới hạn |
| NFR3.11 | API gọi `/internal/revalidate` chờ 2 giây mỗi lần, tối đa 3 lần cách nhau 200 ms rồi 500 ms [Q3]; việc gọi chạy sau khi lưu đã thành công và không làm chậm phản hồi lưu; lỗi chỉ ghi log | Test với web giả chậm hoặc lỗi |

## Tài nguyên

| ID | Yêu cầu | Cách đo |
|---|---|---|
| NFR9.15 | Sinh PDF nằm trong giới hạn RAM 448 MB của api (NFR9.1): đỉnh dùng thêm khi sinh ≤ 64 MB, không làm api khởi động lại ở tải của NFR1.13 cộng một lần sinh | `docker stats` trong phép đo; số lần khởi động lại api bằng 0 |
| NFR9.17 | Container web giữ giới hạn 448 MB hiện có và CPU 1,5; bộ nhớ của cả container (gồm tmpfs `.next/cache` 64 MB) ≤ 380 MB ở tải của NFR1.13 và không khởi động lại | `docker stats` và số lần khởi động lại web trong phép đo |
| NFR9.16 | Bộ nhớ giữ PDF chứa tối đa phiên bản hiện tại của mỗi ngôn ngữ (hai mục); không tăng theo số lượt tải | Test tích hợp: số mục không đổi sau nhiều lần tải |

## Assumptions & Open Questions

### Assumptions

- Ngưỡng 150 KB JavaScript (NFR1.12), p95 200 ms cho trang cache (NFR1.13), đỉnh 64 MB khi sinh PDF (NFR9.15) và bỏ cache của `cv.pdf` (NFR1.17) là đề xuất của bước này; chưa được chủ site xác nhận riêng. [assumption]
- Lời gọi làm mới chạy sau khi lưu thành công và không chặn phản hồi lưu (NFR3.11) là đề xuất của bước này theo C8 ("lưu vẫn thành công"). [assumption]
- Số đo thời gian chạy bằng script ở máy dev như U2, không đưa vào `verify.ps1` vì phụ thuộc máy; Lighthouse CI chạy khi có `test.yml`. [assumption]

### Open questions

- Cách đo p95 của web (log của web hay đo ngoài) chốt ở NFR Design.
- Việc `test.yml` có chạy phép đo thời gian hay không quyết ở CI Pipeline.

## Sources

- `construction/u3-public-site/functional-design/functional-spec.md`
- `inception/requirements-analysis/requirements.md` (NFR1, NFR2, NFR3, NFR9)
- `inception/contract-design/contract-summary.md` (C1, C3, C8)
- `construction/u3-public-site/nfr-requirements/nfr-requirements-questions.md` ([Q1], [Q3], [Q5])
