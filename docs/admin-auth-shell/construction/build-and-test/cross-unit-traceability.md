# Truy vết chéo giữa các Unit – admin-auth-shell (U1–U4)

Nguồn: kết quả `aidlc engine sensor-traceability --stage build-and-test`, `code-generation-plan.md` và `traceability.json` của U1–U4, `unit-test-instructions.md` và `code-summary.md` của từng Unit, `requirements.md` và `rules.md` của U4.

## Kết luận: **Fail** (9 ID chưa được phủ trong bản ghi truy vết)

Phần lớn yêu cầu (FR1–FR11 và NFR1–NFR9) được phủ. Chín ID dưới đây chưa được Unit nào ghi nhận là đã xây. Không có ID nào trong chín ID này bị phát hiện là thiếu mã; nguyên nhân với nhóm A là bản ghi truy vết của U4 chỉ liệt kê BR và NFR, không liệt kê AC và FR mà U1 đã giao cho nó.

## Nhóm A – U1 giao cho U4, U4 làm nhưng không ghi vào bản ghi truy vết (8 ID)

U1 đánh dấu `AC5.1.2–AC5.1.4` là "giao cho `u4-admin-shell`" (`code-generation-plan.md` của U1). Bản ghi truy vết `code-generation/traceability.json` của U4 chỉ liệt kê `BR26.1–BR32.6` và `NFR…`, nên công cụ thấy các ID này là "đã giao, chưa ai xây".

| ID chưa phủ | Nội dung (theo `rules.md` của U4) | Quy tắc / mã của U4 làm ra nó | Bằng chứng kiểm |
|---|---|---|---|
| AC5.1.2 (kéo theo FR8.1, FR8.3) | Sidebar có 8 mục mờ không bấm được (`aria-disabled`, chữ "Sắp có") và mục Đăng xuất bấm được | BR26.1 → `apps/admin/src/features/shell/Sidebar.tsx` | Vitest admin (`src/__tests__/shell`), E2E `admin-u4-shell` |
| AC5.1.3 (kéo theo FR5.2) | Còn từ 2 mã khôi phục trở xuống thì có dòng cảnh báo nổi bật (`role="status"`) dưới header | BR28.1 → `features/shell/RecoveryAlerts.tsx` | Vitest, E2E `admin-u4-recovery-notice` |
| AC5.1.4 (Could) | Nút sáng/tối đổi giao diện; mặc định theo hệ điều hành | BR29.1 → `theme/ThemeProvider.tsx`, `public/theme-init.js` | Vitest `src/__tests__/theme`, E2E `admin-u4-shell` |
| AC5.2.1 (Could; kéo theo FR5.2) | Vừa đăng nhập bằng mã khôi phục thì trang chủ có thông báo "còn N mã" đóng được | BR28.2 → `RecoveryAlerts.tsx` | Vitest, E2E `admin-u4-recovery-notice` |
| AC5.2.2 (Could) | Đóng thông báo thì không hiện lại khi tải lại trong cùng phiên; cảnh báo ≤ 2 mã vẫn hiện | BR28.3, BR28.4 → `RecoveryAlerts.tsx`, `lib/browserStorage.ts` (lệch có chủ ý: nhớ theo tab, [Q2] của U4) | Vitest, E2E `admin-u4-recovery-notice` |

Công cụ liệt kê: `FR5.2`, `FR8.1`, `FR8.3`, `AC5.1.2`, `AC5.1.3`, `AC5.1.4`, `AC5.2.1`, `AC5.2.2`. Cột "Nội dung" lấy từ `inception/user-stories/stories.md`; cột "Quy tắc / mã" lấy từ nguồn `source:` của từng BR trong `rules.md` của U4. Bằng chứng kiểm ở mức bộ test của Unit (các bộ test xanh); mình chưa dò xuống tên từng test.

**Cách sửa (nhỏ, nằm ở bản ghi):** thêm các ID trên vào `traceability.json` của U4 với mục tiêu như bảng. Việc này đổi một artefact của Code Generation đã duyệt nên mình không làm trong Build and Test khi chưa có quyết định của chủ dự án.

## Nhóm B – không Unit nào nhận (1 ID)

| ID | Nội dung | Tình trạng |
|---|---|---|
| FR6.5 | Quyết định về khóa tài khoản thay phần ADR-004 cũ (khóa không lũy tiến, không lộ trạng thái khóa) | Giai đoạn Inception ghi `Deferred` kèm stage (`verification/phase-check-inception.md`). Không `traceability.json` nào liệt kê nó; U3 (`u3-lockout-limits`) là Unit làm khóa tài khoản và có NFR1.21–NFR1.28 phủ hành vi. Việc ADR-004 đã được sửa ở Domain Design chưa được mình kiểm lại trong stage này. |

## Các ID đã phủ

| Nhóm | Phủ qua |
|---|---|
| FR1.1–FR1.3, FR10.1, FR10.3 | AC7.1.* (U1 đăng nhập mật khẩu) |
| FR2.*, FR4.*, FR5.1 | AC1.1.*, AC2.1.* (U1, U2) |
| FR3.*, FR6.9 | AC1.2.*, AC1.3.* (U1, U2) |
| FR5.3, FR10.2 | AC7.2.* (đăng nhập, khung) |
| FR6.1–FR6.4, FR6.6–FR6.8 | AC3.1.* (U3 khóa tài khoản) |
| FR7.1–FR7.4, FR8.2 | AC4.1.* (phiên, hết phiên) |
| FR9.1–FR9.3 | AC6.1.* (ngôn ngữ) |
| FR11.1 | AC8.1.* |
| NFR1–NFR9 | NFR1.1…NFR1.37, NFR2.x, NFR3.x, NFR8.x, NFR9.x của U1–U4 |
| FR1.4, FR7.5 | `N/A` có lý do ở user-stories |

## Phải làm gì ở cổng duyệt

Mọi ID chưa phủ là phát hiện của Build and Test và được nêu ở cổng duyệt. Chủ dự án quyết định: (1) sửa bản ghi truy vết của U4 rồi chạy lại bước này, hoặc (2) chấp nhận các phát hiện này như bản ghi còn thiếu chứ không phải thiếu mã.
