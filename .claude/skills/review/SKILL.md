---
name: review
description: Nhờ agent reviewer đọc diff của một việc theo checklist trước khi chủ dự án commit. Dùng khi chủ dự án gõ /review.
argument-hint: [đường dẫn file việc]
disable-model-invocation: true
---

# /review

Gọi agent `reviewer` với file việc $ARGUMENTS (bỏ trống thì file `chờ kiểm chứng` mới nhất) và diff hiện tại (`git diff` so với `main`). Trả lại cho chủ dự án danh sách phát hiện theo mức độ; không tự sửa trừ khi được bảo.
