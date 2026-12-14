**Reviewer:** aidlc-architecture-reviewer-agent

### Review

**Verdict:** READY

**Verdict Dictated:** no

**Iteration:** 2

**Date:** 2026-12-13

### Prior findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | High | aidlc/spaces/default/intents/261213-u6-admin-content/construction/u6-admin-content/functional-design/rules.md BR2.8 | Trạng thái chung cũ và trạng thái theo ngôn ngữ có thể lệch nhau, rollback không an toàn | Đã sửa: BR2.8 ghi kép Status/PublishedAt, truy vấn công khai đọc trạng thái theo ngôn ngữ; entities.md (PublicationByLanguage) và functional-spec.md Luồng 2 bước 6 khớp | Fixed |
| R-02 | High | rules.md BR2.7 | Lưu ngôn ngữ đang Published có thể làm trống nội dung đang hiện | Đã sửa: BR2.7 buộc BR2.1 khi lưu; functional-spec.md Luồng 1 nhắc lại | Fixed |
| R-03 | High | rules.md BR10.1; entities.md MediaUsage | Thao tác ảnh bìa của U5 xóa mọi dòng chỗ dùng | Đã sửa: thay dòng theo đúng role, role cover mặc định, chỉ mục duy nhất từng phần, entities.md và BR14.6 khớp | Fixed |
| R-04 | Medium | rules.md BR14.6 | Migration dữ liệu cũ thiếu trường hợp | Đã sửa: định nghĩa ngôn ngữ có, FirstPublishedAt từ publishedAt mọi trạng thái, Scheduled, kiểm tra trước và sau | Fixed |
| R-05 | Medium | rules.md BR1.2, BR2.1, BR4.6, BR4.7, BR14.2 | Mã lỗi không nhất quán | Đã sửa: 422 validation_failed với errors[].code ở mọi quy tắc và functional-spec.md Luồng 1 | Fixed |
| R-06 | Medium | rules.md BR6.1, BR6.4; entities.md Experience.displayOrder | Đua thứ tự hiển thị Kinh nghiệm | Đã sửa: bỏ duy nhất, giao dịch có khóa, lệch danh sách là 409 kèm danh sách hiện tại | Fixed |
| R-07 | Medium | rules.md BR4.7, BR10.4 | Định dạng tham chiếu ảnh chưa rõ | Đã sửa: /media/{id}, media_not_found, usages gộp theo nội dung | Fixed |
| R-08 | Medium | rules.md BR2.9 | Ngày hiển thị theo ngôn ngữ chưa định nghĩa | Đã sửa: BR2.9 và entities.md PublicationByLanguage | Fixed |
| R-09 | Medium | rules.md BR3.1; functional-spec.md ProjectLifecycle | Gỡ ảnh bìa trên Dự án thùng rác | Đã sửa: ngoại lệ nêu ở BR3.1 và máy trạng thái | Fixed |
| R-10 | Medium | rules.md BR1.2 | Vị trí áp giới hạn | Đã sửa: giới hạn ở đường ghi Dự án và trang chính sách, thao tác trạng thái không kiểm tra độ dài | Fixed |
| R-11 | Medium | frontend-components.md | Thiếu thành phần | Đã sửa: ProjectRowMenu, ProfileLinksEditor, MediaInUseMessage có trong bảng | Fixed |
| R-12 | Medium | rules.md BR9.5, BR2.1 | Xuất bản/gỡ chưa kiểm tra version, lặp lại chưa rõ | Đã sửa: BR9.5 và BR2.1 nêu kiểm tra version và thao tác lặp không đổi version | Fixed |
| R-13 | Medium | rules.md BR5.2 | AC3.1.3 bị Q4 thay thế, trường tùy chọn một ngôn ngữ | Đã sửa: BR5.2 giải thích và cho phép một ngôn ngữ ở trường tùy chọn | Fixed |

### New findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| N-01 | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/construction/u6-admin-content/functional-design/rules.md BR2.8, BR14.6 | Khi rollback về image cũ chỉ có một trạng thái chung: Dự án có một ngôn ngữ Published và ngôn ngữ kia Draft sẽ hiện cả hai ngôn ngữ nếu code cũ lấy ngôn ngữ theo việc có chữ. Nháp của ngôn ngữ còn lại có thể lộ trong cửa sổ rollback. | Ghi rõ đây là rủi ro chấp nhận (hoặc cách giảm) cho rollback trong BR14.6 để NFR Design và runbook cân nhắc. | Open |
| N-02 | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/construction/u6-admin-content/functional-design/rules.md BR2.7, BR14.6 | Migration giữ Published cho ngôn ngữ cũ không kiểm tra tóm tắt, nhưng BR2.7 chặn lưu mục này khi tóm tắt trống; mục cũ Published thiếu tóm tắt sẽ không lưu được cho đến khi bổ sung hoặc gỡ xuất bản. Hành vi hợp lý nhưng chưa được nêu. | Thêm một câu vào BR2.7 hoặc BR14.6 nêu hành vi này và thông báo cho chủ site. | Open |

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
