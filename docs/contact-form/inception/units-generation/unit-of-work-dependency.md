# Unit of Work Dependency – U8 Liên hệ

Căn cứ: `unit-of-work.md` (cùng thư mục) và `units-generation-questions.md`. Tài liệu này chỉ mô tả cấu trúc phụ thuộc; không chọn thứ tự xây hay đường găng (việc của Delivery Planning).

## Đồ thị phụ thuộc

- `u2-admin-inbox` phụ thuộc `u1-contact-api`: cần thực thể `ContactMessage`, migration và hợp đồng API.
- `u3-contact-page` phụ thuộc `u1-contact-api`: cần endpoint công khai, mã lỗi và client sinh ra.
- `u1-contact-api` không phụ thuộc Unit nào trong intent này.
- `u2-admin-inbox` và `u3-contact-page` không có cạnh giữa nhau.

```mermaid
graph TD
  u2[u2-admin-inbox] --> u1[u1-contact-api]
  u3[u3-contact-page] --> u1
```

<!-- Text fallback: u2-admin-inbox và u3-contact-page đều phụ thuộc u1-contact-api; hai Unit này không phụ thuộc nhau; u1-contact-api không phụ thuộc Unit nào. -->

```yaml
units:
  - name: u1-contact-api
    kind: service
    depends_on: []
  - name: u2-admin-inbox
    depends_on: [u1-contact-api]
  - name: u3-contact-page
    kind: ui
    depends_on: [u1-contact-api]
```

## Điểm tích hợp

| Giữa | Điểm tích hợp |
|---|---|
| u1 và u3 | `POST /api/public/contact` và mã lỗi (HTTP 201, 400, 404, 413, 429, 503 và mã riêng cho từng trường hợp) qua client sinh từ OpenAPI |
| u1 và u2 | Bảng `ContactMessage` do u1 tạo; các endpoint admin của inbox do u2 thêm vào hợp đồng, qua client sinh từ OpenAPI; phiên và CSRF của nhóm admin hiện có |
| u1, u2 và hợp đồng chung | `openapi/portfolio-api.json`, `schema.d.ts` và danh sách mã lỗi là file sinh ra do `scripts/update-contract.ps1`; u1 sở hữu entry của endpoint công khai, u2 sở hữu entry của endpoint admin; Unit nào đổi hợp đồng thì sinh lại các file này |
| u3 và môi trường test | `PROXY_PUBLIC_API` của web ở E2E và Lighthouse, khóa Turnstile test và cấu hình IP, hạn mức do u1 làm cấu hình được |
| u3 và Turnstile | Script và frame của `https://challenges.cloudflare.com` (CSP của web) và token gửi lên API |
| u1 và Turnstile | Xác minh token ở máy chủ, thời gian chờ 5 giây |

## Cơ hội làm song song

- `u2-admin-inbox` và `u3-contact-page` không có cạnh giữa nhau, nên về cấu trúc hai Unit này độc lập: mỗi Unit phải qua test chỉ với mã của chính nó, mã của u1 và dự án hiện có.
- Có làm song song hay không, và theo thứ tự nào, do Delivery Planning quyết định.

## Sources

- `unit-of-work.md`, `requirements.md`, `stories.md`

## Assumptions & Open Questions

None.
