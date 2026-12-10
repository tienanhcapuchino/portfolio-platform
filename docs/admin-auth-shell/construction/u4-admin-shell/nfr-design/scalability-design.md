# Scalability Design – u4-admin-shell

Đầu vào: `scalability-requirements.md` (U4 NFR Requirements), `entities.md` (U4).

## 1. Dữ liệu cố định (NFR9.24)

U4 không thêm bảng, cột, chỉ mục hay tác vụ nền. Dữ liệu phía trình duyệt chỉ là hai khóa nhỏ (`sessionStorage['admin-recovery-notice-dismissed']`, `localStorage['admin-theme']`). Không dịch vụ, bộ nhớ đệm hay hàng đợi mới.

## 2. Một hay nhiều bản API (NFR9.25)

Giới hạn 20 lời gọi `siteverify` đồng thời là `SemaphoreSlim` trong bộ nhớ của một bản `TurnstileVerifier`; nhiều bản API thì giới hạn tính riêng từng bản. Chấp nhận được vì production chạy một bản; ghi rõ ở đây để nếu sau này chạy nhiều bản thì tổng giới hạn là bội số, và bộ giới hạn tần suất theo IP của U3 (cũng trong bộ nhớ từng bản) cùng hành vi.

## Assumptions & Open Questions

### Assumptions

- Chỉ chạy một bản API ở production. [assumption]

### Open questions

None.

## Sources

- `construction/u4-admin-shell/nfr-requirements/scalability-requirements.md`
- `construction/u4-admin-shell/functional-design/entities.md`
