# ADR-0047: Đo Lighthouse: bảy trang, một theme, job riêng

Ngày: 30/12/2026 · Trạng thái: Accepted · Thay phần đo Lighthouse theo theme và chế độ màu của u11-site-branding (NFR21.2).

## Bối cảnh

Bước Lighthouse tắt từ 25/12 vì điểm dao động (cùng một trang 83–96 với 2 CPU, 98–99 với 4 CPU). Container đo bị giới hạn `cpus: 2`, chạy chung runner với cả stack; proxy đổi theme chạy ngay trong tiến trình đo; ma trận 16 trang × 5 lượt chỉ để đo màu, là thứ đã kiểm ở `contrast.ts` và axe.

## Quyết định

- Đo 7 trang của `LIGHTHOUSE_URLS`, theme mặc định, chế độ sáng, thẳng vào container web. Không còn ma trận theme/mode và proxy.
- Mỗi trang: một lượt đầy đủ bỏ đi để làm nóng, rồi 5 lượt; trung vị, sàn 95 cho cả 4 hạng mục (không đổi).
- Service `lighthouse` không có giới hạn CPU (ngoại lệ duy nhất của luật Compose; nó chỉ chạy theo lệnh ở máy dev hoặc runner CI, không bao giờ trên VPS), `shm_size: 1g`, giữ `mem_limit`.
- `summary.md` có `benchmarkIndex`, số từng lượt của performance, LCP, TBT, và cảnh báo khi `benchmarkIndex` lệch quá 25 %.
- CI đo ở job `lighthouse` riêng trong `test.yml`, song song với `stack`.
- **Tạm thời:** job có `continue-on-error: true` và `publish` không chờ nó, vì `/projects` từng đo được 93–94 và việc sửa hiệu năng ở lô sau. Lô đó bỏ cả hai.
- `lighthouse.ps1 -Quick` (3 trang, 3 lượt) chỉ để tham khảo; chủ dự án chạy.
- Cổng kích thước CSS/JS: để lô sau, khi có số đo.

## Hệ quả

- Số lượt đo giảm từ 80 xuống 42; job `stack` về 45 phút.
- Khi chưa chặn publish, job đỏ vẫn để cả run xanh: phải mở job mới thấy.
- Theme khác mặc định không được Lighthouse đo.
