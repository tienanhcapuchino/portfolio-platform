# Tech Stack Decisions – u3-public-site

Đầu vào: `functional-spec.md`, `frontend-components.md`, `requirements.md` và [Q5]–[Q7] trong `nfr-requirements-questions.md`. Stack của U1 và U2 (NFR12.3–NFR12.8, NFR9.8, NFR10.7, NFR5.1, NFR8.1) giữ nguyên; bảng dưới chỉ ghi phần U3 thêm hoặc chốt.

## Quyết định

| ID | Quyết định | Lý do | Phương án đã loại |
|---|---|---|---|
| NFR12.13 | Web dùng Next.js App Router: thành phần máy chủ, dữ liệu lấy bằng `fetch` có thẻ cache và thời gian sống an toàn 60 giây, làm mới bằng `revalidateTag` từ `/internal/revalidate` (PS21, PS22; không dùng `revalidatePath` vì không có HTML cache, trường `paths` bị bỏ qua); ngôn ngữ do đoạn đường dẫn quyết định, tiếng Anh ở `/` | Đáp ứng NFR2 và NFR1; cách ánh xạ `/` sang ngôn ngữ chốt ở NFR Design | Dựng tĩnh lúc build: nội dung đổi phải deploy lại, trái NFR2 |
| NFR12.14 | Hiển thị Markdown bằng `react-markdown` với `remark-gfm`, không dùng `rehype-raw` và không có trình biên dịch MDX; làm sạch bằng lược đồ cho phép tường minh | Khớp PS11 và NFR6.27 | MDX biên dịch lúc chạy: rủi ro chạy mã (D1) |
| NFR12.15 | Sinh CV PDF trong API bằng QuestPDF (giấy phép Community) với phông tiếng Việt đóng gói theo giấy phép mở (OFL) [Q7] | Miễn phí cho dự án cá nhân (NFR11.1), bố cục dễ viết, dấu tiếng Việt đúng; giấy phép cần kiểm lại ở NFR Design | PDFsharp và MigraDoc (MIT, bố cục viết tay nhiều hơn); HTML in bằng trình duyệt không giao diện (nặng) |
| NFR12.16 | Client TypeScript của web được sinh lại từ OpenAPI, gồm `cv.pdf` và `cv/availability`; OpenAPI cập nhật cùng thay đổi API (NFR12.6) | Tránh lệch hợp đồng | Viết client tay |
| NFR10.12 | Web ghi log JSON ra console; lỗi từ mức Warning trở lên gửi tới Seq qua HTTP bất đồng bộ, chờ 5 giây, kèm tên service và `traceId` [Q6]; mỗi lời gọi API của web ghi thời lượng và kết quả (`ok`, `retry`, `fallback`, `breaker-open`); thời lượng trang đo phía máy khách (NFR1.13); không ghi IP, cookie hay chuỗi truy vấn (NFR7.4); địa chỉ dò sống của web cho giám sát bên ngoài chốt ở Infrastructure Design; không chặn dựng trang khi Seq mất (NFR3.4) | Cùng nơi tra cứu với API; không thêm hạ tầng | Chỉ console: không tìm lỗi web trong Seq |
| NFR11.3 | Mọi thư viện thêm cho U3 (react-markdown, remark-gfm, QuestPDF Community, phông OFL) miễn phí; không dịch vụ trả phí hay AWS | NFR11 | Dịch vụ trả phí |

## Chất lượng và kiểm thử

| ID | Yêu cầu | Cách kiểm chứng |
|---|---|---|
| NFR5.5 | Sàn 80% line coverage vẫn áp dụng riêng cho web và cho backend sau khi thêm mã U3; test web dùng Vitest, React Testing Library và MSW (cho trạng thái API lỗi, chậm, thiếu ngôn ngữ, CV không sinh được); test API dùng xUnit và Testcontainers; không hạ sàn để qua bước | `verify.ps1` đo và thất bại khi thiếu (NFR5.2) |
| NFR5.6 | Playwright chạy trên stack E2E với dữ liệu mẫu cho các trang U3 ở cả hai ngôn ngữ và hai chế độ sáng/tối: chuyển ngôn ngữ giữ trang, P9, 404, tải CV (kể cả 429 và không có JavaScript), menu ngăn bằng bàn phím | `scripts/e2e.ps1` |
| NFR8.4 | `@axe-core/playwright` không có vi phạm mức serious hoặc critical ở các trang U3, cả hai ngôn ngữ và hai chế độ [Q5] | Playwright |
| NFR8.5 | Lighthouse Accessibility ≥ 95 cho các trang của NFR1.11; mọi thành phần tương tác dùng được bằng bàn phím, thấy rõ focus, vùng chạm ≥ 44×44 px (PS9, PS10) | Lighthouse CI và test bàn phím |

## Assumptions & Open Questions

### Assumptions

- Thư viện `react-markdown`/`remark-gfm` và cơ chế `fetch` có thẻ cache của Next.js là lựa chọn của bước này; phiên bản cụ thể và cách khai báo thẻ chốt ở NFR Design và Code Generation. [assumption]
- Phông tiếng Việt cho PDF là phông theo giấy phép OFL; tên phông chốt ở NFR Design. [assumption]
- Test E2E của AC3.12 (lưu trong admin rồi xem trang public) thuộc U7; U3 kiểm riêng phía nhận lệnh và phía gọi bằng bản giả. [assumption]

### Open questions

- Thư viện ghi log JSON và gửi Seq của web chốt ở NFR Design.
- Cách ánh xạ `/` (tiếng Anh) và `/vi` sang cấu trúc thư mục của Next.js chốt ở NFR Design.

## Sources

- `construction/u3-public-site/functional-design/functional-spec.md`, `frontend-components.md`
- `inception/requirements-analysis/requirements.md` (NFR5, NFR8, NFR10, NFR11, NFR12)
- `construction/u3-public-site/nfr-requirements/nfr-requirements-questions.md` ([Q5]–[Q7])
