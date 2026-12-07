# Code Generation Plan Approval

AI-DLC writes this file when it asks you to approve the plan. To answer here
instead of in chat, write your answer after `[Answer]:` and tell me in chat when you are done.

## Plan Approval

Approve the code plan for u1-theme-dock-hero?

- Builds: theme mới (neutral + xanh dương), dock nổi tự ẩn thay header, hero mới, `.reveal`, `MediaPlaceholder`, footer có đệm dưới, restyle nút CV.
- Touches: `apps/web/src/app/{web-theme.css,globals.css,[locale]/layout.tsx,[locale]/page.tsx}`, `components/layout/*` (SiteHeader, DockNav mới, dock-script mới, SiteFooter, ThemeToggle, LanguageSwit...
- Tests: khoảng 35–45 ca vitest (jsdom, CSS-as-text, tương phản WCAG) cộng 6 ca Playwright mới/sửa; sàn 80% line coverage do Build and Test kiểm trên toàn bộ suite.
- Không có thực thể, bảng, cột hay thay đổi API/DB: Unit chỉ sửa giao diện `apps/web`. Vì vậy không có mục `## Assumptions` và không có dòng `Adds:`.

Full plan: aidlc/spaces/default/intents/261207-public-site-redesign/construction/u1-theme-dock-hero/code-generation/code-generation-plan.md
Test instructions: aidlc/spaces/default/intents/261207-public-site-redesign/construction/u1-theme-dock-hero/code-generation/unit-test-instructions.md

[Approval Fingerprint]: sha256:v3:228c5736d9d90f5389abd733d46c7ab41d1c1b83d183156a4020934deb1a690f
[Planned Source]: 58929b1111e75e56f5a55467ddd569d16c9e308865b4756e681da3a87b0d4e79

- A. Approve Plan
- B. Request Changes
- C. I'll edit the files

[Answer]: A. Approve Plan
