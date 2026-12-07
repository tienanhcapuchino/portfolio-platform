# Cross-Unit Traceability – public-site-redesign

Nguồn: `aidlc engine sensor-traceability --stage build-and-test`.

**Verdict: FAIL theo công cụ** vì NFR1–NFR7 không có Unit nào gắn. Mọi FR đều được phủ. Các NFR được kiểm trong Target Verification Matrix của `build-and-test-summary.md` (không phải bởi một Unit).

## Yêu cầu chức năng

| ID | Đơn vị sở hữu | Tệp đích | Phủ |
|---|---|---|---|
| FR1.1 | u1-theme-dock-hero | `apps/web/src/components/pages/HomeSections.tsx` | Có |
| FR1.2 | u2-home-and-cards | `apps/web/src/components/pages/HomeSections.tsx` | Có |
| FR1.3 | u2-home-and-cards | `apps/web/src/__tests__/u2/diagram.test.tsx` | Có |
| FR1.4 | u2-home-and-cards | `apps/web/src/__tests__/u2/home-sections.test.tsx` | Có |
| FR1.5 | u2-home-and-cards | `apps/web/src/components/pages/HomeSections.tsx` | Có |
| FR1.6 | u2-home-and-cards | `apps/web/src/components/pages/HomeSections.tsx` | Có |
| FR2.1 | u3-pages-and-states | `apps/web/src/__tests__/u3-pages/tag-filter.test.tsx` | Có |
| FR2.2 | u3-pages-and-states | `apps/web/src/app/[locale]/projects/[slug]/page.tsx` | Có |
| FR2.3 | u2-home-and-cards | `apps/web/src/components/pages/ProjectCard.tsx` | Có |
| FR3.1 | u1-theme-dock-hero | `apps/web/src/components/layout/DockNav.tsx` | Có |
| FR3.2 | u1-theme-dock-hero | `apps/web/src/__tests__/u1/dock.test.tsx` | Có |
| FR3.3 | u1-theme-dock-hero | `tests/e2e/specs/u1-theme-dock-hero.spec.ts` | Có |
| FR3.4 | u1-theme-dock-hero | `apps/web/src/components/layout/SiteHeader.tsx` | Có |
| FR3.5 | u1-theme-dock-hero | `apps/web/src/app/[locale]/layout.tsx` | Có |
| FR3.6 | u3-pages-and-states | `apps/web/src/components/layout/ErrorPage.tsx` | Có |
| FR4.1 | u3-pages-and-states | `apps/web/src/app/[locale]/cv/page.tsx` | Có |
| FR4.2 | u3-pages-and-states | `apps/web/src/app/[locale]/privacy/page.tsx` | Có |
| FR5.1 | u1-theme-dock-hero, u2-home-and-cards | `__tests__/u1/css.test.ts`, `__tests__/u2/home-sections.test.tsx` | Có |
| FR5.2 | u1-theme-dock-hero | `apps/web/src/components/layout/dock-script.ts` | Có |
| FR5.3 | u1-theme-dock-hero | `apps/web/src/app/globals.css` | Có |
| FR6.1 | u1, u2, u3 | `hero.test.tsx`, `project-card.test.tsx`, `projects-pages.test.tsx` | Có |
| FR6.2 | u1, u2, u3 | `u1-theme-dock-hero.spec.ts`, `u2-home-and-cards.spec.ts`, `u3-pages/css.test.ts` | Có |
| FR7.1 | u1-theme-dock-hero | `apps/web/src/app/web-theme.css` | Có |
| FR7.2 | u1-theme-dock-hero | `apps/web/src/__tests__/u1/theme.test.ts` | Có |

## Yêu cầu phi chức năng (chưa gắn Unit)

| ID | Phủ theo công cụ | Kiểm ở đâu | Verdict trong ma trận | Nơi chạy |
|---|---|---|---|---|
| NFR1 Lighthouse ≥ 95 | Không | Chưa đo | Unverified | — |
| NFR2 Không tràn ngang | Không | Spec quét độ rộng U1/U2/U3 | Met | Chromium thật (Playwright) |
| NFR3 Truy cập | Không | axe, reduced-motion, test DOM landmark | Met | Chromium thật + jsdom |
| NFR4 CSP | Không | `watchPolicyViolations` | Met | Chromium thật |
| NFR5 Không hồi quy | Không | Vitest toàn bộ, e2e | Unverified | jsdom + Chromium thật |
| NFR6 Ảnh chụp và Lighthouse | Không | Chưa có ảnh tham chiếu | Unverified | — |
| NFR7 Không JavaScript | Không | `u3-public-site.spec.ts` | Met | Chromium thật |

## Phát hiện cần nêu ở gate

- 7 ID NFR "uncovered" theo công cụ: không Unit nào khai báo chúng; đã được kiểm trong ma trận chứ không do Unit nào xây.
- Không có ID nào bị `handed_off` mà không Unit nào xây.
