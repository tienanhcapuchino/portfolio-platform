## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-12-11T03:36:35Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261211-contact-form/inception/requirements-analysis/requirements.md > FR2.4 và Assumptions (giới hạn tần suất) | FR2.4 "3 tin mỗi giờ mỗi IP" chưa nói rõ cách đếm nên QA không viết được test pass/fail: cửa sổ trượt hay cố định; đếm mọi lần gọi hay chỉ tin được lưu; tin honeypot (FR2.6), tin lỗi kiểm tra hợp lệ và tin bị Turnstile từ chối có tính vào hạn mức không. Assumptions cũng ngầm dựa vào IP thật lấy từ header của proxy Cloudflare nhưng không có yêu cầu nào kiểm chứng việc đó (nếu lấy sai IP thì mọi người dùng chung một bộ đếm, hoặc kẻ gửi giả header để né giới hạn). Bộ đếm trong bộ nhớ mất khi API khởi động lại, và điều này chỉ nằm ở Assumptions, không ở FR/NFR. | Bổ sung vào FR2.4 kiểu cửa sổ và loại yêu cầu được tính; thêm tiêu chí kiểm chứng IP lấy từ nguồn tin cậy (và hành vi khi không có header); nêu rõ trong FR hoặc NFR việc chấp nhận bộ đếm bị reset khi khởi động lại, kèm lý do. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261211-contact-form/inception/requirements-analysis/requirements.md > FR2.1–FR2.2 | Endpoint công khai chỉ có giới hạn độ dài từng trường, không có giới hạn kích thước toàn bộ request body (FR4.7 chỉ nêu giới hạn body cho nhóm admin). Một body rất lớn hoặc JSON sai định dạng vẫn đi qua trước khi bị kiểm tra, và chưa có tiêu chí về phản hồi (mã lỗi) cho trường hợp đó. Đây là đúng góc "body limit" của một endpoint ẩn danh. | Thêm yêu cầu có ngưỡng đo được cho kích thước body của `POST /api/public/contact` (ví dụ vài chục KB) và mã lỗi khi vượt hoặc khi JSON sai; thêm vào test của NFR6. | Resolved (reviewer) |
| R-03 | Minor | requirements.md > FR2.6, FR2.3, FR2.4 | Thứ tự xử lý các lớp chống lạm dụng chưa xác định (honeypot, Turnstile, giới hạn tần suất, kiểm tra hợp lệ). Honeypot trả "giống thành công" nhưng không nói có phải kiểm tra Turnstile hay giới hạn trước nó không; kết quả quan sát được (mã lỗi nào thắng khi nhiều lớp cùng từ chối) sẽ khác nhau giữa các cách cài đặt. NFR2 chỉ nói "không tin nào được lưu". | Ghi thứ tự ưu tiên hoặc nói rõ là không quy định; thêm ví dụ một ca kết hợp (honeypot kèm vượt hạn mức). | Resolved (reviewer) |
| R-04 | Minor | requirements.md > FR3.2 và NFR9 | "Quá 6 tháng" không định nghĩa (tháng lịch hay 180 ngày). Tác vụ chạy mỗi ngày nên tin có thể tồn tại tới 6 tháng cộng gần 24 giờ, trong khi NFR9 viết "không quá 6 tháng" nên hai mục có thể lệch nhau, và test ranh giới không viết được. | Định nghĩa mốc cắt chính xác và dung sai (ví dụ 6 tháng lịch, tác vụ có thể trễ tối đa 1 ngày) và đồng bộ chữ trong NFR9. | Resolved (reviewer) |
| R-05 | Minor | requirements.md > FR1.4 | "Bấm đúp chỉ tạo đúng một tin" chỉ bảo đảm ở trình duyệt. Chưa nói rõ phía máy chủ: gửi trùng từ hai tab hoặc thử lại sau lỗi mạng (token Turnstile dùng một lần có thể làm lần thứ hai bị từ chối, và người gửi thật có thể thấy lỗi dù tin đã lưu). | Nêu hành vi mong muốn cho gửi lặp hoặc thử lại sau timeout (chấp nhận trùng hay chống trùng), và liên hệ với việc giữ nội dung ở FR1.6. | Resolved (reviewer) |
| R-06 | Minor | requirements.md > FR2.2 | "Email đúng định dạng" chưa có tiêu chí cụ thể (kiểm tra đơn giản dạng `a@b.c` hay theo RFC), và FR1.2 (trình duyệt) với FR2.2 (API) có thể kết luận khác nhau cho cùng một địa chỉ. | Nêu quy tắc định dạng email dùng chung cho cả hai phía và vài ví dụ hợp lệ, không hợp lệ. | Resolved (reviewer) |
| R-07 | Minor | requirements.md > FR1.1 so với ideation/rough-mockups/wireframes.md (P7, A4) | Wireframe đã duyệt có ghi chú dẫn tới Chính sách riêng tư trên form và ghi chú "tin tự xóa sau 6 tháng" ở cuối màn Tin nhắn; requirements không có hai mục này, cũng không ghi là cố ý bỏ. Ngược lại FR4.1 trích nguồn "[Q2 của approval-handoff]" nhưng nguồn này không có trong mục Sources. | Quyết định giữ hay bỏ hai ghi chú (nếu giữ, thêm vào FR1.1 và FR4.2/4.6; nếu bỏ, ghi vào Out of scope), và thêm approval-handoff-questions và wireframes vào mục Sources. | Resolved (reviewer) |
| R-08 | Minor | requirements.md > FR2.3 và FR1.3 | Turnstile đóng khi lỗi (fail-closed) nghĩa là mọi tin thật bị mất khi Cloudflare gián đoạn; đã đúng với "giữ nội dung" nhưng không có yêu cầu nào về việc người gửi thấy thông báo khác với lỗi tần suất, hoặc thời gian chờ tối đa khi gọi Turnstile. Tương tự, lỗi DB chỉ gom chung trong "lỗi tạm thời" (FR1.6). | Đặt thời gian chờ tối đa cho cuộc gọi xác minh Turnstile và mã lỗi riêng cho "dịch vụ xác minh không khả dụng" và "lỗi lưu trữ". | Resolved (reviewer) |
| R-09 | Minor | requirements.md > NFR9 | "Không dùng cookie theo dõi nào ngoài những gì Turnstile cần" khó kiểm: chưa có danh sách cookie được phép hoặc cách kiểm chứng. | Đổi thành tiêu chí kiểm được (ví dụ test liệt kê cookie sau khi tải `/contact` chỉ gồm các cookie của Turnstile). | Resolved (reviewer) |
| R-10 | Major | aidlc/spaces/default/intents/261211-contact-form/inception/requirements-analysis/requirements.md > FR2.1a so với FR2.2 | Ngưỡng body 16 KB có thể từ chối một tin hợp lệ. Nội dung tối đa 5000 ký tự, tiếng Việt có dấu thường 2–3 byte UTF-8 mỗi ký tự (tới khoảng 15 KB), cộng tên, email và token Turnstile (có thể vài KB) thì vượt 16 KB. Khi đó FR2.2 coi là hợp lệ nhưng FR2.1a trả 413, mâu thuẫn và người gửi thật mất tin. | Nâng ngưỡng body lên mức chứa được tối đa hợp lệ ở trường hợp xấu nhất (ví dụ 32 KB) hoặc nêu cách tính; thêm một test biên với 5000 ký tự tiếng Việt có dấu cộng token dài. | New |
| R-11 | Major | requirements.md > FR2.4 và NFR6, Constraints (E2E trên docker-compose.e2e.yml) | Hạn mức 3 yêu cầu/giờ/IP cùng việc từ chối yêu cầu không có IP tin cậy xung đột với E2E bắt buộc của NFR6: môi trường E2E không có proxy Cloudflare (team.md), và nhiều ca E2E (thành công, thiếu trường, Turnstile, honeypot) cùng một IP sẽ vượt 3 yêu cầu/giờ. Chưa có yêu cầu nào về cách cấu hình hoặc đặt lại giới hạn trong môi trường test. | Thêm yêu cầu: môi trường test có nguồn IP tin cậy giả lập và cách đặt lại hoặc nâng hạn mức, chỉ bật ở cấu hình test, kèm test riêng chứng minh hạn mức 3/giờ vẫn đúng ở cấu hình production. | New |
| R-12 | Minor | requirements.md > FR2.4 và FR1.6 | Yêu cầu bị từ chối vì không có IP tin cậy chưa có mã trạng thái và mã lỗi; FR1.6 cũng chưa nêu thông báo cho các mã mới (413, 400, 503 xác minh) nên không rõ trang hiện gì. | Chỉ định mã HTTP và mã lỗi cho ca không có IP tin cậy, và ghi rằng mọi mã lỗi không nhận diện được đều hiện thông báo lỗi tạm thời chung, giữ nội dung. | New |
| R-13 | Minor | requirements.md > FR2.7 và FR2.4a | Thứ tự xử lý chưa đặt kiểm tra cờ `FEATURE_CONTACT` (404) trong chuỗi; khi cờ tắt, yêu cầu có thể bị tính hạn mức hoặc trả 413/429 thay vì 404. | Nêu trong FR2.4a rằng kiểm tra cờ đứng trước giới hạn body và tần suất, và cờ tắt không tăng bộ đếm. | New |
| R-14 | Minor | requirements.md > FR2.4 và FR1.3 | Mọi lần thử lại sau lỗi Turnstile đều tính vào hạn mức 3/giờ nên một người gửi thật gặp sự cố widget hai lần chỉ còn một lần thử; chưa được ghi nhận là hệ quả chấp nhận được. | Ghi vào Assumptions rằng đây là hệ quả được chấp nhận, hoặc chỉ định lần thử lại không tính khi Turnstile phía trình duyệt chưa cấp token. | New |

> R-01 Reviewer note: FR2.4 nay nêu cửa sổ cố định 1 giờ, mọi yêu cầu qua FR2.1a đều được tính (kể cả honeypot, Turnstile từ chối, không hợp lệ), IP chỉ lấy từ proxy tin cậy và từ chối khi không có IP tin cậy, chấp nhận reset khi khởi động lại. Đã đủ để QA viết test.

> R-02 Reviewer note: FR2.1a thêm giới hạn body 16 KB (HTTP 413) và JSON sai (HTTP 400), mã lỗi riêng, có test. Xem phát hiện mới về độ lệch giữa 16 KB và độ dài tối đa hợp lệ.

> R-03 Reviewer note: FR2.4a quy định thứ tự xử lý và có ví dụ honeypot cộng vượt hạn mức nhận 429. Thứ tự khớp với FR2.1a, FR2.4, FR2.6, FR2.2, FR2.3 và FR3.1, không mâu thuẫn.

> R-04 Reviewer note: FR3.2 định nghĩa 6 tháng lịch cộng tối đa 1 ngày; NFR9 đồng bộ cùng dung sai.

> R-05 Reviewer note: FR1.4 nêu rõ phía máy chủ không chống trùng, chấp nhận tin trùng.

> R-06 Reviewer note: FR2.2 có quy tắc email chung cho trình duyệt và API, kèm ví dụ hợp lệ và không hợp lệ.

> R-07 Reviewer note: Hai ghi chú wireframe đã vào FR1.1 và FR4.2; Sources đã liệt kê approval-handoff-questions và wireframes.

> R-08 Reviewer note: FR2.3 đặt thời gian chờ 5 giây và hai mã lỗi 503 riêng (xác minh, lưu trữ). FR1.6 chưa nhắc rõ lỗi xác minh nhưng FR1.3 đã bao phủ.

> R-09 Reviewer note: NFR9 đổi thành test liệt kê cookie sau khi tải `/contact`, chỉ chấp nhận cookie Turnstile.

### Summary

Cả chín phát hiện trước đã được xử lý đủ trong requirements.md; thứ tự xử lý FR2.4a nhất quán với FR2.3, FR2.4 và FR2.6, các giá trị do phân tích đề xuất đều được gắn nhãn trong Assumptions, và traceability.json khớp từng ID (kể cả FR2.1a, FR2.4a). Còn hai điểm Major đáng xem trước khi duyệt: ngưỡng body 16 KB có thể từ chối tin hợp lệ, và hạn mức 3/giờ cùng yêu cầu IP tin cậy chưa tính tới E2E bắt buộc; cả hai có cách xử lý rõ ràng nên vẫn là READY.
