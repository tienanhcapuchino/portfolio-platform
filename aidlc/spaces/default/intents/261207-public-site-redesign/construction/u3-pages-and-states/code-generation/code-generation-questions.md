# Code Generation Plan Approval

AI-DLC writes this file when it asks you to approve the plan. To answer here
instead of in chat, write your answer after `[Answer]:` and tell me in chat when you are done.

## Plan Approval

Approve the code plan for u3-pages-and-states?

- Builds: kiểu mới cho danh sách dự án và chip lọc tag, chi tiết dự án (liên kết quay lại, cột đọc), trang CV (header, `reveal`), Chính sách riêng tư (cột đọc) và ba ca lỗi/404, dùng theme, `.reveal`...
- Touches: `apps/web/src/app/[locale]/{projects/[slug],cv,privacy}/page.tsx`, `components/pages/TagFilter.tsx` (nếu cần), `components/layout/ErrorPage.tsx`, `app/globals.css`, `lib/i18n/{en,vi}.ts` (...
- Tests: khoảng 25–30 ca vitest (component, chuỗi CSS, i18n) cộng 5 ca Playwright mới (gồm ảnh chụp và axe); sàn 80% line coverage do Build and Test kiểm trên toàn bộ suite.
- Không có thực thể, bảng, cột hay thay đổi API/DB: Unit chỉ sửa giao diện `apps/web`. Khóa i18n mới `project.back` do Q2 của Functional Design yêu cầu. Không có mục `## Assumptions` và không có dòng...

Full plan: aidlc/spaces/default/intents/261207-public-site-redesign/construction/u3-pages-and-states/code-generation/code-generation-plan.md
Test instructions: aidlc/spaces/default/intents/261207-public-site-redesign/construction/u3-pages-and-states/code-generation/unit-test-instructions.md

[Approval Fingerprint]: sha256:v3:351ea96395c67ab4f21f781524a84f68a970954e506f5a774b51467635ad645a
[Planned Source]: 4ba5c7472240d0afd3db1d4f36c4a64f8ab19869e88885fb3a228ec519ce3675

- A. Approve Plan
- B. Request Changes
- C. I'll edit the files

[Answer]: A. Approve Plan
