## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-12-15T15:26:29Z
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261215-u11-site-branding/inception/refined-mockups/mockups.md > S5 Xung đột phiên bản (và interaction-spec.md > Nguyên tắc tương tác, Hộp xác nhận S4 và xung đột S5) | S5 tự mâu thuẫn. (1) Nút "Tải bản mới" "có xác nhận" nghĩa là hộp thoại mở thêm hộp thoại, trái với dòng "Không có hộp thoại lồng hộp thoại" trong interaction-spec. (2) Nút "Giữ giá trị của tôi để xem lại" đóng hộp, nhưng lần Lưu sau chỉ dùng bản mới "sau khi chủ site tải lại". Tải lại thì mất giá trị đang soạn, nên người dùng không có đường nào vừa giữ giá trị vừa lưu được. Không rõ nút Lưu lúc đó bật hay tắt, và có được lưu đè giá trị của mình hay không. | Chọn một hành vi rõ ràng, QA kiểm thử được: ví dụ "Tải bản mới" thay bằng hộp có hai bước không lồng nhau (hoặc bỏ xác nhận, kèm cảnh báo ngay trong ConflictDialog), và "Giữ giá trị của tôi" phải dẫn tới trạng thái xác định (nút Lưu bật và lưu đè sau khi cập nhật số phiên bản nền, hoặc nút Lưu tắt kèm hướng dẫn). Thêm trạng thái tương ứng vào bảng trạng thái SettingsForm. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261215-u11-site-branding/inception/refined-mockups/mockups.md > S3 Header và footer của Public site | NFR22 (cài đặt không đọc được thì Public site vẫn hiện bình thường bằng giá trị mặc định) không có trạng thái nào trên Public site. Chỉ trang đăng nhập Admin có (S6, C17). S3 chỉ vẽ ba kiểu logo và footer mặc định, không nói khi API cài đặt lỗi hoặc chậm thì header, footer, theme hiện gì (mặc định hay giá trị đã lưu gần nhất), cũng không có tiêu chí a11y hay kiểm tra nào cho trường hợp này. | Thêm vào S3 trạng thái "cài đặt không đọc được": hiện tên site bằng chữ, theme Claude, bản quyền mặc định, trang không lỗi và không xê dịch. Thêm một dòng vào accessibility-checklist (hoặc ghi rõ kiểm tra ở E2E) cho Public site tương ứng với C17. | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261215-u11-site-branding/inception/refined-mockups/accessibility-checklist.md > C1 và design-system-mapping.md > Token và theme | FR24.4 và NFR21 yêu cầu mọi cặp màu chữ và nền đạt độ tương phản, nhưng C1 chỉ liệt kê chữ/nền, chữ/thẻ, nút chính, liên kết, chữ phụ. Design-system-mapping nói các token còn lại (secondary, muted, border, input, focus-ring, success, danger) "suy ra ở Code Generation". Vì vậy viền ô nhập, vòng focus và màu trạng thái (thành phần giao diện cần ≥ 3 đến 1) chưa có tiêu chí kiểm tra. Ngoài ra OQ-U11-4 giao Refined Mockups ghi "độ tương phản đo được", nhưng artifact chỉ có câu "thấp nhất 4,92 đến 1" trong file câu hỏi, không có số đo từng cặp. | Mở rộng C1 thành "mọi cặp token foreground/background và thành phần giao diện (border, input, focus-ring, success, danger) của cả 5 theme, 2 chế độ". Ghi bảng tỷ lệ đo được cho các màu đã chốt (hoặc nêu rõ là kiểm tra tự động ở Code Generation và đóng OQ-U11-4 theo cách đó). | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/inception/refined-mockups/mockups.md > S1 (dòng ghi chú ô Bản quyền) và S6 (dòng "Tên site ở Admin") | Hai câu dẫn OQ-U11-3 sai nội dung: trong requirements.md OQ-U11-3 chỉ là giới hạn độ dài chuỗi bản quyền. Cú pháp `{year}`/`{name}` và nguồn của "tên site" không có OQ nào, và FR21.1 không có trường "tên site" nên chưa rõ lấy từ đâu (chuỗi `{name}` và tên ở sidebar Admin). `{year}`/`{name}` cũng là cú pháp do mockup đặt ra, chưa có nguồn gốc trong yêu cầu. | Thêm câu hỏi mở mới (cú pháp chỗ chèn, nguồn tên site) vào requirements hoặc ghi chú đúng OQ; không dẫn OQ-U11-3 cho hai việc này. Đánh dấu `{year}`/`{name}` là đề xuất cần xác nhận. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/inception/refined-mockups/mockups.md > S1 nhóm Favicon, S6 | Phạm vi favicon chưa rõ: FR23 nói favicon chung của site, nhưng mockups không nói Admin có dùng favicon đã cấu hình hay vẫn giữ `icon.svg`. Khung xem trước cũng không cho thấy favicon, chỉ có ô thu nhỏ. | Nêu rõ favicon áp cho Public site, Admin hay cả hai (khớp requirements), và ghi vào S1 hoặc S6. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/inception/refined-mockups/mockups.md > S1/S2 và (không có màn hình Media) | FR22.5/FR7.4: ảnh đang dùng làm logo hoặc favicon bị chặn xóa, nhưng không có mockup hoặc câu chữ cho thông báo ở màn hình Media (nêu ảnh đang được dùng ở Cài đặt giao diện) và cho trạng thái "broken" khi ảnh bị xóa dù đang dùng. | Thêm một ghi chú hoặc S-màn hình nhỏ: thông báo chặn xóa ở Media, nêu tên cài đặt đang dùng ảnh; hoặc nói rõ dùng nguyên thông báo "đang dùng" của U6 và chữ cần bổ sung. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/inception/refined-mockups/mockups.md > S6 và interaction-spec.md > Hành vi ngoài S1 | FR24.5 (không thấy khoảnh khắc sai theme) chỉ nói cho Public site. Trang đăng nhập Admin là ứng dụng tĩnh lấy theme qua API công khai, nên có thể nháy theme mặc định rồi đổi sang theme đã cấu hình; chưa có quyết định chấp nhận hay chống nháy. Ngoài ra "rời màn hình" (cancelling) chỉ nói điều hướng trong ứng dụng, chưa nói đóng tab hoặc tải lại. | Ghi quyết định cho trang đăng nhập (chấp nhận nháy, hay giữ trống tới khi API trả hoặc hết thời hạn chờ). Ghi rõ có dùng cảnh báo của trình duyệt khi đóng hoặc tải lại tab lúc có thay đổi chưa lưu. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/inception/refined-mockups/mockups.md > S1 wireframe (nhóm Theme) và S4 | Wireframe đánh dấu Admin đang chọn Slate, trong khi mặc định (FR21.3) và S4 đều là Claude; dễ bị đọc như mặc định của Admin là Slate. Ngoài ra Q3 cho phép "chỉnh nhỏ màu ở Code Generation", trong khi FR24.3 nói chủ site chọn và chỉnh bảng màu trước khi làm; chưa nói chỉnh sau khi duyệt có cần duyệt lại không. | Đổi ví dụ wireframe thành Claude hoặc ghi chú "ví dụ, không phải mặc định". Ghi giới hạn của việc chỉnh màu ở Code Generation (ví dụ chỉ khi vẫn đạt C1, báo lại chủ site). | Resolved (reviewer) |

> R-01 Reviewer note: mockups.md S5: không còn hộp xác nhận thứ hai; "Giữ giá trị của tôi" cập nhật ngầm số phiên bản nền, Lưu vẫn bật và ghi đè; lỗi cập nhật thì Lưu tắt kèm Thử lại. interaction-spec.md có trạng thái conflict-kept; C22 kiểm tra bằng E2E.

> R-02 Reviewer note: mockups.md S3 bullet "Cài đặt không đọc được" (tên chữ, theme Claude, bản quyền mặc định, không 5xx, không xê dịch); interaction-spec.md có bullet tương ứng; C21 là E2E.

> R-03 Reviewer note: accessibility-checklist.md C1 mở rộng cho mọi cặp token và thành phần giao diện (border, input, focus-ring, success, danger), có bộ kiểm tra tự động làm cổng cho OQ-U11-4 ở Code Generation; design-system-mapping.md nêu giới hạn chỉnh màu về sau.

> R-04 Reviewer note: OQ-U11-5 đã thêm cuối mockups.md; `{year}` và `{name}` ghi rõ là đề xuất; S2 trỏ đúng OQ-U11-5 (cú pháp) và OQ-U11-3 (độ dài).

> R-05 Reviewer note: S2: favicon áp cho cả Public site và Admin, mặc định `icon.svg`.

> R-06 Reviewer note: mockups.md mục chọn ảnh: bullet "Ở trang Media" có nguyên văn thông báo chặn xóa và ghi chú cần bổ sung bảng dịch.

> R-07 Reviewer note: S6: chấp nhận khoảnh khắc ngắn hiện giao diện mặc định, nhớ theme lần trước; `beforeunload` có trong interaction-spec.md và C22.

> R-08 Reviewer note: Wireframe dùng Claude cho Admin; design-system-mapping.md nêu giới hạn chỉnh màu.

### Summary

Cả 8 phát hiện trước đã được xử lý đầy đủ và có thể kiểm thử được (E2E C21/C22, kiểm tra tương phản tự động C1). Không còn phát hiện Critical hay Major mới; đủ để chuyển sang giai đoạn tiếp theo.
