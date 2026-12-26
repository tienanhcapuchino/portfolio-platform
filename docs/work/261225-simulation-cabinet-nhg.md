# Mô phỏng Smart Cabinet và NHG (lô 9b, cỡ M, 25/12/2026)

Nhánh: `fix/u15-content-polish` · Unit: U15 · Trạng thái: xong (parity còn đỏ từ trước). Đã merge (PR #49) và deploy `096f206` ngày 26/12/2026.

## Hiện trạng

| Chỗ                    | Code hiện tại (file:dòng)                                                                                 | Cần đổi                                                      |
| ---------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Năm bước của tủ        | `packages/flow-sim/src/proto-stage.ts:1081`: `<li>` chỉ để xem                                            | Bấm được, nhảy tới bước đó                                   |
| Điều khiển tủ          | `proto-stage.ts:1081, 1104-1111`: chỉ có nút tới                                                          | Thêm Lùi và Chạy hết / Dừng                                  |
| Log (7 mô phỏng)       | `proto-stage.ts:795, 1082`: luôn mở; `logLine` (1131-1132) luôn cuộn xuống cuối                           | Gập trong `<details>`, chỉ tự cuộn khi người xem đang ở cuối |
| Câu ghi chú dưới tủ    | `proto-stage.ts:1084`                                                                                     | Bỏ                                                           |
| NHG: vòng "Đối soát"   | `proto-stage.ts:674-687` (ngang), `722-735` (dọc), nhãn `1,000 = 1,000`                                   | Bỏ vòng; từ bước 5 vẽ đường nối hai bồn có nhãn              |
| NHG: khối cam ở bước 5 | `seed-v7.json`, `p` = (420,118): quay ngược về giữa ống. Bản điện thoại `data-mv` cũng quay lại (268,252) | Ở yên trong LMS từ bước 4                                    |

## Tiêu chí chấp nhận

- [ ] AC1 (V17.1) Năm bước của tủ là `<button>`; bấm nhảy tới bước đó; bước đang ở có `aria-current="step"`; hình tủ, chú thích và chữ nút theo đúng bước.
- [ ] AC2 (V17.2) Có Lùi (tắt ở bước 1) và Chạy hết; đang chạy thì thành Dừng; bấm nút khác thì dừng chạy; dùng được bằng bàn phím.
- [ ] AC3 (V17.3) Log của cả 7 mô phỏng nằm trong `<details>` đóng sẵn, tóm tắt "Show the technical log" / "Xem log kỹ thuật"; log vẫn có trong HTML server (K18); người xem cuộn lên thì không bị kéo xuống.
- [ ] AC4 (V17.4) Không còn câu "A simplified drawing…" / "Hình vẽ đơn giản…".
- [ ] AC5 (V18) Ống NHG còn hai trạm. Từ bước 5 có đường nối hai bồn, nhãn "1,000 of 1,000 records match" / "Đủ 1.000 / 1.000 hồ sơ". Khối cam chỉ đi trái sang phải. `aria-label` nói theo thứ tự mới.
- [ ] AC6 Prototype v7 và `CHANGES-v7.md` khớp từng thay đổi; `design-parity.ps1 -Route <màn>` (không `-SkipPrototype`) xanh, không đổi ngưỡng.
- [ ] AC7 Công tắc "hết hàng" và "database sập" vẫn dừng rồi chạy tiếp; 7 mô phỏng chạy tới bước cuối.

## Thiết kế

**Tủ.** Một hàm `go(i)` dùng chung cho nút tới, Lùi, bấm bước và Chạy hết:

- Đi tới: ghi thêm log của các bước vừa qua, kể cả các bước bị nhảy cóc, theo đúng thứ tự.
- Đi lùi: xóa log của các bước sau `i`, như `back()` của `flowBlock`.
- Từ bước cuối, nút tới quay về bước 1 và làm sạch log (như hiện nay).
- Chạy hết: 1,7 giây một bước (0,7 giây khi giảm chuyển động), bằng các mô phỏng khác; đang ở bước cuối thì chạy lại từ đầu.
- `<li>` giữ nguyên để không đổi bố cục, `<button>` nằm trong `<li>`, cao tối thiểu 44px trên điện thoại.

**Log.** `<details class="lk-log loan-log"><summary>…</summary>` bọc phần header và danh sách hiện có. Nhãn dịch, dòng log giữ tiếng Anh. Lúc đang đóng thì không đọc được vị trí cuộn, nên khi mở ra danh sách nhảy xuống cuối.

**NHG.** Bản ngang: đường nối chạy dưới ống (y = 188, từ bồn cũ tới bồn mới), nhãn ở giữa; phía trên đã có hình người của bước 6. Bản dọc: đường nối giữa hai bồn, nhãn hai dòng cho vừa khoảng 150px. `data-mv` bản dọc: bước 5 đứng tại chỗ của bước 4.

**Mock.** `seed-v7.json` dự án nhg, bước 5: tiêu đề "Count both sides" / "Đếm lại hai bên", chữ "1,000 records sent, so the new system must hold 1,000 before the next batch starts." / "Gửi 1.000 hồ sơ, bên mới phải nhận đủ 1.000 thì mới chuyển lô tiếp.", `p` = (556,150) như bước 4.

**Prod.** Kịch bản nằm trong DB: bạn sửa bước 5 (chữ và vị trí) trong admin sau khi deploy. Chưa sửa thì khối cam vẫn quay về giữa ống.

Không đụng API, DB, bảo mật, hạ tầng; không cần ADR (renderer cố định theo ADR-0045).

## Task

- [ ] T1 Sửa `prototype.html`, thêm mục vào `CHANGES-v7.md` (AC6).
- [ ] T2 Tủ: nút bước, Lùi, Chạy hết, bỏ câu ghi chú (AC1, AC2, AC4) · test: đi tới, lùi, nhảy bước, chạy hết, dừng; đổi `simulation.test.tsx:83-87`.
- [ ] T3 Log gập và tự cuộn (AC3) · test: đóng sẵn, có trong HTML server, không kéo xuống khi đang xem phía trên.
- [ ] T4 NHG và mock (AC5) · test: chạy 6 bước, vị trí khối cam không giảm theo chiều đi.
- [ ] T5 CSS trong `site-v7.css`, một dòng CHANGELOG, `quick.ps1`, parity các màn dự án (AC6, AC7).

## Câu hỏi cần chốt

- Q1 Bấm nhảy tới bước xa thì log làm gì? (đề xuất: ghi đủ log các bước bị bỏ qua, để log luôn khớp bước đang đứng)
- Q2 Log đóng lại mỗi lần vào trang, không nhớ lựa chọn? (đề xuất: đúng, mặc định đóng, không lưu)

## Quyết định

- 25/12: chủ dự án duyệt plan theo hai đề xuất Q1, Q2.
- 25/12: đề bài V17, V18 (chủ dự án chốt: cố ý khác prototype v7, sửa prototype theo).

## Lô 9a và 9c (đã code, chưa commit: commit một lần cùng 9b)

Quyết định tự chọn:

- Bấm Gửi khi chưa có mã: ngoài nút "Đang xác minh" vẫn hiện thông báo, đổi thành "phiếu sẽ tự gửi ngay khi xong". Bốn test cũ trong `turnstile.test.tsx` (không nằm trong danh sách được sửa) đòi thông báo đó.
- Vạch tải dùng `--signal`, không thêm token mới.
- Tiêu đề dải: trên màn rộng nằm cùng cột với năm chặng; dưới 68rem nằm giữa nút và năm chặng.
- V19 và D2 cũng sửa `prototype.html` và `CHANGES-v7.md` (đề bài chỉ nói cho 9b), để parity trang chủ không đỏ.
- D2: bỏ luôn hàng ô cam (`.dg-now`) và hai dòng "Before / Now"; dòng nhỏ còn lại là "plus the newest records from the recorder".
- K14: kiểm trên prototype ở 1120px và 320px (tiếng Anh), không chữ nào bị cắt, không tràn ngang. Bản web chưa kiểm bằng mắt, chưa chạy parity.

## Cần bạn chạy

- `pwsh -File scripts/verify.ps1`
- e2e: `web-u15-client-navigation.spec.ts` (mô phỏng chạy sau khi đổi trang)

## Kết quả bạn gửi

| Ngày           | Lệnh                               | Kết quả                                                                                                           |
| -------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 25/12 (Claude) | `verify.ps1`                       | Lượt đầu đỏ `bundle size` (trang chủ vượt 20 byte); sửa rồi chạy lại các bước liên quan: passed                   |
| 25/12 (Claude) | `e2e.ps1`, 7 spec web, `-Isolated` | 81 passed, 4 failed, 2 not run. Spec branding sửa xong: 6/6. Còn 3 test nói về hành vi cũ, chờ chủ dự án cho phép |
| 25/12 (Claude) | `design-parity.ps1`                | Chưa chạy: cần web và API local với data mock; seed sẽ thay nội dung database dev                                 |

Bổ sung sau lượt đầu (25/12):

- Chủ dự án cho sửa test `form.test.tsx` "asks nothing of Cloudflare until a value changes" theo V16.4.
- Ảnh chân dung tải hỏng làm khung cao từ 60px lên 189px và đẩy cả hero (lỗi có từ `dbff13f`): thêm `min-height: 0; overflow: hidden`.
- Vạch tải: độ trễ 150 ms chuyển từ JavaScript sang CSS để trang chủ nằm trong 150 KB (còn dư 81 byte).
  | 26/12 (Claude) | 3 test e2e nói về hành vi cũ (V16.4, V17.3) | Chủ dự án cho sửa; 7 spec web: 87 passed |
  | 26/12 (Claude) | `design-parity.ps1` trên database tạm | 39 passed, 337 failed, 10 skipped. Cùng cách chạy trên `dbff13f`: 339 failed. Không ca nào đỏ thêm; 2 ca mô phỏng NHG chuyển sang xanh |

Parity chưa xanh vì những chỗ có từ `dbff13f` (ví dụ dòng "Open to full-time roles…" trên trang chủ, prototype không có). Lô 9 không sửa. Trang liên hệ: khung phiếu cao hơn prototype 23px do chỗ chừa cho ô Turnstile. Đoạn chữ dài bị bài test cắt bớt nên phần sau chỗ cắt chỉ được so qua số đo.
