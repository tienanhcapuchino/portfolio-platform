# Unit of Work Dependency – Giao diện public site

## Dependency DAG

- U1 `u1-theme-dock-hero` không phụ thuộc Unit nào.
- U2 `u2-home-and-cards` phụ thuộc U1: dùng `web-theme.css`, `.reveal` và `MediaPlaceholder` do U1 tạo.
- U3 `u3-pages-and-states` phụ thuộc U1 và U2: dùng layout, dock, theme của U1 và `ProjectCard` của U2.

```yaml
units:
  - name: u1-theme-dock-hero
    kind: ui
    depends_on: []
  - name: u2-home-and-cards
    kind: ui
    depends_on: [u1-theme-dock-hero]
  - name: u3-pages-and-states
    kind: ui
    depends_on: [u1-theme-dock-hero, u2-home-and-cards]
```

## Integration points

| Giữa | Điểm tích hợp |
|---|---|
| U1 và U2 | Stylesheet `web-theme.css` và class `.reveal`; component `MediaPlaceholder`; biến `--pf-*` đã ghi đè |
| U1 và U3 | Layout locale (dock, footer, đệm dưới); ba ca lỗi/404 dùng chung layout hoặc kiểu của U1 |
| U2 và U3 | Component `ProjectCard` dùng ở trang chủ và trang danh sách |

Không có hợp đồng API hay dữ liệu dùng chung mới: dữ liệu vẫn qua `@portfolio/api-client` hiện có.

## Parallel development opportunities

Không có: U2 và U3 đều cần U1, và U3 cần U2. Chủ dự án làm tuần tự (một người), nên không có Unit nào chạy song song.

## Walking skeleton

U1 là lát cắt chạy xuyên suốt: theme, dock, footer và hero hiển thị trên trang chủ EN và VI thật, với dữ liệu thật qua API. Nó chạy trước khi U2 và U3 tồn tại vì các khối còn lại của trang chủ tạm giữ kiểu cũ, vẫn đọc được trên nền mới.

## Sources

- [Q1] Ba Unit loại `ui`.
- [Q2] Unit đầu là walking skeleton.
- [scope] Workflow-selected scope: feature.
- Components: `components.md` (dependencies giữa khối).

## Assumptions & Open Questions

None.
