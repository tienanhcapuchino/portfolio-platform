# Business Rules – u3-lockout-limits

Đầu vào: `entities.md` (cùng Unit), `functional-spec.md`, `contract-summary.md`, `requirements.md`, `stories.md`, quy tắc của U1 (BR1.1–BR8.1) và U2 (BR11.1–BR19.1), và [Q1]–[Q4] trong `functional-design-questions.md`. Mã quy tắc của U3 bắt đầu từ nhóm 20 để không trùng mã của U1 và U2 (nhóm 21 mô tả hành vi quan sát được của năm endpoint đăng nhập).

Quy tắc U2 được bổ sung, không bị thay thế: **BR11.3** (mã sai giữ nguyên vé) vẫn đúng trừ khi chính lần sai đó làm tài khoản bị khóa, lúc đó vé bị xóa (BR20.7); **BR12.2** và **BR13.4** (mã sai hoặc đã dùng trả `invalid_code`) nay cũng cộng vào bộ đếm (BR21.4). Quy tắc U1 **BR2.2** (sai email hay sai mật khẩu trả cùng lỗi) giữ nguyên và cộng vào bộ đếm chung (BR21.4). Hai nhánh U1 và U2 đã ghi "thuộc U3": nhánh "bị khóa" của AC1.1.6 (BR20.4, BR21.1) và phần SecurityEvent của AC7.2.3 (BR25.1, BR25.2).

```yaml
rules:
  # Nhóm 20 – Bộ đếm lỗi và khóa tài khoản
  - id: BR20.1
    statement: Một bộ đếm lỗi duy nhất của tài khoản dùng chung cho mọi loại lần thử sai.
    category: policy
    applies_to: [AdminAccount.failedAttempts]
    trigger: Một lần thử sai ở bước 1, bước 2 hoặc xác nhận thiết lập 2FA (loại nào tính xem BR21.4).
    logic: >
      Chỉ có một tài khoản admin nên chỉ có một bộ đếm. Mật khẩu sai, email không tồn tại, mã TOTP sai, mã khôi phục
      sai và mã sai ở bước xác nhận thiết lập 2FA cùng cộng vào `failedAttempts`; không có bộ đếm riêng theo email,
      theo IP hay theo loại.
    violation: Không áp dụng.
    source: FR6.2, FR6.8, AC3.1.1, AC3.1.5

  - id: BR20.2
    statement: Tăng bộ đếm là một thao tác nguyên tử, không đọc rồi ghi.
    category: constraint
    applies_to: [AdminAccount.failedAttempts, AdminAccount.lockedUntil]
    trigger: Mỗi lần thử sai được tính (BR21.4).
    logic: >
      Một câu lệnh có điều kiện duy nhất quyết định kết quả: IF tài khoản đang khóa (lockedUntil ở tương lai) THEN
      không đổi gì và kết quả là "đang khóa". ELSE IF khóa đã hết hạn THEN coi bộ đếm là 0 và xóa lockedUntil trước
      khi cộng (BR20.6). Sau đó cộng 1; IF kết quả đạt ngưỡng (5) THEN đặt lockedUntil (BR20.3). Kết quả cho biết lần
      này có làm khóa hay không, để chỉ một request duy nhất ghi SecurityEvent (BR23.3). Hai lần sai đồng thời không
      được mất lần nào: bộ đếm ở 4 mà hai lần sai đến cùng lúc thì đúng một lần đạt 5 và khóa, lần kia nhận "đang khóa".
      Câu lệnh này là bước đầu tiên chạm hàng `AdminAccount` trong giao dịch của nó (thứ tự khóa hàng ở BR21.8).
    violation: Không áp dụng; lỗi lưu trữ trả 500 và không đổi bộ đếm (BR23.4).
    source: FR6.1, AC3.1.1

  - id: BR20.3
    statement: Lần sai thứ 5 liên tiếp khóa tài khoản 60 phút, và lần sai đó trả ngay 423.
    category: policy
    applies_to: [AdminAccount, POST /api/admin/auth/login, POST /api/admin/auth/2fa/*]
    trigger: failedAttempts đạt ngưỡng sau một lần sai được tính.
    logic: >
      IF failedAttempts đạt 5 THEN lockedUntil = bây giờ + 60 phút (cố định, không lũy tiến) trong cùng thao tác. Phản
      hồi của chính lần sai đó là `423 account_locked` kèm `Retry-After` (không phải 401), và không nói mật khẩu hay mã
      sai ([Q1]). Ngưỡng 5 và thời gian 60 phút là giá trị mặc định đọc từ cấu hình `AdminAuth` để test đổi được
      (BR20.8).
    violation: Không áp dụng.
    source: FR6.1, FR6.3, AC3.1.1, [Q1]

  - id: BR20.4
    statement: Khi đang khóa, mọi lần thử bị từ chối và không làm đổi giờ mở khóa hay bộ đếm.
    category: constraint
    applies_to: [AdminAccount, login, 2fa/verify, 2fa/setup/*]
    trigger: Một lần thử đăng nhập khi lockedUntil còn ở tương lai.
    logic: >
      IF đang khóa THEN trả `423 account_locked` kèm `Retry-After` = số giây còn lại làm tròn lên, kể cả khi mật khẩu
      hoặc mã đúng; không kiểm mật khẩu hay mã, không cộng bộ đếm, không đổi lockedUntil, không tạo vé hay phiên. Mọi
      email đều nhận 423 (không phân biệt email đúng hay sai) nên 423 không dò được email.
    violation: Không áp dụng.
    source: FR6.3, FR6.6, AC3.1.2, AC1.1.6

  - id: BR20.5
    statement: Đăng nhập đúng qua cả hai bước đặt bộ đếm về 0.
    category: policy
    applies_to: [AdminAccount.failedAttempts, 2fa/verify, 2fa/setup/complete]
    trigger: Phiên được tạo (xong bước 2 hoặc hoàn tất thiết lập 2FA).
    logic: >
      Đặt `failedAttempts` về 0 bằng một cập nhật có điều kiện "không đang khóa" trên hàng `AdminAccount`, là bước đầu
      tiên của giao dịch tạo phiên (trước khi xóa vé, BR21.8). Đúng mật khẩu ở bước 1 một mình không đặt lại bộ đếm
      (chỉ đăng nhập qua cả hai bước mới đặt). Nếu cập nhật không khớp hàng nào (một lần khóa đã commit) thì giao dịch
      hủy, không tạo phiên và trả 423 (BR21.6).
    violation: Không áp dụng.
    source: FR6.1, AC3.1.4

  - id: BR20.6
    statement: Hết 60 phút thì bộ đếm về 0; việc đặt lại làm lười, ngay ở lần thử kế tiếp.
    category: calculation
    applies_to: [AdminAccount.failedAttempts, AdminAccount.lockedUntil]
    trigger: Một lần thử khi lockedUntil đã qua.
    logic: >
      IF lockedUntil đã qua THEN lần thử kế tiếp coi `failedAttempts` là 0 và `lockedUntil` là rỗng (không cần tác vụ
      nền); nếu lần đó sai thì thành lần sai thứ nhất của chuỗi mới. Không có quy tắc hết hạn cho lần sai rải rác
      khi chưa khóa: bộ đếm chỉ về 0 khi đăng nhập đúng qua cả hai bước hoặc khi khóa hết ([Q3]).
    violation: Không áp dụng.
    source: FR6.7, AC3.1.4, [Q3]

  - id: BR20.7
    statement: Khi khóa, mọi vé chờ của tài khoản bị xóa; các phiên đang đăng nhập được giữ.
    category: policy
    applies_to: [PendingLogin, AdminSession, AdminAccount]
    trigger: Lần sai làm tài khoản bị khóa.
    logic: >
      Trong cùng giao dịch đặt lockedUntil, xóa mọi `PendingLogin` của tài khoản (kể cả vé bước 2 và vé thiết lập 2FA)
      rồi phản hồi xóa cookie `pf_pending` (BR21.7). `AdminSession` không bị hủy: khóa chặn việc đoán mật khẩu và mã,
      không đá chủ site khỏi phiên hợp lệ ([Q2]).
    violation: Không áp dụng.
    source: FR6.1, contract-summary (vòng đời pf_pending), [Q2]

  - id: BR20.8
    statement: Ngưỡng khóa và thời gian khóa đọc từ cấu hình, có mặc định và có cận kiểm.
    category: constraint
    applies_to: [AdminAuthSettings]
    trigger: API khởi động.
    logic: >
      `AdminAuth__MaxFailedAttempts` mặc định 5 (hợp lệ từ 1 đến 20) và `AdminAuth__LockDuration` mặc định 60 phút
      (hợp lệ từ 1 phút đến 24 giờ). Giá trị ngoài cận làm API không khởi động, như các cấu hình khác. Cấu hình không
      phải bí mật và không cần biến môi trường mới ở production.
    violation: API từ chối khởi động với thông báo nêu tên cấu hình sai.
    source: FR6.1, AC8.1.2 (cùng cách làm)

  # Nhóm 21 – Tích hợp với các endpoint đăng nhập
  - id: BR21.1
    statement: Thứ tự kiểm của năm endpoint đăng nhập cố định: giới hạn tần suất, bảo vệ chung, khóa, rồi vé hoặc mật khẩu.
    category: policy
    applies_to: [login, 2fa/verify, 2fa/setup/start, 2fa/setup/confirm, 2fa/setup/complete]
    trigger: Mỗi request tới một trong năm endpoint.
    logic: >
      (1) Giới hạn tần suất theo IP, 429 nếu vượt (BR22.4). (2) Bảo vệ chung của U1/U2: CSRF, giới hạn thân, JSON, kiểm
      đầu vào (403, 400, 422). (3) Tài khoản đang khóa thì 423 (BR20.4), trước khi kiểm vé hay băm mật khẩu; request đã bị
      429 hoặc 403 không chạm trạng thái khóa. (4) Chỉ khi qua ba bước trên mới kiểm vé (BR11.2) hoặc băm mật khẩu.
      Không có mã nào thay đổi thứ tự này.
    violation: Mã lỗi của bước đầu tiên không qua.
    source: FR6.3, FR6.6, FR11.1, AC3.1.2, AC8.1.1, AC1.1.6

  - id: BR21.2
    statement: Email không tồn tại đi cùng đường với mật khẩu sai: cùng chi phí, cùng lỗi, cộng vào bộ đếm chung.
    category: policy
    applies_to: [POST /api/admin/auth/login]
    trigger: Bước 1 với email không có tài khoản.
    logic: >
      Băm mật khẩu giả cùng chi phí như U1 (BR2.2), trả `401 invalid_credentials` và cộng vào bộ đếm của tài khoản duy
      nhất (BR20.1); không tạo bộ đếm riêng theo email. Hệ quả chấp nhận: một người không biết email vẫn khóa được tài
      khoản bằng 5 lần thử và phải chịu giới hạn tần suất; chủ site chờ 60 phút hoặc đăng nhập lại sau đó.
    violation: Không áp dụng.
    source: FR6.8, AC3.1.5

  - id: BR21.3
    statement: Các endpoint bước 2 và thiết lập trả 423 cho tài khoản đang khóa dù vé đã bị xóa, và xóa cookie vé.
    category: policy
    applies_to: [2fa/verify, 2fa/setup/start, 2fa/setup/confirm, 2fa/setup/complete]
    trigger: Request khi tài khoản đang khóa, có hoặc không còn vé.
    logic: >
      Kiểm khóa trước kiểm vé (BR21.1) nên request mang vé đã bị xóa lúc khóa nhận `423`, không phải `401 session_expired`.
      Phản hồi kèm `Set-Cookie` xóa `pf_pending` (`Max-Age=0`). Thiết lập đang dở bị hủy cùng vé (BR20.7).
    violation: Không áp dụng.
    source: FR6.6, contract-summary (khi khóa), AC3.1.2

  - id: BR21.4
    statement: Mỗi phản hồi `invalid_credentials` hoặc `invalid_code` cộng một lần sai; các lỗi khác không cộng.
    category: policy
    applies_to: [login, 2fa/verify, 2fa/setup/confirm]
    trigger: Phản hồi 401 `invalid_credentials` hoặc `invalid_code`.
    logic: >
      Tính: mật khẩu sai, email không tồn tại, mã TOTP sai hoặc đã dùng (phát lại), mã khôi phục sai hình dạng, không
      tồn tại hay đã dùng, và mã sai ở bước xác nhận thiết lập 2FA. Không tính: `422 validation_failed` (thiếu hoặc quá
      dài), `401 session_expired` (vé hết hạn, thiếu hoặc sai mục đích), `403`, `400`, `429`, `423`, lỗi hệ thống 500, và
      `setup/start`, `setup/complete` (không có mã người dùng nhập). Hai loại phản hồi vẫn trông giống nhau từ bên ngoài
      như ở U2; việc tính vào bộ đếm diễn ra phía sau.
    violation: Không áp dụng.
    source: FR6.2, FR6.8, AC3.1.1, AC3.1.5

  - id: BR21.5
    statement: Lần sai được ghi trong một giao dịch riêng, không bị cuốn theo việc hủy giao dịch của bước 2.
    category: constraint
    applies_to: [2fa/verify, AdminIdentity]
    trigger: Mã sai ở bước 2 (giao dịch xóa vé được hủy để trả vé lại, BR11.3).
    logic: >
      Giao dịch của bước 2 (cập nhật tài khoản, xóa vé, kiểm mã, tạo phiên) hủy khi mã sai để vé còn nguyên (BR11.3). Việc
      cộng bộ đếm chạy sau khi giao dịch đó đã hủy, trong giao dịch riêng, và phải commit xong trước khi gửi phản hồi.
      Giao dịch riêng này không dùng token hủy của request (một client ngắt kết nối giữa chừng không được làm mất lần
      sai). Nếu lần sai đó làm khóa, cùng giao dịch riêng đặt lockedUntil, xóa vé và ghi SecurityEvent (BR20.7, BR23.3).
      Lần sai không ghi được (lỗi lưu trữ) thì request trả 500 (BR23.4). Rủi ro chấp nhận: tiến trình API chết sau khi
      mã sai được kiểm và trước khi giao dịch riêng commit làm mất đúng một lần sai. Chấp nhận thêm: một lần sai ghi
      sau khi một đăng nhập đúng song song vừa đặt bộ đếm về 0 thì cộng 1 vào bộ đếm mới (chuỗi mới bắt đầu bằng 1); hai
      yêu cầu song song của cùng chủ site là trường hợp hiếm và hệ quả chỉ là lệch một lần đếm.
    violation: Không áp dụng.
    source: FR6.1, AC3.1.1, BR11.3

  - id: BR21.6
    statement: Đăng nhập đúng không thắng một lần khóa chen vào giữa; khi đó trả 423 và không tạo phiên.
    category: constraint
    applies_to: [2fa/verify, 2fa/setup/complete, AdminSessions]
    trigger: Mã đúng nhưng tài khoản bị khóa giữa lúc kiểm khóa ở đầu request và lúc tạo phiên.
    logic: >
      Việc tạo phiên và đặt bộ đếm về 0 (BR20.5) có điều kiện "không đang khóa" ngay trong giao dịch, và cập nhật đó chạy
      trước khi xóa vé (BR21.8), nên khi một lần khóa đã commit thì request nhận 423 từ chính cập nhật này, trước khi chạm
      vé đã bị xóa (không bao giờ là `session_expired`). IF điều kiện không còn đúng THEN hủy giao dịch, trả `423`, xóa
      `pf_pending` và không tạo phiên. Nhờ vậy một tài khoản đang khóa không bao giờ có thêm phiên mới.
    violation: 423.
    source: FR6.6, AC3.1.2

  - id: BR21.7
    statement: Hình dạng phản hồi 423 cố định.
    category: constraint
    applies_to: [login, 2fa/verify, 2fa/setup/*]
    trigger: Mọi phản hồi 423.
    logic: >
      `423` có thân lỗi chuẩn với mã `account_locked` (ánh xạ trong `ErrorMap`), header `Retry-After` là số giây còn lại
      làm tròn lên (tối thiểu 1), `Cache-Control: no-store`, và `Set-Cookie` xóa `pf_pending`. Không có trường giờ mở khóa
      trong thân: client tự tính giờ mở khóa từ `Retry-After` (BR24.1). Thân không nêu email, số lần sai hay lý do.
    violation: Không áp dụng.
    source: FR6.3, contract-summary C4

  - id: BR21.8
    statement: Mọi giao dịch chạm cả tài khoản và vé khóa hàng theo cùng một thứ tự, và kết quả "đang khóa" luôn là 423.
    category: constraint
    applies_to: [AdminIdentity, login, 2fa/verify, 2fa/setup/*]
    trigger: Mọi giao dịch ghi `AdminAccount` và `PendingLogin`.
    logic: >
      Thứ tự cố định: (1) cập nhật có điều kiện hàng `AdminAccount` (cộng lần sai và khóa, hoặc đặt bộ đếm về 0 khi không
      khóa), (2) chỉ sau đó mới xóa hoặc tạo `PendingLogin`, (3) rồi `TotpCredential`, (4) rồi mã khôi phục. Lệnh
      `reset-admin-2fa` (xóa vé, `TotpCredential` và mã khôi phục) cũng theo thứ tự này và bắt đầu bằng một cập nhật không
      đổi giá trị lên hàng `AdminAccount` (chỉ đặt `updatedAt`) để xếp hàng với giao dịch verify. Giao dịch khóa (BR20.7) và giao dịch tạo phiên (BR20.5) đều
      theo thứ tự này nên hai giao dịch chạm cùng hàng tài khoản trước và không thể khóa chéo nhau; nếu vẫn gặp deadlock thì
      thử lại giao dịch đúng một lần, rồi trả 500. Quy tắc này thay thứ tự "xóa vé trước" của U2 chỉ ở chỗ cập nhật tài
      khoản nay đứng trước; hai request song song cùng vé và cùng mã vẫn cho đúng một phiên và bên đến muộn vẫn nhận
      `session_expired` (BR11.4), vì chúng nối đuôi nhau ở hàng tài khoản rồi mới tranh vé. Ba kết quả ánh xạ cố định:
      cập nhật tài khoản không khớp vì đang khóa, hoặc kết quả "đang khóa" của BR20.2: `423` kèm xóa `pf_pending`;
      xóa vé không khớp khi tài khoản không khóa: `401 session_expired`; còn lại như U2. Ở `login`, việc cấp vé mới cũng
      là một cập nhật có điều kiện "không đang khóa" trên `AdminAccount` trước khi xóa vé cũ và chèn vé mới: một `login`
      mật khẩu đúng song song với lần khóa nhận `423`, không nhận `200 { next }` và không để lại vé sống sót.
    violation: 423 hoặc 401 theo ánh xạ trên.
    source: FR6.6, AC3.1.2, BR11.4

  # Nhóm 22 – Giới hạn tần suất
  - id: BR22.1
    statement: Năm endpoint đăng nhập có giới hạn 10 request mỗi phút mỗi IP, tính riêng cho từng endpoint.
    category: constraint
    applies_to: [login, 2fa/verify, 2fa/setup/start, 2fa/setup/confirm, 2fa/setup/complete]
    trigger: Mỗi request tới một trong năm endpoint.
    logic: >
      IF số request trong cửa sổ 1 phút của cặp (endpoint, IP) vượt 10 THEN trả `429 rate_limited` kèm `Retry-After`
      (giây tới hết cửa sổ, làm tròn lên). Mười request mỗi endpoint chứ không phải mười cho cả năm endpoint. Các endpoint
      `session` và `logout` không thuộc nhóm này.
    violation: 429.
    source: FR11.1, AC8.1.1

  - id: BR22.2
    statement: Ngưỡng nằm trong cấu hình chính sách giới hạn hiện có, đổi được mà không đổi mã.
    category: constraint
    applies_to: [RateLimiting:Policies]
    trigger: API khởi động.
    logic: >
      Thêm chính sách `admin-login` vào `RateLimiting:Policies` (PermitLimit 10, Window 1 phút, phạm vi theo endpoint,
      áp dụng cho mọi nguồn kết nối chứ không chỉ proxy tin cậy). Endpoint dùng chính sách chưa cấu hình làm API không
      khởi động (kiểm hiện có). Test đổi ngưỡng bằng cấu hình.
    violation: API từ chối khởi động.
    source: FR11.1, AC8.1.2

  - id: BR22.3
    statement: IP đếm là IP thật từ header Cloudflare, chỉ tin khi kết nối đến từ proxy tin cậy.
    category: validation
    applies_to: [ClientAddress]
    trigger: Mỗi request cần tính giới hạn.
    logic: >
      Dùng cơ chế `ClientAddress` hiện có: nếu kết nối đến từ proxy tin cậy và `CF-Connecting-IP` là địa chỉ hợp lệ thì dùng
      nó; ngược lại dùng địa chỉ kết nối. Header giả từ nguồn không tin cậy bị bỏ qua. IP chỉ nằm trong bộ nhớ, không ghi log hay CSDL.
      Địa chỉ được đếm nguyên văn (IPv4 nhúng trong IPv6 đổi về IPv4); không gom IPv6 theo tiền tố, giống các chính sách hiện
      có. Điều kiện triển khai: `ClientAddress__TrustedProxies` ở production đã đặt cho cloudflared (172.30.0.10 trong
      `docker-compose.yml`); thiếu thì mọi request dùng chung một xô, nên Code Generation thêm một test cấu hình giữ giá trị này.
    violation: Không áp dụng.
    source: FR11.1, AC8.1.3, NFR2

  - id: BR22.4
    statement: 429 được xét trước mọi kiểm tra khác và không tính vào bộ đếm lỗi.
    category: policy
    applies_to: [AdminAuthApi]
    trigger: Request vượt ngưỡng của BR22.1.
    logic: >
      Giới hạn tần suất chạy trước bảo vệ chung, khóa và kiểm mật khẩu (BR21.1) nên một request bị 429 không băm mật khẩu,
      không cộng bộ đếm, không đổi khóa và không tiêu vé. 429 và 423 độc lập: tài khoản đang khóa mà request vượt ngưỡng
      thì nhận 429.
    violation: 429.
    source: FR11.1, components.md (AdminAuthApi)

  # Nhóm 23 – SecurityAudit
  - id: BR23.1
    statement: SecurityEvent có ba loại đóng.
    category: constraint
    applies_to: [SecurityEvent.type]
    trigger: Mọi lần ghi SecurityEvent.
    logic: >
      `account_locked` (lần khóa), `admin_seeded` (lệnh seed tạo tài khoản hoặc đổi mật khẩu), `two_factor_reset` (lệnh
      đặt lại 2FA đã xóa một TotpCredential). Thêm loại mới là một thay đổi thiết kế.
    violation: Không áp dụng.
    source: FR6.4, AC3.1.6, AC7.2.3

  - id: BR23.2
    statement: SecurityEvent và log tương ứng không chứa bí mật, email hay IP.
    category: constraint
    applies_to: [SecurityEvent, log có cấu trúc]
    trigger: Mọi lần ghi.
    logic: >
      Chỉ ghi loại, thời điểm và id tài khoản. Không ghi mật khẩu, mã TOTP, mã khôi phục, mã phiên, cookie, email, IP hay
      số lần sai. Log có cấu trúc (Seq) mang cùng ba trường đó và mã tương quan của request.
    violation: Không áp dụng.
    source: FR6.4, NFR2, AC3.1.6

  - id: BR23.3
    statement: Mỗi lần khóa có đúng một SecurityEvent, ghi cùng giao dịch với việc khóa.
    category: constraint
    applies_to: [SecurityEvent, AdminAccount.lockedUntil]
    trigger: Thao tác nguyên tử của BR20.2 cho kết quả "vừa khóa".
    logic: >
      Chỉ request nhận kết quả "vừa khóa" ghi SecurityEvent `account_locked`, trong cùng giao dịch đặt lockedUntil và xóa vé.
      Request nhận "đang khóa" không ghi. Do đó hai lần sai đồng thời gần ngưỡng cho đúng một sự kiện. Sự kiện không bao
      giờ được ghi mà khóa không có, hay ngược lại.
    violation: Không áp dụng.
    source: FR6.4, AC3.1.6

  - id: BR23.4
    statement: Không lưu được SecurityEvent thì cả lần khóa không xảy ra và request trả 500.
    category: policy
    applies_to: [AdminIdentity, SecurityAudit]
    trigger: Lỗi ghi CSDL trong giao dịch khóa.
    logic: >
      IF ghi sự kiện hoặc cột khóa thất bại THEN giao dịch hủy, request trả `500` như mọi lỗi hệ thống (không nêu chi tiết),
      bộ đếm không tăng. Lần thử kế tiếp tính lại từ đầu.
    violation: 500.
    source: FR6.4

  # Nhóm 24 – Màn hình
  - id: BR24.1
    statement: Màn L3 là trạng thái bị khóa của L1; hiện giờ mở khóa dạng HH:mm và form vẫn hiển thị.
    category: policy
    applies_to: [LoginPage, AdminApp]
    trigger: Phản hồi 423 từ `login`.
    logic: >
      Thẻ đăng nhập hiện thông báo khóa (vai trò `alert`) kèm giờ mở khóa HH:mm tính ở trình duyệt bằng giờ hiện tại cộng
      `Retry-After`, theo múi giờ của trình duyệt; form vẫn hiển thị và gửi được (mỗi lần gửi nhận lại 423, không đổi giờ mở
      khóa). Tải lại trang không lưu giờ: khi nhận 423 lần đầu sau khi tải lại, giờ tính lại từ `Retry-After` mới.
      Thông báo lấy từ từ điển VI/EN theo mã `account_locked`.
    violation: Không áp dụng.
    source: FR6.3, AC3.1.3, Rough Mockups Q8

  - id: BR24.2
    statement: 423 ở bước 2 hoặc thiết lập đưa người dùng về L1 ở trạng thái bị khóa.
    category: policy
    applies_to: [TwoFactorPage, SetupTwoFactorPage, AuthProvider]
    trigger: Phản hồi 423 từ `2fa/verify` hoặc `2fa/setup/*`.
    logic: >
      Giao diện bỏ trạng thái L2 hoặc E1 (vé đã bị hủy phía máy chủ), chuyển về L1 và hiện thông báo của BR24.1 với giờ mở
      khóa từ `Retry-After`; không giữ mã đã nhập. Lần sai thứ 5 ở L2 cũng đi đường này.
    violation: Không áp dụng.
    source: FR6.3, contract-summary (423 ở verify và setup)

  - id: BR24.3
    statement: 429 hiện Alert thông thường, không đổi trạng thái màn hình.
    category: policy
    applies_to: [LoginPage, TwoFactorPage, SetupTwoFactorPage]
    trigger: Phản hồi 429.
    logic: >
      Hiện Alert (vai trò `alert`) "Quá nhiều yêu cầu, thử lại sau N giây" với N từ `Retry-After` (VI/EN theo từ điển mã
      `rate_limited`). Màn hình ở nguyên bước hiện tại, giữ giá trị đã nhập nếu không phải mã, và cho gửi lại ngay (nếu vẫn
      trong cửa sổ thì lại 429). 429 không làm mất vé.
    violation: Không áp dụng.
    source: FR11.1, AC8.1.1, story map (Alert 429)

  - id: BR24.4
    statement: Hai mã lỗi mới có thông báo song ngữ và mã lạ vẫn dùng câu chung.
    category: validation
    applies_to: [i18n, ErrorMap]
    trigger: Hiển thị lỗi từ API.
    logic: >
      Thêm vào từ điển VI và EN các khóa cho `account_locked` và `rate_limited`; từ điển cũ vẫn dùng câu chung cho mã lạ
      (BR7.3 của U1). `ErrorMap` ánh xạ 423 sang `account_locked` (429 đã có).
    violation: Không áp dụng.
    source: FR6.3, contract-summary (ErrorMap ở U3)

  # Nhóm 25 – Lệnh vận hành
  - id: BR25.1
    statement: Lệnh seed ghi một SecurityEvent `admin_seeded` cùng giao dịch với tạo tài khoản hoặc đổi mật khẩu, và mở khóa.
    category: policy
    applies_to: [seed-admin, SecurityEvent, AdminAccount]
    trigger: Lệnh seed hoàn tất việc tạo hoặc đổi mật khẩu.
    logic: >
      Sự kiện, thay đổi tài khoản và việc mở khóa (BR25.3) cùng một giao dịch: không có sự kiện nào khi lệnh thất bại. Lệnh
      in dòng cố định như U1 và không in email hay mật khẩu.
    violation: Không áp dụng.
    source: AC7.2.3 (phần SecurityEvent), FR10.1, unit-of-work (U3)

  - id: BR25.2
    statement: Lệnh đặt lại 2FA ghi một SecurityEvent `two_factor_reset` mỗi khi nó hoàn tất với một tài khoản.
    category: policy
    applies_to: [reset-admin-2fa, SecurityEvent]
    trigger: Lệnh hoàn tất (thoát 0) với tài khoản tồn tại.
    logic: >
      Đúng chữ AC7.2.3 ("lệnh hoàn tất thì có một SecurityEvent"): sự kiện cùng giao dịch với việc xóa TotpCredential, mã
      khôi phục và vé của tài khoản. IF tài khoản chưa bật 2FA THEN lệnh vẫn thoát 0 như U2 và vẫn ghi sự kiện (lệnh đã chạy
      là dấu vết đáng ghi). IF không có tài khoản THEN thoát 3 như U2 và không có sự kiện (không có accountId).
    violation: Không áp dụng.
    source: AC7.2.3, FR10.2

  - id: BR25.3
    statement: `seed-admin` đặt bộ đếm về 0 và xóa khóa; `reset-admin-2fa` không đổi bộ đếm hay khóa.
    category: policy
    applies_to: [seed-admin, reset-admin-2fa, AdminAccount]
    trigger: Mỗi lần chạy lệnh.
    logic: >
      `seed-admin` đặt `failedAttempts` = 0 và `lockedUntil` rỗng trong cùng giao dịch với tạo tài khoản hoặc đổi mật khẩu
      và ghi sự kiện (BR25.1): chủ site có quyền trên VPS luôn có đường vào khi kẻ khác khóa lại liên tục sau mỗi 60 phút
      ([Q5], chốt ở vòng review 1). `reset-admin-2fa` không đọc làm điều kiện và không ghi hai cột này. Điều này thay câu của
      U1 "seed không đổi bộ đếm hay khóa" (chỉ thêm cột ở U3): test của lệnh seed ở U1 cần cập nhật ở Code Generation. Câu hỏi [Q5]
      (seed-admin có nên mở khóa không) do chủ dự án trả lời "A. seed-admin mở khóa" ngay trong phiên này khi xử lý
      review vòng 1; nó không nằm trong `functional-design-questions.md` đã xác nhận để không mở lại bước xác nhận. Runbook ghi bước này.
    violation: Không áp dụng.
    source: FR10.1, FR6.6, [Q5]
```

## Tóm tắt quy tắc

| Nhóm | Quy tắc | Ý chính |
|---|---|---|
| 20 | BR20.1–BR20.8 | Một bộ đếm chung, tăng nguyên tử, lần sai thứ 5 khóa 60 phút và trả 423, đang khóa thì từ chối và không đổi gì, đăng nhập đúng qua cả hai bước hoặc hết khóa thì về 0, khóa xóa vé và giữ phiên, ngưỡng đọc từ cấu hình |
| 21 | BR21.1–BR21.8 | Thứ tự kiểm cố định (429, bảo vệ chung, khóa, vé hoặc mật khẩu), lỗi nào tính vào bộ đếm, ghi lần sai trong giao dịch riêng, đăng nhập đúng không thắng khóa, hình dạng 423, thứ tự khóa hàng (tài khoản trước, vé sau) và ánh xạ 423 hay 401 |
| 22 | BR22.1–BR22.4 | 10 request mỗi phút mỗi IP mỗi endpoint, trong cấu hình, IP thật từ Cloudflare, 429 xét trước và không tính lần sai |
| 23 | BR23.1–BR23.4 | Ba loại sự kiện, không có bí mật hay IP, đúng một sự kiện mỗi lần khóa cùng giao dịch, lỗi lưu thì 500 |
| 24 | BR24.1–BR24.4 | L3 hiện giờ mở khóa HH:mm, 423 ở bước 2 về L1, Alert 429, từ điển song ngữ |
| 25 | BR25.1–BR25.3 | seed và reset ghi SecurityEvent; seed mở khóa, reset không đổi khóa |

## Assumptions & Open Questions

### Assumptions

- Ngưỡng 5 và thời gian 60 phút đọc từ cấu hình `AdminAuth` với mặc định này và có cận kiểm, để test E2E và test API đổi được mà không đợi 60 phút. [assumption]
- Khi đang khóa, `login` trả 423 cho mọi email trước khi băm mật khẩu: lúc này không có lý do kiểm mật khẩu, và việc trả cùng mã cho mọi email giữ cho 423 không dò được email (theo `contract-summary.md`). [assumption]
- Email không tồn tại cộng vào bộ đếm chung (theo `contract-summary.md`): kẻ không biết email vẫn khóa được tài khoản, và việc chặn đó chỉ dựa vào giới hạn tần suất. Nếu chủ site muốn tách, cần đổi yêu cầu FR6.8. [assumption]
- `seed-admin` mở khóa và `reset-admin-2fa` không đổi khóa: chủ dự án chọn ở [Q5] khi xử lý review vòng 1 (câu hỏi nằm ngoài `functional-design-questions.md` đã xác nhận). [assumption]
- Giờ mở khóa HH:mm tính ở trình duyệt từ `Retry-After`, theo múi giờ của trình duyệt, nên thân 423 không cần trường giờ. [assumption]

### Open questions

None.

## Sources

- `inception/requirements-analysis/requirements.md` (FR6, FR10, FR11, NFR2)
- `inception/user-stories/stories.md` (US3.1, US8.1, AC7.2.3, AC1.1.6)
- `inception/contract-design/contract-summary.md` (423, 429, vòng đời pf_pending, khi khóa)
- `construction/u1-password-login/functional-design/rules.md` (BR2.2, seed)
- `construction/u2-two-factor/functional-design/rules.md` (BR11.2–BR11.4, BR12, BR13, BR16)
- `construction/u3-lockout-limits/functional-design/functional-design-questions.md` ([Q1]–[Q4])
