# Performance Requirements – u6-admin-content

Đầu vào: `functional-design/functional-spec.md` và `rules.md`, `requirements.md`, `contract-summary.md`, `nfr-requirements-questions.md` ([Q1], [Q2], [Q3], [Q5]). Mọi thời gian là p95 ở API trừ khi nêu khác; đo trên cấu hình VPS hiện có.

| ID | Yêu cầu | Mục tiêu | Cách đo | Nguồn |
|---|---|---|---|---|
| NFR2.1 | Từ lúc API trả lưu thành công tới lần tải trang công khai kế tiếp hiện nội dung mới, cho lưu, xuất bản, gỡ xuất bản, xóa, khôi phục và đổi thứ tự | ≤ 10 giây | Test tích hợp: ghi rồi tải trang đến khi thấy nội dung mới, bấm giờ | NFR2, BR12.1 |
| NFR2.2 | Trang công khai tự hết hạn bộ nhớ đệm theo thời gian làm lưới an toàn khi tín hiệu làm mới bị mất | Tối đa 5 phút | Cấu hình thời gian sống bộ nhớ đệm của các trang nội dung, kiểm tra bằng test cấu hình | [Q5], OQ-U6-7 |
| NFR17.4 | Xem trước Markdown: dựng và làm sạch nội dung 100.000 ký tự | p95 ≤ 300 ms; tối đa 60 yêu cầu mỗi phút mỗi phiên; giao diện chờ 500 ms sau lần gõ cuối và không gửi quá 1 yêu cầu mỗi giây (nên không tự vượt hạn mức) | Test hiệu năng trên corpus 100.000 ký tự; test hạn mức trả 429 | [Q1], OQ-U6-8, BR4.5 |
| NFR17.5 | Lưu nội dung (kiểm tra Markdown, giao dịch, đăng ký ảnh, gửi tín hiệu làm mới) | p95 ≤ 500 ms với thân ≤ 100 KiB; ≤ 2 giây với thân 1 MiB (kiểm tra Markdown khi lưu chỉ là lượt phân tích và kiểm tra thành phần, không dựng và làm sạch HTML) | Test tích hợp với Testcontainers đo thời gian xử lý ở API; bộ đo 1 MiB gồm hai trường 100.000 ký tự mỗi ngôn ngữ cho Dự án cộng ảnh, bảng và khối mã | [Q2], BR14.1 |
| NFR17.6 | Danh sách phân trang 20 dòng cho Dự án và Kỹ năng với 1.000 mục mỗi loại, danh sách Kinh nghiệm đủ mục (tối đa 100) | p95 ≤ 300 ms mỗi trang; trang thứ N đọc bằng một truy vấn có chỉ mục theo thứ tự sắp xếp; tổng số mục tính cùng yêu cầu | Test tích hợp với 1.000 dòng hạt giống | [Q3], BR13.1 |
| NFR17.7 | Trang công khai dựng Markdown và ba thành phần note, warning, figure không làm giảm điểm | Lighthouse Performance không giảm so với trước U6; bundle web trong giới hạn của `verify.ps1` | Lighthouse CI, kiểm tra dung lượng bundle | NFR5, team.md |
| NFR17.8 | Bộ dựng Markdown của hai phía cho cùng kết quả trên bộ mẫu chung | 100% mẫu khớp | Test bộ mẫu chung ở .NET và Next.js | BR4.1 |

## Chất lượng giao diện và mã

| ID | Yêu cầu | Mục tiêu | Cách đo | Nguồn |
|---|---|---|---|---|
| NFR5.1 | Sàn coverage của mã U6 | ≥ 80% line coverage cho backend và UI (web và admin) | `scripts/checks/coverage.ps1` trong `verify.ps1` | NFR5, team.md |
| NFR5.2 | Kiểm tra trước khi đề nghị duyệt và trước merge | `pwsh -File scripts/verify.ps1` xanh; `ci.yml` xanh; `test.yml` (E2E, Lighthouse) xanh trước merge | Chạy các lệnh trên | NFR5, team.md |
| NFR8.1 | Trợ năng của các màn hình mới và trang công khai | Không lỗi axe nghiêm trọng; Lighthouse Accessibility ≥ 95 | `@axe-core/playwright` và Lighthouse CI | NFR8 |
| NFR20.1 | Trợ năng riêng của màn hình U6: dùng bàn phím (kể cả sắp xếp Kinh nghiệm và chuyển trang), hộp thoại có `role="dialog"`, khóa focus, Esc, trả focus, lỗi và xung đột được đọc không dời focus | Test E2E bằng bàn phím và kiểm tra vai trò | Playwright | NFR20, BR14.5 |

## Giới hạn tài nguyên

- Bộ dựng Markdown không chiếm quá bộ nhớ của giới hạn container API hiện có khi nhiều xem trước đến cùng lúc: tối đa 5 yêu cầu ghi hoặc xem trước đang xử lý đồng thời ([Q3]).
- Nội dung đầu vào của xem trước tuân cùng hạn mức 1 MiB và 100.000 ký tự của NFR17 (BR14.1, BR14.2).

## Sources

- `inception/requirements-analysis/requirements.md` (NFR2, NFR5, NFR17)
- `construction/u6-admin-content/functional-design/rules.md` (BR4.1, BR4.5, BR12.1, BR13.1, BR14.1)
- `nfr-requirements-questions.md` ([Q1], [Q2], [Q3], [Q5])

## Assumptions & Open Questions

None.
