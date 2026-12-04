# Project-Level Rules

> Project-specific specialisation and corrections. Loaded after `org.md` and
> `team.md` as strict-additive guidance.
> Populated by practices-discovery and the self-learning loop.
>
> Use sparingly: most teams don't need a project layer. Reach for it
> only when this specific project needs stable, durable guidance beyond the
> team practice (for example, package-specific release checks or an additional
> regression suite for a legacy component).

## Way of Working

<!-- Project-specific specialisation. Example: -->
<!-- This monorepo requires package-scoped branch names and a package owner -->
<!-- review in addition to the team's normal merge policy. -->
<!-- A project that merges into another branch than team.md names says so on its own line, read before team.md's: -->
<!-- - **Integration branch**: develop -->

- ALWAYS, khi một giai đoạn kết thúc và chủ dự án đã approve ở gate cuối giai đoạn, move (không copy) các tài liệu nội dung (deliverable) đã duyệt của giai đoạn đó từ bản ghi aidlc/ sang docs/<giai-đoạn>/<stage>/, để lại file MOVED.md trỏ tới vị trí mới trong thư mục stage cũ và cập nhật tham chiếu; aidlc/ chỉ giữ draft, file câu hỏi, reviews, memory.md, audit và file trạng thái engine; AI không tự commit. (learned 2026-12-02) <!-- cid:261202-portfolio-platform:refined-mockups:72456b6644aa4e45b4f00fb4ab72bef5edc8d6fa46d12b2548d9a410c3fd3b6a -->

## Walking Skeleton

<!-- Project-specific specialisation. Example: -->
<!-- The walking skeleton must exercise the legacy service adapter as well -->
<!-- as the new service boundary. -->

## Testing Posture

<!-- Project-specific specialisation. -->

## Guard Policy

<!-- Project-specific. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

<!-- Project-specific specialisation. -->

## Code Style

<!-- Project-specific specialisation. -->

## Tech Stack

<!-- Technology choices locked for this project. -->

## Decided

<!-- Decisions made in earlier stages that should not be re-asked. -->
<!-- Format: DECIDED: [decision] (Stage [slug], [date]) -->

## Scope Overrides

<!-- Custom scope rules for this project. -->

## Forbidden

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: - NEVER [behavior] (affirmed [date]) -->
<!-- Example: - NEVER throw exceptions across service layer boundaries (affirmed 2026-05-17) -->

- NEVER đề xuất hoặc sử dụng dịch vụ AWS (S3, RDS, Lambda, CloudFormation, CDK, SSM…). (affirmed 2026-12-02)

- NEVER publish port trong Docker Compose. (affirmed 2026-12-02)

- NEVER commit secret vào repository. (affirmed 2026-12-02)

- NEVER để AI tự commit hoặc push; chủ dự án tự commit sau mỗi checkpoint. (affirmed 2026-12-02)

- NEVER để portfolio hoặc bất kỳ thao tác nào trên VPS ảnh hưởng tới Odoo `odoo-school`. (affirmed 2026-12-02)

- NEVER bật `AIDLC_SKIP_HUMAN_PRESENCE_GUARD`. (affirmed 2026-12-02)

## Mandated

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: - ALWAYS [behavior] (affirmed [date]) -->
<!-- Example: - ALWAYS use Result<T,E> for fallible operations in service layer (affirmed 2026-05-17) -->

- ALWAYS chạy `pwsh -File scripts/verify.ps1` và để nó xanh trước khi đề nghị duyệt bất kỳ thay đổi nào. (affirmed 2026-12-02)

- ALWAYS viết script dùng chung bằng PowerShell 7 (`.ps1`, chạy bằng `pwsh`). (affirmed 2026-12-02)

- ALWAYS giữ file `.sh` và Dockerfile ở line ending LF. (affirmed 2026-12-02)

- ALWAYS triển khai hạ tầng dưới dạng service trong Docker Compose, route Cloudflare Tunnel/Access hoặc workflow GitHub Actions. (affirmed 2026-12-02)

- ALWAYS lưu secret trong GitHub Environments hoặc file `.env` có quyền 600. (affirmed 2026-12-02)

- ALWAYS commit thư mục `aidlc/` cùng với code. (affirmed 2026-12-02)

- ALWAYS coi site cũ trên apex `tienanh2709.id.vn` là được thay bằng portfolio khi chuyển route Cloudflare Tunnel, và chỉ chuyển route đó ở lần deploy thật đầu tiên trong giai đoạn Operation. (affirmed 2026-12-02)

## Corrections

<!-- Project-specific corrections from human feedback. -->
<!-- Format: NEVER/ALWAYS [behavior] (learned [date]) -->
