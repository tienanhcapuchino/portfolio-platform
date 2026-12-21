# ADR-0043: Thay AI-DLC đầy đủ bằng quy trình gọn

- **Trạng thái:** Accepted
- **Ngày:** 21/12/2026
- **Người quyết định:** chủ dự án

## Bối cảnh

Từ 02 đến 19/12/2026 dự án chạy AI-DLC đầy đủ (`awslabs/aidlc-workflows`, plan `feature`): 33 stage trong 5 giai đoạn, một gate duyệt mỗi stage, reviewer agent, sensor và 17 lượt đăng ký hook trong `.claude/settings.json`. Tám Unit đã lên production theo cách này. Chi phí đo được ở commit b548a4b:

- 388 file framework trong `.claude/`, 580 file bản ghi trong `aidlc/`.
- Mỗi phiên Claude Code nạp sẵn khoảng 58 KB văn bản phương pháp (hai `CLAUDE.md`, `rules/aidlc.md`, memory org, team, project) trước khi làm gì.
- Mỗi Unit mở thành một intent mới và chạy lại Ideation, Inception dù Unit đã được thiết kế trong intent gốc. U11 (logo, theme, bản quyền) sinh 68 file bản ghi, khoảng 37.000 từ, mất 3 ngày từ intent tới commit code.
- Mọi tài liệu đã duyệt phải chuyển hoặc chép từ `aidlc/` sang `docs/` và giữ hai bản khớp nhau.
- Hai đợt sửa theo review ngày 19 và 20/12 làm ngoài framework (một nhánh, một PR) vẫn giữ được verify, review và tài liệu.
- Verify và e2e chạy rất lâu; để AI tự chạy làm mỗi phiên kéo dài.

## Quyết định

Bỏ engine AI-DLC, giữ vòng lặp cốt lõi của nó trong một quy trình tự viết ([docs/workflow.md](../workflow.md)):

1. Ba cỡ việc S, M, L. Việc M, L có một file việc trong `docs/work/`.
2. `/plan` viết kế hoạch; chủ dự án duyệt trước khi có code.
3. `/build` viết code và test nhưng không chạy test. Chủ dự án chạy `scripts/verify.ps1` và e2e, gửi kết quả.
4. `/review` bắt buộc cho việc đụng xác thực, migration, secret hoặc hạ tầng.
5. Chủ dự án xem diff, commit, mở PR, duyệt deploy. `/ship` ghi kết quả deploy.
6. Quyết định kiến trúc mới thành ADR trong `docs/adr/NNNN-<slug>.md`.

Bản ghi AI-DLC được lưu ở tag git `aidlc-archive-2026-12` (trỏ b548a4b).

## Hệ quả

- Còn 2 lần duyệt cho việc M, 3 cho việc L (mục tiêu; sẽ đo lại sau vài việc).
- Không còn truy vết tự động yêu cầu, story, Unit, code; mỗi task ghi tiêu chí nó đáp ứng.
- Không còn audit log từng lần duyệt; git và file việc là bản ghi.
- Các guard do hook ép được thay bằng luật trong `CLAUDE.md` và danh sách chặn lệnh trong `.claude/settings.json`. Luật prefix của Bash không kín tuyệt đối, nên `CLAUDE.md` cấm cả các dạng không bị chặn.
- Lỗi build và test chỉ lộ ra khi chủ dự án chạy; mỗi vòng sửa cần chạy lại.
- Không còn cập nhật từ upstream; quy trình do chủ dự án bảo trì (khoảng 10 file).

## Phương án đã cân nhắc

- **Giữ engine, dùng scope `express` hoặc `bugfix`:** giảm gate nhưng vẫn nạp khoảng 58 KB ngữ cảnh và 17 hook mỗi phiên.
- **Bỏ hẳn quy trình, chỉ dùng chat:** mất bước duyệt kế hoạch và bản ghi quyết định, hai thứ đã chứng minh có ích.
