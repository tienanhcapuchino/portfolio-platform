# Scalability Requirements – u2-two-factor

Đầu vào: `functional-spec.md` (U2), `requirements.md`, `contract-summary.md`.

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR9.15 | Quy mô: một tài khoản admin, tối đa vài phiên đồng thời; bảng mới có tối đa 1 `TotpCredential`, 10 `RecoveryCode` và 1 `PendingLogin` cho mỗi tài khoản (ràng buộc duy nhất), nên không tăng theo thời gian. | Test ràng buộc duy nhất |
| NFR9.16 | Không cần chỉ mục ngoài các khóa duy nhất (`accountId`, `tokenHash`, `codeHash`); không thêm dịch vụ hay bộ nhớ đệm. | Review migration |

Không có kịch bản mở rộng ngang: API vẫn một bản; các thao tác có điều kiện ở CSDL vẫn an toàn nếu sau này chạy nhiều bản.

## Assumptions & Open Questions

### Assumptions

- Một người dùng nên không có số liệu tải; mục tiêu chỉ là chặn tăng trưởng không giới hạn. [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/functional-design/entities.md`
- `inception/requirements-analysis/requirements.md`
