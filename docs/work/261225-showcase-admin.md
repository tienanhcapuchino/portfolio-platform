# Sửa phần showcase của dự án trong admin (cỡ M, 25/12/2026)

Nhánh: `fix/u15-content-polish` · Unit: U15 · Trạng thái: đã duyệt 25/12/2026. Đã merge (PR #49) và deploy `096f206` ngày 26/12/2026.

Lô 7 của đợt sửa sau deploy ([261225-post-deploy-fixes.md](261225-post-deploy-fixes.md)).

## Hiện trạng

| Chỗ                        | Code hiện tại (file:dòng)                                                                       | Cần đổi                                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Tên ngắn                   | `ProjectShowcase.cs:25` `string ShortName`, một thứ tiếng                                       | `LocalizedText`, site đọc theo ngôn ngữ                                    |
| Kiểm dữ liệu, lọc ngôn ngữ | `ProjectShowcase.cs:78` `Plain(...)`; `:59-68` `ForLanguages` không chọn `ShortName`            | `ContentChecks.Length` cho cả hai bản; thêm `ShortName` vào `ForLanguages` |
| Lưu                        | Cột `projects.showcase` jsonb (`ContentModelConfiguration.cs:107`)                              | Migration chuyển chuỗi cũ thành `{"vi": s, "en": s}`                       |
| Ghi khi PUT                | `Project.cs:341-344`: có `showcase` thì thay **cả object**, không có thì giữ                    | Admin gửi đủ mọi ô, kể cả ô không có trên form                             |
| Site                       | `HomeSections.tsx:395` `showcase?.shortName \|\| pick(title)`                                   | `pick(showcase?.shortName) ?? pick(title)`                                 |
| Seed design mock           | `DesignMockSet.cs:226` `ShortName = Str(...) ?? title.En!`                                      | `LocalizedText`                                                            |
| Hợp đồng                   | `packages/api-client/openapi/portfolio-api.json:8510` (thư mục `contracts/` không chứa OpenAPI) | sinh lại bằng `scripts/update-contract.ps1`                                |
| Admin                      | `ProjectEditorPage.tsx` và `projectFacts.ts` không có ô và không gửi `showcase`                 | thêm mục "Trang chủ và danh sách"                                          |

## Tiêu chí chấp nhận

- [ ] AC1 API nhận và trả `showcase.shortName` là `{ vi, en }`; bản ngôn ngữ chưa công khai thì rỗng; mỗi bản tối đa 40 ký tự, không có ký tự điều khiển.
- [ ] AC2 Migration đổi dữ liệu cũ thành cả `en` và `vi`, không đụng ô khác của `showcase`; dự án không có `showcase` giữ nguyên NULL; `Down` trả về chuỗi (ưu tiên `en`).
- [ ] AC3 Site hiện tên ngắn theo ngôn ngữ, không có thì dùng tiêu đề.
- [ ] AC4 Admin có mục "Trang chủ và danh sách" sửa: tên ngắn (EN, VI), câu một dòng (EN, VI), trạng thái (Đang chạy / Đã xong), ảnh vẽ sẵn, thứ tự nổi bật (1–3 hoặc trống), thứ tự case trang chủ (1–3 hoặc trống), bảng giờ (tên, nơi), dải số liệu (thứ tự, giá trị, nhãn và tên EN/VI).
- [ ] AC5 Lưu dự án không làm mất ô nào, gồm `caseFigure`. Dự án chưa có `showcase` mà không sửa mục này thì admin không gửi `showcase`.
- [ ] AC6 Lỗi server trả cho `showcase.*` hiện ở mục đó; sửa mục này làm nút Lưu bật; "Tải bản mới nhất" khi xung đột nạp lại cả mục này.

## Thiết kế

- **API**: chỉ đổi kiểu của một trường trong `ProjectShowcase`; không thêm endpoint.
- **DB**: một migration chỉ chạy SQL `jsonb_set` trên `projects.showcase`, lọc `jsonb_typeof(showcase->'shortName') = 'string'` nên chạy lại không hỏng. Không đổi schema.
- **Admin**: component mới `ProjectShowcaseFields.tsx` và `projectShowcase.ts` (đọc từ DTO, dựng request), theo mẫu `ProjectFactsFields`. Ô song ngữ theo tab ngôn ngữ đang chọn. Chữ admin ở cả hai từ điển.
- **Deploy**: đổi này **không tương thích ngược**. Web cũ đọc object sẽ in sai tên ngắn trong vài phút giữa migrate và bật image mới; image API cũ chạy trên dữ liệu mới không đọc được dự án (500). Vì vậy đường lui là: chạy `Down` của migration (hoặc khôi phục backup) **rồi mới** bật image cũ. Ghi vào runbook deploy.

## Task

- [x] T1 Domain, mapper, seed (AC1, AC3) · unit test: validate độ dài và ký tự, `ForLanguages`, đọc JSON mới.
- [x] T2 Migration (AC2) · integration test: chèn dữ liệu kiểu cũ, migrate lên và xuống.
- [x] T3 Hợp đồng và site (AC1, AC3) · vitest: tên ngắn theo ngôn ngữ.
- [x] T4 Admin (AC4–AC6) · vitest: request giữ đủ ô; dự án không có showcase không gửi; lỗi hiện đúng chỗ.
- [x] T5 CHANGELOG, runbook, `/review`.

## Câu hỏi cần chốt

- Q1 Đổi kiểu trực tiếp (không tương thích ngược) hay thêm trường mới `shortNames` và giữ `shortName` cũ? Đề xuất: **đổi trực tiếp** như yêu cầu, chấp nhận đường lui ở trên; bản cũ và mới chỉ lệch nhau trong lúc deploy.
- Q2 `caseFigure` (hình sơ đồ của case trang chủ) không có trong danh sách ô. Đề xuất: **thêm một ô chọn** (trống / mqtt / nvr / factory), vì đặt "thứ tự case trang chủ" mà không chọn được hình thì case mới chỉ có ảnh bìa.

## Quyết định

- 25/12/2026, chủ dự án duyệt kế hoạch và chọn theo đề xuất: Q1 đổi kiểu trực tiếp; Q2 thêm ô chọn `caseFigure`.
- Seed design mock ghi cùng một tên ngắn cho cả hai ngôn ngữ.

## Review (bắt buộc: migration, đổi hợp đồng)

Agent `reviewer`, 25/12/2026. Không thấy đường mất dữ liệu khi lưu. Đã sửa:

- Lỗi quá dài của `showcase.*` hiện "Tối đa 0 ký tự": thêm giới hạn vào `issueText.ts`, có test.
- Đường lui trong runbook không xóa dòng lịch sử migration và không nhắc bước `restore` tự động: ghi lại đủ SQL trong một transaction, có integration test chạy đúng khối SQL đó.
- Đọc lại dự án qua EF sau migrate; ghi ngoại lệ tương thích ngược vào `rollback.yml` (chỉ chú thích) và `docs/operation/README.md`.

Để nguyên: lỗi của ô chọn chỉ hiện câu chung của mục; bản nháp trình duyệt không giữ ô showcase (như các ô facts); số liệu thiếu chữ ở một ngôn ngữ vẫn lưu được và site không hiện.

## Cần bạn chạy

- Claude tự chạy trong đêm theo yêu cầu: `scripts/verify.ps1`, `scripts/e2e.ps1`, `scripts/lighthouse.ps1`.
