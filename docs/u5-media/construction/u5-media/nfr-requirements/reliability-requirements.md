# Reliability Requirements – u5-media

Đầu vào: `functional-spec.md`, `rules.md` (BR3.4, BR3.5, BR6.4), `requirements.md` (NFR12), `contract-summary.md`, `technology-stack.md` và [Q3] trong `nfr-requirements-questions.md`.

| ID | Yêu cầu | Nguồn |
|---|---|---|
| NFR12.1 | Migration của bảng `media` và chỗ dùng tương thích ngược: image của SHA trước vẫn chạy đúng trên schema mới khi rollback | NFR12, team.md |
| NFR12.2 | API có tài liệu OpenAPI và client TypeScript được sinh lại cùng commit với thay đổi hợp đồng | NFR12 |
| NFR13.6 | Khi RustFS không chạy, chỉ tải và xóa ảnh trả `503` với thông báo rõ; các phần khác của API và site vẫn chạy; ảnh trên public hiện nền trung tính (BR6.4) | Q3 |
| NFR13.7 | RustFS không đưa vào `/health/ready`; lỗi RustFS được ghi log và đo bằng chỉ số riêng | Q3 |
| NFR13.8 | Xóa ảnh và đặt, gỡ ảnh bìa nhất quán: dữ liệu và chỗ dùng đổi trong cùng một giao dịch; tệp trong kho chỉ xóa sau khi giao dịch thành công; tệp mồ côi không làm đổi kết quả người dùng thấy và được dọn sau | BR3.4, BR3.5 |
| NFR13.9 | Ảnh chỉ nằm trên VPS cho đến Operation; sao lưu lên R2 và thử phục hồi làm ở Operation (rủi ro đã chấp nhận) | feasibility Q1 |

Không đặt SLO sẵn sàng riêng cho ảnh; mục tiêu sẵn sàng của site giữ như hợp đồng chương trình.

## Sources

- `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md`, `technology-stack.md`
- `nfr-requirements-questions.md` ([Q3])

## Assumptions & Open Questions

None.
