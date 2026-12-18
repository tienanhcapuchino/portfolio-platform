## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-18
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/construction/u11-site-branding/code-generation/code-summary.md > Kiểm chứng | Summary còn ghi "Chưa chạy: Playwright và verify.ps1", trong khi người dùng đã báo verify.ps1 xanh và E2E 162/162 đạt. Tài liệu lệch với thực tế. | Cập nhật mục Kiểm chứng với kết quả verify.ps1 và E2E đã chạy trước khi chuyển tài liệu sang docs/. | New |
| R-02 | Minor | src/Portfolio.Infrastructure/Persistence/Migrations/20261216030000_AddSiteSettings.cs > FK site_settings -> media (ON DELETE RESTRICT) | Khi rollback về image cũ, image cũ không biết bảng `site_settings` nên có thể xóa một ảnh đang là logo: FK RESTRICT sẽ trả lỗi 500 thay vì thông báo "đang được dùng". Dữ liệu vẫn an toàn (FK là chốt chặn), chỉ trải nghiệm xấu. | Ghi một dòng vào mục rollback của deploy/README.md 3.8: sau rollback, gỡ logo/favicon khỏi A7 trước (hoặc chấp nhận lỗi khi xóa ảnh đang dùng). | New |
| R-03 | Minor | apps/admin/src/App.tsx, .github/workflows/test.yml | Hai file được sửa bằng shell (`node -e`, `sed -i`). Diff đã đọc: App.tsx chỉ bọc thêm `BrandingProvider` (đổi thụt lề), test.yml chỉ nâng timeout 45 lên 60 phút và đổi tên bước Lighthouse. Không thấy thay đổi ngoài ý. | Chủ dự án xem `git diff` hai file này trước khi commit, như summary đã nhắc. | New |
| R-04 | Minor | src/Portfolio.Application/Media/MediaModels.cs > MediaUsageItem (Title mang vai trò) | Vai trò logo/favicon được nhét vào `Title` của `MediaUsageItem` ("favicon, logo"): giải pháp tạm chấp nhận được, nhưng là chuỗi mang ngữ nghĩa, dễ vỡ nếu UI dịch hoặc đổi tên. | Ghi vào backlog: thêm trường `role` cho `MediaUsageItem` ở lần đổi hợp đồng C6/C9 sau. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| verify.ps1 (người dùng chạy) | Xanh | Format, lint, typecheck, hợp đồng, coverage 80% và test đều đạt; không chạy lại theo yêu cầu. |
| Playwright E2E (người dùng chạy) | 162/162 | Luồng admin, web và login brand đạt. |
| traceability.json | 113 mục `OK`, không có mục khác trạng thái OK | Không thấy yêu cầu mồ côi; các target trỏ tới file có trong source-manifest.json. |

**Đối chiếu theo trọng tâm**

1. Hợp đồng C11/C12: `BrandingEndpoints.cs` khớp thiết kế. GET public dùng policy `public-read`, `Cache-Control: public, max-age=60`, giữ ETag, `lang` lạ rơi về `en`, chỉ trả trường cần vẽ (không version, không thời điểm đổi). PUT admin đi qua `MapAdminGroup` (session, CSRF, origin), `If-Match` 0 cho lần lưu đầu, thứ tự đúng: kiểm version (409 kèm `current`) trước, rồi gom mọi lỗi trường thành 422 `errors[]` có `detail` cho `unknown_placeholder`; ảnh bị xóa giữa kiểm tra và ghi được bắt qua FK violation và trả `media_not_found`.
2. DB: bảng `site_settings` có CHECK một dòng, CHECK theme và display mode, ba CHECK "logo tối cần logo sáng", bảy FK `ON DELETE RESTRICT`, index cho từng FK; CHECK của `media_usages` chỉ nới (mọi giá trị cũ vẫn hợp lệ) nên tương thích ngược; Down chặn khi còn dữ liệu dùng giá trị mới thay vì xóa. Khóa advisory theo transaction làm lần lưu đầu không đua nhau. Bước kiểm trước/sau đếm dòng trong migration là bảo vệ tốt.
3. Bảo mật/riêng tư: log chỉ ghi outcome, version, tên nhóm thay đổi; không ghi tên site hay bản quyền. Logger web chỉ thêm ba trường cho phép (`reason`, `timeoutMs`, `suppressedCount`). Endpoint public không lộ dữ liệu admin. Phía admin, `publicBranding.ts` kiểm path (chỉ đường dẫn nội bộ, không `//`, không host khác) và ép theme về id đã biết, nên không chèn CSS/URL ngoài. Footer render văn bản thuần (React escape).
4. Revalidation và fallback: `branding` có trong `RevalidationTags` (C#), `STATIC_TAGS` (web) và có test hợp đồng hai phía; ci.yml mở rộng bộ lọc để thay đổi một phía kích hoạt phía kia. `getPublicBranding` không dùng `apiFetch`, timeout 1 s, mọi lỗi (status, không phải JSON, sai schema, timeout) trả `null` ngoài `fetch` nên mặc định không bị cache dưới thẻ `branding`; cảnh báo giới hạn một dòng mỗi phút. Placeholder `{year}`/`{name}` thay một lượt, giá trị đã chèn không quét lại; web và C# dùng chung bộ case `contracts/branding/placeholder-cases.json`.
5. Traceability: đầy đủ như bảng trên.
6. Rủi ro triển khai: deploy/README.md mục 3.8 và bảng route nêu rõ mở rộng route 4 thành `^/api/(admin|public/(media|branding))/` trước `deploy.yml`, có bước ghi biểu thức cũ để hoàn tác và bước kiểm JSON (không phải HTML) sau deploy; trước khi mở route thì admin dùng mặc định nên an toàn. Đây là việc của chủ dự án ở Operation, không chặn Code Generation.

### Summary

Mã backend, migration, web, admin và cấu hình khớp thiết kế và hợp đồng C11/C12; không thấy phát hiện chặn. Chỉ có bốn góp ý Minor (tài liệu summary cần cập nhật kết quả verify/E2E, ghi chú rollback FK, xem diff hai file sửa bằng shell, vai trò trong Title). Việc mở rộng route 4 của Tunnel phải làm trước deploy.
