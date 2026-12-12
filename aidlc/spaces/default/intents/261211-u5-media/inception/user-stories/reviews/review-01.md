## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-12-12T03:45:37Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261211-u5-media/inception/user-stories/stories.md > US7.1, US7.3, US7.5 (traceability.json: NFR6 chỉ map tới US7.4) | NFR6 yêu cầu mọi endpoint ghi của Media chỉ cho quản trị, nhưng chỉ có AC7.4.6 kiểm tra người chưa đăng nhập, và chỉ cho endpoint đặt ảnh bìa. Tải lên, xóa và gỡ ảnh bìa không có tiêu chí từ chối người không phải quản trị. QA không có căn cứ để viết test cho các endpoint này. | Thêm AC "người chưa đăng nhập bị từ chối" cho tải lên (US7.1), xóa (US7.3) và gỡ ảnh bìa (US7.5), hoặc nêu rõ trong AC7.4.6 là áp dụng cho mọi endpoint ghi. Cập nhật map NFR6 trong traceability.json. | New |
| R-02 | Major | aidlc/spaces/default/intents/261211-u5-media/inception/user-stories/stories.md > US7.2 AC7.2.4 (NFR16) | NFR16 đòi hộp thoại có `role="dialog"`, khóa focus, Esc để đóng, trả focus. AC7.2.4 chỉ nói chung "mọi thao tác dùng được" và không có lỗi axe. Hộp thoại đặt ảnh bìa (US7.4), xác nhận xóa (US7.3) và xác nhận gỡ (US7.5) không có tiêu chí hành vi bàn phím hay focus, nên NFR16 chưa kiểm chứng được. | Thêm AC cho các hộp thoại: Esc đóng, focus bị khóa trong hộp thoại, focus trả về nút đã mở. Ghi rõ US7.3, US7.4 và US7.5 cùng chịu NFR16 trong traceability. | New |
| R-03 | Minor | stories.md > AC7.2.2 | Câu "tải cùng một file hai lần cho hai ảnh với hai đường dẫn riêng" là hành vi mới về xử lý trùng file. Nó không có trong FR7.x và không có [Q] nguồn, nên trái nguyên tắc không thêm yêu cầu khi chưa ghi nguồn. Ngoài ra AC này gộp hai ý (đường dẫn bất biến và không khử trùng lặp). | Tách thành AC riêng và ghi nguồn ([Q] hoặc FR mới), hoặc bỏ nếu không được xác nhận. | New |
| R-04 | Minor | stories.md > AC7.1.5 (NFR13) | "Vượt giới hạn xử lý" không có con số. Tester không biết cần ảnh bao lớn để kích hoạt AC. Việc chốt giá trị đã hoãn sang NFR Design (OQ2) nhưng AC không nói rằng ngưỡng sẽ nằm ở đâu. | Ghi chú trong AC rằng ngưỡng cụ thể do NFR Design chốt và phải được kiểm thử. Thêm một ví dụ (ví dụ ảnh siêu nhiều điểm ảnh nhưng dưới 5 MB). | New |
| R-05 | Minor | stories.md > US7.1 (FR7.9, NFR14) | Chưa có AC cho: thanh tiến độ riêng từng file, kéo thả và nút thay thế bàn phím (FR7.9); ranh giới đúng 5 MB đi qua được chuỗi nginx và Cloudflare (NFR14). AC7.1.3 chỉ kiểm tra trường hợp vượt 5 MB. Ảnh GIF động khi chuyển sang WebP (giữ hay lấy khung đầu) chưa được nêu. | Thêm AC cho tiến độ từng file, một AC cho file đúng 5 MB được chấp nhận, và một dòng nói rõ cách xử lý GIF động. | New |
| R-06 | Minor | stories.md > US7.6 (FR7C.4, NFR15) | FR7C.4 yêu cầu ảnh bìa là WebP qua đường dẫn công khai và NFR15 yêu cầu CSP `img-src` cho phép nguồn media. Không AC nào kiểm tra ảnh thực sự hiển thị được trên trang public dưới CSP. | Thêm vào AC7.6.1 điều kiện ảnh hiển thị thành công (không bị CSP chặn, đúng định dạng WebP). | New |
| R-07 | Minor | stories.md > US7.4 (AC7.4.1, AC7.4.4) | Hộp thoại chọn dự án chưa nói có liệt kê dự án đã xóa mềm hay không. Đặt ảnh bìa cho dự án xóa mềm sẽ tạo tham chiếu mà FR7.12 sau đó phải chặn xóa. Ngoài ra AC7.4.2 không nhắc ràng buộc NFR2 ≤ 10 giây cho trường hợp thay ảnh (chỉ AC7.4.3 nhắc, và không nêu rõ áp dụng cho thay). | Nêu rõ hộp thoại chỉ liệt kê dự án chưa xóa mềm (hoặc ngược lại), và nói rõ AC7.4.3 áp dụng cả khi thay ảnh. | New |
| R-08 | Minor | stories.md > US7.1 | US7.1 gánh 8 FR/NFR và 7 AC (tải, từ chối, nén, EXIF, phục vụ công khai, thử lại), vượt mức "Small" của INVEST. | Cân nhắc tách phần xử lý và phục vụ ảnh (AC7.1.1, AC7.1.5, AC7.1.6) khỏi phần tải nhiều file và báo lỗi. Không chặn duyệt. | New |

### Summary

Mọi FR7.x, FR7C.x, FR7A.1 và NFR trong traceability.json đều trỏ tới story tồn tại, hoặc hoãn có lý do (NFR9 sang nfr-requirements, NFR12 sang nfr-design). Định dạng Given/When/Then nhất quán, ưu tiên khớp phạm vi (alt là Could, gỡ ảnh bìa là Must). Hai điểm nên cân nhắc trước khi duyệt: AC từ chối người không phải quản trị cho các endpoint ghi ngoài đặt ảnh bìa (NFR6), và AC về hộp thoại cho NFR16. Cả hai đều có cách khắc phục rõ ràng, nên kỹ sư có thể bắt đầu, với điều kiện hai khoảng trống này được bù ở thiết kế hoặc test.
