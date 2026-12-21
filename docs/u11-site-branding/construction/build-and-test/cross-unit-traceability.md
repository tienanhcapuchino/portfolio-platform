# Truy vết chéo Unit – U11 site-branding

Nguồn: `aidlc engine sensor-traceability --stage build-and-test`.

**Kết quả: pass.** Không có yêu cầu hay tiêu chí chấp nhận nào chưa được phủ (`uncovered: []`).

| Nhóm | Mã | Unit và nơi xây dựng chính |
|---|---|---|
| Lưu trữ và đọc cài đặt | FR21.1–FR21.5 | u11-site-branding: `SiteSettings.cs`, `BrandingEndpoints.cs`, `BrandingService.cs`, `apps/web/src/lib/api/branding.ts`, `BrandingRepository.cs` |
| Logo, favicon, chỗ dùng ảnh | FR22.1–FR22.7 | u11-site-branding: `BrandingRules.cs`, `DockNav.tsx`, `MediaUsageRegistrar.cs`, `BrandingService.cs`, `BrandMarks.tsx` |
| Tên site | FR23.1–FR23.3 | u11-site-branding: `BrandingRules.cs`, `apps/web/src/app/layout.tsx`, `BrandingSettingsPage.tsx` |
| Theme | FR24.1–FR24.6 | u11-site-branding: `tokens.ts`, `SiteSettings.cs`, `css.ts`, `layout.tsx`, `ThemeProvider.tsx`, `ThemeCardList.tsx` |
| Bản quyền | FR25.1–FR25.5 | u11-site-branding: `BrandingRules.cs`, `copyright.ts`, `SiteFooter.tsx` |
| Màn hình A7 | FR26.1–FR26.6 | u11-site-branding: `BrandingSettingsPage.tsx`, `PreviewPane.tsx`, `BrandingConflictDialog.tsx` |
| Khung Admin và trang đăng nhập | FR27.1–FR27.2 | u11-site-branding: `BrandMarks.tsx`, `LoginPage.tsx` |
| Chất lượng | NFR21–NFR25 | u11-site-branding, qua NFR21.1–NFR25.3 |

## Phụ thuộc giữa các Unit đã kiểm

| Từ | Sang | Bằng chứng |
|---|---|---|
| U11 | U5 (Media) | `MediaUsageKinds.SiteSettings`, CHECK `ck_media_usages_kind` và `ck_media_usages_role` được nới; `MediaRepositoryTests` (6 câu lệnh), `SiteSettingsSchemaTests` |
| U11 | U3 (Public site) | thẻ làm mới `branding` ở C# và `STATIC_TAGS` của web; `RevalidationTagContractTests`, `tag-contract.test.ts` |
| U11 | U6 (Admin content) | `ImagePicker` dùng bộ chọn ảnh của Media; `InUseDialog` hiện chỗ dùng `sitesettings` |
| U11 | U4 (Admin shell) | `Sidebar` và `LoginPage` đọc cài đặt công khai; `u4-shell.test.tsx` |

## Phát hiện cần nêu ở cổng duyệt

Không có phần tử chưa phủ. Các mục tiêu chất lượng chưa có bằng chứng (22 mục) nằm trong `build-and-test-summary.md`, không thuộc truy vết yêu cầu.
