# <Tên việc> (cỡ M|L, <dd/mm/yyyy>)

Nhánh: `<branch>` · Unit: <Uxx hoặc –> · Trạng thái: plan | chờ duyệt | build | chờ kiểm chứng | chờ ship | xong

## Mục tiêu (chỉ cỡ L)
Vấn đề, ai dùng, thế nào là xong, ngoài phạm vi.

## Hiện trạng
| Chỗ | Code hiện tại (file:dòng) | Cần đổi |
| --- | --- | --- |

## Tiêu chí chấp nhận
- [ ] AC1 ...

## Thiết kế (khi cần: API, DB, UI, bảo mật, hạ tầng)
Chỉ ghi phần áp dụng. Quyết định kiến trúc mới thì tạo `docs/adr/NNNN-<slug>.md` và link ở đây.

## Task
- [ ] T1 ... (AC1) · test viết kèm: ...

## Câu hỏi cần chốt
- Q1 ... (đề xuất của Claude: ...)

## Quyết định
- dd/mm: ... (ai chốt)

## Review (bắt buộc khi đụng xác thực, migration, secret, hạ tầng)
Kết quả của agent reviewer: Phải sửa, Nên sửa, đã xử lý thế nào.

## Cần bạn chạy
- `pwsh -File scripts/verify.ps1`
- e2e: `<spec>` (vì ...)

## Kết quả bạn gửi
| Ngày | Lệnh | Kết quả |
| --- | --- | --- |

## Ship
PR: · Deploy: · Smoke:
