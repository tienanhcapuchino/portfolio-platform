## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-12-13T07:11:45Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261213-u6-admin-content/inception/refined-mockups/mockups.md > A8 (cột "Trạng thái", "Ngôn ngữ"), A9 (dòng "Trạng thái: Nháp"), A12 (dòng "Đã xuất bản (vi, en)") | Story cho xuất bản theo từng ngôn ngữ (AC1.5.1, AC1.6.1, AC1.6.2), nhưng màn hình chỉ có một nhãn trạng thái cho cả Dự án. Cột "Ngôn ngữ" nghĩa là "ngôn ngữ đã có nội dung" (AC1.1.2, AC11.1.1), không phải "đã xuất bản". Không có chỗ nào cho thấy ngôn ngữ nào đang công khai. A8 và A12 cũng ghi trạng thái theo hai kiểu khác nhau ("Đã xuất bản" và "Đã xuất bản (vi, en)"). Dự án xuất bản một ngôn ngữ nhưng còn ngôn ngữ kia ở nháp sẽ hiển thị mơ hồ, và hộp "Gỡ xuất bản" không nói gỡ ngôn ngữ nào. | Chốt cách hiển thị trạng thái theo từng ngôn ngữ ở danh sách và đầu trình sửa (ví dụ "vi: Đã xuất bản, en: Nháp"), dùng cùng một kiểu cho A8, A9, A12 và bằng chữ. Nói rõ "Gỡ xuất bản" gỡ toàn bộ Dự án hay từng ngôn ngữ (AC1.7.1 chỉ nói về cả Dự án). | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261213-u6-admin-content/inception/refined-mockups/mockups.md > A8c (hộp Kinh nghiệm/Kỹ năng) và A9d | US9.1 và AC4.2.2 nói Kinh nghiệm và Kỹ năng cũng có bản chưa lưu giữ ở trình duyệt, nhưng A9d chỉ mô tả banner ở "đầu trình sửa". A8c (hộp thoại) không có banner Khôi phục hoặc Bỏ, và không nói banner nằm trong hộp hay ở danh sách. Hồ sơ (A7) có trạng thái "có bản giữ" nhưng hộp Kinh nghiệm và Kỹ năng thì không. Chủ site không có đường nào tới bản chưa lưu của hai loại này. | Thêm vào A8c vị trí và hành vi của `DraftRestoreBanner` (trong hộp, hiện khi mở hộp sửa mục có bản giữ), gồm cả tạo mới chưa có ID. Thêm trạng thái "có bản giữ" vào danh sách trạng thái của A8c. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/inception/refined-mockups/mockups.md > A8c, A8d | Kỹ năng không có hình hay danh sách trường nào, chỉ ghi "hộp tương tự với các trường của Kỹ năng". Hộp Kinh nghiệm dùng trường dự kiến (Từ/đến, Hiện tại, Vị trí) và A7 dùng nhãn "GitHub", "LinkedIn", vốn không có trong story. Việc này đã được ghi vào OQ-U6-1, nên chỉ cần rõ hơn. | Ghi rõ trong A7 và A8c rằng các nhãn này chỉ là ví dụ. Thêm một khung Kỹ năng tối thiểu (tên, ngôn ngữ) hoặc ghi rằng nó chờ OQ-U6-1. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/inception/refined-mockups/interaction-spec.md > BilingualEditor (bảng trạng thái) | US9.1 coi phiên hết hạn là tình huống chính của bản giữ. Bảng trạng thái chỉ có `network-error`, không có trạng thái phiên hết hạn (lưu trả 401). Chủ site không được cho biết chữ đã được giữ, và không có hướng dẫn đăng nhập lại. | Thêm trạng thái "phiên hết hạn" (thông báo "chữ của bạn đã được giữ ở trình duyệt, hãy đăng nhập lại" trong `role="alert"`, không mất chữ), hoặc ghi rõ cách xử lý chốt ở Functional Design. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/inception/refined-mockups/accessibility-checklist.md > C15, C4, C14 | C15 đòi banner `role="region"` "được đọc ra khi xuất hiện", nhưng `region` không tự được đọc ra. Cần `aria-live` hoặc `role="status"`, nếu không tiêu chí không kiểm tra được. AC12.3.2 viết `role="dialog"` còn `ConflictDialog` và hộp xóa dùng `alertdialog`. Cách đọc "dialog hoặc alertdialog" ở C4 hợp lý nhưng nên ghi là diễn giải. | Sửa C15 (và A9d, DraftRestoreBanner): banner nằm trong vùng `role="status"` hoặc có `aria-live="polite"`. Ghi ở C4 rằng `alertdialog` là biến thể chấp nhận được của AC12.3.2. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/inception/refined-mockups/interaction-spec.md > MarkdownPreview (Truy cập) | Câu "trừ khi người dùng bật chế độ thụt dòng bằng phím riêng" thêm một tính năng của trình soạn mà không có story hay yêu cầu nào và không được đánh dấu là câu hỏi mở. Nút "Hủy" ở đầu trình sửa (A9) cũng chưa nói hành vi (bỏ thay đổi hay quay lại danh sách, có hỏi xác nhận không). | Bỏ ý về chế độ thụt dòng hoặc đưa vào câu hỏi mở. Ghi hành vi của "Hủy" cùng quy tắc "rời trang khi chưa lưu thì hỏi xác nhận". | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/inception/refined-mockups/mockups.md > A13 (xóa mềm Dự án) | Hộp xóa mềm nêu ảnh bìa vẫn tính là đang dùng nhưng không nói gì khi Dự án đang xuất bản (AC1.8.1: xóa mềm là gỡ khỏi site). Chủ site không được cảnh báo rằng trang sẽ biến khỏi site. | Thêm một dòng cảnh báo vào hộp xóa mềm khi Dự án đang xuất bản: trang công khai sẽ biến mất trong ≤ 10 giây. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/inception/refined-mockups/accessibility-checklist.md > C9 | C9 vẫn nhắc nhãn "chỉ vi" và "chỉ en", là kiểu hiển thị cũ, trong khi mockups đã chuyển sang "vi: Đã xuất bản, en: Nháp" / "chưa có". | Đổi C9 sang đúng định dạng trạng thái theo từng ngôn ngữ hiện dùng ở A8, A9, A12. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/inception/refined-mockups/mockups.md > A8 (text fallback) | Chú thích text fallback của A8 vẫn mô tả cột "ngôn ngữ đã có" riêng, lệch với bảng đã gộp trạng thái và ngôn ngữ vào một cột. | Sửa text fallback cho khớp hình và đoạn mô tả bên dưới. | New |

> R-01 Reviewer note: A8, A9 (dòng trạng thái), A12 và BilingualEditor đều dùng một kiểu chữ "vi: Đã xuất bản, en: Nháp", ngôn ngữ chưa có ghi "chưa có". "Gỡ xuất bản" nay nêu rõ đưa cả Dự án về nháp ở mọi ngôn ngữ (AC1.7.1), hộp xác nhận nêu "Cả vi và en sẽ biến khỏi site"; gỡ riêng một ngôn ngữ được ghi là ngoài story. Cách lưu trạng thái được chuyển thành OQ-U6-5, được tham chiếu nhất quán ở mockups.md và interaction-spec.md.

> R-02 Reviewer note: A8c nay có đoạn "Bản chưa lưu" mô tả DraftRestoreBanner nằm trong hộp thoại, gồm cả hộp "Thêm" có bản giữ của mục tạo mới (khóa theo loại nội dung), Khôi phục chỉ điền ô, xung đột chuyển sang so sánh A9c; "có bản giữ" đã có trong danh sách trạng thái; A9d và DraftRestoreBanner trong interaction-spec khớp.

> R-03 Reviewer note: Các trường GitHub/LinkedIn, Tiêu đề ngắn (A7) và các trường Kinh nghiệm (A8c) được gắn nhãn là ví dụ minh họa chờ OQ-U6-1; đã thêm khung Kỹ năng tối thiểu (tab ngôn ngữ, ô Tên, Hủy, Lưu).

> R-04 Reviewer note: Trạng thái session-expired được thêm vào BilingualEditor, A9 và A8c, với thông báo trong `role="alert"` nêu chữ được giữ và yêu cầu đăng nhập lại; C15 cũng nhắc `role="alert"`.

> R-05 Reviewer note: C15 và DraftRestoreBanner đổi sang `role="status"` (`aria-live="polite"`) có nhãn; C4 có ghi chú diễn giải `alertdialog` là biến thể của `dialog` so với AC12.3.2.

> R-06 Reviewer note: Câu "indent mode" không còn trong phần truy cập của MarkdownPreview (chỉ còn "phím Tab luôn rời khỏi vùng soạn"). Nút Hủy được đặc tả ở A9 và trạng thái `cancelling`: hỏi "Bỏ thay đổi chưa lưu?" khi có chữ chưa lưu và không tạo bản giữ.

> R-07 Reviewer note: A13 và interaction-spec thêm cảnh báo bằng chữ khi xóa mềm Dự án đang xuất bản: trang công khai biến khỏi site trong ≤ 10 giây (AC1.8.1).

### Summary

Cả bảy phát hiện trước đều đã được sửa, và các sửa đổi nhất quán giữa mockups, interaction-spec và accessibility-checklist; OQ-U6-5 được tham chiếu đúng. Chỉ còn hai điểm lệch chữ nhỏ ở C9 và text fallback của A8, không chặn việc chuyển sang Functional Design.
