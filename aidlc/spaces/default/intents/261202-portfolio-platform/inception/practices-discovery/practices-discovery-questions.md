# Practices Discovery – Câu hỏi về cách làm việc

Bản nháp: `team-practices.md`, `discovered-rules.md`, `evidence.md` trong thư mục này. Gợi ý lấy từ `aidlc/spaces/default/memory/org.md` và tài liệu của bạn (`CLAUDE.md`, `docs/01-guideline-ky-thuat.md`, `docs/03-quy-trinh-ai-dlc.md`). Câu trả lời sẽ được ghi vào `memory/team.md` và `memory/project.md` khi bạn duyệt.

## Q1. [Quy trình] Nhánh và merge

Tài liệu của bạn: trunk-based, PR vào `main`, mỗi Unit một nhánh `unit/<tên>`, AI không tự commit/push, bạn commit sau mỗi checkpoint.

A. Bạn tự tạo nhánh `unit/<tên>` và mở PR vào `main`; AI chỉ sửa file trong working tree; merge PR kiểu squash
B. Như A nhưng merge PR kiểu merge commit (giữ lịch sử từng commit)
C. Làm trực tiếp trên `main`, không dùng PR
D. Not yet defined
X. Other (please specify)

[Answer]: B. Như A nhưng merge PR kiểu merge commit (giữ lịch sử từng commit)

## Q2. [Quy trình] Định dạng commit

A. Conventional Commits, scope là Unit (ví dụ `feat(u1-skeleton): ...`), để sau này dùng Release Please
B. Conventional Commits, không bắt buộc scope
C. Không quy định
D. Not yet defined
X. Other (please specify)

[Answer]: A. Conventional Commits, scope là Unit (ví dụ `feat(u1-skeleton): ...`), để sau này dùng Release Please

## Q3. [Quy trình] Xây một lát cắt mỏng chạy end-to-end trước?

Build a thin end-to-end slice first? A walking skeleton is a minimal version that runs the whole way through, built first to prove the pieces connect before the real features go in. Ở dự án này: Unit đầu (U1) là site template + API `/health` + `ci.yml`, chạy trên domain thật qua Tunnel.

A. Có; U1 chỉ được coi là xong khi `verify.ps1` xanh **và** deploy thật lên VPS, kiểm tra `/health/ready` và trang chủ trên `tienanh2709.id.vn`
B. Có; U1 xong khi `verify.ps1` xanh và chạy `docker compose` cục bộ được; deploy thật làm ở Operation
C. Không, làm từng Unit theo thứ tự thông thường
D. Not yet defined
X. Other (please specify)

[Answer]: B. Có; U1 xong khi `verify.ps1` xanh và chạy `docker compose` cục bộ được; deploy thật làm ở Operation

## Q4. [Kiểm thử] Viết test khi nào

A. Viết code xong mới viết test cho từng lớp (test-after) – mặc định của framework
B. TDD (viết test trước) cho Domain và Application của backend, test-after cho phần còn lại
C. TDD cho mọi phần
D. Not yet defined
X. Other (please specify)

[Answer]: A. Viết code xong mới viết test cho từng lớp (test-after) – mặc định của framework

## Q5. [Kiểm thử] Ngưỡng độ phủ test

Mặc định của plan `feature` là tối thiểu 80% line coverage; tài liệu của bạn ghi "không chạy theo coverage 100%". Ngưỡng đã chốt sẽ không được hạ ở bước Build and Test.

A. 80% line coverage cho Domain + Application của backend, đo trong `test.yml`; UI không đặt ngưỡng
B. 80% line coverage cho toàn bộ backend và UI
C. 60% cho backend, UI không đặt ngưỡng
D. Not yet defined
X. Other (please specify)

[Answer]: B. 80% line coverage cho toàn bộ backend và UI

## Q6. [Kiểm thử] Chạy test trước khi merge

Tài liệu của bạn: `ci.yml` trên PR chỉ build và lint/typecheck; `test.yml` chạy tay. Mặc định framework yêu cầu chạy test trong CI trước khi merge.

A. `verify.ps1` (có `dotnet test` và `pnpm test`) phải xanh trước khi duyệt; chạy `test.yml` trước khi merge PR của mỗi Unit
B. Thêm unit test nhanh (không Testcontainers) vào `ci.yml` tự động; `test.yml` đầy đủ vẫn chạy tay
C. Chỉ `verify.ps1` cục bộ, không bắt buộc `test.yml` trước merge
D. Not yet defined
X. Other (please specify)

[Answer]: A. `verify.ps1` (có `dotnet test` và `pnpm test`) phải xanh trước khi duyệt; chạy `test.yml` trước khi merge PR của mỗi Unit

## Q7. [Triển khai] Môi trường và cách deploy

Mặc định framework: deploy tự động lên staging khi merge, production cần duyệt tay. Tài liệu của bạn: một VPS production, `deploy.yml` chạy tay theo SHA, smoke test, rollback = deploy lại SHA cũ.

A. Chỉ production; `deploy.yml` chạy tay qua GitHub Environment `production`; tag image theo SHA; smoke test lỗi thì rollback; migration phải tương thích ngược
B. Thêm môi trường staging trên cùng VPS (subdomain riêng), deploy tự động khi merge
C. Not yet defined
X. Other (please specify)

[Answer]: A. Chỉ production; `deploy.yml` chạy tay qua GitHub Environment `production`; tag image theo SHA; smoke test lỗi thì rollback; migration phải tương thích ngược

## Q8. [Code style] Định dạng và lint

A. C#: `.editorconfig` + `dotnet format` + build `-warnaserror`; TS: ESLint + Prettier; lint/format chạy trong `ci.yml` và chặn PR
B. Như A nhưng không chặn PR, chỉ cảnh báo
C. Not yet defined
X. Other (please specify)

[Answer]: A. C#: `.editorconfig` + `dotnet format` + build `-warnaserror`; TS: ESLint + Prettier; lint/format chạy trong `ci.yml` và chặn PR

## Q9. [Quy trình] Quy tắc về site `tienanh2709.id.vn`

`CLAUDE.md` ghi "mọi thao tác trên VPS phải không ảnh hưởng Odoo và site `tienanh2709.id.vn`", nhưng ở Ideation bạn chốt portfolio thay site cũ và dùng apex từ bolt đầu. Quy tắc cứng ghi vào memory cần khớp với quyết định này.

A. NEVER ảnh hưởng Odoo `odoo-school`; site cũ trên apex được thay bằng portfolio khi chuyển route Tunnel ở bolt đầu
B. Giữ nguyên câu trong `CLAUDE.md` (không ảnh hưởng cả hai)
C. Not yet defined
X. Other (please specify)

[Answer]: A. NEVER ảnh hưởng Odoo `odoo-school`; site cũ trên apex được thay bằng portfolio khi chuyển route Tunnel ở bolt đầu

## Q10. [Quy trình] Lát cắt đầu tiên chạy cục bộ, nhưng apex dùng từ bolt đầu

Ở Q3 bạn chọn: U1 xong khi `verify.ps1` xanh và `docker compose` chạy cục bộ, deploy thật làm ở Operation. Nhưng ở Ideation bạn chốt portfolio dùng `tienanh2709.id.vn` ngay từ bolt đầu (intent-backlog ghi kết quả U1: "site chạy trên `tienanh2709.id.vn` qua Tunnel"), và Q9 vừa chốt "thay site cũ khi chuyển route Tunnel ở bolt đầu". Hai điều này không cùng đúng.

A. Giữ checkpoint U1 cục bộ; chuyển apex sang portfolio ở lần deploy thật đầu tiên (Operation), không phải bolt đầu
B. Checkpoint U1 cục bộ; ngoài checkpoint, bạn tự deploy U1 lên apex bằng tay trong bolt đầu (không phải điều kiện để duyệt U1)
C. Đổi lại Q3: U1 chỉ xong khi đã deploy thật lên apex và smoke test xanh
D. Not yet defined
X. Other (please specify)

[Answer]: A. Giữ checkpoint U1 cục bộ; chuyển apex sang portfolio ở lần deploy thật đầu tiên (Operation), không phải bolt đầu

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
